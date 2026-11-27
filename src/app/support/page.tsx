import { HeartHandshake, ShieldAlert } from "lucide-react";
import type { Metadata } from "next";
import QRCode from "qrcode";
import { PageHeader } from "@/components/layout/page-header";
import { Card } from "@/components/ui/card";
import { CopyButton } from "@/features/support/copy-button";
import { PRODUCTION_URL, SITE } from "@/lib/site";
import { SUPPORT, supportButtons } from "@/lib/support";

export const metadata: Metadata = {
  title: "Support the project",
  description: "NutriVision is free and open source. Donations help cover hosting and development.",
  alternates: { canonical: "/support/" },
};

/** QR codes are rendered at build time as plain SVG with solid colours (no network, no JS). */
function qrSvg(value: string): Promise<string> {
  return QRCode.toString(value, {
    type: "svg",
    margin: 2,
    errorCorrectionLevel: "M",
    color: { dark: "#000000", light: "#ffffff" },
  });
}

const CRYPTO = [
  {
    id: "btc",
    name: "Bitcoin (BTC)",
    address: SUPPORT.btc,
    uri: `bitcoin:${SUPPORT.btc}`,
    note: "Native SegWit (bc1) address. Send only BTC on the Bitcoin network.",
  },
  {
    id: "eth",
    name: "Ethereum (ETH)",
    address: SUPPORT.eth,
    uri: `ethereum:${SUPPORT.eth}`,
    note: "Send on Ethereum mainnet only.",
  },
] as const;

export default async function Page() {
  const codes = await Promise.all(CRYPTO.map((c) => qrSvg(c.address)));
  const domain = new URL(PRODUCTION_URL).host;
  return (
    <>
      <PageHeader
        eyebrow="Support"
        title="Support NutriVision"
        description="NutriVision is free and always will be. You use your own AI key, so there's nothing to pay us for. If it helps you, a donation helps cover hosting and development time. Thank you, whatever you decide."
      />
      <div className="max-w-3xl space-y-6">
        <Card>
          <h2 className="mb-1 flex items-center gap-2 font-semibold text-fg">
            <HeartHandshake className="size-5 text-accent" aria-hidden="true" /> One-off or monthly
          </h2>
          <p className="mb-4 text-sm text-fg-muted">Pick whichever is easiest for you.</p>
          <ul className="flex flex-wrap gap-3">
            {supportButtons().map((b) => (
              <li key={b.id}>
                <a
                  href={b.href}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-11 items-center rounded-xl bg-accent px-4 text-sm font-medium text-accent-fg hover:brightness-110"
                >
                  {b.label}
                </a>
              </li>
            ))}
          </ul>
        </Card>

        <div
          role="note"
          className="flex gap-3 rounded-2xl border border-warning/40 bg-warning-soft p-4 text-sm text-fg"
        >
          <ShieldAlert className="mt-0.5 size-5 shrink-0 text-warning" aria-hidden="true" />
          <p>
            Only send to the addresses shown on the official site ({domain}) or the official GitHub
            repo ({SITE.repo.replace("https://", "")}). Forks may change them.
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          {CRYPTO.map((c, i) => (
            <Card key={c.id} className="flex flex-col gap-3">
              <h2 className="font-semibold text-fg">{c.name}</h2>
              <a
                href={c.uri}
                className="mx-auto block w-48 rounded-xl bg-white p-1"
                aria-label={`${c.name} address QR code`}

                dangerouslySetInnerHTML={{ __html: codes[i] ?? "" }}
              />
              <code className="block rounded-lg bg-surface-2 p-2 font-mono text-xs break-all text-fg select-all">
                {c.address}
              </code>
              <p className="text-xs text-fg-muted">{c.note}</p>
              <CopyButton value={c.address} label={`${c.name} address`} />
            </Card>
          ))}
        </div>

        <p className="text-sm text-fg-muted">
          Other ways to help: star the project on{" "}
          <a
            className="text-accent underline underline-offset-2"
            href={SITE.repo}
            target="_blank"
            rel="noreferrer"
          >
            GitHub
          </a>
          , report bugs, or contribute code and translations.
        </p>
      </div>
    </>
  );
}
