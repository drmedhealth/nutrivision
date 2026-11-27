import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { DashboardView } from "@/features/dashboard/dashboard-view";

export const metadata: Metadata = {
  title: "Daily log",
  description:
    "Daily and weekly macro rings, trends and remaining budget, stored locally in your browser.",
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
      <DashboardView />
    </>
  );
}
