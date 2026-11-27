import {
  Camera,
  Home,
  LayoutDashboard,
  MessageCircle,
  UserRound,
  UtensilsCrossed,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  short: string;
  /** Label in the desktop header. */
  desktop: string;
  icon: LucideIcon;
  /** Second key of the "g <key>" navigation shortcut. */
  shortcut: string;
}

export const NAV_ITEMS: readonly NavItem[] = [
  { href: "/", label: "Home", short: "Home", desktop: "Home", icon: Home, shortcut: "h" },
  {
    href: "/analyze/",
    label: "Analyze meal",
    short: "Snap",
    desktop: "Analyze",
    icon: Camera,
    shortcut: "a",
  },
  {
    href: "/dashboard/",
    label: "Daily log",
    short: "Log",
    desktop: "Log",
    icon: LayoutDashboard,
    shortcut: "l",
  },
  {
    href: "/planner/",
    label: "Meal planner",
    short: "Plan",
    desktop: "Planner",
    icon: UtensilsCrossed,
    shortcut: "p",
  },
  {
    href: "/chat/",
    label: "Ask NutriVision",
    short: "Ask",
    desktop: "Ask",
    icon: MessageCircle,
    shortcut: "c",
  },
  {
    href: "/profile/",
    label: "Health profile",
    short: "Profile",
    desktop: "Profile",
    icon: UserRound,
    shortcut: "u",
  },
];

export function isActive(pathname: string, href: string): boolean {
  const norm = (p: string) => (p.endsWith("/") ? p : `${p}/`);
  return href === "/" ? pathname === "/" : norm(pathname).startsWith(norm(href));
}
