import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { Prose } from "@/components/layout/prose";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy",
  description:
    "How NutriVision handles your data: no server, no analytics, no cookies. Everything stays in your browser except the requests you choose to make.",
  alternates: { canonical: "/privacy/" },
};

export default function Page() {
  return (
    <>
      <PageHeader
        eyebrow="Privacy"
        title="Your data stays with you"
        description="Last updated for version 0.2.0."
      />
      <Prose>
        <h2>The short version</h2>
        <ul>
          <li>
            NutriVision has <strong>no server of its own</strong>, no accounts, no analytics, no
            trackers and no cookies.
          </li>
          <li>
            Your meals, profile, plans, chat history, water and weight logs are stored{" "}
            <strong>only in this browser</strong> (IndexedDB and localStorage).
          </li>
          <li>
            Data leaves your device only when you ask for something that needs it, and only to the
            service listed below.
          </li>
        </ul>

        <h2>What is stored on your device</h2>
        <ul>
          <li>
            <strong>IndexedDB:</strong> logged meals (items, portions, nutrients, a small photo
            thumbnail), favorites, water and weight entries, your latest meal plan and chat history,
            plus the encryption key that protects your API keys.
          </li>
          <li>
            <strong>localStorage:</strong> your health profile, settings (provider, model, theme,
            units, 3D quality) and your API keys, encrypted with AES-GCM using a non-extractable key
            that never leaves the browser.
          </li>
          <li>The full-size photo you analyze is kept in memory only and is not saved.</li>
        </ul>

        <h2>What is sent, and to whom</h2>
        <ul>
          <li>
            <strong>Your chosen AI provider</strong> (Anthropic, OpenAI, Google Gemini, OpenRouter,
            or your own Ollama server), directly from your browser, with your own API key:
            <ul>
              <li>
                Analyze: the meal photo (downscaled and re-encoded as JPEG on your device, which
                removes EXIF data such as GPS location) and a summary of your health profile and
                daily targets (sex, age, height, weight, goal, conditions, allergies, diet style).
              </li>
              <li>Planner: the plan settings you choose and the same profile summary.</li>
              <li>
                Chat: your messages, recent conversation turns, the profile summary and today&apos;s
                logged meals and totals.
              </li>
            </ul>
            Your use of the provider is covered by that provider&apos;s own terms and privacy
            policy.
          </li>
          <li>
            <strong>Open Food Facts</strong> (world.openfoodfacts.org), only when you search for a
            food or look up a barcode: the search text or the barcode number. Nothing about you or
            your log is sent.
          </li>
          <li>
            <strong>Demo mode</strong> sends nothing anywhere: all answers are pre-computed.
          </li>
        </ul>

        <h2>Hosting</h2>
        <p>
          The site is a static website hosted on Render. Like any web host, Render keeps standard
          access logs (IP address, user agent, requested path and time) for operating and securing
          the service. <strong>No health data is ever sent to us</strong>; the app has no backend
          that could receive it.
        </p>

        <h2>Clinical use</h2>
        <p>
          NutriVision is an educational tool. Do not use it with patient protected health
          information (PHI) unless you have your own Business Associate Agreement (BAA) with the AI
          provider you configure.
        </p>

        <h2>Your controls</h2>
        <ul>
          <li>
            <strong>Export / import:</strong> Settings → Your data lets you download a backup
            (everything except API keys) and restore it later.
          </li>
          <li>
            <strong>Delete all my data:</strong> one button in Settings wipes IndexedDB,
            localStorage, saved keys, offline caches and the service worker.
          </li>
          <li>Clearing this site&apos;s data in your browser settings has the same effect.</li>
        </ul>

        <h2>Contact</h2>
        <p>
          Questions or concerns? Please{" "}
          <a href={SITE.newIssue} target="_blank" rel="noreferrer">
            open an issue on GitHub
          </a>
          . For security issues, see the security policy in the{" "}
          <a href={SITE.repo} target="_blank" rel="noreferrer">
            repository
          </a>
          .
        </p>
      </Prose>
    </>
  );
}
