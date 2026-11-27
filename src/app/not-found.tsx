import { Compass } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Card } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false },
  // A 404 must not claim the home page as its canonical URL.
  alternates: { canonical: null },
};

const LINKS = [
  { href: "/analyze/", label: "Analyze a meal" },
  { href: "/dashboard/", label: "Daily log" },
  { href: "/planner/", label: "Meal planner" },
] as const;

export default function NotFound() {
  return (
    <Card className="mx-auto mt-10 max-w-lg text-center">
      <Compass className="mx-auto mb-3 size-10 text-accent" aria-hidden="true" />
      <p className="text-sm font-semibold tracking-widest text-accent uppercase">404</p>
      <h1 className="mt-1 text-xl font-semibold text-fg">Page not found</h1>
      <p className="mt-2 text-sm text-fg-muted">
        That page doesn&apos;t exist. Let&apos;s get you back on track.
      </p>
      <Link
        href="/"
        className="mt-5 inline-flex h-11 items-center rounded-xl bg-accent px-5 text-sm font-medium text-accent-fg"
      >
        Go home
      </Link>
      <ul className="mt-5 flex flex-wrap justify-center gap-x-4 gap-y-2 text-sm">
        {LINKS.map((l) => (
          <li key={l.href}>
            <Link
              href={l.href}
              className="text-fg-muted underline underline-offset-2 hover:text-fg"
            >
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}
