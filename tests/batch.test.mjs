// Integration tests: real SQLite transactions and worker; Meta/Blob are controlled fakes.
// These tests do NOT publish to Instagram.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { database } from "../scripts/local-runtime.mjs";
import worker, { encrypt, tick } from "../worker/index.js";
const secret = "01".repeat(32);
const req = (path, body, method = "POST", owner = "alice") =>
  new Request("https://lumen.test" + path, {
    method,
    headers: {
      "oai-authenticated-user-id": owner,
      Origin: "https://lumen.test",
      "X-Lumen-Request": "1",
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
async function setup() {
  const DB = database();
  for (const f of ["0000_lumen.sql", "0001_studio.sql", "0002_batch.sql"])
    DB.exec(readFileSync("drizzle/" + f, "utf8"));
  const e = {
    DB,
    BUCKET: {},
    TOKEN_ENCRYPTION_KEY: secret,
    PUBLIC_MEDIA_BASE_URL: "https://lumen.test",
    MEDIA_SIGNING_SECRET: "test",
    PUBLISH_CONCURRENCY: "6",
    CRON_SECRET: "test",
  };
  await DB.prepare(
    "INSERT INTO accounts (id,owner,ig_id,username,profile,token,expires_at,refreshed_at,created_at) VALUES (?,?,?,?,?,?,?,?,?)",
  )
    .bind(
      "a",
      "alice",
      "ig",
      "test",
      "{}",
      await encrypt("TEST_TOKEN", secret),
      Date.now() + 20 * 86400000,
      Date.now(),
      Date.now(),
    )
    .run();
  for (let i = 0; i < 6; i++)
    await DB.prepare("INSERT INTO uploads VALUES (?,?,?,?,?,?)")
      .bind("u" + i, "alice", "video.mp4", 100, "video/mp4", Date.now())
      .run();
  await DB.prepare("INSERT INTO runtime VALUES (?,?,?)")
    .bind("heartbeat", String(Date.now()), Date.now())
    .run();
  return e;
}
const rows = (e) =>
  e.DB.prepare("SELECT * FROM posts ORDER BY scheduled_at,request_key")
    .bind()
    .all()
    .then((x) => x.results);
const items = () =>
  Array.from({ length: 6 }, (_, i) => ({
    upload_id: "u" + i,
    caption: "Vídeo " + i,
    hashtags: "",
    first_comment: "",
    scheduled_at: Date.now() + 600000,
  }));
const body = (mode, extra = {}) => ({
  account_id: "a",
  request_key: "batch-" + mode,
  mode,
  items: items(),
  ...extra,
});
function meta() {
  let count = 0,
    active = 0,
    maxActive = 0;
  const creates = [],
    publishes = [],
    states = new Map();
  return {
    creates,
    publishes,
    states,
    get maxActive() {
      return maxActive;
    },
    fetch: async (input, init = {}) => {
      const path = new URL(input).pathname;
      if (path.endsWith("/content_publishing_limit"))
        return Response.json({
          data: [{ config: { quota_total: 100 }, quota_usage: 0 }],
        });
      if (path.endsWith("/media_publish")) {
        const id = new URLSearchParams(init.body).get("creation_id");
        publishes.push(id);
        return Response.json({ id: "m-" + id });
      }
      if (path.endsWith("/media")) {
        active++;
        maxActive = Math.max(maxActive, active);
        await new Promise((r) => setTimeout(r, 4));
        const id = "c" + count++;
        creates.push({ id, params: new URLSearchParams(init.body) });
        active--;
        return Response.json({ id });
      }
      if (
        new URL(input).searchParams.has("fields") &&
        new URL(input).searchParams.get("fields") === "permalink"
      )
        return Response.json({
          permalink: "https://www.instagram.com/reel/example/",
        });
      return Response.json({
        status_code: states.get(path.split("/").pop()) || "FINISHED",
      });
    },
  };
}
function integration(name, fn) {
  test(name, async () => {
    const old = globalThis.fetch,
      e = await setup(),
      api = meta();
    globalThis.fetch = api.fetch;
    const pending = [];
    const ctx = { waitUntil: (p) => pending.push(p) };
    try {
      await fn(e, api, ctx);
      await Promise.all(pending);
    } finally {
      globalThis.fetch = old;
      e.DB.close();
    }
  });
}
async function batch(e, ctx, d) {
  const pending = [];
  const r = await worker.fetch(req("/api/posts/batch", d), e, {
    waitUntil: (p) => pending.push(p),
  });
  assert.equal(r.status, 201, JSON.stringify(await r.clone().json()));
  await Promise.all(pending);
  return r.json();
}
async function ready(e) {
  await e.DB.prepare("UPDATE posts SET next_attempt=0").bind().run();
}
integration(
  "six simultaneous videos create concurrently and publish once under overlapping runners",
  async (e, api) => {
    await batch(e, { waitUntil() {} }, body("now"));
    await Promise.all([tick(e), tick(e), tick(e)]);
    assert.equal(api.creates.length, 6);
    assert.ok(api.maxActive > 1);
    assert.ok(api.maxActive <= 6);
    assert.equal(new Set((await rows(e)).map((x) => x.scheduled_at)).size, 1);
    await ready(e);
    await Promise.all([tick(e), tick(e), tick(e)]);
    assert.equal(api.publishes.length, 6);
    assert.equal(new Set(api.publishes).size, 6);
    assert.ok((await rows(e)).every((p) => p.status === "published"));
  },
);
integration(
  "six together jobs share exactly the same timestamp and do not start early",
  async (e, api) => {
    const time = Date.now() + 600000;
    await batch(
      e,
      { waitUntil() {} },
      body("together", { scheduled_at: time }),
    );
    assert.deepEqual(
      (await rows(e)).map((p) => p.scheduled_at),
      Array(6).fill(time),
    );
    await tick(e);
    assert.equal(api.creates.length, 0);
    await e.DB.prepare("UPDATE posts SET scheduled_at=?")
      .bind(Date.now() - 1)
      .run();
    await tick(e);
    assert.equal(api.creates.length, 6);
  },
);
integration(
  "sequence calculates one-minute slots; individual preserves arbitrary order and repeated times",
  async (e) => {
    const time = Date.now() + 600000;
    await batch(
      e,
      { waitUntil() {} },
      body("sequence", { scheduled_at: time, interval_minutes: 1 }),
    );
    assert.deepEqual(
      (await rows(e)).map((p) => p.scheduled_at),
      Array.from({ length: 6 }, (_, i) => time + i * 60000),
    );
    const values = [time + 5e5, time, time, time + 8e5, time + 1e5, time + 2e5];
    const d = body("individual", {
      items: items().map((x, i) => ({ ...x, scheduled_at: values[i] })),
    });
    await batch(e, { waitUntil() {} }, d);
    const actual = (await rows(e))
      .filter((x) => x.publish_mode === "individual")
      .sort((a, b) => a.request_key.localeCompare(b.request_key));
    assert.deepEqual(
      actual.map((p) => p.scheduled_at),
      values,
    );
  },
);
integration(
  "slow Meta video does not block five ready videos or immediate dispatch of a scheduled job",
  async (e, api, ctx) => {
    await batch(e, { waitUntil() {} }, body("now"));
    await tick(e);
    api.states.set("c0", "IN_PROGRESS");
    await ready(e);
    await tick(e);
    assert.equal(api.publishes.length, 5);
    const slow = (await rows(e)).find((x) => x.container_id === "c0");
    assert.equal(slow.status, "processing");
    const future = Date.now() + 600000;
    const r = await worker.fetch(
      req("/api/posts", {
        ...items()[0],
        account_id: "a",
        request_key: "single",
        action: "scheduled",
        timezone: "America/Bahia",
        scheduled_at: future,
      }),
      e,
      ctx,
    );
    assert.equal(r.status, 201);
    const { id } = await r.json();
    const pending = [];
    const result = await worker.fetch(
      req("/api/posts/actions", { ids: [id], action: "now" }),
      e,
      { waitUntil: (p) => pending.push(p) },
    );
    assert.equal((await result.json()).results[0].ok, true);
    assert.equal(pending.length, 1);
    await Promise.all(pending);
    assert.equal(api.creates.length, 7);
    assert.equal(api.states.get("c0"), "IN_PROGRESS");
  },
);
integration(
  "individual and shared cover mapping survives order changes and reaches actual container parameters",
  async (e, api) => {
    for (const id of ["cover1", "shared"])
      await e.DB.prepare("INSERT INTO uploads VALUES (?,?,?,?,?,?)")
        .bind(id, "alice", "cover.jpg", 100, "image/jpeg", Date.now())
        .run();
    const list = items()
      .reverse()
      .map((x, i) => ({
        ...x,
        cover_upload_id: i === 0 ? "cover1" : i === 5 ? null : "shared",
        thumb_offset: i === 5 ? 2000 : null,
      }));
    await batch(e, { waitUntil() {} }, body("now", { items: list }));
    await tick(e);
    const created = api.creates.map((x) => x.params);
    assert.equal(
      created.filter((x) => x.get("cover_url")?.includes("/shared?")).length,
      4,
    );
    const individual = created.find((x) =>
      x.get("cover_url")?.includes("/cover1?"),
    );
    assert.ok(individual.get("video_url").includes("/u5?"));
    const frame = created.find((x) => x.get("thumb_offset") === "2000");
    assert.ok(frame.get("video_url").includes("/u0?"));
    assert.equal(frame.has("cover_url"), false);
  },
);
integration(
  "failed creation backs off independently, recovers without duplicate publication",
  async (e, api) => {
    let fail = true;
    const normal = api.fetch;
    globalThis.fetch = async (url, init) => {
      if (
        new URL(url).pathname.endsWith("/media") &&
        new URLSearchParams(init.body).get("video_url").includes("/u0?") &&
        fail
      ) {
        fail = false;
        return Response.json(
          { error: { code: 2, message: "Temporary error" } },
          { status: 503 },
        );
      }
      return normal(url, init);
    };
    await batch(e, { waitUntil() {} }, body("now"));
    await tick(e);
    let p = (await rows(e)).find((x) => x.upload_id === "u0");
    assert.ok(p.error);
    assert.ok(p.next_attempt > Date.now());
    assert.equal(api.creates.length, 5);
    await ready(e);
    await tick(e);
    assert.equal(api.publishes.length, 5);
    await ready(e);
    await tick(e);
    assert.equal(api.publishes.length, 6);
  },
);
integration(
  "bulk actions enforce ownership, refuse in-flight publication, and reschedule/cancel exact selection",
  async (e, api, ctx) => {
    await batch(
      e,
      { waitUntil() {} },
      body("together", { scheduled_at: Date.now() + 600000 }),
    );
    const list = await rows(e),
      time = Date.now() + 1200000;
    const r = await worker.fetch(
      req("/api/posts/actions", {
        ids: list.slice(0, 3).map((p) => p.id),
        action: "reschedule",
        scheduled_at: time,
      }),
      e,
      ctx,
    );
    assert.ok((await r.json()).results.every((x) => x.ok));
    assert.equal(
      (await rows(e)).filter((p) => p.scheduled_at === time).length,
      3,
    );
    await e.DB.prepare(
      "UPDATE posts SET status='publishing',lease_until=? WHERE id=?",
    )
      .bind(Date.now() + 120000, list[0].id)
      .run();
    const r2 = await worker.fetch(
      req("/api/posts/actions", {
        ids: [list[0].id, list[1].id],
        action: "cancel",
      }),
      e,
      ctx,
    );
    assert.deepEqual(
      (await r2.json()).results.map((x) => x.ok),
      [false, true],
    );
    const denied = await worker.fetch(
      req(
        "/api/posts/actions",
        { ids: [list[2].id], action: "cancel" },
        "POST",
        "bob",
      ),
      e,
      ctx,
    );
    assert.equal((await denied.json()).results[0].ok, false);
  },
);
integration(
  "database concurrency setting limits containers but never leases waiting Meta work",
  async (e, api) => {
    e.PUBLISH_CONCURRENCY = "2";
    await batch(e, { waitUntil() {} }, body("now"));
    await Promise.all([tick(e), tick(e)]);
    assert.equal(api.creates.length, 6);
    assert.ok(api.maxActive <= 2);
    assert.equal(
      (await rows(e)).filter((p) => p.lease_until > Date.now()).length,
      0,
    );
  },
);
integration(
  "single scheduled post PATCH now dispatches immediately without cron",
  async (e, api, ctx) => {
    const r = await worker.fetch(
      req("/api/posts", {
        ...items()[0],
        account_id: "a",
        request_key: "single",
        action: "scheduled",
        timezone: "America/Bahia",
      }),
      e,
      ctx,
    );
    assert.equal(r.status, 201);
    const { id } = await r.json();
    const pending = [];
    const edit = await worker.fetch(
      req(
        "/api/posts/" + id,
        {
          ...items()[0],
          account_id: "a",
          action: "now",
          timezone: "America/Bahia",
        },
        "PATCH",
      ),
      e,
      { waitUntil: (p) => pending.push(p) },
    );
    assert.equal(edit.status, 200);
    assert.equal(pending.length, 1);
    await Promise.all(pending);
    assert.equal(api.creates.length, 1);
  },
);
integration(
  "diagnostic checks new columns, Blob bytes, HEAD, Range and reports cleanup separately",
  async (e, api, ctx) => {
    const files = new Map();
    e.BUCKET = {
      put: async (k, b) => files.set(k, new Uint8Array(b)),
      get: async (k) =>
        files.has(k)
          ? {
              body: files.get(k),
              size: files.get(k).length,
              httpMetadata: { contentType: "text/plain" },
            }
          : null,
      delete: async () => {
        throw Error("cleanup");
      },
    };
    globalThis.fetch = async (url, init = {}) => {
      if (new URL(url).pathname.startsWith("/media/")) {
        const b = [...files.values()][0];
        if (init.headers?.Range)
          return new Response(b.slice(0, 5), { status: 206 });
        return new Response(init.method === "HEAD" ? null : b, {
          headers: { "content-length": String(b.length) },
        });
      }
      return api.fetch(url, init);
    };
    const result = await worker.fetch(req("/api/diagnostics", {}), e, ctx);
    const { services } = await result.json();
    assert.equal(services.turso.ok, true);
    assert.equal(services.blob.ok, true);
    assert.equal(services.media.ok, true);
    assert.equal(services.blob_cleanup.ok, false);
    e.DB.exec("ALTER TABLE posts DROP COLUMN thumb_offset");
    const r = await worker.fetch(req("/api/diagnostics", {}), e, ctx);
    assert.match((await r.json()).services.turso.message, /thumb_offset/);
  },
);

integration(
  "only sequential batch enforces its selected interval while unrelated jobs publish",
  async (e, api) => {
    const time = Date.now() + 600000;
    await batch(
      e,
      { waitUntil() {} },
      body("sequence", { scheduled_at: time, interval_minutes: 1 }),
    );
    await e.DB.prepare("UPDATE posts SET scheduled_at=scheduled_at-?")
      .bind(1200000)
      .run();
    await tick(e);
    await ready(e);
    await tick(e);
    assert.equal(api.publishes.length, 1);
    assert.equal((await rows(e)).filter((x) => x.stage === "ready").length, 5);
    const first = (await rows(e)).find((x) => x.status === "published");
    await e.DB.prepare("UPDATE posts SET completed_at=? WHERE id=?")
      .bind(Date.now() - 60001, first.id)
      .run();
    await ready(e);
    await tick(e);
    assert.equal(api.publishes.length, 2);
  },
);
integration(
  "explicit Meta rate limit pauses safely and resumes without resubmitting confirmed publications",
  async (e, api) => {
    await batch(e, { waitUntil() {} }, body("now"));
    await ready(e);
    const normal = api.fetch;
    globalThis.fetch = async (url, init) =>
      new URL(url).pathname.endsWith("/media_publish")
        ? Response.json(
            { error: { code: 4, message: "Rate limit reached" } },
            { status: 429, headers: { "retry-after": "2" } },
          )
        : normal(url, init);
    await tick(e);
    assert.equal(api.publishes.length, 0);
    assert.ok(
      (await rows(e)).every(
        (p) => p.status === "processing" && p.next_attempt > Date.now(),
      ),
    );
    await e.DB.prepare("UPDATE api_rate SET blocked_until=0").bind().run();
    await ready(e);
    globalThis.fetch = normal;
    await tick(e);
    assert.equal(api.publishes.length, 6);
  },
);
integration(
  "publish-now overrides the selected sequential slot without waiting for its slow predecessor",
  async (e, api) => {
    const time = Date.now() + 600000;
    await batch(
      e,
      { waitUntil() {} },
      body("sequence", { scheduled_at: time, interval_minutes: 1 }),
    );
    const list = await rows(e);
    await e.DB.prepare(
      "UPDATE posts SET status='processing',container_id='slow',scheduled_at=?,stage='meta_processing',next_attempt=? WHERE id=?",
    )
      .bind(Date.now() - 60000, Date.now() + 60000, list[0].id)
      .run();
    api.states.set("slow", "IN_PROGRESS");
    const pending = [];
    await worker.fetch(
      req("/api/posts/actions", { ids: [list[1].id], action: "now" }),
      e,
      { waitUntil: (p) => pending.push(p) },
    );
    await Promise.all(pending);
    const p = (await rows(e)).find((p) => p.id === list[1].id);
    assert.equal(p.publish_mode, "now");
    assert.ok(p.container_id);
    await ready(e);
    await tick(e);
    assert.equal(api.publishes.length, 1);
    assert.equal(
      (await rows(e)).find((p) => p.id === list[0].id).status,
      "processing",
    );
  },
);

integration(
  "future shared scheduling is not rejected by a publishing quota exhausted today",
  async (e, api) => {
    const normal = api.fetch;
    globalThis.fetch = async (url, init) =>
      new URL(url).pathname.endsWith("/content_publishing_limit")
        ? Response.json({
            data: [{ config: { quota_total: 100 }, quota_usage: 100 }],
          })
        : normal(url, init);
    const time = Date.now() + 86400000;
    await batch(
      e,
      { waitUntil() {} },
      body("together", { scheduled_at: time }),
    );
    assert.equal((await rows(e)).length, 6);
    assert.equal(api.creates.length, 0);
  },
);
