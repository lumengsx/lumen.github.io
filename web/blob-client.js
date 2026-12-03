import { upload } from "@vercel/blob/client";
window.lumenBlobUpload = (pathname, file, onUploadProgress) =>
  upload(pathname, file, {
    access: "public",
    handleUploadUrl: "/api/uploads/token",
    headers: { "X-Lumen-Request": "1" },
    multipart: true,
    contentType:
      file.type ||
      (/\.mov$/i.test(file.name) ? "video/quicktime" : "video/mp4"),
    onUploadProgress,
  });
