import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { ChatView } from "@/features/chat/chat-view";

export const metadata: Metadata = {
  title: "Ask NutriVision",
  description: "Chat with a nutrition coach grounded in today's log and your health profile.",
  alternates: { canonical: "/chat/" },
};

export default function Page() {
  return (
    <>
      <PageHeader
        eyebrow="Ask NutriVision"
        title="Your nutrition coach"
        description="Questions are answered using today's log and your profile, never anyone else's data."
      />
      <ChatView />
    </>
  );
}
