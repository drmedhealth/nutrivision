import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { DashboardView } from "@/features/dashboard/dashboard-view";

export const metadata: Metadata = {
  title: "Daily log",
  description:
    "Daily macro rings, water, weight, trends and remaining budget for any day, stored locally in your browser.",
  alternates: { canonical: "/dashboard/" },
};

export default function Page() {
  return (
    <>
      <PageHeader
        eyebrow="Daily log"
        title="Your nutrition at a glance"
        description="Everything here lives in your browser's IndexedDB."
      />
      <Suspense>
        <DashboardView />
      </Suspense>
    </>
  );
}
