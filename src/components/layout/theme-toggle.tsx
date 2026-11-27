"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";
import { Segmented } from "@/components/ui/controls";

export type ThemeChoice = "light" | "dark" | "system";

const subscribe = () => () => undefined;
/** True only after hydration, so server and first client render match. */
export function useIsClient() {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}

export function ThemeToggle({ size = "sm" }: { size?: "sm" | "md" }) {
  const { theme, setTheme } = useTheme();
  const isClient = useIsClient();
  const value: ThemeChoice = isClient && (theme === "light" || theme === "dark") ? theme : "system";
  return (
    <Segmented<ThemeChoice>
      label="Colour theme"
      size={size}
      value={value}
      onChange={setTheme}
      options={[
        {
          value: "light",
          label: <Sun className="size-4" aria-hidden="true" />,
          ariaLabel: "Light theme",
        },
        {
          value: "dark",
          label: <Moon className="size-4" aria-hidden="true" />,
          ariaLabel: "Dark theme",
        },
        {
          value: "system",
          label: <Monitor className="size-4" aria-hidden="true" />,
          ariaLabel: "System theme",
        },
      ]}
    />
  );
}
