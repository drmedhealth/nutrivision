import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { AnalyzeView } from "@/features/analyze/analyze-view";

export const metadata: Metadata = {
  title: "Analyze a meal",
  description:
    "Snap or upload a meal photo for an itemised nutrition estimate and a condition-aware score.",
  alternates: { canonical: "/analyze/" },
};

export default function Page() {
  return (
    <>
      <PageHeader
        eyebrow="Analyze"
        title="What's on your plate?"
        description="A vision model identifies each food and estimates portions. You can correct anything before saving."
      />
      <AnalyzeView />
    </>
  );
}
