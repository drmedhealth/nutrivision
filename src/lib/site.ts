/** Production origin. `NEXT_PUBLIC_SITE_URL` overrides it (e.g. for PR previews). */
export const PRODUCTION_URL = "https://getnutrivision.com";

/** Normalise a configured site URL; never fall back to localhost in a build. */
export function resolveSiteUrl(env: string | undefined): string {
  const raw = env?.trim() || PRODUCTION_URL;
  return raw.replace(/\/+$/, "");
}

export const REPO_URL = "https://github.com/drmedhealth/nutrivision";

export const SITE = {
  name: "NutriVision",
  shortName: "NutriVision",
  tagline: "Snap a meal. Get condition-aware nutrition coaching.",
  description:
    "Open-source, local-first AI nutrition coach. Analyze food photos, track macros, and get condition-aware meal scores and plans using your own AI key.",
  url: resolveSiteUrl(process.env.NEXT_PUBLIC_SITE_URL),
  repo: REPO_URL,
  issues: `${REPO_URL}/issues`,
  newIssue: `${REPO_URL}/issues/new/choose`,
  routes: [
    "/",
    "/analyze/",
    "/dashboard/",
    "/planner/",
    "/chat/",
    "/profile/",
    "/privacy/",
    "/terms/",
    "/support/",
  ],
} as const;

/** Browser UI colours per theme (must match --bg in globals.css). */
export const THEME_COLORS = { light: "#f5f7f0", dark: "#0b0f0a" } as const;
