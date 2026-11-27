"use client";

import { toast } from "sonner";
import { createProvider, withResilience } from "@/lib/ai/client";
import { PROVIDERS } from "@/lib/ai/providers";
import type { AIProvider, ProviderId } from "@/lib/ai/types";
import { loadSecret } from "@/lib/crypto/keystore";
import { useSettingsStore } from "@/stores/settings-store";
import { useUIStore } from "@/stores/ui-store";

/** Build the active provider with the user's decrypted key and retry/backoff. */
export async function getActiveProvider(id?: ProviderId): Promise<AIProvider> {
  const { activeProvider, configs } = useSettingsStore.getState();
  const pid = id ?? activeProvider;
  const key = PROVIDERS[pid].requiresKey ? await loadSecret(pid) : null;
  return withResilience(createProvider(configs[pid], key), {
    onRetry: (attempt, err, delay) =>
      toast.message(`Retrying (${attempt})…`, {
        description: `${err.message} Next try in ${Math.ceil(delay / 1000)} s.`,
        id: "ai-retry",
      }),
  });
}

/**
 * "live" when the active provider is usable, "demo" when demo mode is on,
 * "none" when the user must add a key or enable demo mode.
 */
export function useAIMode(): "live" | "demo" | "none" {
  const demo = useSettingsStore((s) => s.demoMode);
  const active = useSettingsStore((s) => s.activeProvider);
  const hasKey = useUIStore((s) => s.keyStatus[active]);
  if (demo) return "demo";
  if (!PROVIDERS[active].requiresKey || hasKey) return "live";
  return "none";
}
