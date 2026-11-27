"use client";

import {
  combineRecords,
  makeBackup,
  type Backup,
  type BackupData,
  type BackupSettings,
} from "@/lib/backup";
import { DB_NAME, closeDb } from "@/lib/db/core";
import {
  getChatHistory,
  getSavedPlan,
  readAllRecords,
  saveChatHistory,
  savePlan,
  writeAllRecords,
} from "@/lib/db/records";
import { PROVIDER_IDS } from "@/lib/ai/types";
import { clearAllSecrets } from "@/lib/crypto/keystore";
import { useBodyStore } from "@/stores/body-store";
import { useFavoritesStore } from "@/stores/favorites-store";
import { useLogStore } from "@/stores/log-store";
import { useProfileStore } from "@/stores/profile-store";
import { useSettingsStore } from "@/stores/settings-store";

/** Gather everything except API keys (those never leave the encrypted keystore). */
export async function collectBackup(): Promise<Backup> {
  const [records, plan, chat] = await Promise.all([
    readAllRecords(),
    getSavedPlan(),
    getChatHistory(),
  ]);
  const p = useProfileStore.getState();
  const s = useSettingsStore.getState();
  const settings: BackupSettings = {
    activeProvider: s.activeProvider,
    configs: Object.fromEntries(
      PROVIDER_IDS.map((id) => [
        id,
        { model: s.configs[id].model, baseUrl: s.configs[id].baseUrl },
      ]),
    ),
    demoMode: s.demoMode,
    quality: s.quality,
    units: s.units,
  };
  const data: BackupData = {
    ...records,
    plan,
    chat,
    profile: { profile: p.profile, completed: p.completed, waterGoalMl: p.waterGoalMl },
    settings,
  };
  return makeBackup(data);
}

/** Write a validated backup into IndexedDB and the stores, then refresh caches. */
export async function applyBackup(backup: Backup, mode: "merge" | "replace"): Promise<void> {
  const { data } = backup;
  const current = await readAllRecords();
  await writeAllRecords(combineRecords(current, data, mode));
  if (mode === "replace" || data.plan) await savePlan(data.plan);
  if (mode === "replace" || data.chat.length) await saveChatHistory(data.chat);

  if (data.profile) {
    const profile = useProfileStore.getState();
    if (data.profile.completed) profile.saveProfile(data.profile.profile);
    else useProfileStore.setState({ profile: data.profile.profile });
    profile.setWaterGoal(data.profile.waterGoalMl);
    profile.setOnboardingDone(true);
  }
  if (data.settings) {
    const s = useSettingsStore.getState();
    s.setActiveProvider(data.settings.activeProvider);
    for (const id of PROVIDER_IDS) {
      const cfg = data.settings.configs[id];
      if (cfg) s.updateConfig(id, cfg);
    }
    s.setDemoMode(data.settings.demoMode);
    s.setQuality(data.settings.quality);
    s.setUnits(data.settings.units);
  }

  useLogStore.getState().invalidate();
  useFavoritesStore.getState().invalidate();
  useBodyStore.getState().invalidate();
}

function deleteDatabase(name: string): Promise<void> {
  return new Promise((resolve) => {
    const req = indexedDB.deleteDatabase(name);
    req.onsuccess = () => resolve();
    req.onerror = () => resolve();
    req.onblocked = () => resolve();
  });
}

/**
 * Remove every trace of NutriVision from this browser: IndexedDB (records and
 * the keystore), localStorage, sessionStorage, Cache Storage and the service
 * worker. The caller reloads the page afterwards.
 */
export async function wipeEverything(): Promise<void> {
  await clearAllSecrets().catch(() => undefined);
  await closeDb();
  const names = new Set([DB_NAME, "nutrivision-keystore"]);
  if (typeof indexedDB.databases === "function") {
    for (const d of await indexedDB.databases().catch(() => [])) {
      if (d.name?.startsWith("nutrivision")) names.add(d.name);
    }
  }
  await Promise.all([...names].map(deleteDatabase));
  try {
    localStorage.clear();
    sessionStorage.clear();
  } catch {
    // storage disabled
  }
  if ("caches" in window) {
    const keys = await caches.keys().catch(() => []);
    await Promise.all(keys.map((k) => caches.delete(k)));
  }
  if ("serviceWorker" in navigator) {
    const regs = await navigator.serviceWorker.getRegistrations().catch(() => []);
    await Promise.all(regs.map((r) => r.unregister()));
  }
}
