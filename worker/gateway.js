// Deploy this small public Worker in your Cloudflare account. It stores no videos.
// It verifies temporary links and streams videos from the private application.
const enc = new TextEncoder();
async function signature(key, expires, secret) {
  const k = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return Array.from(
    new Uint8Array(
      await crypto.subtle.sign("HMAC", k, enc.encode(key + "\n" + expires)),
    ),
  )
    .map((v) => v.toString(16).padStart(2, "0"))
    .join("");
}
export default {
  async fetch(request, env) {
    const u = new URL(request.url);
    if (u.pathname === "/health")
      return Response.json({ ok: true, service: "lumen-media-and-scheduler" });
    const key = u.pathname.match(/^\/media\/([a-f0-9-]{36})$/)?.[1],
      expires = u.searchParams.get("expires"),
      sig = u.searchParams.get("signature"),
      now = Math.floor(Date.now() / 1000);
    if (
      !["GET", "HEAD"].includes(request.method) ||
      !key ||
      !env.MEDIA_SIGNING_SECRET ||
      !expires ||
      Number(expires) < now ||
      Number(expires) > now + 90000 ||
      sig !== (await signature(key, expires, env.MEDIA_SIGNING_SECRET))
    )
      return new Response("Link inválido ou expirado.", { status: 403 });
    const headers = new Headers();
    if (request.headers.has("Range"))
      headers.set("Range", request.headers.get("Range"));
    headers.set("OAI-Sites-Authorization", "Bearer " + env.SITE_SERVICE_TOKEN);
    const upstream = await fetch(
      env.SITE_ORIGIN + "/api/delivery/" + key + u.search,
      {
        method: request.method,
        headers,
        redirect: "error",
        signal: AbortSignal.timeout(60000),
      },
    );
    const out = new Headers(upstream.headers);
    out.set("Cache-Control", "private, no-store");
    out.set("X-Content-Type-Options", "nosniff");
    out.delete("Set-Cookie");
    return new Response(upstream.body, {
      status: upstream.status,
      headers: out,
    });
  },
  async scheduled(controller, env, ctx) {
    ctx.waitUntil(
      (async () => {
        const response = await fetch(env.SITE_ORIGIN + "/api/jobs/tick", {
          method: "POST",
          headers: {
            Authorization: "Bearer " + env.CRON_SECRET,
            "OAI-Sites-Authorization": "Bearer " + env.SITE_SERVICE_TOKEN,
          },
          signal: AbortSignal.timeout(180000),
        });
        if (!response.ok)
          throw Error("Lumen scheduler returned HTTP " + response.status);
      })(),
    );
  },
};
