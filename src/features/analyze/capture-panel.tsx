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
import { prefersNativeCapture } from "./camera";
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

/**
 * Take photo / Upload / drag-and-drop. Shown in every mode so the camera never
 * looks missing: without a usable AI provider the photo is held and the user is
 * told how to analyze it.
 */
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
  /** Object URL of a photo taken without a usable provider. */
  const [held, setHeld] = useState<string | null>(null);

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

  useEffect(
    () => () => {
      if (held) URL.revokeObjectURL(held);
    },
    [held],
  );

  /** Analyze with the live provider, or keep the photo and explain what's needed. */
  const handle = (file: Blob) => {
    if (mode === "live") onFile(file);
    else setHeld(URL.createObjectURL(file));
  };

  const accept = (file: File | undefined) => {
    if (!file) return;
    if (looksLikeUnsupportedImage(file)) return toast.error(UNSUPPORTED_IMAGE_MESSAGE);
    if (!file.type.startsWith("image/")) return toast.error("Please choose an image file.");
    if (file.size > MAX_UPLOAD_BYTES) return toast.error("That image is larger than 25 MB.");
    handle(file);
  };

  const takePhoto = () => {
    // Phones: native camera UI via <input capture>. Desktops and touch laptops: live webcam preview.
    if (prefersNativeCapture((q) => window.matchMedia(q))) captureRef.current?.click();
    else setCameraOpen(true);
  };

  const zone = (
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
          {mode === "live"
            ? "Top-down, well-lit photos work best. Images are downscaled and stripped of location data on your device."
            : "Analyzing your own photo needs an API key. You can take or choose a photo now and add the key after."}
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
      <CameraDialog
        open={cameraOpen}
        onClose={() => setCameraOpen(false)}
        onCapture={handle}
        onUploadInstead={() => {
          setCameraOpen(false);
          uploadRef.current?.click();
        }}
      />
    </div>
  );

  const heldCard = held ? (
    <Card className="flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left">
      {/* eslint-disable-next-line @next/next/no-img-element -- local object URL preview */}
      <img src={held} alt="Your meal photo" className="size-28 shrink-0 rounded-2xl object-cover" />
      <div className="flex-1" role="status">
        <h2 className="font-semibold">Photo ready. Add an API key to analyze it</h2>
        <p className="mt-1 text-sm text-fg-muted">
          {mode === "demo"
            ? "Demo mode only analyzes the sample meals. Add your own API key in Settings to analyze this photo."
            : "Add your API key in Settings to analyze this photo. It is stored encrypted in this browser."}
        </p>
        <div className="mt-3 flex flex-wrap justify-center gap-2 sm:justify-start">
          <Button
            size="sm"
            onClick={() => {
              setDemoMode(false);
              openSettings();
            }}
          >
            <KeyRound className="size-4" aria-hidden="true" /> Add API key
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setHeld(null)}>
            Discard photo
          </Button>
        </div>
      </div>
    </Card>
  ) : null;

  if (mode === "live") return <Card>{zone}</Card>;

  return (
    <div className="space-y-4">
      {heldCard}
      {mode === "demo" ? (
        <Card>
          <CardHeader
            icon={<Sparkles className="size-5" aria-hidden="true" />}
            title="Demo mode: pick a sample meal"
            description="Pre-computed analyses, no API key needed. Turn demo mode off in Settings to analyze your own photos."
          />
          <SamplePicker onPick={onSample} />
        </Card>
      ) : (
        <Card className="text-center">
          <KeyRound className="mx-auto mb-3 size-10 text-accent" aria-hidden="true" />
          <h2 className="text-lg font-semibold">Connect an AI provider</h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-fg-muted">
            NutriVision uses your own API key (Anthropic, OpenAI, Gemini, OpenRouter or local
            Ollama). It is stored encrypted in this browser and sent only to the provider.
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
      )}
      <Card>{zone}</Card>
    </div>
  );
}
