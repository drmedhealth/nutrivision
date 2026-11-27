"use client";

import { motion } from "framer-motion";
import { Command as CommandIcon, Settings } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Disclaimer } from "@/components/ui/disclaimer";
import { Kbd } from "@/components/ui/misc";
import { useAIMode } from "@/features/settings/active-provider";
import { SettingsDrawer } from "@/features/settings/settings-drawer";
import { PROVIDERS } from "@/lib/ai/providers";
import { cn } from "@/lib/utils/cn";
import { useSettingsStore } from "@/stores/settings-store";
import { useUIStore } from "@/stores/ui-store";
import { CommandPalette, useGlobalShortcuts } from "./command-palette";
import { NAV_ITEMS, isActive } from "./nav-items";
import { ThemeToggle } from "./theme-toggle";

function Logo() {
  return (
    <Link
      href="/"
      className="flex items-center gap-2 rounded-xl font-semibold tracking-tight"
      aria-label="NutriVision home"
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- static SVG icon, no optimisation needed */}
      <img src="/icons/icon.svg" alt="" width={28} height={28} className="size-7" />
      <span className="hidden text-fg sm:inline">NutriVision</span>
    </Link>
  );
}

function ModeBadge() {
  const mode = useAIMode();
  const hydrated = useUIStore((s) => s.hydrated);
  const active = useSettingsStore((s) => s.activeProvider);
  const openSettings = useUIStore((s) => s.openSettings);
  if (!hydrated) return null;
  const text = mode === "demo" ? "Demo" : mode === "live" ? PROVIDERS[active].label : "Add key";
  return (
    <button
      type="button"
      onClick={openSettings}
      className={cn(
        "hidden h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-medium md:inline-flex",
        mode === "none"
          ? "border-accent-2 text-accent-2"
          : "border-border-strong text-fg-muted hover:text-fg",
      )}
      aria-label={`AI mode: ${text}. Open settings`}
    >
      <span
        aria-hidden="true"
        className={cn(
          "size-1.5 rounded-full",
          mode === "live" ? "bg-success" : mode === "demo" ? "bg-accent-2" : "bg-danger",
        )}
      />
      {text}
    </button>
  );
}

function DesktopNav({ pathname }: { pathname: string }) {
  return (
    <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
      {NAV_ITEMS.slice(1).map((item) => {
        const active = isActive(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "relative rounded-xl px-3 py-2 text-sm font-medium transition-colors",
              active ? "text-fg" : "text-fg-muted hover:text-fg",
            )}
          >
            {active ? (
              <motion.span
                layoutId="nav-pill"
                className="absolute inset-0 rounded-xl bg-surface-2"
                transition={{ type: "spring", stiffness: 500, damping: 40 }}
              />
            ) : null}
            <span className="relative">{item.desktop}</span>
          </Link>
        );
      })}
    </nav>
  );
}

function MobileNav({ pathname }: { pathname: string }) {
  return (
    <nav
      aria-label="Main"
      className="glass fixed inset-x-3 bottom-3 z-40 grid grid-cols-5 rounded-2xl px-1 py-1 pb-[max(0.25rem,env(safe-area-inset-bottom))] lg:hidden"
    >
      {NAV_ITEMS.slice(1).map((item) => {
        const active = isActive(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "relative flex flex-col items-center gap-0.5 rounded-xl py-2 text-[11px] font-medium transition-colors",
              active ? "text-fg" : "text-fg-muted",
            )}
          >
            {active ? (
              <motion.span
                layoutId="mobile-pill"
                className="absolute inset-0 rounded-xl bg-accent-soft"
                transition={{ type: "spring", stiffness: 500, damping: 40 }}
              />
            ) : null}
            <item.icon
              className={cn("relative size-5", active && "text-accent")}
              aria-hidden="true"
            />
            <span className="relative">{item.short}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const openSettings = useUIStore((s) => s.openSettings);
  const setPaletteOpen = useUIStore((s) => s.setPaletteOpen);
  useGlobalShortcuts();

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only z-[60] rounded-xl bg-accent px-4 py-2 text-accent-fg focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <header className="glass sticky top-0 z-40 border-x-0 border-t-0 !shadow-none">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
          <div className="flex items-center gap-6">
            <Logo />
            <DesktopNav pathname={pathname} />
          </div>
          <div className="flex items-center gap-2">
            <ModeBadge />
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="hidden h-9 items-center gap-2 rounded-xl border border-border-strong px-3 text-sm text-fg-muted hover:text-fg sm:inline-flex"
              aria-label="Open command palette"
            >
              <CommandIcon className="size-4" aria-hidden="true" />
              <span className="hidden md:inline">Search</span>
              <Kbd>⌘K</Kbd>
            </button>
            <ThemeToggle />
            <button
              type="button"
              onClick={openSettings}
              className="inline-flex size-9 items-center justify-center rounded-xl text-fg-muted hover:bg-surface-2 hover:text-fg"
              aria-label="Open settings"
            >
              <Settings className="size-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <main
        id="main"
        tabIndex={-1}
        className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-32 outline-none lg:pb-16"
      >
        {children}
      </main>

      <footer className="mb-24 border-t border-border lg:mb-0">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-6 sm:flex-row sm:items-center sm:justify-between">
          <Disclaimer compact />
          <p className="shrink-0 text-xs text-fg-subtle">
            Developed by <span className="font-semibold text-fg">Dr. Nilesh Panchal</span> · Open
            source · MIT ·{" "}
            <a
              className="underline underline-offset-2 hover:text-fg"
              href="https://github.com/"
              target="_blank"
              rel="noreferrer"
            >
              GitHub
            </a>
          </p>
        </div>
      </footer>

      <MobileNav pathname={pathname} />
      <SettingsDrawer />
      <CommandPalette />
    </div>
  );
}
