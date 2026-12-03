// All persistent state uses the existing Turso adapter. No process-local locks.
export async function cached(e, id, ttl, load, h) {
  const { run, first, now, safeError } = h;
  await run(
    e,
    "INSERT INTO api_cache (id) VALUES (?) ON CONFLICT(id) DO NOTHING",
    id,
  );
  let row = await first(e, "SELECT * FROM api_cache WHERE id=?", id);
  const result = () => ({
    ...(row.payload ? JSON.parse(row.payload) : {}),
    fetched_at: row.fetched_at || null,
    cached: true,
    stale: !row.fetched_at || now() - row.fetched_at > ttl,
    error: row.error,
    retry_at: row.retry_at,
  });
  if (
    row.retry_at > now() ||
    row.fetched_at > now() - ttl ||
    row.lease_until > now()
  )
    return result();
  const lock = await run(
    e,
    "UPDATE api_cache SET lease_until=? WHERE id=? AND lease_until<=? AND retry_at<=?",
    now() + 180000,
    id,
    now(),
    now(),
  );
  if (!lock.meta.changes) return result();
  try {
    const data = await load(),
      ts = now();
    await run(
      e,
      "UPDATE api_cache SET payload=?,fetched_at=?,lease_until=0,error=NULL,retry_at=0 WHERE id=?",
      JSON.stringify(data),
      ts,
      id,
    );
    return { ...data, fetched_at: ts, cached: false, stale: false };
  } catch (err) {
    const retry = now() + (err.retryAfter || 60000);
    await run(
      e,
      "UPDATE api_cache SET lease_until=0,error=?,retry_at=? WHERE id=?",
      safeError(err),
      retry,
      id,
    );
    row = { ...row, error: safeError(err), retry_at: retry };
    return { ...result(), stale: true };
  }
}
export async function studio(req, e, ctx, h) {
  const {
    run,
    first,
    all,
    now,
    uid,
    fail,
    json,
    graph,
    ownedAccount,
    tokenFor,
    getProfile,
    safeError,
    validatePost,
    readiness,
    tick,
    validateCover,
  } = h;
  const u = new URL(req.url),
    p = u.pathname,
    owner = req.headers.get("oai-authenticated-user-id");
  const cache = (id, ttl, load) => cached(e, id, ttl, load, h);
  const remember = async (a, items, kind, parent = null) => {
    for (const x of items)
      await run(
        e,
        "INSERT INTO resource_access (owner,account_id,resource_id,parent_id,kind) VALUES (?,?,?,?,?) ON CONFLICT(owner,account_id,resource_id) DO NOTHING",
        owner,
        a.id,
        x.id,
        parent,
        kind,
      );
  };
  const account = () => ownedAccount(e, owner, u.searchParams.get("account"));
  const resource = async (a, id, kind) => {
    if (
      !(await first(
        e,
        "SELECT resource_id FROM resource_access WHERE owner=? AND account_id=? AND resource_id=? AND kind=?",
        owner,
        a.id,
        id,
        kind,
      ))
    )
      fail("Abra a publicação ou o comentário pela lista desta conta.", 404);
  };
  if (p === "/api/accounts/sync" && req.method === "POST") {
    const d = await req.json(),
      a = await ownedAccount(e, owner, d.id);
    const r = await cache("profile:" + a.id, 30000, async () => {
      const profile = await getProfile(e, await tokenFor(e, a), a.ig_id, false);
      profile.biography = JSON.parse(a.profile).biography ?? null;
      await run(
        e,
        "UPDATE accounts SET username=?,profile=? WHERE id=?",
        profile.username,
        JSON.stringify(profile),
        a.id,
      );
      return { profile };
    });
    return json({ ...r, profile: r.profile || JSON.parse(a.profile) });
  }
  if (p === "/api/media") {
    const a = await account(),
      after = u.searchParams.get("after") || "";
    if (!/^[\w=-]{0,1000}$/.test(after)) fail("Cursor inválido.");
    return json(await mediaList(a, after));
  }
  async function mediaList(a, after) {
    const r = await cache("feed:" + a.id + ":" + after, 90000, async () =>
      graph(e, await tokenFor(e, a), a.ig_id + "/media", {
        fields:
          "id,caption,media_type,media_product_type,media_url,thumbnail_url,permalink,timestamp,like_count,comments_count",
        limit: "50",
        ...(after ? { after } : {}),
      }),
    );
    await remember(a, r.data || [], "media");
    return { ...r, data: r.data || [] };
  }
  if (p === "/api/insights") {
    const a = await account();
    const days = Math.min(
      90,
      Math.max(1, Number(u.searchParams.get("days")) || 30),
    );
    return json(
      await cache("insights:" + a.id + ":" + days, 300000, async () =>
        graph(e, await tokenFor(e, a), a.ig_id + "/insights", {
          metric: "reach",
          period: "day",
          since: String(Math.floor((now() - days * 86400000) / 1000)),
          until: String(Math.floor(now() / 1000)),
        }),
      ),
    );
  }
  if (p === "/api/publishing-limit") {
    const a = await account();
    return json(
      await cache("quota:" + a.id, 60000, async () =>
        graph(e, await tokenFor(e, a), a.ig_id + "/content_publishing_limit", {
          fields: "config,quota_usage",
        }),
      ),
    );
  }
  if (p === "/api/media/details") {
    const a = await account(),
      id = u.searchParams.get("id");
    await resource(a, id, "media");
    return json(
      await cache("details:" + a.id + ":" + id, 120000, async () => {
        const token = await tokenFor(e, a),
          media = await graph(e, token, id, {
            fields:
              "id,caption,media_type,media_product_type,media_url,thumbnail_url,permalink,timestamp,like_count,comments_count",
          }),
          metrics = {},
          unavailable = {};
        // Batch compatible insights first to reduce request usage; isolate unsupported metrics on failure.
        const names = ["views", "reach", "shares", "saved"];
        try {
          const result = await graph(e, token, id + "/insights", {
            metric: names.join(","),
          });
          for (const name of names) {
            const metric = result.data?.find((x) => x.name === name);
            const value =
              metric?.values?.[0]?.value ?? metric?.total_value?.value;
            metrics[name] =
              typeof value === "number" && value >= 0 ? value : null;
          }
          return { media, metrics, unavailable };
        } catch (err) {
          if (err.retryAfter) throw err;
        }
        // A metric unsupported for this media type must not hide other available metrics.
        for (const metric of names) {
          try {
            const r = await graph(e, token, id + "/insights", { metric });
            const x = r.data?.find((v) => v.name === metric);
            const value = x?.values?.[0]?.value ?? x?.total_value?.value;
            metrics[metric] =
              typeof value === "number" && value >= 0 ? value : null;
          } catch (err) {
            if (err.retryAfter) throw err;
            metrics[metric] = null;
            unavailable[metric] = safeError(err);
          }
        }
        return { media, metrics, unavailable };
      }),
    );
  }
  if (p === "/api/comments") {
    const a = await account(),
      id = u.searchParams.get("media");
    await resource(a, id, "media");
    const after = u.searchParams.get("after") || "";
    const r = await cache(
      "comments:" + a.id + ":" + id + ":" + after,
      60000,
      async () =>
        graph(e, await tokenFor(e, a), id + "/comments", {
          fields: "id,text,username,timestamp,hidden",
          limit: "50",
          ...(after ? { after } : {}),
        }),
    );
    await remember(a, r.data || [], "comment", id);
    return json({ ...r, data: r.data || [] });
  }
  if (p === "/api/comments/replies" && req.method === "GET") {
    const a = await account(),
      id = u.searchParams.get("id");
    await resource(a, id, "comment");
    const r = await cache(
      "replies:" + a.id + ":" + id + ":" + (u.searchParams.get("after") || ""),
      60000,
      async () =>
        graph(e, await tokenFor(e, a), id + "/replies", {
          fields: "id,text,username,timestamp",
          limit: "50",
          ...(u.searchParams.get("after")
            ? { after: u.searchParams.get("after") }
            : {}),
        }),
    );
    await remember(a, r.data || [], "comment", id);
    return json(r);
  }
  if (p === "/api/comments/action" && req.method === "POST") {
    const d = await req.json(),
      a = await ownedAccount(e, owner, d.account_id);
    await resource(a, d.id, "comment");
    const token = await tokenFor(e, a);
    let r;
    if (d.action === "reply") {
      if (
        typeof d.message !== "string" ||
        !d.message.trim() ||
        d.message.length > 2200
      )
        fail("Escreva uma resposta de até 2.200 caracteres.");
      r = await graph(
        e,
        token,
        d.id + "/replies",
        { message: d.message },
        "POST",
      );
    } else if (d.action === "hide" || d.action === "unhide")
      r = await graph(
        e,
        token,
        d.id,
        { hide: d.action === "hide" ? "true" : "false" },
        "POST",
      );
    else if (d.action === "delete")
      r = await graph(e, token, d.id, {}, "DELETE");
    else fail("Ação inválida.");
    await run(
      e,
      "DELETE FROM api_cache WHERE id LIKE ? OR id LIKE ?",
      "comments:" + a.id + ":%",
      "replies:" + a.id + ":%",
    );
    return json(r);
  }
  if (p === "/api/uploads/prepare" && req.method === "POST") {
    if (!e.BUCKET) fail("Armazenamento indisponível.", 503);
    const d = await req.json();
    if (
      !["video/mp4", "video/quicktime", "image/jpeg"].includes(d.mime) ||
      !Number.isSafeInteger(d.size) ||
      d.size <= 0 ||
      d.size > (d.mime === "image/jpeg" ? 8 * 1024 ** 2 : (e.STORAGE_PROVIDER === "Supabase Storage" ? 50 * 1000 ** 2 : 1024 ** 3)) ||
      typeof d.name !== "string"
    )
      fail("Selecione MP4 ou MOV de até 1 GB.");
    const id = uid();
    // Reservation and capacity check are one atomic statement, including concurrent tabs.
    const r = await run(
      e,
      "INSERT INTO upload_sessions (id,owner,name,mime,size,duration,expires_at) SELECT ?,?,?,?,?,?,? WHERE (SELECT COALESCE(SUM(size),0) FROM uploads WHERE owner=?)+(SELECT COALESCE(SUM(size),0) FROM upload_sessions WHERE owner=? AND completed_at IS NULL AND expires_at>?) + ? <= ?",
      id,
      owner,
      d.name.slice(0, 180),
      d.mime,
      d.size,
      Number.isFinite(d.duration) ? d.duration : null,
      now() + 3600000,
      owner,
      owner,
      now(),
      d.size,
      e.STORAGE_PROVIDER === "Supabase Storage" ? 800 * 1000 ** 2 : 2 * 1024 ** 3,
    );
    if (!r.meta.changes)
      fail(
        "Seu espaço está cheio ou reservado por outros envios.",
        413,
      );
    return json({ id, pathname: "lumen/" + id });
  }
  if (p === "/api/posts/actions" && req.method === "POST") {
    const d = await req.json();
    if (
      !Array.isArray(d.ids) ||
      !d.ids.length ||
      d.ids.length > 100 ||
      d.ids.some((x) => typeof x !== "string") ||
      !["now", "reschedule", "cancel"].includes(d.action)
    )
      fail("Seleção ou ação inválida.");
    if (
      d.action === "reschedule" &&
      (!Number.isFinite(d.scheduled_at) || d.scheduled_at < now())
    )
      fail("Escolha horário futuro.");
    const results = [];
    for (const id of [...new Set(d.ids)]) {
      const post = await first(
        e,
        "SELECT * FROM posts WHERE id=? AND owner=?",
        id,
        owner,
      );
      if (!post) {
        results.push({ id, ok: false, reason: "Não encontrada" });
        continue;
      }
      if (d.action !== "cancel")
        await tokenFor(e, await ownedAccount(e, owner, post.account_id));
      const r = await run(
        e,
        "UPDATE posts SET status=?,scheduled_at=?,publish_mode=?,next_attempt=0,error=NULL,updated_at=? WHERE id=? AND owner=? AND status IN ('draft','scheduled','failed') AND container_id IS NULL AND media_id IS NULL AND lease_until<=?",
        d.action === "cancel" ? "cancelled" : "scheduled",
        d.action === "reschedule" ? d.scheduled_at : now(),
        d.action === "now"
          ? "now"
          : d.action === "reschedule"
            ? "together"
            : post.publish_mode,
        now(),
        id,
        owner,
        now(),
      );
      results.push({
        id,
        ok: !!r.meta.changes,
        reason: r.meta.changes
          ? null
          : "Já em processamento ou publicado; envio preservado para evitar duplicidade.",
      });
    }
    if (d.action === "now") ctx.waitUntil(tick(e));
    return json({ results });
  }
  if (p === "/api/jobs/run" && req.method === "POST") {
    await tick(e);
    return json({ ok: true });
  }
  if (p === "/api/posts/batch" && req.method === "POST") {
    const d = await req.json();
    if (
      !Array.isArray(d.items) ||
      d.items.length < 1 ||
      d.items.length > 100 ||
      typeof d.request_key !== "string" ||
      !/^[\w-]{1,80}$/.test(d.request_key)
    )
      fail("Sequência inválida (1 a 100 vídeos).");
    const a = await ownedAccount(e, owner, d.account_id),
      hb = await first(e, "SELECT value FROM runtime WHERE id='heartbeat'");
    if (!readiness(e, hb?.value).scheduler || !readiness(e, hb?.value).media)
      fail("Agendador ou entrega de mídia indisponível.", 503);
    const prior = await all(
      e,
      "SELECT id FROM posts WHERE owner=? AND batch_id=?",
      owner,
      d.request_key,
    );
    if (prior.length) return json({ ids: prior.map((x) => x.id) });
    const quota = await graph(
        e,
        await tokenFor(e, a),
        a.ig_id + "/content_publishing_limit",
        { fields: "config,quota_usage" },
      ),
      q = quota.data?.[0];
    if (!q?.config?.quota_total || !Number.isFinite(q.quota_usage))
      fail(
        "A Meta não informou a capacidade de publicação. Tente novamente.",
        502,
      );
    const immediateCount =
      d.mode === "now"
        ? d.items.length
        : d.items.filter(
            (x) => Number(d.scheduled_at ?? x.scheduled_at) <= now(),
          ).length;
    if (immediateCount > Number(q.config.quota_total) - q.quota_usage)
      fail("A sequência excede a cota disponível informada pela Meta.", 429);
    const statements = [],
      ids = [];
    const mode = d.mode || "sequence";
    if (!["now", "together", "sequence", "individual"].includes(mode))
      fail("Modo de publicação inválido.");
    const base = now();
    const interval = Number(d.interval_minutes ?? 1);
    if (
      mode === "sequence" &&
      (!Number.isFinite(interval) || interval < 1 || interval > 525600)
    )
      fail("Intervalo inválido.");
    const sharedTime =
      mode === "now" ? base : Number(d.scheduled_at ?? d.items[0].scheduled_at);
    if (
      mode === "together" &&
      (!Number.isFinite(sharedTime) || sharedTime < base)
    )
      fail("Escolha horário futuro.");
    let previous = -Infinity;
    for (let i = 0; i < d.items.length; i++) {
      const item = { ...d.items[i] };
      if (mode === "now" || mode === "together") item.scheduled_at = sharedTime;
      if (mode === "sequence" && d.scheduled_at != null)
        item.scheduled_at = Number(d.scheduled_at) + i * interval * 60000;
      const v = validatePost({
        ...item,
        timezone: "America/Bahia",
        action: item.scheduled_at <= now() + 60000 ? "now" : "scheduled",
      });
      if (
        !Number.isFinite(item.scheduled_at) ||
        item.scheduled_at < now() - 60000 ||
        (mode === "sequence" && item.scheduled_at < previous + interval * 60000)
      )
        fail("Mantenha a sequência com pelo menos um minuto entre vídeos.");
      previous = item.scheduled_at;
      await validateCover(e, owner, item);
      if (
        !(await first(
          e,
          "SELECT id FROM uploads WHERE id=? AND owner=? AND mime IN ('video/mp4','video/quicktime')",
          v.upload_id,
          owner,
        ))
      )
        fail("Vídeo ainda não confirmado no armazenamento.", 409);
      const id = uid();
      ids.push(id);
      statements.push(
        e.DB.prepare(
          "INSERT INTO posts (id,owner,account_id,upload_id,caption,hashtags,first_comment,scheduled_at,timezone,status,created_at,updated_at,request_key,share_to_feed,batch_id,publish_mode,cover_upload_id,thumb_offset,sequence_interval_ms) VALUES (?,?,?,?,?,?,?,?,?,'scheduled',?,?,?,?,?,?,?,?,?) ON CONFLICT(owner,request_key) DO NOTHING",
        ).bind(
          id,
          owner,
          a.id,
          v.upload_id,
          v.caption,
          v.hashtags,
          v.first_comment,
          v.scheduled_at,
          "America/Bahia",
          now(),
          now(),
          d.request_key + ":" + i,
          item.share_to_feed === false ? 0 : 1,
          d.request_key,
          mode,
          item.cover_upload_id || null,
          item.thumb_offset ?? null,
          interval * 60000,
        ),
      );
    }
    await e.DB.batch(statements);
    if (d.items.some((x) => x.scheduled_at <= now()) || mode === "now")
      ctx.waitUntil(tick(e));
    return json(
      {
        ids: (
          await all(
            e,
            "SELECT id FROM posts WHERE owner=? AND batch_id=?",
            owner,
            d.request_key,
          )
        ).map((x) => x.id),
      },
      201,
    );
  }
  if (/^\/api\/posts\/[^/]+\/retry$/.test(p) && req.method === "POST") {
    const id = p.split("/")[3],
      post = await first(
        e,
        "SELECT * FROM posts WHERE id=? AND owner=?",
        id,
        owner,
      );
    if (!post) fail("Publicação não encontrada.", 404);
    if (post.status !== "failed" || post.media_id)
      fail("Este envio não permite repetição segura.", 409);
    await tokenFor(e, await ownedAccount(e, owner, post.account_id));
    if (
      !(await first(
        e,
        "SELECT id FROM uploads WHERE id=? AND owner=?",
        post.upload_id,
        owner,
      ))
    )
      fail("O vídeo foi removido. Envie o arquivo novamente.", 409);
    await run(
      e,
      "UPDATE posts SET status='scheduled',container_id=NULL,attempts=0,error=NULL,next_attempt=0,lease_until=0,scheduled_at=?,updated_at=? WHERE id=? AND owner=? AND status='failed'",
      now(),
      now(),
      id,
      owner,
    );
    ctx.waitUntil(tick(e));
    return json({ ok: true });
  }
  return null;
}
