// Browser helper for the Sebar Cuan JSON API. Throws the API's own message.
export async function api(path, { method = "GET", body } = {}) {
  const response = await fetch(path, {
    method,
    headers:
      body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data =
    response.status === 204 ? null : await response.json().catch(() => null);
  if (!response.ok)
    throw new Error(
      data?.error?.details?.[0]?.message ??
        data?.error?.message ??
        "Terjadi kesalahan. Coba lagi.",
    );
  return data;
}

export const rupiah = (value) =>
  `Rp${Math.round(value).toLocaleString("id-ID")}`;
