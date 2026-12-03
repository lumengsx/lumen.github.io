import { blobRoute } from "./blob-upload.js";
import { createClient } from "@libsql/client/web";
import { put, del, head } from "@vercel/blob";
import { createHmac, timingSafeEqual } from "node:crypto";
import worker from "../worker/index.js";
const E = process.env;
const db =
  E.TURSO_DATABASE_URL && E.TURSO_AUTH_TOKEN
    ? createClient({ url: E.TURSO_DATABASE_URL, authToken: E.TURSO_AUTH_TOKEN })
    : null;
const DB = db
  ? {
      prepare(sql) {
        return {
          bind(...args) {
            const statement = { sql, args };
            return {
              statement,
              async run() {
                const r = await db.execute(statement);
                return { meta: { changes: r.rowsAffected } };
              },
              async first() {
                return (await db.execute(statement)).rows[0] || null;
              },
              async all() {
                return { results: (await db.execute(statement)).rows };
              },
            };
          },
        };
      },
      batch(items) {
        return db.batch(
          items.map((i) => i.statement),
          "write",
        );
      },
    }
  : undefined;
const locate = async (key) => {
  try {
    return await head("lumen/" + key);
  } catch (err) {
    if (err?.name === "BlobNotFoundError") return null;
    throw err;
  }
};
const BUCKET =
  E.BLOB_READ_WRITE_TOKEN && E.ALLOW_PUBLIC_MEDIA === "true"
    ? {
        async put(key, body, opts) {
          await put("lumen/" + key, body, {
            access: "public",
            addRandomSuffix: false,
            contentType: opts.httpMetadata.contentType,
          });
        },
        async delete(key) {
          const b = await locate(key);
          if (b) await del(b.url);
        },
        async get(key, { range } = {}) {
          const b = await locate(key);
          if (!b) return null;
          const headers = {};
          if (range?.get("Range")) headers.Range = range.get("Range");
          const r = await fetch(b.url, {
            headers,
            cache: "no-store",
            signal: AbortSignal.timeout(15000),
          });
          if (r.status === 404) return null;
          if (!r.ok)
            throw Error("Leitura do Vercel Blob respondeu HTTP " + r.status);
          const m = r.headers
            .get("content-range")
            ?.match(/bytes (\d+)-(\d+)\/(\d+)/);
          return {
            body: r.body,
            size: b.size,
            httpMetadata: { contentType: r.headers.get("content-type") },
            range: m ? { offset: +m[1], length: +m[2] - +m[1] + 1 } : undefined,
          };
        },
      }
    : undefined;
const sign = (s) =>
  createHmac("sha256", E.SESSION_SECRET).update(s).digest("hex");
const equal = (a, b) => {
  const x = Buffer.from(a || ""),
    y = Buffer.from(b || "");
  return x.length === y.length && timingSafeEqual(x, y);
};
const login = () =>
  new Response(
    '<!doctype html><html lang="pt-BR"><meta name="viewport" content="width=device-width"><title>Lumen | Entrar</title><body style="font:18px system-ui;background:#222b25;color:white;padding:40px"><h1>Lumen</h1><form method="post" action="/auth/login"><label>Senha de acesso <input type="password" name="password" required></label> <button>Entrar</button></form></body></html>',
    {
      headers: {
        "content-type": "text/html; charset=utf-8",
        "cache-control": "no-store",
      },
    },
  );
export default {
  async fetch(req) {
    const u = new URL(req.url);
    const h = new Headers(req.headers);
    for (const k of [
      "oai-authenticated-user-id",
      "oai-authenticated-user-email",
      "oai-authenticated-user-full-name",
    ])
      h.delete(k);
    if (u.pathname === "/auth/login") {
      if (!E.SESSION_SECRET || !E.ADMIN_PASSWORD)
        return new Response(
          "Configure SESSION_SECRET e ADMIN_PASSWORD na Vercel.",
          { status: 503 },
        );
      if (req.method === "GET") return login();
      if (req.method !== "POST" || h.get("origin") !== u.origin)
        return new Response("Origem inválida", { status: 403 });
      const f = await req.formData();
      if (!equal(String(f.get("password")), E.ADMIN_PASSWORD))
        return new Response("Senha incorreta", { status: 401 });
      const exp = String(Date.now() + 86400000);
      return new Response(null, {
        status: 303,
        headers: {
          location: "/",
          "set-cookie": `lumen_session=${exp}.${sign(exp)}; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=86400`,
        },
      });
    }
    const [exp, sig] = (
      h.get("cookie")?.match(/(?:^|;\s*)lumen_session=([^;]+)/)?.[1] || ""
    ).split(".");
    if (E.SESSION_SECRET && Number(exp) > Date.now() && equal(sig, sign(exp))) {
      h.set("oai-authenticated-user-id", "admin");
      h.set("oai-authenticated-user-full-name", "Administrador");
    }
    if (
      ["/api/uploads/token", "/api/uploads/complete"].includes(u.pathname) &&
      req.method === "POST"
    )
      return blobRoute(
        new Request(req, { headers: h }),
        db,
        h.get("oai-authenticated-user-id"),
      );
    if (u.pathname.startsWith("/media/"))
      u.pathname = u.pathname.replace("/media/", "/api/delivery/");
    if (u.pathname === "/api/jobs/tick" && req.method === "GET")
      req = new Request(u, { method: "POST", headers: h });
    else
      req = new Request(u, {
        method: req.method,
        headers: h,
        ...(!["GET", "HEAD"].includes(req.method)
          ? { body: req.body, duplex: "half" }
          : {}),
      });
    if (u.pathname === "/api/bootstrap" && !h.has("oai-authenticated-user-id"))
      return Response.json(
        { error: "Entre em /auth/login para continuar." },
        { status: 401 },
      );
    const pending = [];
    const response = await worker.fetch(
      req,
      {
        ...E,
        DB,
        BUCKET,
        PUBLIC_MEDIA_BASE_URL: E.PUBLIC_MEDIA_BASE_URL || u.origin,
      },
      {
        waitUntil(p) {
          pending.push(p);
        },
      },
    );
    await Promise.allSettled(pending);
    return response;
  },
};
