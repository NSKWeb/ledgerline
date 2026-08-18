import type { LLMConfig } from "./types";

export interface ServerLLMConfig {
  hasKey: boolean;
  config: Partial<LLMConfig>;
}

export function getServerLLMConfig(): ServerLLMConfig {
  const apiKey = process.env.NARA_ROUTER_API_KEY ?? process.env.USER_LLM_API_KEY ?? "";
  const baseUrl =
    process.env.NARA_ROUTER_BASE_URL ??
    process.env.USER_LLM_BASE_URL ??
    "";
  const model =
    process.env.NARA_ROUTER_MODEL ??
    process.env.USER_LLM_MODEL ??
    "";

  return {
    hasKey: Boolean(apiKey.trim()),
    config: {
      provider: apiKey ? "nara" : "",
      apiKey,
      baseUrl,
      model,
    },
  };
}

export function mergeServerConfig(client: LLMConfig): LLMConfig {
  const server = getServerLLMConfig();
  if (!server.hasKey) return client;
  return {
    provider: client.provider || "nara",
    apiKey: client.apiKey.trim() || server.config.apiKey || "",
    baseUrl: client.baseUrl.trim() || server.config.baseUrl || "",
    model: client.model.trim() || server.config.model || "",
  };
}
