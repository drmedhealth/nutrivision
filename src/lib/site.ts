export const SITE = {
  name: "NutriVision",
  shortName: "NutriVision",
  tagline: "Snap a meal. Get condition-aware nutrition coaching.",
  description:
    "Open-source, local-first AI nutrition coach. Analyse food photos, track macros, and get condition-aware meal scores and plans using your own AI key.",
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/+$/, ""),
  routes: ["/", "/analyze/", "/dashboard/", "/planner/", "/chat/", "/profile/"],
} as const;

/** Browser UI colours per theme (must match --bg in globals.css). */
export const THEME_COLORS = { light: "#f5f7f0", dark: "#0b0f0a" } as const;
