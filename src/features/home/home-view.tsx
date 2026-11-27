"use client";

import {
  Activity,
  ArrowRight,
  Camera,
  HeartPulse,
  KeyRound,
  LayoutDashboard,
  Lock,
  MessageCircle,
  Sparkles,
  Star,
  UtensilsCrossed,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LazyHeroScene } from "@/components/three/lazy-scenes";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Disclaimer } from "@/components/ui/disclaimer";
import { Reveal } from "@/components/ui/reveal";
import { PROVIDERS } from "@/lib/ai/providers";
import { PROVIDER_IDS } from "@/lib/ai/types";
import { SITE } from "@/lib/site";
import { useSettingsStore } from "@/stores/settings-store";
import { useUIStore } from "@/stores/ui-store";

const FEATURES = [
  {
    icon: Camera,
    title: "Snap → nutrition",
    body: "A vision model itemizes your plate, estimates grams and returns calories, macros, fiber, sodium and micronutrients with a confidence score.",
    href: "/analyze/",
  },
  {
    icon: HeartPulse,
    title: "Condition-aware scores",
    body: "Meals are scored 0–100 for diabetes, PCOS, hypertension, CKD, cholesterol and pregnancy, with reasons and concrete swaps.",
    href: "/profile/",
  },
  {
    icon: LayoutDashboard,
    title: "Daily log & trends",
    body: "Macro rings, a 7-day trend and your remaining budget, calculated with Mifflin-St Jeor from your profile.",
    href: "/dashboard/",
  },
  {
    icon: UtensilsCrossed,
    title: "AI meal planner",
    body: "Stream a 1–7 day plan that fits your targets, budget and cuisines, plus a ready shopping list.",
    href: "/planner/",
  },
  {
    icon: MessageCircle,
    title: "Ask NutriVision",
    body: "Chat with a coach that knows today's log and your goals.",
    href: "/chat/",
  },
  {
    icon: Lock,
    title: "Private by design",
    body: "No backend. Meals live in IndexedDB; keys are AES-GCM encrypted in your browser and sent only to your provider.",
    href: "/privacy/",
  },
] as const;

const STEPS = [
  { title: "Set your profile", body: "Goals, conditions, allergies and diet style." },
  {
    title: "Snap a meal",
    body: "Camera or upload. Photos are compressed and stripped of location data on your device.",
  },
  { title: "Review & save", body: "Tweak portions; totals and score update instantly." },
];

export function HomeView() {
  const router = useRouter();
  const setDemoMode = useSettingsStore((s) => s.setDemoMode);
  const openSettings = useUIStore((s) => s.openSettings);

  return (
    <div className="space-y-20">
      <section
        className="grid items-center gap-8 lg:grid-cols-[1.05fr_1fr]"
        aria-labelledby="hero-title"
      >
        <div>
          <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-border-strong px-3 py-1 text-xs font-medium text-fg-muted">
            <Sparkles className="size-3.5 text-accent-2" aria-hidden="true" /> Open source ·
            Local-first · Bring your own key
          </p>
          <h1
            id="hero-title"
            className="text-4xl leading-[1.05] font-semibold tracking-tight text-balance text-fg sm:text-5xl lg:text-6xl"
          >
            Snap a meal. <span className="text-accent">Know what it means</span> for{" "}
            <span className="text-accent-2">your</span> health.
          </h1>
          <p className="mt-5 max-w-xl text-base text-fg-muted sm:text-lg">
            NutriVision turns food photos into itemized nutrition and gives coaching that adapts to
            diabetes, PCOS, hypertension, kidney disease, cholesterol and pregnancy.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button size="lg" onClick={() => router.push("/analyze/")}>
              <Camera className="size-5" aria-hidden="true" /> Analyze a meal
            </Button>
            <Button
              size="lg"
              variant="secondary"
              onClick={() => {
                setDemoMode(true);
                router.push("/analyze/");
              }}
            >
              <Sparkles className="size-5" aria-hidden="true" /> Try the demo
            </Button>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
            <button
              type="button"
              onClick={openSettings}
              className="inline-flex items-center gap-1.5 text-sm text-fg-muted underline-offset-4 hover:text-fg hover:underline"
            >
              <KeyRound className="size-4" aria-hidden="true" /> Add your own API key
            </button>
            <a
              href={SITE.repo}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-sm text-fg-muted underline-offset-4 hover:text-fg hover:underline"
            >
              <Star className="size-4" aria-hidden="true" /> Star on GitHub
            </a>
          </div>
        </div>
        <div className="glass relative aspect-square w-full overflow-hidden rounded-[2rem] sm:aspect-[5/4] lg:aspect-square">
          <LazyHeroScene className="absolute inset-0" />
        </div>
      </section>

      <section aria-labelledby="features-title">
        <Reveal>
          <h2
            id="features-title"
            className="text-2xl font-semibold tracking-tight text-fg sm:text-3xl"
          >
            Everything in one private app
          </h2>
          <p className="mt-2 max-w-2xl text-fg-muted">
            No accounts and no tracking. Your data never leaves your device, except for the AI
            request you choose to make.
          </p>
        </Reveal>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f, i) => (
            <Reveal key={f.title} delay={i * 0.05}>
              <Link href={f.href} className="group block h-full rounded-[var(--radius)]">
                <Card className="h-full transition-transform duration-300 group-hover:-translate-y-1">
                  <span className="mb-4 inline-flex size-10 items-center justify-center rounded-xl bg-accent-soft text-accent">
                    <f.icon className="size-5" aria-hidden="true" />
                  </span>
                  <h3 className="flex items-center gap-1 font-semibold text-fg">
                    {f.title}
                    <ArrowRight
                      className="size-4 opacity-0 transition-opacity group-hover:opacity-100"
                      aria-hidden="true"
                    />
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-fg-muted">{f.body}</p>
                </Card>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      <section aria-labelledby="how-title" className="grid gap-8 lg:grid-cols-2">
        <Reveal>
          <h2 id="how-title" className="text-2xl font-semibold tracking-tight text-fg sm:text-3xl">
            How it works
          </h2>
          <ol className="mt-6 space-y-4">
            {STEPS.map((s, i) => (
              <li key={s.title} className="flex gap-4">
                <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-accent font-semibold text-accent-fg">
                  {i + 1}
                </span>
                <div>
                  <p className="font-medium text-fg">{s.title}</p>
                  <p className="text-sm text-fg-muted">{s.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </Reveal>
        <Reveal delay={0.1}>
          <Card>
            <div className="mb-3 flex items-center gap-2">
              <Activity className="size-5 text-accent-2" aria-hidden="true" />
              <h3 className="font-semibold text-fg">Works with your provider</h3>
            </div>
            <ul className="grid grid-cols-2 gap-2 text-sm">
              {PROVIDER_IDS.map((id) => (
                <li key={id} className="rounded-xl bg-surface-2 px-3 py-2 text-fg">
                  <span className="font-medium">{PROVIDERS[id].label}</span>
                  <span className="block truncate font-mono text-xs text-fg-subtle">
                    {PROVIDERS[id].defaultModel}
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-sm text-fg-muted">
              Calls go straight from your browser to the provider. Or run fully offline with a local
              Ollama vision model.
            </p>
          </Card>
        </Reveal>
      </section>

      <Reveal>
        <Disclaimer />
      </Reveal>
    </div>
  );
}
