import { getServerLLMConfig } from "@/lib/serverConfig";

export const runtime = "nodejs";

export async function GET() {
  const server = getServerLLMConfig();
  return Response.json({
    hasServerKey: server.hasKey,
    provider: server.config.provider ?? null,
    model: server.config.model ?? null,
  });
}
