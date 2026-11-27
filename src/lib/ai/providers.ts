import type { ProviderConfig, ProviderId } from "./types";

export interface ProviderMeta {
  id: ProviderId;
  label: string;
  defaultModel: string;
  /** Suggestions shown in the model input's datalist. Users can type any model id. */
  modelSuggestions: readonly string[];
  requiresKey: boolean;
  defaultBaseUrl: string;
  baseUrlEditable: boolean;
  keyUrl: string;
  keyPlaceholder: string;
  vision: string;
}

export const PROVIDERS: Record<ProviderId, ProviderMeta> = {
  anthropic: {
    id: "anthropic",
    label: "Anthropic",
    defaultModel: "claude-opus-5-5",
    modelSuggestions: ["claude-opus-5-5", "claude-opus-5", "claude-sonnet-5"],
    requiresKey: true,
    defaultBaseUrl: "https://api.anthropic.com",
    baseUrlEditable: false,
    keyUrl: "https://platform.claude.com/settings/keys",
    keyPlaceholder: "sk-ant-…",
    vision: "All current Claude models",
  },
  openai: {
    id: "openai",
    label: "OpenAI",
    // gpt-5.1 is deprecated (API shutdown 2027-04-01) and gpt-4o was retired in 2026.
    defaultModel: "gpt-5.5",
    modelSuggestions: ["gpt-5.5", "gpt-5.4-mini", "gpt-5.1"],
    requiresKey: true,
    defaultBaseUrl: "https://api.openai.com/v1",
    baseUrlEditable: false,
    keyUrl: "https://platform.openai.com/api-keys",
    keyPlaceholder: "sk-…",
    vision: "GPT-5 family models",
  },
  gemini: {
    id: "gemini",
    label: "Google Gemini",
    // gemini-2.5-flash shuts down on the Gemini API on 2026-12-01.
    defaultModel: "gemini-3.8-flash",
    modelSuggestions: ["gemini-3.8-flash", "gemini-3.6-flash", "gemini-3.5-flash-lite"],
    requiresKey: true,
    defaultBaseUrl: "https://generativelanguage.googleapis.com/v1beta",
    baseUrlEditable: false,
    keyUrl: "https://aistudio.google.com/apikey",
    keyPlaceholder: "AIza…",
    vision: "All current Gemini Flash models",
  },
  openrouter: {
    id: "openrouter",
    label: "OpenRouter",
    defaultModel: "anthropic/claude-opus-5.5",
    modelSuggestions: ["anthropic/claude-opus-5.5", "openai/gpt-5.5", "google/gemini-3.8-flash"],
    requiresKey: true,
    defaultBaseUrl: "https://openrouter.ai/api/v1",
    baseUrlEditable: false,
    keyUrl: "https://openrouter.ai/keys",
    keyPlaceholder: "sk-or-…",
    vision: "Depends on the routed model",
  },
  ollama: {
    id: "ollama",
    label: "Ollama (local)",
    defaultModel: "llama3.2-vision",
    modelSuggestions: ["llama3.2-vision", "qwen2.5vl", "gemma3", "llava"],
    requiresKey: false,
    defaultBaseUrl: "http://localhost:11434",
    baseUrlEditable: true,
    keyUrl: "https://ollama.com/download",
    keyPlaceholder: "",
    vision: "Vision models only (llama3.2-vision, qwen2.5vl, gemma3…)",
  },
};

export function defaultConfig(id: ProviderId): ProviderConfig {
  const meta = PROVIDERS[id];
  return { id, model: meta.defaultModel, baseUrl: meta.defaultBaseUrl };
}

/** Strip trailing slashes so we can safely append paths. */
export function normalizeBaseUrl(url: string): string {
  return url.trim().replace(/\/+$/, "");
}
