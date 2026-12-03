# Atualização no projeto Vercel existente

**Antes do deploy:** execute o SQL completo de `drizzle/0002_batch.sql` no painel do Turso existente. As migrações 0000 e 0001 já foram aplicadas; não as repita. A migração nova é transacional e aditiva. Ela não exige instalar npm ou libsql no Termux Android ARM64.

1. Preserve variáveis, banco, Blob, conta Instagram, tokens, domínio e cron atuais. Guarde backup do banco e código anterior.
2. Aplique a migração 0002 uma vez. Confira `PRAGMA table_info(posts);` e `SELECT * FROM lumen_migrations;` antes do deploy.
3. Atualize os arquivos no GitHub e faça deploy no mesmo projeto. Framework Other, build `npm run build`, saída `public`, entrada `api/handler.js`. O build Vercel instala as dependências.
4. Mantenha cron-job.org em `/api/jobs/tick` a cada minuto com o cabeçalho `Authorization: Bearer CRON_SECRET`. GET e POST continuam aceitos pelo adaptador. Não inclua o segredo na URL.
5. Opcional: `PUBLISH_CONCURRENCY=6` (padrão, entre 1 e 20). É limite de passos concorrentes do Lumen, não uma cota oficial da Meta.
6. Execute Configurações → Testar integrações. O diagnóstico verifica esquema completo, gravação/leitura Blob e entrega assinada GET/HEAD/Range. Ausência de heartbeat não é mascarada por execução manual.
7. Faça o aceite na conta real usando conteúdo escolhido. Os testes locais não publicaram no Instagram. Leia `REVISAO.md` antes de atualizar.

O envio de vídeo e capas é direto ao Blob. Caminho, tamanho e MIME são confirmados no servidor. A capa é um JPEG real, referenciado por link assinado na criação do container. O store existente e a entrega assinada foram preservados; o link assinado não transforma o Blob público em armazenamento privado.

A fila persiste cada passo no Turso e não aguarda `IN_PROGRESS` dentro da função. Vídeos simultâneos são independentes; somente o lote explicitamente sequencial respeita o predecessor e intervalo. Resultado incerto não é reenviado automaticamente. Comentário e obtenção de permalink não alteram o sucesso do Reel.

O horário agendado é a disponibilidade para iniciar o processamento. A cadência do cron e a Meta podem atrasar a publicação final. Fechar o navegador não interrompe o cron.

Em computador de desenvolvimento compatível (não necessário no Termux para migração):

```sh
npm ci
npm test
npm run check
npm run typecheck
npm run build
npm run validate
npx playwright install chromium
npm run test:ui
```

`npm run migrate` continua disponível como alternativa de desenvolvimento; reconhece 0000/0001 aplicadas manualmente. Para o ambiente Android desta instalação, prefira executar o SQL pelo painel.
