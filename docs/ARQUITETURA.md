# Arquitetura da publicação

A interface envia arquivos diretamente ao Blob e confirma metadados no servidor. O lote é validado integralmente e gravado em transação no Turso. “Agora” dispara o servidor, sem esperar exclusivamente o cron; o cron existente continua garantindo retomada com o navegador fechado.

Cada invocação seleciona trabalhos disponíveis e reserva passos por atualização SQL condicional com lease. A contagem atômica dos leases ativos limita a concorrência entre invocações. Um container em processamento remoto libera seu lease e persiste a próxima consulta. Não há bloqueio por conta ou espera ativa.

O passo seguinte consulta o container e publica se pronto. Só lotes com modo `sequence` esperam os próprios predecessores e o intervalo configurado. Demais trabalhos avançam independentemente. Repetições são protegidas por chaves únicas e transições atômicas; confirmação perdida requer conferência humana.

O primeiro comentário e a consulta de permalink são etapas separadas. A interface consulta estados persistidos a cada cinco segundos. Nenhum timer do navegador é necessário para publicar agendamentos.

Capas são JPEGs reais no Blob, enviados por link assinado em `cover_url`. A migração 0002 adiciona metadados de lote, capa, lease e acompanhamento, preservando os dados anteriores. Consulte `REVISAO.md` para critérios, testes e limites.
