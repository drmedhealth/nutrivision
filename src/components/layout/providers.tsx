"use client";

import { MotionConfig } from "framer-motion";
import { ThemeProvider, useTheme } from "next-themes";
import { useEffect } from "react";
import { Toaster, toast } from "sonner";
import { watchForUpdates } from "@/pwa/register";
import { THEME_COLORS } from "@/lib/site";
import { useProfileStore } from "@/stores/profile-store";
import { useSettingsStore } from "@/stores/settings-store";
import { useUIStore } from "@/stores/ui-store";

/** Rehydrate persisted stores on the client only (avoids SSR/CSR mismatches). */
function StoreHydration() {
  const setHydrated = useUIStore((s) => s.setHydrated);
  const refreshKeyStatus = useUIStore((s) => s.refreshKeyStatus);
  useEffect(() => {
    void Promise.all([
      useSettingsStore.persist.rehydrate(),
      useProfileStore.persist.rehydrate(),
    ]).finally(() => {
      refreshKeyStatus();
      setHydrated();
    });
  }, [setHydrated, refreshKeyStatus]);
  return null;
}

/** Keep the browser UI colour (PWA title bar, mobile address bar) in sync with the chosen theme. */
function ThemeColorSync() {
  const { resolvedTheme } = useTheme();
  useEffect(() => {
    if (!resolvedTheme) return;
    const color = resolvedTheme === "light" ? THEME_COLORS.light : THEME_COLORS.dark;
    document.querySelectorAll('meta[name="theme-color"]').forEach((m) => {
      m.setAttribute("content", color);
      m.removeAttribute("media");
    });
  }, [resolvedTheme]);
  return null;
}

function ThemedToaster() {
  const { resolvedTheme } = useTheme();
  return (
    <Toaster
      theme={resolvedTheme === "light" ? "light" : "dark"}
      position="top-center"
      richColors
      closeButton
      toastOptions={{ className: "!rounded-2xl" }}
    />
  );
}

/** Register the offline service worker in production builds. */
function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker
      .register("/sw.js")
      .then((reg) =>
        watchForUpdates(reg, navigator.serviceWorker, (apply) =>
          toast("Update available", {
            id: "sw-update",
            description: "A new version of NutriVision is ready.",
            duration: Infinity,
            action: { label: "Reload", onClick: apply },
          }),
        ),
      )
      .catch((err: unknown) => console.warn("Service worker registration failed", err));
  }, []);
  return null;
}

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <MotionConfig reducedMotion="user">
        <StoreHydration />
        <ThemeColorSync />
        <ServiceWorker />
        {children}
        <ThemedToaster />
      </MotionConfig>
    </ThemeProvider>
  );
}
