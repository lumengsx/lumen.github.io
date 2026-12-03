import { requiredSchema } from "./schema.js";
export async function diagnose(
  e,
  { first, run, all, graph, tokenFor, mediaURL, owner, safeError },
) {
  const result = {};
  const check = async (name, fn) => {
    try {
      result[name] = { ok: true, message: await fn() };
    } catch (err) {
      result[name] = {
        ok: false,
        message: err.safe || safeError(err),
      };
    }
  };
  const require = (condition, message) => {
    if (!condition) throw { safe: message };
  };
  await check("turso", async () => {
    require(e.DB, "Configure TURSO_DATABASE_URL e TURSO_AUTH_TOKEN.");
    await first(e, "SELECT 1 AS ok");
    const tables = await all(
      e,
      "SELECT name FROM sqlite_master WHERE type='table'",
    );
    const missing = Object.keys(requiredSchema).filter(
      (n) => !tables.some((t) => t.name === n),
    );
    require(!missing.length, "Tabelas ausentes: " + missing.join(", "));
    for (const [table, columns] of Object.entries(requiredSchema)) {
      const existing = await all(e, "PRAGMA table_info(" + table + ")");
      const absent = columns.filter((c) => !existing.some((x) => x.name === c));
      require(!absent.length, "Migração necessária: " +
        table +
        "." +
        absent.join(", "));
    }
    const id = "diagnostic-" + crypto.randomUUID();
    try {
      await run(
        e,
        "INSERT INTO runtime (id,value,updated_at) VALUES (?,?,?)",
        id,
        "ok",
        Date.now(),
      );
      require((await first(e, "SELECT value FROM runtime WHERE id=?", id))
        ?.value === "ok", "Falha na leitura após gravação.");
    } finally {
      await run(e, "DELETE FROM runtime WHERE id=?", id);
    }
    return "Conexão, todas as tabelas e colunas da versão atual, gravação, leitura e exclusão verificadas.";
  });
  const key = "diagnostic-" + crypto.randomUUID();
  let uploaded = false;
  try {
    await check("blob", async () => {
      require(e.BUCKET, e.STORAGE_PROVIDER === "Supabase Storage" ? "Configure SUPABASE_URL e SUPABASE_SECRET_KEY." : e.STORAGE_PROVIDER === "Cloudflare R2" ? "Configure o binding MEDIA_BUCKET." : "Configure BLOB_READ_WRITE_TOKEN e ALLOW_PUBLIC_MEDIA=true.");
      await e.BUCKET.put(key, new TextEncoder().encode("lumen-check"), {
        httpMetadata: { contentType: "text/plain" },
      });
      uploaded = true;
      const f = await e.BUCKET.get(key);
      require(f &&
        (await new Response(f.body).text()) ===
          "lumen-check", "Falha na leitura do arquivo de teste.");
      return "Envio e leitura do arquivo de teste confirmados.";
    });
    await check("media", async () => {
      require(result.blob
        .ok, "Entrega não testada: o teste de gravação/leitura do Blob falhou nesta execução.");
      require(e.MEDIA_SIGNING_SECRET &&
        e.PUBLIC_MEDIA_BASE_URL, "Configure MEDIA_SIGNING_SECRET e a URL pública.");
      const url = await mediaURL(e, key);
      const r = await fetch(url, {
        signal: AbortSignal.timeout(10000),
        redirect: "error",
      });
      require(r.ok &&
        (await r.text()) ===
          "lumen-check", "O link público assinado não entregou os bytes esperados (HTTP " +
        r.status +
        "). Verifique proteção de deployment, domínio e assinatura.");
      const head = await fetch(url, {
        method: "HEAD",
        signal: AbortSignal.timeout(10000),
        redirect: "error",
      });
      require(head.ok &&
        Number(head.headers.get("content-length")) ===
          11, "HEAD da entrega assinada inválido (HTTP " + head.status + ").");
      const range = await fetch(url, {
        headers: { Range: "bytes=0-4" },
        signal: AbortSignal.timeout(10000),
        redirect: "error",
      });
      require(range.status === 206 &&
        (await range.text()) ===
          "lumen", "Entrega parcial Range inválida (HTTP " +
        range.status +
        ").");
      return "GET, HEAD e Range do link assinado confirmados com bytes reais; resultado desta execução, não garantia de disponibilidade contínua.";
    });
  } finally {
    if (uploaded)
      try {
        await e.BUCKET.delete(key);
      } catch {
        result.blob_cleanup = {
          ok: false,
          message:
            "Gravação e leitura verificadas; exclusão do arquivo de teste falhou.",
        };
      }
  }
  await check("instagram", async () => {
    require(e.INSTAGRAM_APP_ID &&
      e.INSTAGRAM_APP_SECRET &&
      e.TOKEN_ENCRYPTION_KEY, "Credenciais do Instagram incompletas.");
    require(result.turso.ok, "Resolva primeiro o Turso.");
    const a = await first(
      e,
      "SELECT * FROM accounts WHERE owner=? AND active=1 ORDER BY created_at",
      owner,
    );
    require(a, "Nenhuma conta autorizada. Conecte o Instagram.");
    require(a.expires_at > Date.now(), "Token expirado. Reconecte a conta.");
    const p = await graph(e, await tokenFor(e, a), String(a.ig_id), {
      fields: "id,username",
    });
    require((p.data?.[0] || p).username, "A API não retornou o perfil.");
    return (
      "Token aceito pela Meta; perfil @" +
      (p.data?.[0] || p).username +
      " consultado."
    );
  });
  await check("scheduler", async () => {
    require(e.CRON_SECRET, "Configure CRON_SECRET.");
    require(result.turso.ok, "Resolva primeiro o Turso.");
    const h = await first(e, "SELECT value FROM runtime WHERE id='heartbeat'");
    require(h &&
      Date.now() - Number(h.value) < 180000 &&
      Number(h.value) <=
        Date.now(), "Nenhum sinal recente do agendador (3 minutos).");
    return "Último sinal: " + new Date(Number(h.value)).toISOString();
  });
  await check("ai", async () => {
    require(e.OPENAI_API_KEY, "Opcional: configure OPENAI_API_KEY.");
    const r = await fetch(
      "https://api.openai.com/v1/models/" +
        encodeURIComponent(e.OPENAI_MODEL || "gpt-4.1-mini"),
      {
        headers: { Authorization: "Bearer " + e.OPENAI_API_KEY },
        signal: AbortSignal.timeout(10000),
      },
    );
    require(r.ok, "OpenAI recusou a consulta ao modelo (HTTP " +
      r.status +
      ").");
    return "Chave aceita e modelo acessível; geração não testada.";
  });
  return { checkedAt: Date.now(), services: result };
}
