"use client";

import { Camera, ImageUp, KeyRound, Sparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { SAMPLE_MEALS, type SampleMeal } from "@/features/demo/sample-meals";
import { useAIMode } from "@/features/settings/active-provider";
import { UNSUPPORTED_IMAGE_MESSAGE, looksLikeUnsupportedImage } from "@/lib/image/compress";
import { cn } from "@/lib/utils/cn";
import { useSettingsStore } from "@/stores/settings-store";
import { useUIStore } from "@/stores/ui-store";
import { CameraDialog } from "./camera-dialog";

const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;

export function SamplePicker({ onPick }: { onPick: (s: SampleMeal) => void }) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4" aria-label="Sample meals">
      {SAMPLE_MEALS.map((s) => (
        <li key={s.id}>
          <button
            type="button"
            onClick={() => onPick(s)}
            className="group w-full overflow-hidden rounded-2xl border border-border bg-surface-solid text-left transition-colors hover:border-accent"
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- local SVG illustration */}
            <img
              src={s.image}
              alt=""
              className="aspect-[4/3] w-full object-cover transition-transform group-hover:scale-105"
            />
            <span className="block px-3 py-2 text-sm font-medium text-fg">{s.title}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

export function CapturePanel({
  onFile,
  onSample,
}: {
  onFile: (file: Blob) => void;
  onSample: (s: SampleMeal) => void;
}) {
  const mode = useAIMode();
  const openSettings = useUIStore((s) => s.openSettings);
  const setDemoMode = useSettingsStore((s) => s.setDemoMode);
  const uploadRef = useRef<HTMLInputElement>(null);
  const captureRef = useRef<HTMLInputElement>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [dragging, setDragging] = useState(false);

  // Dropping a file anywhere else on the page must not navigate away from the app.
  useEffect(() => {
    const block = (e: DragEvent) => {
      if (e.dataTransfer?.types.includes("Files")) e.preventDefault();
    };
    window.addEventListener("dragover", block);
    window.addEventListener("drop", block);
    return () => {
      window.removeEventListener("dragover", block);
      window.removeEventListener("drop", block);
    };
  }, []);

  /** Drop handlers for the demo / no-key cards: explain instead of ignoring the file. */
  const explainDrop = {
    onDragOver: (e: React.DragEvent) => e.preventDefault(),
    onDrop: (e: React.DragEvent) => {
      e.preventDefault();
      if (!e.dataTransfer.files.length) return;
      toast.info(
        mode === "demo"
          ? "Demo mode uses sample meals. Turn demo mode off and add a key to analyze your own photo."
          : "Add an API key (or try demo mode) to analyze your own photo.",
      );
    },
  };

  const accept = (file: File | undefined) => {
    if (!file) return;
    if (looksLikeUnsupportedImage(file)) return toast.error(UNSUPPORTED_IMAGE_MESSAGE);
    if (!file.type.startsWith("image/")) return toast.error("Please choose an image file.");
    if (file.size > MAX_UPLOAD_BYTES) return toast.error("That image is larger than 25 MB.");
    onFile(file);
  };

  const takePhoto = () => {
    // Phones: native camera UI via <input capture>. Desktops: live getUserMedia preview.
    if (window.matchMedia("(pointer: coarse)").matches) captureRef.current?.click();
    else setCameraOpen(true);
  };

  if (mode === "demo") {
    return (
      <Card {...explainDrop}>
        <CardHeader
          icon={<Sparkles className="size-5" aria-hidden="true" />}
          title="Demo mode: pick a sample meal"
          description="Pre-computed analyses, no API key needed. Turn demo mode off in Settings to analyze your own photos."
        />
        <SamplePicker onPick={onSample} />
      </Card>
    );
  }

  if (mode === "none") {
    return (
      <Card className="text-center" {...explainDrop}>
        <KeyRound className="mx-auto mb-3 size-10 text-accent" aria-hidden="true" />
        <h2 className="text-lg font-semibold">Connect an AI provider</h2>
        <p className="mx-auto mt-1 max-w-md text-sm text-fg-muted">
          NutriVision uses your own API key (Anthropic, OpenAI, Gemini, OpenRouter or local Ollama).
          It is stored encrypted in this browser and sent only to the provider.
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <Button onClick={openSettings}>
            <KeyRound className="size-4" aria-hidden="true" /> Add API key
          </Button>
          <Button variant="secondary" onClick={() => setDemoMode(true)}>
            <Sparkles className="size-4" aria-hidden="true" /> Try demo mode
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <Card>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          accept(e.dataTransfer.files[0]);
        }}
        className={cn(
          "flex flex-col items-center gap-4 rounded-2xl border-2 border-dashed px-4 py-10 text-center transition-colors",
          dragging ? "border-accent bg-accent-soft" : "border-border-strong",
        )}
      >
        <span className="inline-flex size-14 items-center justify-center rounded-2xl bg-accent-soft text-accent">
          <Camera className="size-7" aria-hidden="true" />
        </span>
        <div>
          <h2 className="text-lg font-semibold">Snap or upload your meal</h2>
          <p className="mt-1 text-sm text-fg-muted">
            Top-down, well-lit photos work best. Images are downscaled and stripped of location data
            on your device.
          </p>
        </div>
        <div className="flex flex-wrap justify-center gap-3">
          <Button size="lg" onClick={takePhoto}>
            <Camera className="size-5" aria-hidden="true" /> Take photo
          </Button>
          <Button size="lg" variant="secondary" onClick={() => uploadRef.current?.click()}>
            <ImageUp className="size-5" aria-hidden="true" /> Upload
          </Button>
        </div>
        <p className="text-xs text-fg-subtle">or drag &amp; drop an image here</p>
        <input
          ref={uploadRef}
          type="file"
          accept="image/*"
          className="sr-only"
          tabIndex={-1}
          aria-label="Upload a meal photo"
          onChange={(e) => {
            accept(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        <input
          ref={captureRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="sr-only"
          tabIndex={-1}
          aria-label="Take a meal photo"
          onChange={(e) => {
            accept(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </div>
      <CameraDialog open={cameraOpen} onClose={() => setCameraOpen(false)} onCapture={onFile} />
    </Card>
  );
}
