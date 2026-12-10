import {
  readUploadToken,
  storageDriver,
  writeLocalStream,
} from "@/lib/storage";

export const runtime = "nodejs";

const fail = (status: number, code: string, message: string) =>
  Response.json(
    { error: { code, message } },
    { status, headers: { "Cache-Control": "no-store" } },
  );

// Local-driver stand-in for a presigned S3 PUT. The signed token names the
// object key, content type and size limit, so no session cookie is needed.
export async function PUT(request: Request) {
  if (storageDriver() !== "local")
    return fail(404, "NOT_FOUND", "Unggahan langsung tidak aktif.");
  const token = readUploadToken(
    new URL(request.url).searchParams.get("token") ?? "",
  );
  if (!token)
    return fail(
      403,
      "UPLOAD_EXPIRED",
      "Link unggah sudah kedaluwarsa. Mulai ulang unggahan.",
    );
  const type = request.headers
    .get("content-type")
    ?.split(";")[0]
    .trim()
    .toLowerCase();
  if (type !== token.type)
    return fail(
      415,
      "WRONG_TYPE",
      "Jenis file tidak sesuai dengan yang didaftarkan.",
    );
  if (Number(request.headers.get("content-length") ?? 0) > token.max)
    return fail(
      413,
      "FILE_TOO_LARGE",
      "Ukuran file melebihi yang didaftarkan.",
    );
  if (!request.body) return fail(400, "EMPTY_BODY", "File kosong.");
  try {
    const size = await writeLocalStream(token.key, request.body, token.max);
    return Response.json(
      { data: { size } },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    if (error instanceof Error && error.message === "FILE_TOO_LARGE")
      return fail(
        413,
        "FILE_TOO_LARGE",
        "Ukuran file melebihi yang didaftarkan.",
      );
    console.error(
      "Upload failed:",
      error instanceof Error ? error.name : "UnknownError",
    );
    return fail(500, "UPLOAD_FAILED", "Unggahan gagal. Coba lagi.");
  }
}
