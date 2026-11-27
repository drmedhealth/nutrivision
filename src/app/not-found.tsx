import { Compass } from "lucide-react";
import Link from "next/link";
import { Card } from "@/components/ui/card";

export default function NotFound() {
  return (
    <Card className="mx-auto mt-10 max-w-lg text-center">
      <Compass className="mx-auto mb-3 size-10 text-accent" aria-hidden="true" />
      <h1 className="text-xl font-semibold">Page not found</h1>
      <p className="mt-2 text-sm text-fg-muted">
        That page doesn&apos;t exist. Let&apos;s get you back on track.
      </p>
      <Link
        href="/"
        className="mt-5 inline-flex h-11 items-center rounded-xl bg-accent px-5 text-sm font-medium text-accent-fg"
      >
        Go home
      </Link>
    </Card>
  );
}
