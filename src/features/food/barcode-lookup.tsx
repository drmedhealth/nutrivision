"use client";

import { Barcode, ScanLine } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useIsClient } from "@/components/layout/theme-toggle";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input } from "@/components/ui/field";
import { fetchProduct, normalizeBarcode, type FoodCandidate } from "@/lib/food/open-food-facts";

interface DetectedBarcode {
  rawValue: string;
}
interface BarcodeDetectorLike {
  detect: (source: CanvasImageSource) => Promise<DetectedBarcode[]>;
}
type BarcodeDetectorCtor = new (options?: { formats?: string[] }) => BarcodeDetectorLike;

const FORMATS = ["ean_13", "ean_8", "upc_a", "upc_e", "itf"];

function getDetector(): BarcodeDetectorCtor | null {
  const ctor = (globalThis as { BarcodeDetector?: BarcodeDetectorCtor }).BarcodeDetector;
  return typeof ctor === "function" ? ctor : null;
}

/** Live camera scan with the built-in BarcodeDetector (Chrome, Edge, Android, Safari 17+). */
function ScannerDialog({
  open,
  onClose,
  onDetected,
}: {
  open: boolean;
  onClose: () => void;
  onDetected: (code: string) => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const Detector = getDetector();
    if (!Detector) return;
    let stream: MediaStream | null = null;
    let timer: number | null = null;
    let stopped = false;
    const detector = new Detector({ formats: FORMATS });

    const tick = async () => {
      const video = videoRef.current;
      if (stopped || !video || video.readyState < 2) {
        if (!stopped) timer = window.setTimeout(tick, 250);
        return;
      }
      try {
        const found = (await detector.detect(video))
          .map((b) => normalizeBarcode(b.rawValue))
          .find(Boolean);
        if (found && !stopped) {
          onDetected(found);
          return;
        }
      } catch {
        // A single failed frame is fine; keep scanning.
      }
      if (!stopped) timer = window.setTimeout(tick, 250);
    };

    navigator.mediaDevices
      ?.getUserMedia({ video: { facingMode: "environment" }, audio: false })
      .then((s) => {
        if (stopped) return s.getTracks().forEach((t) => t.stop());
        stream = s;
        if (videoRef.current) {
          videoRef.current.srcObject = s;
          void videoRef.current.play().catch(() => undefined);
        }
        void tick();
      })
      .catch(() => setError("Camera access was blocked. Type the barcode instead."));

    return () => {
      stopped = true;
      if (timer !== null) window.clearTimeout(timer);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [open, onDetected]);

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) {
          setError(null);
          onClose();
        }
      }}
      title="Scan a barcode"
      description="Hold the barcode inside the frame. Nothing is recorded or uploaded."
    >
      {error ? (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : (
        <div className="relative overflow-hidden rounded-2xl bg-black">
          <video
            ref={videoRef}
            playsInline
            muted
            className="aspect-[4/3] w-full object-cover"
            aria-label="Camera preview"
          />
          <div
            aria-hidden="true"
            className="absolute inset-x-8 top-1/2 h-0.5 -translate-y-1/2 bg-accent"
          />
        </div>
      )}
    </Dialog>
  );
}

/** Barcode → Open Food Facts product. Camera scanning when supported, typing always works. */
export function BarcodeLookup({ onFound }: { onFound: (c: FoodCandidate) => void }) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const canScan = useIsClient() && getDetector() !== null;

  const lookup = async (raw: string) => {
    const barcode = normalizeBarcode(raw);
    if (!barcode) {
      setMessage("Enter the 8–14 digits under the barcode.");
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      const product = await fetchProduct(barcode);
      if (!product) setMessage(`No product found for ${barcode}. Add it manually instead.`);
      else if (!product.hasNutrition)
        setMessage(`${product.name} has no nutrition facts on Open Food Facts yet.`);
      else onFound(product);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Lookup failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3">
      <form
        className="flex items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          e.stopPropagation();
          void lookup(code);
        }}
      >
        <Field label="Barcode number" className="flex-1">
          {(p) => (
            <Input
              {...p}
              inputMode="numeric"
              autoComplete="off"
              placeholder="e.g. 3017620422003"
              value={code}
              onChange={(e) => setCode(e.target.value)}
            />
          )}
        </Field>
        <Button type="submit" variant="secondary" className="h-11" loading={busy}>
          <Barcode className="size-4" aria-hidden="true" /> Look up
        </Button>
      </form>
      {canScan ? (
        <Button variant="outline" onClick={() => setScanning(true)}>
          <ScanLine className="size-4" aria-hidden="true" /> Scan with camera
        </Button>
      ) : (
        <p className="text-xs text-fg-subtle">
          Camera scanning isn&apos;t supported in this browser; type the number instead.
        </p>
      )}
      {message ? (
        <p role="status" className="text-sm text-fg-muted">
          {message}
        </p>
      ) : null}
      <ScannerDialog
        open={scanning}
        onClose={() => setScanning(false)}
        onDetected={(c) => {
          setScanning(false);
          setCode(c);
          void lookup(c);
        }}
      />
    </div>
  );
}
