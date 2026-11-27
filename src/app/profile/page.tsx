import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { ProfilePage } from "@/features/profile/profile-page";

export const metadata: Metadata = {
  title: "Health profile",
  description: "Goals, conditions, allergies and diet style for condition-aware nutrition targets.",
  alternates: { canonical: "/profile/" },
};

export default function Page() {
  return (
    <>
      <PageHeader
        eyebrow="Health profile"
        title="Tell NutriVision about you"
        description="Your targets are calculated with the Mifflin-St Jeor equation and adjusted for your goals and conditions."
      />
      <ProfilePage />
    </>
  );
}
