"use client";

import { RefreshCw, TriangleAlert } from "lucide-react";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export default function RouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[NutriVision] route error:", error);
  }, [error]);

  return (
    <Card className="mx-auto mt-10 max-w-lg text-center">
      <TriangleAlert className="mx-auto mb-3 size-10 text-accent-2" aria-hidden="true" />
      <h1 className="text-xl font-semibold">Something went wrong</h1>
      <p className="mt-2 text-sm text-fg-muted">
        This page hit an unexpected error. Your data is safe in this browser.
      </p>
      <Button className="mt-5" onClick={reset}>
        <RefreshCw className="size-4" aria-hidden="true" /> Try again
      </Button>
    </Card>
  );
}
