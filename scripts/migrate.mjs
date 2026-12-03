const { createClient } = await import(
  process.env.TURSO_DATABASE_URL?.startsWith("file:")
    ? "@libsql/client"
    : "@libsql/client/web"
);
import { readFile, readdir } from "node:fs/promises";
const db = createClient({
  url: process.env.TURSO_DATABASE_URL,
  authToken: process.env.TURSO_AUTH_TOKEN,
});
await db.execute(
  "CREATE TABLE IF NOT EXISTS lumen_migrations (name TEXT PRIMARY KEY, applied_at INTEGER NOT NULL)",
);
for (const name of (await readdir("drizzle"))
  .filter((x) => x.endsWith(".sql"))
  .sort()) {
  if (
    (
      await db.execute({
        sql: "SELECT name FROM lumen_migrations WHERE name=?",
        args: [name],
      })
    ).rows.length
  )
    continue;
  if (
    name === "0000_lumen.sql" &&
    (await db.execute("SELECT name FROM sqlite_master WHERE name='accounts'"))
      .rows.length
  ) {
    await db.execute({
      sql: "INSERT OR IGNORE INTO lumen_migrations VALUES (?,?)",
      args: [name, Date.now()],
    });
    continue;
  }
  if (
    name === "0001_studio.sql" &&
    (await db.execute("PRAGMA table_info(posts)")).rows.some(
      (c) => c.name === "share_to_feed",
    )
  ) {
    const tables = (
      await db.execute("SELECT name FROM sqlite_master WHERE type='table'")
    ).rows;
    if (
      !["api_cache", "resource_access", "upload_sessions", "api_rate"].every(
        (t) => tables.some((x) => x.name === t),
      )
    )
      throw Error(
        "Migração 0001 incompleta; confira as tabelas antes de continuar.",
      );
    await db.execute({
      sql: "INSERT INTO lumen_migrations VALUES (?,?)",
      args: [name, Date.now()],
    });
    continue;
  }
  const sql = await readFile("drizzle/" + name, "utf8");
  await db.batch(
    [
      ...sql
        .replace(/^--.*$/gm, "")
        .split(";")
        .map((x) => x.trim())
        .filter((x) => x && !/^(BEGIN TRANSACTION|COMMIT)$/i.test(x))
        .map((sql) => ({ sql, args: [] })),
      {
        sql: "INSERT OR IGNORE INTO lumen_migrations VALUES (?,?)",
        args: [name, Date.now()],
      },
    ],
    "write",
  );
  console.log("Applied", name);
}
db.close();
