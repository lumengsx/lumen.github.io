# Revisão do Lumen Instagram Studio — publicação em lote

Data: 02/12/2026. Entrega: código completo para o projeto Vercel existente, sem deploy executado. **Aplicar `drizzle/0002_batch.sql` antes de atualizar o código.** As migrações 0000 e 0001 já aplicadas não devem ser repetidas.

## 1. Causas identificadas no código recebido

1. `worker/index.js`, seleção da fila: um `NOT EXISTS` procurava qualquer publicação anterior da mesma conta em `scheduled`, `processing` ou `publishing`. Mesmo com `Promise.all`, só a primeira publicação por conta era elegível. Um container lento impedia a criação e a consulta de todos os seguintes.
2. `worker/studio.js`, criação de lotes: a validação exigia um minuto entre itens. A interface calculava `base + índice × intervalo` para todos os lotes. Não havia modalidade simultânea independente.
3. Edição em `PATCH /api/posts/:id`: o botão “Publicar agora” alterava o horário, mas não disparava a execução. Dependia do cron e continuava submetido ao bloqueio por conta.
4. Rate limiter: existia um teto local fixo de 180 chamadas por token/hora, além de pausa preventiva a 80% de utilização. Esse teto não era a cota de publicação informada pela Meta.
5. Blob: o adaptador procurava objetos com `list(prefix)` imediatamente após gravá-los; a confirmação do upload usava `head`. O diagnóstico misturava falha de exclusão do arquivo temporário com falha do armazenamento. Uma indisponibilidade no momento do teste podia coexistir com publicações posteriores bem-sucedidas.

Esses achados explicam restrições reais no código. Não houve acesso aos logs, banco ou credenciais de produção para atribuir todos os atrasos ou falhas históricas a uma causa única.

## 2. Arquitetura implementada

- Removida a dependência entre publicações de uma conta. O bloqueio é por trabalho, persistido no Turso.
- A fila procura até 100 trabalhos vencidos por execução, ordenados pela próxima tentativa e pelo horário. Revalida horário, próxima tentativa e lease no `UPDATE ... RETURNING` que reserva cada trabalho.
- `PUBLISH_CONCURRENCY` controla passos concorrentes, padrão **6**, faixa **1–20**. A contagem dos leases ativos ocorre dentro da atualização SQL atômica: cron e disparos manuais sobrepostos compartilham o mesmo limite. Não é um suposto limite oficial da Meta.
- Cada passo cria um container ou consulta um container existente e publica se estiver pronto. Não há loop aguardando `IN_PROGRESS`, nem `sleep` dentro da função.
- Container ID, início do container, estágio, próxima tentativa, tentativas, início/fim do trabalho e token de lease ficam no banco. Durante o processamento remoto o lease é liberado: outro vídeo usa o slot.
- Leases de 120 segundos, chamadas Graph com timeout de 25 segundos e interrupção da retirada de novos trabalhos após 90 segundos. Não se inicia uma cadeia recursiva ilimitada de funções. O limite Vercel existente de 300 segundos foi preservado.
- Depois da criação, a consulta do container fica disponível em um minuto. Vídeos demorados recebem consultas progressivamente espaçadas após as primeiras verificações, até 15 minutos; os outros vídeos continuam normalmente. Essa política estende a recuperação de vídeos lentos além da recomendação inicial da Meta, sem manter uma função esperando.
- Erros temporários recebem backoff exponencial com jitter; rate limits respeitam `Retry-After` em segundos ou data e estimativas de recuperação dos cabeçalhos Meta. O teto fixo de 180 chamadas foi removido. Uma pausa por token ainda ocorre quando a Meta informa utilização de 100% ou erro de limite.
- A cota retornada por `content_publishing_limit` é consultada na criação do lote e antes de criar containers. A cota atual esgotada não impede salvar um agendamento futuro; a disponibilidade será reavaliada no processamento. Cota esgotada suspende a tentativa, sem falhar todo o lote. A Meta continua sendo a autoridade para uma disputa de cota no momento de publicar.
- As chamadas de publicação são protegidas por transição atômica para `publishing`. Resultado incerto, timeout após envio ou publicação interrompida vira `needs_review`, sem reenvio cego. Isso evita duplicações, mas uma resposta perdida pode exigir conferência humana: não há promessa impossível de exactly-once entre banco e API externa.
- A chave única `(owner, request_key)` continua impedindo duplicação por confirmação repetida do mesmo formulário. Lotes usam uma chave persistida e a gravação é transacional.
- Comentários têm sua própria transição atômica e são executados após os passos de mídia, em paralelo entre trabalhos. Falha no comentário não reverte o Reel nem cria dependência entre vídeos. O permalink é enriquecido separadamente, sem alterar o resultado da publicação.

## 3. Modos de publicação

| Modo | Horários persistidos | Execução |
| --- | --- | --- |
| Publicar todos agora | Mesmo instante calculado no servidor | Disparo imediato do lote e passos concorrentes |
| Agendar todos juntos | Exatamente o mesmo timestamp para cada item | Todos elegíveis quando o horário vencer; sem escalonar minutos |
| Publicar em sequência | Base + índice × intervalo | Containers independentes; publicação respeita os anteriores deste lote e o intervalo escolhido |
| Agendamento individual | Horário específico de cada vídeo | Horários iguais ou fora de ordem são permitidos |

A interface oferece 5, 10, 15 e 30 minutos relativos, outras opções e data/hora personalizada. Sequência: 1, 2, 5, 10, 15, 30, 60 e 120 minutos, além de intervalo personalizado. A prévia mostra cada horário antes da confirmação. Reorganizar um item preserva sua capa e, no modo individual, seu horário.

Um lote simultâneo de seis itens não é convertido em sequência. Já uma sequência vencida não dispara todos os Reels juntos: somente ela espera o próprio predecessor e o intervalo desde a confirmação anterior. Outros lotes e publicações individuais continuam independentes.

O horário representa **disponibilidade para iniciar o processamento**, não garantia de Reel publicado naquele segundo. O cron existente de um minuto pode introduzir até aproximadamente um ciclo de atraso em condições normais. O processamento remoto e limites Meta também afetam o momento final. Sem navegador aberto, o cron continua responsável pela retomada; não foi substituído nem recriado.

## 4. Publicar agora e operações em massa

`PATCH /api/posts/:id` agora dispara o servidor quando a ação é `now`. A lista também oferece botão direto, seleção individual, selecionar todas as linhas exibidas, publicar selecionadas agora, reagendar para um horário comum e cancelar selecionadas.

`POST /api/posts/actions` verifica proprietário, estado e lease de cada item, retorna o resultado individual e dispara uma execução depois de tornar os escolhidos disponíveis. “Publicar agora” remove a dependência sequencial daquele item. Não depende exclusivamente do próximo cron. Trabalhos que já possuem container, estão publicando ou já foram publicados não são recriados por essa ação. Nesses casos a interface mostra o motivo da recusa, preservando a proteção contra duplicidade.

## 5. Capas dos Reels

- Cada vídeo pode receber uma imagem da galeria ou um quadro decodificado do próprio vídeo.
- Seleção de quadro depende de o navegador decodificar o vídeo; para codec sem suporte local, envie uma imagem da galeria.
- Editor com zoom e deslocamento horizontal/vertical. O recorte é efetivamente rasterizado em JPEG 9:16 e enviado ao Blob; não é apenas CSS de prévia.
- Prévia vertical com guia central de perfil 3:4 e aviso sobre diferenças de recorte do Instagram/feed. A API consultada descreve o recorte central 1:1 do feed; não foi inventado um endpoint para controlar a grade do perfil.
- Capa compartilhada e substituições individuais; remover uma capa individual também permite dispensar a capa compartilhada naquele vídeo.
- Associação mantida no objeto do vídeo ao reordenar; no banco fica em `cover_upload_id`.
- Upload direto ao Blob por sessão autenticada. JPEG até 8 MB, confirmação do caminho/tamanho/MIME pelo SDK, mesma capacidade total já existente. A interface exporta JPEG 540×960.
- O servidor passa o link assinado real em `cover_url` na **criação do container**, e não só na interface. O prazo do link começa no processamento, não no momento do agendamento. A imagem permanece no Blob.
- `thumb_offset` em milissegundos também é aceito e persistido; quando há JPEG, usa-se somente `cover_url`. O editor de quadro usa JPEG para permitir enquadramento. Credenciais e versão configurada da API são preservadas.

Os testes verificam os parâmetros enviados e a leitura dos arquivos, mas a aparência do Reel real precisa de aceite na conta de produção. Não foi realizada publicação real nesta revisão.

## 6. Primeiro comentário e fixação

O primeiro comentário automático foi preservado, com confirmação por ID retornado pela API. Não foi encontrado endpoint público oficial para fixar um comentário na documentação de moderação consultada. Portanto, não existe opção de fixação automática nem resposta de sucesso simulada.

Nos detalhes da publicação, quando a Meta retorna o permalink, há “Abrir publicação no Instagram para fixar manualmente”. Se a consulta do link falhar temporariamente, a publicação continua confirmada e seu Media ID é exibido. Não há API privada ou endpoint presumido.

## 7. Acompanhamento e celular

Painel por lote com total, aguardando, agendados, enviando container, Meta processando, prontos, publicando, publicados, falhas e casos para conferência. Exibe tempo total, tempo de cada item, horário e motivo de espera/erro sanitizado. O progresso de upload também continua visível durante o envio, agora com até três arquivos em paralelo.

A lista consulta o servidor a cada cinco segundos com a aba visível. Não exige recarregar a página e não mantém execução de publicação no navegador. No celular a tabela vira cartões, com quebra de texto, horários, seleção e ações acessíveis. Os testes cobrem larguras de 320, 390 e 768 pixels, além dos cenários responsivos anteriores.

## 8. Diagnóstico real

O Blob agora é localizado por `head` no mesmo caminho utilizado na confirmação de upload. O teste grava bytes novos, lê e compara o conteúdo. A entrega assinada é testada por GET, HEAD e Range; redirecionamento ou conteúdo incorreto não passam como sucesso. Falha de limpeza é um resultado separado, sem substituir gravação/leitura bem-sucedida por um erro genérico. Os erros são sanitizados e preservam o motivo operacional.

O Turso verifica todas as tabelas e todas as colunas previstas pelas migrações desta versão (`worker/schema.js`), além do teste de gravação/leitura/exclusão em `runtime`. Falta de coluna aponta a migração necessária. Disparos manuais não atualizam artificialmente o heartbeat do cron.

Não se concluiu que o incidente antigo era somente um erro visual. Instabilidade do Blob, proteção de deployment, URL pública, DNS, assinatura, timeout ou configuração ainda podem causar falha real. O diagnóstico atualizado precisa ser executado no deployment existente para distinguir esses casos. Um resultado descreve aquela execução; publicação posterior não invalida uma falha anterior.

## 9. Testes executados

**55 testes de backend/integração aprovados; 10 testes de navegador aprovados.** Ver `docs/RESULTADOS_TESTES.txt`. Também passaram sintaxe, typecheck, build Vercel e validação do artefato.

Os testes usam o worker real com SQLite local e transações, respostas controladas da Meta/Blob e navegador Chromium. Não são evidência de publicações reais no Instagram nem de disponibilidade das credenciais de produção.

| Requisito | Evidência local |
| --- | --- |
| Seis vídeos simultâneos | Seis containers criados em paralelo; seis chamadas de publicação únicas; runners sobrepostos |
| Seis agendados juntos | Seis timestamps exatamente iguais; nenhum container criado antes da disponibilidade |
| Sequência de um minuto | Diferença de 60.000 ms nos horários e espera restrita ao lote antes de publicar o seguinte |
| Agendamento individual | Horários distintos, repetidos e fora de ordem preservados |
| Vídeo lento | Cinco prontos publicados enquanto um permanece `IN_PROGRESS` |
| Publicar agora | PATCH dispara execução; ação direta funciona com outro vídeo lento, inclusive em lote sequencial |
| Capas | Envio JPEG, crop em canvas, quadro real decodificado, capa compartilhada, substituição, remoção e reorganização |
| Parâmetros Meta | `cover_url` individual/compartilhado no container correto e `thumb_offset` sem capa JPEG |
| Duplicidade | Chaves únicas, gravação transacional, múltiplos runners e interrupções de publicação/comentário |
| Recuperação | Erro temporário com backoff e retomada, rate limit com retomada segura |
| Dados existentes | Migração manual de 0000/0001; comparação dos valores de todas as colunas antigas das linhas de teste, incluindo token, horários, containers, histórico e métricas |
| Diagnóstico | Falta de coluna detectada; bytes, HEAD e Range validados; falha de limpeza isolada |
| Mobile | Dez cenários, seleção, ações, modais, enquadramento e ausência de overflow nas larguras verificadas |

O Chromium padrão do ambiente estava ausente e o download padrão retornou HTTP 403. Os testes foram então executados com Chromium obtido por pacote de runtime temporário, sem adicionar dependência ao projeto de produção. A suíte final de navegador passou.

## 10. Migração e ordem correta de atualização

1. Preserve o projeto Vercel, banco, Blob, domínio, OAuth, variáveis e cron atuais. Não crie nova conta ou nova conexão Instagram para esta atualização.
2. Guarde o ZIP anterior e um backup/exportação do banco pelo procedimento disponível na sua conta Turso.
3. Antes do deploy, abra o painel SQL do banco existente e execute **uma única vez o conteúdo completo de `drizzle/0002_batch.sql`**. O arquivo contém a transação e os comandos completos. Não exige Node, npm, libsql nativo ou instalação no Termux. Não execute as migrações 0000/0001 novamente.
4. Confirme as novas colunas com `PRAGMA table_info(posts);` e a presença de `0002_batch.sql` em `SELECT * FROM lumen_migrations;`. Se a transação falhar, não faça deploy: verifique a mensagem e o estado da transação antes de repetir comandos. Não repita os `ALTER TABLE` sobre colunas existentes.
5. Atualize os arquivos do repositório GitHub existente, mantendo arquivos próprios de configuração/segredos. Não substitua variáveis reais pelo `.env.example`.
6. Faça deploy no mesmo projeto Vercel: `npm run build`, diretório `public`, configuração de funções existente. A instalação de dependências ocorre no build Vercel; não é necessária no Termux para executar SQL. Em ambiente de desenvolvimento compatível, os comandos de validação estão no README.
7. Preserve a URL e o segredo do cron-job.org, a cada minuto. Aguarde o término de invocações da versão anterior para evitar interpretar trabalho antigo ainda em curso como comportamento do código novo.
8. Execute o diagnóstico em produção. Não force indicadores verdes. Verifique heartbeat e entrega GET/HEAD/Range. `PUBLISH_CONCURRENCY=6` é opcional: sem a variável já é o padrão.
9. Faça o aceite controlado com conteúdo escolhido para a conta real: seis simultâneos, seis juntos, sequência, individual, capas, primeiro comentário e atalho. Registre os IDs e compare os horários no banco e os Reels no Instagram. A validação de produção está pendente, não é apresentada como concluída.

A migração é aditiva: não apaga nem reconstrói tabelas de produção. Agendamentos e status antigos permanecem; publicações antigas sem `batch_id` continuam processáveis e não ganham bloqueio global por conta. Em rollback de código, mantenha as colunas novas e os dados; não execute uma migração destrutiva para removê-los.

## 11. Limitações oficiais e referências consultadas

A documentação oficial consultada informa 100 publicações por janela móvel de 24 horas e 400 containers por conta nessa janela; containers expiram em 24 horas. A cota efetiva retornada pela API orienta a execução. A Meta recomenda consultar o status uma vez por minuto, inicialmente por até cinco minutos. Preparação concorrente não torna o processamento remoto instantâneo.

A referência de mídia documenta `cover_url`, JPEG, acesso público pela Meta, e `thumb_offset` em milissegundos; a imagem tem precedência sobre o offset. Não se promete controlar por API todos os recortes exibidos pelo aplicativo Instagram.

Referências oficiais consultadas nesta revisão:

- https://developers.facebook.com/documentation/instagram-platform/content-publishing
- https://developers.facebook.com/documentation/instagram-platform/instagram-graph-api/reference/ig-user/media
- https://developers.facebook.com/documentation/instagram-platform/comment-moderation

## 12. Arquivos principais

`worker/index.js`: seleção, leases, passos independentes, parâmetros de capa, retry e comentários. `worker/studio.js`: modos, lote transacional e operações selecionadas. `worker/diagnostics.js` e `worker/schema.js`: testes operacionais e esquema esperado. `api/handler.js`: Blob por HEAD e cliente Turso HTTP. `web/app.js`, `web/studio.js`, `web/style.css`: modos, editor, seleção, painel e celular. `drizzle/0002_batch.sql`: migração incremental. `tests/`: regressões anteriores e novos cenários. `public/`: build atualizado incluído.
