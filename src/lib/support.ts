/**
 * Donation links. The crypto addresses are pinned by a unit test
 * (support.test.ts) so a fork or typo cannot silently change them.
 */
export const SUPPORT = {
  githubSponsors: "https://github.com/sponsors/drmedhealth",
  kofi: "https://ko-fi.com/KOFI_USERNAME", // TODO(owner): set Ko-fi username
  buyMeACoffee: "https://buymeacoffee.com/BMC_USERNAME", // TODO(owner): set Buy Me a Coffee username
  btc: "bc1q9zzd3725w54uxh6wuty4cw2ua0myk8m42hr86t",
  eth: "0xDaE66ac4dB7FF14EE7ceEEBaAa6d5a916fB30E0d",
} as const;

const PLACEHOLDERS = ["KOFI_USERNAME", "BMC_USERNAME"];

/** True while a link still contains the template username (the button is then hidden). */
export function isPlaceholderLink(url: string): boolean {
  return PLACEHOLDERS.some((p) => url.includes(p));
}

export interface SupportButton {
  id: "github" | "kofi" | "bmc";
  label: string;
  href: string;
}

/** Donation buttons that are configured (placeholders filtered out). */
export function supportButtons(
  config: Record<"githubSponsors" | "kofi" | "buyMeACoffee", string> = SUPPORT,
): SupportButton[] {
  const all: SupportButton[] = [
    { id: "github", label: "GitHub Sponsors", href: config.githubSponsors },
    { id: "kofi", label: "Ko-fi", href: config.kofi },
    { id: "bmc", label: "Buy Me a Coffee", href: config.buyMeACoffee },
  ];
  return all.filter((b) => !isPlaceholderLink(b.href));
}
