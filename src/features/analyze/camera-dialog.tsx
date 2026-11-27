"use client";

import { Camera, ImageUp, SwitchCamera, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { cameraErrorMessage, openCameraStream } from "./camera";

/**
 * Live camera capture via getUserMedia (desktop/webcam, or mobile browsers
 * where the <input capture> path isn't preferred). The stream is stopped as
 * soon as the dialog closes.
 */
export function CameraDialog({
  open,
  onClose,
  onCapture,
  onUploadInstead,
}: {
  open: boolean;
  onClose: () => void;
  onCapture: (blob: Blob) => void;
  /** Close the camera and open the file picker (offered when the camera fails). */
  onUploadInstead: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  /** Video inputs found once permission is granted; more than one enables "Switch camera". */
  const [cameras, setCameras] = useState<string[]>([]);
  /** Chosen camera; undefined means "rear camera if available". */
  const [deviceId, setDeviceId] = useState<string | undefined>(undefined);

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
        if (!window.isSecureContext) {
          setError(cameraErrorMessage(null, false));
          return;
        }
        const media = navigator.mediaDevices;
        if (!media?.getUserMedia) {
          setError(cameraErrorMessage(new DOMException("", "NotSupportedError")));
          return;
        }
        stream = await openCameraStream((c) => media.getUserMedia(c), deviceId);
        if (cancelled) return;
        const video = videoRef.current;
        if (video) {
          video.srcObject = stream;
          await video.play();
          setReady(true);
        }
        // Device ids are only listed after permission is granted.
        const devices = await media.enumerateDevices?.().catch(() => []);
        if (!cancelled && devices) {
          setCameras(
            devices.filter((d) => d.kind === "videoinput" && d.deviceId).map((d) => d.deviceId),
          );
        }
      } catch (err) {
        if (cancelled) return;
        setError(cameraErrorMessage(err));
      }
    })();
    return () => {
      cancelled = true;
      stream?.getTracks().forEach((t) => t.stop());
      setReady(false);
      setError(null);
    };
  }, [open, deviceId]);

  const switchCamera = () => {
    const current = (videoRef.current?.srcObject as MediaStream | null)
      ?.getVideoTracks()[0]
      ?.getSettings().deviceId;
    const i = cameras.indexOf(deviceId ?? current ?? "");
    setDeviceId(cameras[(i + 1) % cameras.length]);
  };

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
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-6 text-center text-sm text-white">
            <p role="alert">{error}</p>
            <Button variant="secondary" onClick={onUploadInstead}>
              <ImageUp className="size-4" aria-hidden="true" /> Upload a photo instead
            </Button>
          </div>
        ) : null}
      </div>
      <div className="flex flex-wrap justify-center gap-3 p-4">
        {cameras.length > 1 && !error ? (
          <Button size="lg" variant="secondary" onClick={switchCamera} disabled={!ready}>
            <SwitchCamera className="size-5" aria-hidden="true" /> Switch camera
          </Button>
        ) : null}
        <Button size="lg" onClick={capture} disabled={!ready}>
          <Camera className="size-5" aria-hidden="true" /> Capture
        </Button>
      </div>
    </dialog>
  );
}
