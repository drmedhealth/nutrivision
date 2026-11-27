"use client";

import { Camera, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

/**
 * Live camera capture via getUserMedia (desktop/webcam, or mobile browsers
 * where the <input capture> path isn't preferred). The stream is stopped as
 * soon as the dialog closes.
 */
export function CameraDialog({
  open,
  onClose,
  onCapture,
}: {
  open: boolean;
  onClose: () => void;
  onCapture: (blob: Blob) => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    let stream: MediaStream | null = null;
    let cancelled = false;
    (async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia)
          throw new Error("Camera access isn't supported in this browser.");
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: "environment" },
            width: { ideal: 1920 },
            height: { ideal: 1080 },
          },
          audio: false,
        });
        if (cancelled) return;
        const video = videoRef.current;
        if (video) {
          video.srcObject = stream;
          await video.play();
          setReady(true);
        }
      } catch (err) {
        if (cancelled) return;
        setError(
          err instanceof DOMException && err.name === "NotAllowedError"
            ? "Camera permission was denied. Allow camera access in your browser settings, or upload a photo instead."
            : err instanceof Error
              ? err.message
              : "Could not start the camera.",
        );
      }
    })();
    return () => {
      cancelled = true;
      stream?.getTracks().forEach((t) => t.stop());
      setReady(false);
      setError(null);
    };
  }, [open]);

  const capture = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d")?.drawImage(video, 0, 0);
    canvas.toBlob(
      (blob) => {
        if (blob) {
          onCapture(blob);
          onClose();
        }
      },
      "image/jpeg",
      0.92,
    );
  };

  return (
    <dialog
      ref={dialogRef}
      aria-label="Take a photo"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className="m-auto w-[min(94vw,720px)] rounded-3xl border border-border bg-surface-solid p-0 text-fg shadow-2xl backdrop:bg-black/60"
    >
      <div className="flex items-center justify-between px-5 py-3">
        <h2 className="font-semibold">Take a photo</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close camera"
          className="inline-flex size-9 items-center justify-center rounded-xl text-fg-muted hover:bg-surface-2"
        >
          <X className="size-5" aria-hidden="true" />
        </button>
      </div>
      <div className="relative aspect-[4/3] bg-black">
        {/* Live preview only; no audio track, so captions are not applicable. */}
        <video ref={videoRef} playsInline muted className="size-full object-cover" />
        {!ready && !error ? (
          <div className="absolute inset-0 flex items-center justify-center text-white">
            <Spinner className="size-8" label="Starting camera" />
          </div>
        ) : null}
        {error ? (
          <p
            role="alert"
            className="absolute inset-0 flex items-center justify-center p-6 text-center text-sm text-white"
          >
            {error}
          </p>
        ) : null}
      </div>
      <div className="flex justify-center p-4">
        <Button size="lg" onClick={capture} disabled={!ready}>
          <Camera className="size-5" aria-hidden="true" /> Capture
        </Button>
      </div>
    </dialog>
  );
}
