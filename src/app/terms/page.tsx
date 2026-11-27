import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { Prose } from "@/components/layout/prose";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Terms & accessibility",
  description:
    "NutriVision terms of use (educational use only, not medical advice, MIT licensed, no warranty) and accessibility statement.",
  alternates: { canonical: "/terms/" },
};

export default function Page() {
  return (
    <>
      <PageHeader
        eyebrow="Terms"
        title="Terms of use"
        description="Plain-language terms for a free, open-source tool."
      />
      <Prose>
        <h2>Educational use only</h2>
        <p>
          NutriVision provides <strong>estimates for education and general wellness</strong>. It is{" "}
          <strong>not medical advice, diagnosis or treatment</strong>, and it does not replace a
          registered dietitian, doctor or other qualified clinician. Nutrition estimates from photos
          can be wrong; always check labels and portions, especially for allergies, kidney disease,
          diabetes medication, pregnancy or eating disorders.
        </p>
        <p>
          NutriVision is <strong>not FDA-cleared</strong> (or approved by any other regulator) and
          is not a medical device.
        </p>

        <h2>Emergencies</h2>
        <p>
          If you think you are having a medical emergency or a severe allergic reaction, call your
          local emergency number immediately. Do not rely on this app.
        </p>

        <h2>Your API key and costs</h2>
        <p>
          You bring your own AI provider key. You are responsible for your use of that provider,
          including its terms, usage limits and any costs it charges. NutriVision never sees your
          key.
        </p>

        <h2>No warranty</h2>
        <p>
          NutriVision is open-source software under the{" "}
          <a href={`${SITE.repo}/blob/main/LICENSE`} target="_blank" rel="noreferrer">
            MIT License
          </a>
          . It is provided <strong>“as is”, without warranty of any kind</strong>, express or
          implied. The authors are not liable for any claim, damages or other liability arising from
          its use.
        </p>

        <h2>Third-party data</h2>
        <p>
          Packaged-food data comes from{" "}
          <a href="https://world.openfoodfacts.org" target="_blank" rel="noreferrer">
            Open Food Facts
          </a>
          , available under the Open Database License (ODbL). It is crowd-sourced and may contain
          errors.
        </p>

        <h2 id="accessibility">Accessibility statement</h2>
        <p>
          We aim to meet <strong>WCAG 2.2 level AA</strong>. NutriVision supports keyboard
          navigation (including shortcuts and a command palette), visible focus, screen-reader
          labels and text alternatives for charts, light and dark themes with AA contrast, and it
          respects your reduced-motion setting (3D scenes can also be turned off in Settings).
        </p>
        <p>
          Known limitations: the 3D nutrient scene is decorative, and the same information is
          available as text. If something doesn&apos;t work for you,{" "}
          <a href={SITE.newIssue} target="_blank" rel="noreferrer">
            please open an issue
          </a>{" "}
          and we will try to fix it.
        </p>

        <h2>Contact</h2>
        <p>
          Questions about these terms? Open an issue on{" "}
          <a href={SITE.repo} target="_blank" rel="noreferrer">
            GitHub
          </a>
          .
        </p>
      </Prose>
    </>
  );
}
