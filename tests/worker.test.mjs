import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { database } from "../scripts/local-runtime.mjs";
const mod = await import("../worker/index.js");
const worker = mod.default;
const secret = randomBytes(32).toString("base64");
function environment() {
  const DB = database();
  DB.exec(
    readFileSync(new URL("../drizzle/0000_lumen.sql", import.meta.url), "utf8"),
  );
  DB.exec(
    readFileSync(
      new URL("../drizzle/0001_studio.sql", import.meta.url),
      "utf8",
    ),
  );
  DB.exec(
    readFileSync(new URL("../drizzle/0002_batch.sql", import.meta.url), "utf8"),
  );
  return {
    DB,
    BUCKET: {},
    TOKEN_ENCRYPTION_KEY: secret,
    PUBLIC_MEDIA_BASE_URL: "https://media.example.com",
    MEDIA_SIGNING_SECRET: "test-media-secret",
    CRON_SECRET: "cron-test",
  };
}
const ctx = { waitUntil: () => {} };
const req = (path, owner = "alice", method = "GET", body = null) =>
  new Request("https://app.example.com" + path, {
    method,
    headers: {
      ...(owner ? { "oai-authenticated-user-id": owner } : {}),
      Origin: "https://app.example.com",
      "X-Lumen-Request": "1",
      "Content-Type": "application/json",
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
async function fixture(e) {
  await e.DB.prepare(
    "INSERT INTO accounts (id,owner,ig_id,username,profile,token,expires_at,refreshed_at,created_at) VALUES (?,?,?,?,?,?,?,?,?)",
  )
    .bind(
      "account-a",
      "alice",
      "ig-a",
      "alice_ig",
      "{}",
      await mod.encrypt("TEST_TOKEN", secret),
      Date.now() + 50 * 86400000,
      Date.now(),
      Date.now(),
    )
    .run();
  await e.DB.prepare(
    "INSERT INTO uploads (id,owner,name,size,mime,created_at) VALUES (?,?,?,?,?,?)",
  )
    .bind("upload-a", "alice", "video.mp4", 100, "video/mp4", Date.now())
    .run();
}
function postBody(extra = {}) {
  return {
    account_id: "account-a",
    upload_id: "upload-a",
    caption: "Um teste",
    hashtags: "#teste",
    first_comment: "",
    timezone: "America/Bahia",
    action: "draft",
    request_key: "request-1",
    ...extra,
  };
}
async function addPost(e, extra = {}) {
  const res = await worker.fetch(
    req("/api/posts", "alice", "POST", postBody(extra)),
    e,
    ctx,
  );
  assert.equal(res.status, 201);
  return (await res.json()).id;
}
test("AES-GCM encrypts and detects tampering", async () => {
  const c = await mod.encrypt("secret-token", secret);
  assert.ok(!c.includes("secret-token"));
  assert.equal(await mod.decrypt(c, secret), "secret-token");
  await assert.rejects(mod.decrypt(c.slice(0, -3) + "AAA", secret));
});
test("media signature binds key and expiry", async () => {
  const a = await mod.mediaSignature("a", 123, "secret");
  assert.equal(a.length, 64);
  assert.notEqual(a, await mod.mediaSignature("b", 123, "secret"));
  assert.notEqual(a, await mod.mediaSignature("a", 124, "secret"));
});
test("anonymous users cannot access records", async () => {
  const e = environment();
  const r = await worker.fetch(req("/api/posts", null), e, ctx);
  assert.equal(r.status, 401);
  e.DB.close();
});
test("cross-origin mutations are rejected", async () => {
  const e = environment();
  const r = await worker.fetch(
    new Request("https://app.example.com/api/posts", {
      method: "POST",
      headers: {
        "oai-authenticated-user-id": "alice",
        Origin: "https://evil.example",
        "X-Lumen-Request": "1",
      },
      body: "{}",
    }),
    e,
    ctx,
  );
  assert.equal(r.status, 403);
  e.DB.close();
});
test("bootstrap exposes no tokens", async () => {
  const e = environment();
  await fixture(e);
  const res = await worker.fetch(req("/api/bootstrap"), e, ctx);
  const text = await res.text();
  assert.equal(res.status, 200);
  assert.ok(!text.includes("TEST_TOKEN"));
  assert.ok(!text.includes('"token"'));
  e.DB.close();
});
test("tenant records stay isolated", async () => {
  const e = environment();
  await fixture(e);
  await addPost(e);
  const r = await worker.fetch(req("/api/posts", "bob"), e, ctx);
  assert.deepEqual((await r.json()).data, []);
  const media = await worker.fetch(
    req("/api/media?account=account-a", "bob"),
    e,
    ctx,
  );
  assert.equal(media.status, 404);
  e.DB.close();
});
test("duplicate request key creates one draft", async () => {
  const e = environment();
  await fixture(e);
  const id = await addPost(e);
  const r = await worker.fetch(
    req("/api/posts", "alice", "POST", postBody()),
    e,
    ctx,
  );
  assert.equal((await r.json()).id, id);
  assert.equal(
    (await e.DB.prepare("SELECT count(*) AS n FROM posts").first()).n,
    1,
  );
  e.DB.close();
});
test("schedule is blocked without a live scheduler", async () => {
  const e = environment();
  await fixture(e);
  const r = await worker.fetch(
    req(
      "/api/posts",
      "alice",
      "POST",
      postBody({ action: "scheduled", scheduled_at: Date.now() + 3600000 }),
    ),
    e,
    ctx,
  );
  assert.equal(r.status, 503);
  assert.equal(
    (await e.DB.prepare("SELECT count(*) AS n FROM posts").first()).n,
    0,
  );
  e.DB.close();
});
test("caption length, past schedules and invalid timezones rejected", () => {
  assert.throws(() =>
    mod.validatePost(postBody({ caption: "a".repeat(2201) })),
  );
  assert.throws(() =>
    mod.validatePost(
      postBody({ action: "scheduled", scheduled_at: Date.now() - 60000 }),
    ),
  );
  assert.throws(() =>
    mod.validatePost(postBody({ timezone: "Invalid/Timezone" })),
  );
});
test("draft can be edited then cancelled", async () => {
  const e = environment();
  await fixture(e);
  const id = await addPost(e);
  const edit = await worker.fetch(
    req(
      "/api/posts/" + id,
      "alice",
      "PATCH",
      postBody({ caption: "Revisado" }),
    ),
    e,
    ctx,
  );
  assert.equal(edit.status, 200);
  assert.equal(
    (
      await e.DB.prepare("SELECT caption FROM posts WHERE id=?")
        .bind(id)
        .first()
    ).caption,
    "Revisado",
  );
  assert.equal(
    (await worker.fetch(req("/api/posts/" + id, "alice", "DELETE"), e, ctx))
      .status,
    200,
  );
  assert.equal(
    (await e.DB.prepare("SELECT status FROM posts WHERE id=?").bind(id).first())
      .status,
    "cancelled",
  );
  e.DB.close();
});
test("disconnect removes the token and cancels pending schedules, preserving history", async () => {
  const e = environment();
  await fixture(e);
  const id = await addPost(e);
  const res = await worker.fetch(
    req("/api/accounts/account-a", "alice", "DELETE"),
    e,
    ctx,
  );
  assert.equal(res.status, 200);
  const a = await e.DB.prepare("SELECT * FROM accounts WHERE id=?")
    .bind("account-a")
    .first();
  assert.equal(a.token, "");
  assert.equal(a.active, 0);
  assert.equal(
    (await e.DB.prepare("SELECT status FROM posts WHERE id=?").bind(id).first())
      .status,
    "cancelled",
  );
  e.DB.close();
});
test("job endpoint requires its own service secret", async () => {
  const e = environment();
  assert.equal(
    (await worker.fetch(req("/api/jobs/tick", "alice", "POST"), e, ctx)).status,
    401,
  );
  e.DB.close();
});
test("scheduler creates one container, then publishes once under overlapping ticks", async () => {
  const e = environment();
  await fixture(e);
  const id = await addPost(e);
  await e.DB.prepare(
    "UPDATE posts SET status='scheduled',scheduled_at=? WHERE id=?",
  )
    .bind(Date.now() - 60000, id)
    .run();
  const old = globalThis.fetch;
  let created = 0,
    published = 0;
  globalThis.fetch = async (url, init) => {
    const p = new URL(url).pathname;
    if (p.endsWith("/content_publishing_limit"))
      return Response.json({
        data: [{ quota_usage: 0, config: { quota_total: 100 } }],
      });
    if (p.endsWith("/media")) {
      created++;
      return Response.json({ id: "container-1" });
    }
    if (p.endsWith("/media_publish")) {
      published++;
      return Response.json({ id: "media-1" });
    }
    return Response.json({ status_code: "FINISHED" });
  };
  try {
    await Promise.all([mod.tick(e), mod.tick(e)]);
    assert.equal(created, 1);
    await e.DB.prepare("UPDATE posts SET next_attempt=0 WHERE id=?")
      .bind(id)
      .run();
    await Promise.all([mod.tick(e), mod.tick(e)]);
    assert.equal(published, 1);
    assert.equal(
      (
        await e.DB.prepare("SELECT status FROM posts WHERE id=?")
          .bind(id)
          .first()
      ).status,
      "published",
    );
  } finally {
    globalThis.fetch = old;
    e.DB.close();
  }
});
test("ambiguous publish response stops retries and records review status", async () => {
  const e = environment();
  await fixture(e);
  const id = await addPost(e);
  await e.DB.prepare(
    "UPDATE posts SET status='processing',scheduled_at=?,container_id='container-x' WHERE id=?",
  )
    .bind(Date.now() - 60000, id)
    .run();
  const old = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = async (url) => {
    if (new URL(url).pathname.endsWith("/media_publish")) {
      calls++;
      throw Error("network interrupted");
    }
    return Response.json({ status_code: "FINISHED" });
  };
  try {
    await mod.tick(e);
    await mod.tick(e);
    assert.equal(calls, 1);
    assert.equal(
      (
        await e.DB.prepare("SELECT status FROM posts WHERE id=?")
          .bind(id)
          .first()
      ).status,
      "needs_review",
    );
  } finally {
    globalThis.fetch = old;
    e.DB.close();
  }
});
test("worker restart never retries a stale in-flight publish", async () => {
  const e = environment();
  await fixture(e);
  const id = await addPost(e);
  await e.DB.prepare(
    "UPDATE posts SET status='publishing',scheduled_at=?,lease_until=0 WHERE id=?",
  )
    .bind(Date.now() - 60000, id)
    .run();
  await mod.tick(e);
  assert.equal(
    (await e.DB.prepare("SELECT status FROM posts WHERE id=?").bind(id).first())
      .status,
    "needs_review",
  );
  e.DB.close();
});
test("interrupted first comment is never posted twice", async () => {
  const e = environment();
  await fixture(e);
  const id = await addPost(e, { first_comment: "Olá" });
  await e.DB.prepare(
    "UPDATE posts SET status='published',media_id='media-1' WHERE id=?",
  )
    .bind(id)
    .run();
  const old = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = async (url) => {
    if (new URL(url).pathname.endsWith("/comments")) calls++;
    throw Error("timeout");
  };
  try {
    await mod.tick(e);
    await mod.tick(e);
    assert.equal(calls, 1);
    assert.equal(
      (
        await e.DB.prepare("SELECT comment_status FROM posts WHERE id=?")
          .bind(id)
          .first()
      ).comment_status,
      "needs_review",
    );
  } finally {
    globalThis.fetch = old;
    e.DB.close();
  }
});
test("OAuth states are single-use and bound to visitor nonce and owner", async () => {
  const e = environment();
  e.INSTAGRAM_APP_ID = "123";
  e.INSTAGRAM_APP_SECRET = "test-only";
  const auth = await worker.fetch(
    req("/api/auth/instagram", "alice", "POST"),
    e,
    ctx,
  );
  assert.equal(auth.status, 200);
  const state = new URL((await auth.json()).url).searchParams.get("state");
  const cookie = auth.headers.get("Set-Cookie").split(";")[0];
  const wrong = await worker.fetch(
    new Request(
      "https://app.example.com/auth/instagram/callback?state=" +
        state +
        "&error=access_denied",
      { headers: { "oai-authenticated-user-id": "bob", Cookie: cookie } },
    ),
    e,
    ctx,
  );
  assert.equal(wrong.status, 403);
  const callback = new Request(
    "https://app.example.com/auth/instagram/callback?state=" +
      state +
      "&error=access_denied",
    { headers: { "oai-authenticated-user-id": "alice", Cookie: cookie } },
  );
  assert.equal((await worker.fetch(callback.clone(), e, ctx)).status, 303);
  assert.equal((await worker.fetch(callback.clone(), e, ctx)).status, 403);
  e.DB.close();
});
test("OAuth accepts array-shaped official response and an unavailable optional biography", async () => {
  const e = environment();
  e.INSTAGRAM_APP_ID = "123";
  e.INSTAGRAM_APP_SECRET = "test-only";
  const auth = await worker.fetch(
    req("/api/auth/instagram", "alice", "POST"),
    e,
    ctx,
  );
  const state = new URL((await auth.json()).url).searchParams.get("state");
  const cookie = auth.headers.get("Set-Cookie").split(";")[0];
  const old = globalThis.fetch;
  globalThis.fetch = async (url) => {
    const u = new URL(url);
    if (u.hostname === "api.instagram.com")
      return Response.json({
        data: [{ access_token: "short", user_id: "ig-new" }],
      });
    if (u.pathname === "/access_token")
      return Response.json({ access_token: "long", expires_in: 5184000 });
    if (u.searchParams.get("fields") === "biography")
      return Response.json(
        { error: { message: "Unsupported optional field", code: 100 } },
        { status: 400 },
      );
    return Response.json({
      data: [
        {
          user_id: "ig-new",
          username: "real_authorized_profile",
          name: "Authorized name",
        },
      ],
    });
  };
  try {
    const cb = new Request(
      "https://app.example.com/auth/instagram/callback?state=" +
        state +
        "&code=test-code",
      { headers: { "oai-authenticated-user-id": "alice", Cookie: cookie } },
    );
    const result = await worker.fetch(cb, e, ctx);
    assert.equal(result.status, 303);
    const a = await e.DB.prepare("SELECT * FROM accounts WHERE owner=?")
      .bind("alice")
      .first();
    assert.equal(a.ig_id, "ig-new");
    assert.equal(await mod.decrypt(a.token, secret), "long");
    assert.equal(JSON.parse(a.profile).biography, null);
  } finally {
    globalThis.fetch = old;
    e.DB.close();
  }
});
test("public delivery rejects unsigned, expired and modified capability links", async () => {
  const e = environment();
  const base = "https://app.example.com/api/delivery/file-a";
  assert.equal((await worker.fetch(new Request(base), e, ctx)).status, 403);
  const expired = Math.floor(Date.now() / 1000) - 1;
  const signature = await mod.mediaSignature(
    "file-a",
    expired,
    e.MEDIA_SIGNING_SECRET,
  );
  assert.equal(
    (
      await worker.fetch(
        new Request(base + "?expires=" + expired + "&signature=" + signature),
        e,
        ctx,
      )
    ).status,
    403,
  );
  const expires = Math.floor(Date.now() / 1000) + 60;
  const sig = await mod.mediaSignature(
    "file-b",
    expires,
    e.MEDIA_SIGNING_SECRET,
  );
  assert.equal(
    (
      await worker.fetch(
        new Request(base + "?expires=" + expires + "&signature=" + sig),
        e,
        ctx,
      )
    ).status,
    403,
  );
  e.DB.close();
});
test("signed delivery streams the requested byte range without user identity", async () => {
  const e = environment();
  e.BUCKET = {
    async get(key) {
      assert.equal(key, "file-a");
      return {
        body: new Uint8Array([1, 2, 3]),
        size: 8,
        range: { offset: 2, length: 3 },
        httpMetadata: { contentType: "video/mp4" },
      };
    },
  };
  const expires = Math.floor(Date.now() / 1000) + 60;
  const sig = await mod.mediaSignature(
    "file-a",
    expires,
    e.MEDIA_SIGNING_SECRET,
  );
  const r = await worker.fetch(
    new Request(
      "https://app.example.com/api/delivery/file-a?expires=" +
        expires +
        "&signature=" +
        sig,
      { headers: { Range: "bytes=2-4" } },
    ),
    e,
    ctx,
  );
  assert.equal(r.status, 206);
  assert.equal(r.headers.get("Content-Range"), "bytes 2-4/8");
  assert.equal(r.headers.get("Content-Length"), "3");
  assert.equal((await r.arrayBuffer()).byteLength, 3);
  e.DB.close();
});
test("Unified login uses configured Facebook OAuth and accepts hex encryption key", async () => {
  const e = environment();
  e.INSTAGRAM_APP_ID = "1508662921162722";
  e.INSTAGRAM_APP_SECRET = "test";
  e.TOKEN_ENCRYPTION_KEY = randomBytes(32).toString("hex");
  const auth = await worker.fetch(
    req("/api/auth/instagram", "alice", "POST"),
    e,
    ctx,
  );
  const url = new URL((await auth.json()).url);
  assert.equal(url.hostname, "www.facebook.com");
  assert.equal(url.searchParams.get("config_id"), "1859306905222260");
  const old = globalThis.fetch;
  globalThis.fetch = async (input) => {
    const u = new URL(input);
    assert.equal(u.hostname, "graph.facebook.com");
    if (u.pathname.endsWith("/oauth/access_token"))
      return Response.json({ access_token: "system-token", expires_in: 0 });
    if (u.pathname.endsWith("/me/assigned_instagram_accounts"))
      return Response.json({
        data: [{ id: "ig-new", username: "test_profile" }],
      });
    assert.ok(!u.pathname.endsWith("/me/accounts"));
    return Response.json({ id: "ig-new", username: "test_profile" });
  };
  try {
    const cb = new Request(
      "https://app.example.com/auth/instagram/callback?state=" +
        url.searchParams.get("state") +
        "&code=test",
      {
        headers: {
          "oai-authenticated-user-id": "alice",
          Cookie: auth.headers.get("Set-Cookie").split(";")[0],
        },
      },
    );
    assert.equal((await worker.fetch(cb, e, ctx)).status, 303);
    const a = await e.DB.prepare("SELECT * FROM accounts WHERE owner=?")
      .bind("alice")
      .first();
    assert.equal(
      await mod.decrypt(a.token, e.TOKEN_ENCRYPTION_KEY),
      "system-token",
    );
    assert.ok(a.expires_at > Date.now() + 5184000000);
  } finally {
    globalThis.fetch = old;
    e.DB.close();
  }
});

test("diagnostics verifies database and reports missing services independently", async () => {
  const e = environment();
  delete e.BUCKET;
  const r = await worker.fetch(
    req("/api/diagnostics", "alice", "POST", {}),
    e,
    ctx,
  );
  assert.equal(r.status, 200);
  const d = await r.json();
  assert.equal(d.services.turso.ok, true);
  assert.equal(d.services.blob.ok, false);
  assert.equal(d.services.scheduler.ok, false);
  assert.equal(d.services.instagram.ok, false);
  assert.equal(
    (
      await e.DB.prepare(
        "SELECT count(*) AS n FROM runtime WHERE id LIKE 'diagnostic-%'",
      ).first()
    ).n,
    0,
  );
  e.DB.close();
});
