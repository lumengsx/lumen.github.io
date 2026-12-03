# Lumen Instagram Studio

Publicação de Reels em lote com fila persistente Turso, Vercel Blob e API oficial Meta. Modos simultâneo, horário comum, sequência e agenda individual; capas personalizadas, primeiro comentário e acompanhamento automático.

**Atualização existente: execute `drizzle/0002_batch.sql` no painel Turso ANTES do deploy. Não repita 0000/0001. Não é necessário npm no Termux para migrar.** Leia `REVISAO.md` e `VERCEL.md`.

Preserve o projeto Vercel, variáveis, OAuth, conta Instagram, banco, Blob, entrega assinada e cron atuais. Não há necessidade de reconectar a conta para aplicar esta atualização. `PUBLISH_CONCURRENCY=6` é o padrão opcional.

Em ambiente de desenvolvimento compatível com Node 24:

```sh
npm ci
npm test
npm run check
npm run typecheck
npm run build
npm run validate
```

Navegador: `npx playwright install chromium` e `npm run test:ui`. `PLAYWRIGHT_CHROMIUM_EXECUTABLE` permite usar Chromium já instalado.

Testes automatizados usam SQLite real local e respostas controladas de serviços externos; não publicam no Instagram. Aceite em produção e conferência visual das capas reais continuam necessários. SQL completo e resultados estão incluídos neste pacote.
