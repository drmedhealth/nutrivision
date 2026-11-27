"use client";

import { Command } from "cmdk";
import { Box, FlaskConical, Monitor, Moon, Search, Settings, Sun } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { Kbd } from "@/components/ui/misc";
import { useSettingsStore, type QualitySetting } from "@/stores/settings-store";
import { useUIStore } from "@/stores/ui-store";
import { NAV_ITEMS } from "./nav-items";

const itemClass =
  "flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-fg aria-disabled:opacity-50";

function isTypingTarget(el: EventTarget | null): boolean {
  if (!(el instanceof HTMLElement)) return false;
  return el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName);
}

/**
 * Global keyboard shortcuts:
 *  ⌘/Ctrl+K: command palette   ⌘/Ctrl+,: settings   g then h/a/l/p/c/u: navigate
 */
export function useGlobalShortcuts() {
  const router = useRouter();
  const setPaletteOpen = useUIStore((s) => s.setPaletteOpen);
  const openSettings = useUIStore((s) => s.openSettings);
  const pendingG = useRef<number | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen(!useUIStore.getState().paletteOpen);
        return;
      }
      if (mod && e.key === ",") {
        e.preventDefault();
        openSettings();
        return;
      }
      if (mod || e.altKey || isTypingTarget(e.target)) return;
      if (pendingG.current !== null) {
        window.clearTimeout(pendingG.current);
        pendingG.current = null;
        const item = NAV_ITEMS.find((n) => n.shortcut === e.key.toLowerCase());
        if (item) {
          e.preventDefault();
          router.push(item.href);
        }
        return;
      }
      if (e.key === "g") {
        pendingG.current = window.setTimeout(() => (pendingG.current = null), 900);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router, setPaletteOpen, openSettings]);
}

export function CommandPalette() {
  const open = useUIStore((s) => s.paletteOpen);
  const setOpen = useUIStore((s) => s.setPaletteOpen);
  const openSettings = useUIStore((s) => s.openSettings);
  const demoMode = useSettingsStore((s) => s.demoMode);
  const setDemoMode = useSettingsStore((s) => s.setDemoMode);
  const setQuality = useSettingsStore((s) => s.setQuality);
  const { setTheme } = useTheme();
  const router = useRouter();

  const run = (fn: () => void) => {
    setOpen(false);
    fn();
  };

  return (
    <Command.Dialog
      open={open}
      onOpenChange={setOpen}
      label="Command palette"
      overlayClassName="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm"
      contentClassName="fixed left-1/2 top-[12vh] z-50 w-[min(92vw,560px)] -translate-x-1/2"
      className="overflow-hidden rounded-2xl border border-border bg-surface-solid text-fg shadow-2xl"
    >
      <div className="flex items-center gap-2 border-b border-border px-4">
        <Search className="size-4 text-fg-subtle" aria-hidden="true" />
        <Command.Input
          placeholder="Type a command or search…"
          className="h-12 w-full bg-transparent text-sm text-fg outline-none placeholder:text-fg-subtle"
        />
        <Kbd>Esc</Kbd>
      </div>
      <Command.List className="max-h-[60vh] overflow-y-auto p-2">
        <Command.Empty className="px-3 py-6 text-center text-sm text-fg-muted">
          No results.
        </Command.Empty>
        <Command.Group heading="Go to">
          {NAV_ITEMS.map((item) => (
            <Command.Item
              key={item.href}
              value={`go ${item.label}`}
              className={itemClass}
              onSelect={() => run(() => router.push(item.href))}
            >
              <item.icon className="size-4 text-fg-muted" aria-hidden="true" />
              <span className="flex-1">{item.label}</span>
              <span className="flex gap-1" aria-hidden="true">
                <Kbd>g</Kbd>
                <Kbd>{item.shortcut}</Kbd>
              </span>
            </Command.Item>
          ))}
        </Command.Group>
        <Command.Group heading="Actions">
          <Command.Item
            value="open settings api key"
            className={itemClass}
            onSelect={() => run(openSettings)}
          >
            <Settings className="size-4 text-fg-muted" aria-hidden="true" />
            <span className="flex-1">Open settings &amp; API keys</span>
            <span className="flex gap-1" aria-hidden="true">
              <Kbd>Ctrl</Kbd>
              <Kbd>,</Kbd>
            </span>
          </Command.Item>
          <Command.Item
            value="toggle demo mode"
            className={itemClass}
            onSelect={() =>
              run(() => {
                setDemoMode(!demoMode);
                toast.success(demoMode ? "Demo mode off" : "Demo mode on");
              })
            }
          >
            <FlaskConical className="size-4 text-fg-muted" aria-hidden="true" />
            <span className="flex-1">{demoMode ? "Turn demo mode off" : "Turn demo mode on"}</span>
          </Command.Item>
        </Command.Group>
        <Command.Group heading="Theme">
          {(
            [
              ["light", "Light theme", Sun],
              ["dark", "Dark theme", Moon],
              ["system", "System theme", Monitor],
            ] as const
          ).map(([value, label, Icon]) => (
            <Command.Item
              key={value}
              value={label}
              className={itemClass}
              onSelect={() => run(() => setTheme(value))}
            >
              <Icon className="size-4 text-fg-muted" aria-hidden="true" />
              <span className="flex-1">{label}</span>
            </Command.Item>
          ))}
        </Command.Group>
        <Command.Group heading="3D quality">
          {(["auto", "high", "low", "off"] as const satisfies readonly QualitySetting[]).map(
            (q) => (
              <Command.Item
                key={q}
                value={`3d quality ${q}`}
                className={itemClass}
                onSelect={() => run(() => setQuality(q))}
              >
                <Box className="size-4 text-fg-muted" aria-hidden="true" />
                <span className="flex-1 capitalize">3D quality: {q}</span>
              </Command.Item>
            ),
          )}
        </Command.Group>
      </Command.List>
    </Command.Dialog>
  );
}
