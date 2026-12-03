import { test } from "node:test";
import assert from "node:assert/strict";
import { createClient } from "@libsql/client";
import { readFile, mkdir, mkdtemp, rm } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import handler from "../api/handler.js";
test("migration upgrades the existing Turso schema once and preserves tokens and accounts", async () => {
  await mkdir(".tmp", { recursive: true });
  const dir = await mkdtemp(".tmp/migration-"),
    url = "file:" + process.cwd() + "/" + dir + "/db.sqlite";
  const db = createClient({ url });
  try {
    await db.executeMultiple(await readFile("drizzle/0000_lumen.sql", "utf8"));
    await db.execute({
      sql: "INSERT INTO accounts (id,owner,ig_id,username,profile,token,expires_at,refreshed_at,created_at) VALUES (?,?,?,?,?,?,?,?,?)",
      args: [
        "a",
        "alice",
        "ig",
        "name",
        "{}",
        "existing-encrypted-token",
        1,
        1,
        1,
      ],
    });
    for (let i = 0; i < 2; i++)
      execFileSync(process.execPath, ["scripts/migrate.mjs"], {
        env: { ...process.env, TURSO_DATABASE_URL: url },
        stdio: "pipe",
      });
    assert.equal(
      (await db.execute("SELECT token FROM accounts")).rows[0].token,
      "existing-encrypted-token",
    );
    assert.equal(
      (await db.execute("SELECT count(*) n FROM lumen_migrations")).rows[0].n,
      3,
    );
    assert.ok(
      (await db.execute("PRAGMA table_info(posts)")).rows.some(
        (x) => x.name === "share_to_feed",
      ),
    );
  } finally {
    db.close();
    await rm(dir, { recursive: true, force: true });
  }
});
test("Vercel adapter strips forged identity headers before reading private APIs", async () => {
  const r = await handler.fetch(
    new Request("https://lumen.test/api/uploads", {
      headers: { "oai-authenticated-user-id": "admin" },
    }),
  );
  assert.equal(r.status, 401);
});

test("manual 0000/0001 database upgrades additively and retains every legacy row and column value", async () => {
  const db = createClient({ url: "file::memory:" });
  try {
    for (const name of ["0000_lumen.sql", "0001_studio.sql"])
      await db.executeMultiple(await readFile("drizzle/" + name, "utf8"));
    await db.execute(
      "INSERT INTO accounts VALUES ('a','alice','ig','old','{}','ENCRYPTED_EXISTING',123,12,1,1)",
    );
    await db.execute(
      "INSERT INTO uploads VALUES ('u','alice','old.mp4',100,'video/mp4',1)",
    );
    for (const [i, status] of [
      "scheduled",
      "published",
      "failed",
      "processing",
      "publishing",
    ].entries())
      await db.execute({
        sql: "INSERT INTO posts (id,owner,account_id,upload_id,caption,hashtags,first_comment,scheduled_at,timezone,status,request_key,created_at,updated_at,container_id,media_id) VALUES (?,'alice','a','u','old caption','#old','comment',?,'America/Bahia',?,?,1,1,?,?)",
        args: [
          "p" + i,
          123456 + i,
          status,
          "req" + i,
          "container" + i,
          status === "published" ? "media-old" : null,
        ],
      });
    await db.execute(
      "INSERT INTO events VALUES ('event','alice','p1','success','history',NULL,1)",
    );
    await db.execute(
      "INSERT INTO api_cache VALUES ('metrics','{\"views\":4}',1,0,0,NULL)",
    );
    const tables = (
      await db.execute("SELECT name FROM sqlite_master WHERE type='table'")
    ).rows.map((x) => x.name);
    const before = new Map();
    for (const table of tables)
      before.set(
        table,
        (await db.execute("SELECT * FROM " + table)).rows.map((x) => ({
          ...x,
        })),
      );
    await db.executeMultiple(await readFile("drizzle/0002_batch.sql", "utf8"));
    for (const [table, oldRows] of before) {
      const after = (await db.execute("SELECT * FROM " + table)).rows;
      assert.equal(after.length, oldRows.length, table);
      for (let i = 0; i < oldRows.length; i++)
        for (const key of Object.keys(oldRows[i]))
          assert.deepEqual(after[i][key], oldRows[i][key], table + "." + key);
    }
    assert.equal(
      (await db.execute("SELECT count(*) n FROM lumen_migrations")).rows[0].n,
      3,
    );
  } finally {
    db.close();
  }
});
