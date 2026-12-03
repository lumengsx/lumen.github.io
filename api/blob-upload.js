import { handleUpload } from "@vercel/blob/client";
import { head } from "@vercel/blob";
export async function completeUpload(db, id, owner, inspect = head) {
  const s = (
    await db.execute({
      sql: "SELECT * FROM upload_sessions WHERE id=?",
      args: [id],
    })
  ).rows[0];
  if (!s || (owner && s.owner !== owner)) throw Error("Envio não encontrado.");
  if (s.completed_at) return { id: s.id };
  if (s.expires_at < Date.now())
    throw Error("Envio expirado. Selecione o arquivo novamente.");
  const blob = await inspect("lumen/" + id);
  if (
    blob.pathname !== "lumen/" + id ||
    blob.size !== s.size ||
    blob.contentType !== s.mime
  )
    throw Error("O arquivo armazenado não corresponde ao envio autorizado.");
  await db.batch(
    [
      {
        sql: "INSERT INTO uploads (id,owner,name,size,mime,created_at) VALUES (?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING",
        args: [id, s.owner, s.name, s.size, s.mime, Date.now()],
      },
      {
        sql: "UPDATE upload_sessions SET completed_at=? WHERE id=?",
        args: [Date.now(), id],
      },
    ],
    "write",
  );
  return { id };
}
export async function blobRoute(req, db, owner) {
  try {
    if (!db)
      return Response.json({ error: "Banco indisponível." }, { status: 503 });
    const body = await req.json(),
      u = new URL(req.url);
    if (u.pathname === "/api/uploads/complete") {
      if (
        !owner ||
        req.headers.get("origin") !== u.origin ||
        req.headers.get("x-lumen-request") !== "1"
      )
        return Response.json({ error: "Não autorizado." }, { status: 403 });
      return Response.json(await completeUpload(db, body.id, owner));
    }
    const result = await handleUpload({
      request: req,
      body,
      onBeforeGenerateToken: async (pathname) => {
        if (
          !owner ||
          req.headers.get("origin") !== u.origin ||
          req.headers.get("x-lumen-request") !== "1"
        )
          throw Error("Não autorizado.");
        const id = pathname.replace(/^lumen\//, "");
        const s = (
          await db.execute({
            sql: "SELECT * FROM upload_sessions WHERE id=? AND owner=? AND expires_at>? AND completed_at IS NULL",
            args: [id, owner, Date.now()],
          })
        ).rows[0];
        if (!s || pathname !== "lumen/" + s.id)
          throw Error("Envio não autorizado.");
        return {
          allowedContentTypes: [s.mime],
          maximumSizeInBytes: s.size,
          validUntil: s.expires_at,
          addRandomSuffix: false,
          allowOverwrite: false,
          tokenPayload: JSON.stringify({ id: s.id }),
        };
      },
      onUploadCompleted: async ({ blob, tokenPayload }) => {
        const { id } = JSON.parse(tokenPayload);
        if (blob.pathname !== "lumen/" + id) throw Error("Arquivo inválido.");
        await completeUpload(db, id);
      },
    });
    return Response.json(result);
  } catch {
    return Response.json(
      {
        error:
          "Não foi possível autorizar ou confirmar o vídeo. Tente novamente.",
      },
      { status: 400 },
    );
  }
}
