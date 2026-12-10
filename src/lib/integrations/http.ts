import "server-only";

// Errors from external APIs. `retryable` decides whether the publish worker
// tries again; `summary` is what lands in publish logs (never tokens).
export class IntegrationError extends Error {
  constructor(
    message: string,
    public info: {
      status?: number;
      code?: string | number;
      retryable?: boolean;
      summary?: Record<string, unknown>;
    } = {},
  ) {
    super(message);
  }
}

const SECRET_KEYS = /token|secret|password|signature|authorization/i;

// Copy a payload for logging with every secret-looking field removed.
export function redact(value: unknown, depth = 0): unknown {
  if (depth > 4) return "…";
  if (Array.isArray(value))
    return value.slice(0, 10).map((item) => redact(item, depth + 1));
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value))
      out[key] = SECRET_KEYS.test(key)
        ? "[disembunyikan]"
        : redact(item, depth + 1);
    return out;
  }
  if (typeof value === "string" && value.length > 300)
    return `${value.slice(0, 300)}…`;
  return value;
}

export async function requestJson<T = Record<string, unknown>>(
  url: string,
  init: RequestInit & { timeoutMs?: number } = {},
): Promise<T> {
  const { timeoutMs = 20_000, ...rest } = init;
  let response: Response;
  try {
    response = await fetch(url, {
      ...rest,
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (error) {
    throw new IntegrationError("Layanan eksternal tidak bisa dihubungi.", {
      retryable: true,
      code: error instanceof Error ? error.name : "NETWORK",
    });
  }
  const text = await response.text();
  let body: unknown = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = { raw: text.slice(0, 300) };
  }
  if (!response.ok) {
    const apiError = (
      body as { error?: { message?: string; code?: number | string } }
    )?.error;
    throw new IntegrationError(
      apiError?.message || `Permintaan gagal (${response.status}).`,
      {
        status: response.status,
        code: apiError?.code,
        retryable: response.status >= 500 || response.status === 429,
        summary: redact(body) as Record<string, unknown>,
      },
    );
  }
  return body as T;
}

export function form(
  values: Record<string, string | number | boolean | undefined | null>,
) {
  const body = new URLSearchParams();
  for (const [key, value] of Object.entries(values))
    if (value !== undefined && value !== null) body.set(key, String(value));
  return body;
}

export function withQuery(
  url: string,
  values: Record<string, string | number | undefined>,
) {
  const target = new URL(url);
  for (const [key, value] of Object.entries(values))
    if (value !== undefined) target.searchParams.set(key, String(value));
  return target.toString();
}
