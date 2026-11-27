import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { PlannerView } from "@/features/planner/planner-view";

export const metadata: Metadata = {
  title: "Meal planner",
  description:
    "Generate a 1–7 day meal plan and shopping list that fits your profile, budget and cuisine preferences.",
  alternates: { canonical: "/planner/" },
};

export default function Page() {
  return (
    <>
      <PageHeader
        eyebrow="AI meal planner"
        title="Plan the week ahead"
        description="Streams a plan tailored to your targets, conditions and tastes, plus a ready-to-use shopping list."
      />
      <PlannerView />
    </>
  );
}
