"use client";

import { motion } from "framer-motion";
import { Command as CommandIcon, HeartHandshake, Menu, Settings, Star } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { ConfirmHost } from "@/components/ui/confirm-host";
import { Disclaimer } from "@/components/ui/disclaimer";
import { Kbd } from "@/components/ui/misc";
import { Sheet } from "@/components/ui/sheet";
import { OnboardingDialog } from "@/features/onboarding/onboarding-dialog";
import { useAIMode } from "@/features/settings/active-provider";
import { SettingsDrawer } from "@/features/settings/settings-drawer";
import { PROVIDERS } from "@/lib/ai/providers";
import { SITE } from "@/lib/site";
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
      {/* eslint-disable-next-line @next/next/no-img-element -- static SVG icon, no optimization needed */}
      <img src="/icons/icon.svg" alt="" width={28} height={28} className="size-7" />
      <span className="hidden text-fg sm:inline">NutriVision</span>
    </Link>
  );
}

/** Demo / live / no-key indicator. Shown on every screen size. */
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
        "inline-flex h-8 max-w-[9rem] items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium sm:px-3",
        mode === "none"
          ? "border-accent-2 text-accent-2"
          : "border-border-strong text-fg-muted hover:text-fg",
      )}
      aria-label={`AI mode: ${text}. Open settings`}
    >
      <span
        aria-hidden="true"
        className={cn(
          "size-1.5 shrink-0 rounded-full",
          mode === "live" ? "bg-success" : mode === "demo" ? "bg-accent-2" : "bg-danger",
        )}
      />
      <span className="truncate">{text}</span>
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
      className="glass fixed inset-x-3 bottom-3 z-40 grid grid-cols-5 rounded-2xl px-1 py-1 pb-[max(0.25rem,env(safe-area-inset-bottom))] lg:hidden print:hidden"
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

const SECONDARY_LINKS = [
  { href: "/privacy/", label: "Privacy" },
  { href: "/terms/", label: "Terms & accessibility" },
  { href: "/support/", label: "Support the project" },
] as const;

/** Full navigation for small screens (the bottom bar only fits the five main routes). */
function MobileMenu({ pathname }: { pathname: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex size-9 items-center justify-center rounded-xl text-fg-muted hover:bg-surface-2 hover:text-fg lg:hidden"
        aria-label="Open menu"
        aria-haspopup="dialog"
      >
        <Menu className="size-5" aria-hidden="true" />
      </button>
      <Sheet open={open} onOpenChange={setOpen} title="Menu">
        <nav aria-label="Menu" className="space-y-6">
          <ul className="space-y-1">
            {[...NAV_ITEMS, ...SECONDARY_LINKS].map((item) => {
              const active = isActive(pathname, item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={() => setOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex h-11 items-center rounded-xl px-3 text-sm font-medium",
                      active
                        ? "bg-accent-soft text-fg"
                        : "text-fg-muted hover:bg-surface-2 hover:text-fg",
                    )}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
          <div className="flex items-center justify-between gap-4">
            <span className="text-sm font-medium text-fg">Theme</span>
            <ThemeToggle size="md" />
          </div>
          <a
            href={SITE.repo}
            target="_blank"
            rel="noreferrer"
            className="flex h-11 items-center justify-center gap-2 rounded-xl border border-border-strong text-sm font-medium text-fg hover:bg-surface-2"
          >
            <Star className="size-4" aria-hidden="true" /> Star on GitHub
          </a>
        </nav>
      </Sheet>
    </>
  );
}

const footerLink = "underline-offset-2 hover:text-fg hover:underline";

function Footer() {
  return (
    <footer className="mb-24 border-t border-border lg:mb-0 print:hidden">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-6">
        <Disclaimer compact />
        <nav aria-label="Footer" className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-fg-muted">
          <a className={footerLink} href={SITE.repo} target="_blank" rel="noreferrer">
            GitHub
          </a>
          <a className={footerLink} href={SITE.repo} target="_blank" rel="noreferrer">
            ⭐ Star on GitHub
          </a>
          <a className={footerLink} href={SITE.newIssue} target="_blank" rel="noreferrer">
            Report an issue
          </a>
          <Link className={footerLink} href="/privacy/">
            Privacy
          </Link>
          <Link className={footerLink} href="/terms/">
            Terms
          </Link>
          <Link className={footerLink} href="/support/">
            Support
          </Link>
        </nav>
        <p className="text-xs text-fg-subtle">
          Developed by <span className="font-semibold text-fg">Dr. Nilesh Panchal</span> · Open
          source · MIT · Food data from{" "}
          <a
            className={footerLink}
            href="https://world.openfoodfacts.org"
            target="_blank"
            rel="noreferrer"
          >
            Open Food Facts
          </a>{" "}
          (ODbL)
        </p>
      </div>
    </footer>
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
      <header className="glass sticky top-0 z-40 border-x-0 border-t-0 !shadow-none print:hidden">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4">
          <div className="flex items-center gap-6">
            <Logo />
            <DesktopNav pathname={pathname} />
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2">
            <ModeBadge />
            <Link
              href="/support/"
              className="hidden h-9 items-center gap-1.5 rounded-xl px-2 text-sm text-fg-muted hover:text-fg xl:inline-flex"
            >
              <HeartHandshake className="size-4" aria-hidden="true" /> Support
            </Link>
            <a
              href={SITE.repo}
              target="_blank"
              rel="noreferrer"
              className="hidden h-9 items-center gap-1.5 rounded-xl border border-border-strong px-3 text-sm text-fg-muted hover:text-fg md:inline-flex"
              aria-label="Star NutriVision on GitHub"
            >
              <Star className="size-4" aria-hidden="true" />
              <span className="hidden xl:inline">Star</span>
            </a>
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
            <div className="hidden sm:block">
              <ThemeToggle />
            </div>
            <button
              type="button"
              onClick={openSettings}
              className="inline-flex size-9 items-center justify-center rounded-xl text-fg-muted hover:bg-surface-2 hover:text-fg"
              aria-label="Open settings"
            >
              <Settings className="size-5" aria-hidden="true" />
            </button>
            <MobileMenu pathname={pathname} />
          </div>
        </div>
      </header>

      <main
        id="main"
        tabIndex={-1}
        className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-32 outline-none lg:pb-16 print:p-0"
      >
        {children}
      </main>

      <Footer />

      <MobileNav pathname={pathname} />
      <SettingsDrawer />
      <CommandPalette />
      <OnboardingDialog />
      <ConfirmHost />
    </div>
  );
}
