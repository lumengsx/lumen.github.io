import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { database } from "../scripts/local-runtime.mjs";
import worker, { encrypt, tick } from "../worker/index.js";
const secret = "01".repeat(32),
  ctx = { waitUntil() {} };
const req = (path, body, owner = "alice", method = body ? "POST" : "GET") =>
  new Request("https://lumen.test" + path, {
    method,
    headers: {
      "oai-authenticated-user-id": owner,
      Origin: "https://lumen.test",
      "X-Lumen-Request": "1",
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
async function env() {
  const DB = database();
  for (const f of ["0000_lumen.sql", "0001_studio.sql", "0002_batch.sql"])
    DB.exec(readFileSync(new URL("../drizzle/" + f, import.meta.url), "utf8"));
  const e = {
    DB,
    BUCKET: {},
    TOKEN_ENCRYPTION_KEY: secret,
    PUBLIC_MEDIA_BASE_URL: "https://lumen.test",
    MEDIA_SIGNING_SECRET: "test",
  };
  await DB.prepare(
    "INSERT INTO accounts (id,owner,ig_id,username,profile,token,expires_at,refreshed_at,created_at) VALUES (?,?,?,?,?,?,?,?,?)",
  )
    .bind(
      "a",
      "alice",
      "ig",
      "name",
      '{"followers_count":2874}',
      await encrypt("TEST_TOKEN", secret),
      Date.now() + 20 * 86400000,
      Date.now(),
      Date.now(),
    )
    .run();
  for (const id of ["u1", "u2"])
    await DB.prepare("INSERT INTO uploads VALUES (?,?,?,?,?,?)")
      .bind(id, "alice", id + ".mp4", 100, "video/mp4", Date.now())
      .run();
  await DB.prepare("INSERT INTO runtime VALUES (?,?,?)")
    .bind("heartbeat", String(Date.now()), Date.now())
    .run();
  return e;
}
const fetchTest = (name, fn) =>
  test(name, async () => {
    const old = globalThis.fetch,
      e = await env();
    try {
      await fn(e);
    } finally {
      globalThis.fetch = old;
      e.DB.close();
    }
  });
fetchTest(
  "profile sync fetches real followers, caches and collapses concurrent calls",
  async (e) => {
    let count = 0;
    globalThis.fetch = async () => {
      count++;
      return Response.json({
        id: "ig",
        username: "name",
        followers_count: 2881,
      });
    };
    const results = await Promise.all(
      Array.from({ length: 4 }, () =>
        worker.fetch(req("/api/accounts/sync", { id: "a" }), e, ctx),
      ),
    );
    assert.ok(results.every((x) => x.status === 200));
    assert.equal(count, 1);
    const r = await (
      await worker.fetch(req("/api/accounts/sync", { id: "a" }), e, ctx)
    ).json();
    assert.equal(r.profile.followers_count, 2881);
    assert.equal(r.cached, true);
    assert.ok(r.fetched_at);
  },
);
fetchTest(
  "failed sync labels stored data stale and records backoff",
  async (e) => {
    globalThis.fetch = async () =>
      Response.json(
        { error: { code: 4, message: "Rate limit" } },
        { status: 429 },
      );
    const r = await (
      await worker.fetch(req("/api/accounts/sync", { id: "a" }), e, ctx)
    ).json();
    assert.equal(r.profile.followers_count, 2874);
    assert.equal(r.stale, true);
    assert.equal(r.fetched_at, null);
    assert.ok(r.retry_at > Date.now());
  },
);
fetchTest(
  "details and comments require media authorization for the selected account",
  async (e) => {
    for (const path of [
      "/api/media/details?account=a&id=someone-else",
      "/api/comments?account=a&media=someone-else",
    ])
      assert.equal((await worker.fetch(req(path), e, ctx)).status, 404);
    assert.equal(
      (
        await worker.fetch(
          req("/api/comments/action", {
            account_id: "a",
            id: "foreign",
            action: "delete",
          }),
          e,
          ctx,
        )
      ).status,
      404,
    );
  },
);
fetchTest(
  "unsupported insight remains null while other metrics survive",
  async (e) => {
    await e.DB.prepare("INSERT INTO resource_access VALUES (?,?,?,?,?)")
      .bind("alice", "a", "m", null, "media")
      .run();
    globalThis.fetch = async (input) => {
      const u = new URL(input),
        metric = u.searchParams.get("metric");
      if (metric?.includes(",") || metric === "saved")
        return Response.json(
          { error: { message: "Unsupported metric", code: 100 } },
          { status: 400 },
        );
      return Response.json(
        metric
          ? { data: [{ name: metric, values: [{ value: 7 }] }] }
          : { id: "m", like_count: 0, media_type: "VIDEO" },
      );
    };
    const r = await (
      await worker.fetch(req("/api/media/details?account=a&id=m"), e, ctx)
    ).json();
    assert.equal(r.metrics.saved, null);
    assert.equal(r.metrics.reach, 7);
    assert.equal(r.media.like_count, 0);
  },
);
const items = () =>
  ["u1", "u2"].map((upload_id, i) => ({
    upload_id,
    caption: "Real",
    hashtags: "",
    first_comment: "Oi",
    scheduled_at: Date.now() + 3600000 + i * 1800000,
    share_to_feed: false,
  }));
fetchTest(
  "batch is atomic, persists schedules and is idempotent under concurrency",
  async (e) => {
    globalThis.fetch = async () =>
      Response.json({
        data: [{ quota_usage: 1, config: { quota_total: 100 } }],
      });
    const body = { account_id: "a", request_key: "batch1", items: items() };
    const responses = await Promise.all([
      worker.fetch(req("/api/posts/batch", body), e, ctx),
      worker.fetch(req("/api/posts/batch", body), e, ctx),
    ]);
    assert.ok(responses.every((x) => [200, 201].includes(x.status)));
    const p = (
      await e.DB.prepare("SELECT * FROM posts ORDER BY scheduled_at").all()
    ).results;
    assert.equal(p.length, 2);
    assert.equal(p[1].scheduled_at - p[0].scheduled_at, 1800000);
    assert.equal(p[0].share_to_feed, 0);
    assert.equal(p[0].timezone, "America/Bahia");
    assert.equal(p[0].status, "scheduled");
  },
);
fetchTest("invalid final batch item leaves no partial schedules", async (e) => {
  globalThis.fetch = async () =>
    Response.json({ data: [{ quota_usage: 0, config: { quota_total: 100 } }] });
  const data = items();
  data[1].upload_id = "foreign";
  const r = await worker.fetch(
    req("/api/posts/batch", {
      account_id: "a",
      request_key: "batch2",
      items: data,
    }),
    e,
    ctx,
  );
  assert.equal(r.status, 409);
  assert.equal(
    (await e.DB.prepare("SELECT count(*) n FROM posts").first()).n,
    0,
  );
});
fetchTest("batch respects live publishing quota", async (e) => {
  globalThis.fetch = async () =>
    Response.json({
      data: [{ quota_usage: 99, config: { quota_total: 100 } }],
    });
  assert.equal(
    (
      await worker.fetch(
        req("/api/posts/batch", {
          account_id: "a",
          request_key: "batch3",
          mode: "now",
          items: items(),
        }),
        e,
        ctx,
      )
    ).status,
    429,
  );
});
fetchTest(
  "large upload reservations enforce aggregate quota atomically",
  async (e) => {
    const body = { name: "large.mp4", mime: "video/mp4", size: 1024 ** 3 };
    const responses = await Promise.all(
      Array.from({ length: 3 }, () =>
        worker.fetch(req("/api/uploads/prepare", body), e, ctx),
      ),
    );
    assert.equal(responses.filter((r) => r.status === 200).length, 1);
    assert.equal(responses.filter((r) => r.status === 413).length, 2);
  },
);
fetchTest(
  "rate usage headers pause following requests across endpoints",
  async (e) => {
    let calls = 0;
    globalThis.fetch = async () => {
      calls++;
      return Response.json(
        { id: "ig", username: "name" },
        { headers: { "x-app-usage": '{"call_count":100}' } },
      );
    };
    await worker.fetch(req("/api/accounts/sync", { id: "a" }), e, ctx);
    const r = await worker.fetch(
      req("/api/publishing-limit?account=a"),
      e,
      ctx,
    );
    assert.equal(calls, 1);
    const data = await r.json();
    assert.ok(data.error);
    assert.equal(data.stale, true);
  },
);
fetchTest(
  "overdue jobs progress independently under simultaneous ticks",
  async (e) => {
    let published = [];
    globalThis.fetch = async (input, init) => {
      const u = new URL(input);
      if (u.pathname.endsWith("/media_publish")) {
        published.push(new URLSearchParams(init.body).get("creation_id"));
        return Response.json({ id: "m-" + published.length });
      }
      return Response.json({ status_code: "FINISHED" });
    };
    for (const [i, id] of ["first", "second"].entries())
      await e.DB.prepare(
        "INSERT INTO posts (id,owner,account_id,upload_id,caption,hashtags,first_comment,timezone,status,created_at,updated_at,request_key,scheduled_at,container_id) VALUES (?,'alice','a','u1','','','','America/Bahia','processing',0,0,?,?,?)",
      )
        .bind(id, id, Date.now() - 120000 + i * 60000, "c-" + id)
        .run();
    await Promise.all([tick(e), tick(e)]);
    assert.deepEqual([...published].sort(), ["c-first", "c-second"]);
    await tick(e);
    assert.deepEqual([...published].sort(), ["c-first", "c-second"]);
  },
);
fetchTest(
  "local rate protection pauses publication before submission without marking it uncertain",
  async (e) => {
    await e.DB.prepare(
      "INSERT INTO posts (id,owner,account_id,upload_id,caption,hashtags,first_comment,timezone,status,created_at,updated_at,request_key,scheduled_at,container_id) VALUES ('p','alice','a','u1','','','','America/Bahia','processing',0,0,'rate-p',?,'c')",
    )
      .bind(Date.now() - 60000)
      .run();
    let publishes = 0;
    globalThis.fetch = async (input) => {
      if (new URL(input).pathname.endsWith("/media_publish")) {
        publishes++;
        return Response.json({ id: "m" });
      }
      return Response.json(
        { status_code: "FINISHED" },
        { headers: { "x-app-usage": '{"call_count":100}' } },
      );
    };
    await tick(e);
    const p = await e.DB.prepare("SELECT * FROM posts WHERE id='p'").first();
    assert.equal(p.status, "processing");
    assert.ok(p.next_attempt > Date.now());
    assert.equal(publishes, 0);
  },
);
