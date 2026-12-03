import { readFile, mkdir, writeFile, cp, rm } from "node:fs/promises";
await rm("dist", { recursive: true, force: true });
await mkdir("dist/server", { recursive: true });
await mkdir("dist/.openai", { recursive: true });
const html = await readFile("web/index.html", "utf8");
const css = await readFile("web/style.css", "utf8");
const js = await readFile("web/app.js", "utf8");
let worker = await readFile("worker/index.js", "utf8");
worker =
  "const HTML=" +
  JSON.stringify(html.replace("/*STYLE*/", css).replace("/*APP*/", js)) +
  ";\n" +
  worker;
await writeFile("dist/server/index.js", worker);
await cp(".openai/hosting.json", "dist/.openai/hosting.json");
await cp("drizzle", "dist/drizzle", { recursive: true });
await writeFile(
  "dist/server/wrangler.json",
  JSON.stringify({
    name: "lumen-instagram-studio",
    main: "index.js",
    compatibility_date: "2026-11-01",
    d1_databases: [
      {
        binding: "DB",
        database_name: "lumen",
        database_id: "00000000-0000-4000-8000-000000000000",
        migrations_dir: "../drizzle",
      },
    ],
    r2_buckets: [{ binding: "BUCKET", bucket_name: "lumen-media" }],
  }),
);
console.log("Built Lumen Worker, embedded frontend and database migrations.");
