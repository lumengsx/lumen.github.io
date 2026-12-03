import { test } from "node:test";
import assert from "node:assert/strict";
import { createClient } from "@libsql/client";
import { readFileSync } from "node:fs";
import { completeUpload, blobRoute } from "../api/blob-upload.js";
async function setup() {
  const db = createClient({ url: "file::memory:" });
  for (const name of ["0000_lumen.sql", "0001_studio.sql"])
    await db.executeMultiple(
      readFileSync(new URL("../drizzle/" + name, import.meta.url), "utf8"),
    );
  await db.execute({
    sql: "INSERT INTO upload_sessions (id,owner,name,mime,size,expires_at) VALUES (?,?,?,?,?,?)",
    args: ["file1", "alice", "video.mp4", "video/mp4", 100, Date.now() + 60000],
  });
  return db;
}
test("Blob completion validates remote metadata and persists exactly once", async () => {
  const db = await setup();
  let calls = 0;
  try {
    const inspect = async (pathname) => {
      calls++;
      assert.equal(pathname, "lumen/file1");
      return { pathname, size: 100, contentType: "video/mp4" };
    };
    await completeUpload(db, "file1", "alice", inspect);
    await completeUpload(db, "file1", "alice", inspect);
    assert.equal(calls, 1);
    assert.equal(
      (await db.execute("SELECT count(*) n FROM uploads")).rows[0].n,
      1,
    );
    assert.ok(
      (await db.execute("SELECT completed_at FROM upload_sessions")).rows[0]
        .completed_at,
    );
  } finally {
    db.close();
  }
});
test("Blob completion rejects a foreign owner and mismatched bytes", async () => {
  const db = await setup();
  try {
    await assert.rejects(
      completeUpload(db, "file1", "bob", async () => {
        throw Error("must not inspect");
      }),
    );
    await assert.rejects(
      completeUpload(db, "file1", "alice", async () => ({
        pathname: "lumen/file1",
        size: 99,
        contentType: "video/mp4",
      })),
    );
    assert.equal(
      (await db.execute("SELECT count(*) n FROM uploads")).rows[0].n,
      0,
    );
  } finally {
    db.close();
  }
});
test("Blob token generation requires a session and same-origin mutation headers", async () => {
  const db = await setup();
  try {
    const body = JSON.stringify({
      type: "blob.generate-client-token",
      payload: {
        pathname: "lumen/file1",
        multipart: true,
        clientPayload: null,
      },
    });
    for (const owner of [null, "bob"]) {
      const res = await blobRoute(
        new Request("https://lumen.test/api/uploads/token", {
          method: "POST",
          headers: { origin: "https://lumen.test", "x-lumen-request": "1" },
          body,
        }),
        db,
        owner,
      );
      assert.equal(res.status, 400);
    }
  } finally {
    db.close();
  }
});
test("unsigned Blob completion callback cannot insert an upload", async () => {
  const db = await setup();
  try {
    const res = await blobRoute(
      new Request("https://lumen.test/api/uploads/token", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          type: "blob.upload-completed",
          payload: {
            blob: { pathname: "lumen/file1" },
            tokenPayload: '{"id":"file1"}',
          },
        }),
      }),
      db,
      null,
    );
    assert.equal(res.status, 400);
    assert.equal(
      (await db.execute("SELECT count(*) n FROM uploads")).rows[0].n,
      0,
    );
  } finally {
    db.close();
  }
});

test("JPEG cover completion verifies Blob metadata and stores image MIME idempotently", async () => {
  const db = await setup();
  try {
    await db.execute({
      sql: "INSERT INTO upload_sessions (id,owner,name,mime,size,expires_at) VALUES (?,?,?,?,?,?)",
      args: [
        "cover",
        "alice",
        "capa.jpg",
        "image/jpeg",
        300,
        Date.now() + 60000,
      ],
    });
    const inspect = async () => ({
      pathname: "lumen/cover",
      size: 300,
      contentType: "image/jpeg",
    });
    await completeUpload(db, "cover", "alice", inspect);
    await completeUpload(db, "cover", "alice", inspect);
    const r = await db.execute("SELECT * FROM uploads WHERE id='cover'");
    assert.equal(r.rows.length, 1);
    assert.equal(r.rows[0].mime, "image/jpeg");
  } finally {
    db.close();
  }
});
