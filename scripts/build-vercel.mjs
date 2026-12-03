import { build } from "esbuild";
import { readFile, mkdir, writeFile } from "node:fs/promises";
await mkdir("public", { recursive: true });
await build({
  entryPoints: ["web/blob-client.js"],
  bundle: true,
  format: "iife",
  outfile: "public/blob-client.js",
  minify: true,
});
const css = await readFile("web/style.css", "utf8"),
  js = await Promise.all([
    readFile("web/app.js", "utf8"),
    readFile("web/studio.js", "utf8"),
  ]).then((parts) => parts.join("\n"));
const html = (await readFile("web/index.html", "utf8"))
  .replace("/*STYLE*/", () => css)
  .replace("/*APP*/", () => js)
  .replace("</head>", '<script src="/blob-client.js" defer></script></head>');
await writeFile("public/index.html", html);
