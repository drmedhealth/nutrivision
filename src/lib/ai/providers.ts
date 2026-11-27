import type { ProviderConfig, ProviderId } from "./types";

export interface ModelOption {
  id: string;
  /** Short human hint shown next to the id, e.g. "best accuracy". */
  note: string;
}

export interface ProviderMeta {
  id: ProviderId;
  label: string;
  defaultModel: string;
  /** Models offered in the Settings dropdown. Users can still enter any id via "Custom model…". */
  modelOptions: readonly ModelOption[];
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
    modelOptions: [
      { id: "claude-opus-5-5", note: "best accuracy" },
      { id: "claude-sonnet-5-5", note: "faster, lower cost" },
      { id: "claude-haiku-5-5", note: "fastest, lowest cost" },
    ],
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
    modelOptions: [
      { id: "gpt-5.5", note: "best accuracy" },
      { id: "gpt-5.4-mini", note: "faster, lower cost" },
    ],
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
    modelOptions: [
      { id: "gemini-3.8-flash", note: "recommended" },
      { id: "gemini-3.6-flash", note: "previous version" },
      { id: "gemini-3.5-flash-lite", note: "lowest cost" },
    ],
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
    modelOptions: [
      { id: "anthropic/claude-opus-5.5", note: "best accuracy" },
      { id: "anthropic/claude-sonnet-5.5", note: "faster, lower cost" },
      { id: "openai/gpt-5.5", note: "OpenAI" },
      { id: "google/gemini-3.8-flash", note: "Google" },
    ],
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
    modelOptions: [
      { id: "llama3.2-vision", note: "recommended" },
      { id: "qwen2.5vl", note: "vision" },
      { id: "gemma3", note: "vision" },
      { id: "llava", note: "vision" },
    ],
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
