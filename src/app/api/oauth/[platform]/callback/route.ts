import { auth } from "@/lib/auth";
import { env } from "@/lib/env";
import { ServiceError } from "@/lib/errors";
import { completeConnect } from "@/services/accounts.service";
import {
  oauthCallbackSchema,
  platformParamSchema,
} from "@/validators/accounts";

export const runtime = "nodejs";
type Context = { params: Promise<{ platform: string }> };

// Meta sends the browser back here after the consent screen. The result is
// shown on /akun through a query flag; tokens never reach the browser.
export async function GET(request: Request, context: Context) {
  const back = (params: Record<string, string>) => {
    const url = new URL("/akun", env.BETTER_AUTH_URL);
    for (const [key, value] of Object.entries(params))
      url.searchParams.set(key, value);
    return new Response(null, {
      status: 303,
      headers: { Location: url.toString(), "Cache-Control": "no-store" },
    });
  };
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) {
    const url = new URL("/masuk", env.BETTER_AUTH_URL);
    return new Response(null, {
      status: 303,
      headers: { Location: url.toString(), "Cache-Control": "no-store" },
    });
  }
  const platform = platformParamSchema.safeParse(
    (await context.params).platform,
  );
  const query = oauthCallbackSchema.safeParse(
    Object.fromEntries(new URL(request.url).searchParams),
  );
  if (!platform.success || !query.success)
    return back({ error: "INVALID_CALLBACK" });
  if (query.data.error || !query.data.code)
    return back({ error: "DENIED", platform: platform.data });
  try {
    await completeConnect(
      session.user.id,
      platform.data,
      query.data.code,
      query.data.state,
    );
    return back({ connected: platform.data });
  } catch (error) {
    return back({
      error: error instanceof ServiceError ? error.code : "CONNECT_FAILED",
      platform: platform.data,
    });
  }
}
