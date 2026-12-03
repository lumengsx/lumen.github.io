import http from "node:http";
import { readFileSync, mkdirSync } from "node:fs";
import { Readable } from "node:stream";
import { database, bucket } from "./local-runtime.mjs";
mkdirSync(".local", { recursive: true });
const db = database(".local/dev.sqlite");
const tables = await db
  .prepare(
    "SELECT name FROM sqlite_master WHERE type='table' AND name='accounts'",
  )
  .first();
if (!tables) db.exec(readFileSync("drizzle/0000_lumen.sql", "utf8"));
db.exec(
  readFileSync("drizzle/0001_studio.sql", "utf8").replace(
    "ALTER TABLE posts ADD COLUMN share_to_feed INTEGER NOT NULL DEFAULT 1;",
    "",
  ),
);
try {
  db.exec(
    "ALTER TABLE posts ADD COLUMN share_to_feed INTEGER NOT NULL DEFAULT 1",
  );
} catch {}
if (
  !(await db
    .prepare(
      "SELECT name FROM pragma_table_info('posts') WHERE name='batch_id'",
    )
    .first())
)
  db.exec(readFileSync("drizzle/0002_batch.sql", "utf8"));
const env = { DB: db, BUCKET: bucket(".local/uploads") };
const port = Number(process.argv[process.argv.indexOf("--port") + 1]) || 4173;
http
  .createServer(async (req, res) => {
    try {
      const html = readFileSync("web/index.html", "utf8")
        .replace("/*STYLE*/", () => readFileSync("web/style.css", "utf8"))
        .replace(
          "/*APP*/",
          () =>
            readFileSync("web/app.js", "utf8") +
            "\n" +
            readFileSync("web/studio.js", "utf8"),
        );
      const worker = (await import("../worker/index.js")).default;
      const host = req.headers["x-forwarded-host"] || req.headers.host;
      const proto = req.headers["x-forwarded-proto"] || "http";
      const request = new Request(proto + "://" + host + req.url, {
        method: req.method,
        headers: req.headers,
        ...(!["GET", "HEAD"].includes(req.method)
          ? { body: Readable.toWeb(req), duplex: "half" }
          : {}),
      });
      const response =
        request.method === "GET" && new URL(request.url).pathname === "/"
          ? new Response(html, {
              headers: { "content-type": "text/html; charset=utf-8" },
            })
          : await worker.fetch(request, env, {
              waitUntil: (p) => p.catch(console.error),
            });
      res.writeHead(response.status, Object.fromEntries(response.headers));
      if (response.body) Readable.fromWeb(response.body).pipe(res);
      else res.end();
    } catch (e) {
      res.writeHead(500);
      res.end(String(e));
    }
  })
  .listen(port, "0.0.0.0", () => console.log("Lumen preview on port " + port));
