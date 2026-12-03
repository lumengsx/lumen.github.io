import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import worker from "../worker/index.js";
const html = await readFile("public/index.html", "utf8");
assert.equal(typeof worker.fetch, "function");
assert.match(html, /Diagnóstico real das integrações/);
assert.doesNotMatch(html, /Cloudflare|Banco de dados e vídeos/);
assert.match(html, /Vercel Blob/);
assert.match(html, /Turso/);
for (const script of html.matchAll(
  /<script(?![^>]*src=)[^>]*>([\s\S]*?)<\/script>/g,
))
  new Function(script[1]);
assert.match(html, /src="\/blob-client.js"/);
assert.ok((await readFile("public/blob-client.js", "utf8")).length > 1000);
console.log("Build Vercel e interface verificados.");
