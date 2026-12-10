import { readJson, withApiSession } from "@/lib/api";
import { createRule, listRules } from "@/services/engagement.service";
import { createRuleSchema } from "@/validators/engagement";

export const runtime = "nodejs";

export function GET(request: Request) {
  return withApiSession(request, async (session) =>
    Response.json({ data: await listRules(session.user.id) }),
  );
}

export function POST(request: Request) {
  return withApiSession(request, async (session) => {
    const input = createRuleSchema.parse(await readJson(request));
    return Response.json(
      { data: await createRule(session.user.id, input) },
      { status: 201 },
    );
  });
}
