"use client";

import { Download, Trash2, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/controls";
import { Dialog } from "@/components/ui/dialog";
import { parseBackup, serializeBackup, summarizeBackup, type Backup } from "@/lib/backup";
import { clearMeals } from "@/lib/db/meals";
import { toDayKey } from "@/lib/utils/date";
import { confirmAction } from "@/stores/confirm-store";
import { useLogStore } from "@/stores/log-store";
import { applyBackup, collectBackup, wipeEverything } from "./data-controls";

function ImportPreview({ backup, onClose }: { backup: Backup | null; onClose: () => void }) {
  const [mode, setMode] = useState<"merge" | "replace">("merge");
  const [busy, setBusy] = useState(false);
  const s = backup ? summarizeBackup(backup) : null;

  const run = async () => {
    if (!backup) return;
    if (mode === "replace") {
      const ok = await confirmAction({
        title: "Replace all your data?",
        description:
          "Your current meals, favorites, water and weight logs will be overwritten by the backup.",
        confirmLabel: "Replace",
      });
      if (!ok) return;
    }
    setBusy(true);
    try {
      await applyBackup(backup, mode);
      toast.success(mode === "merge" ? "Backup merged" : "Backup restored");
      onClose();
    } catch {
      toast.error("Import failed. Nothing was changed that couldn't be read back.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      open={backup !== null}
      onOpenChange={(o) => {
        if (!o) onClose();
      }}
      title="Import backup"
      description={backup ? `Exported ${new Date(backup.exportedAt).toLocaleString()}` : undefined}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={run} loading={busy}>
            <Upload className="size-4" aria-hidden="true" /> Import
          </Button>
        </>
      }
    >
      {s ? (
        <div className="space-y-4 text-sm">
          <ul className="grid grid-cols-2 gap-2">
            <li>
              <strong>{s.meals}</strong> meals on {s.days} days
            </li>
            <li>
              <strong>{s.favorites}</strong> favorites
            </li>
            <li>
              <strong>{s.water}</strong> water days
            </li>
            <li>
              <strong>{s.weights}</strong> weigh-ins
            </li>
            <li>{s.plan ? "A saved meal plan" : "No meal plan"}</li>
            <li>
              <strong>{s.chat}</strong> chat messages
            </li>
            <li>{s.profile ? "Health profile" : "No profile"}</li>
            <li>{s.settings ? "Settings (no API keys)" : "No settings"}</li>
          </ul>
          {s.firstDay ? (
            <p className="text-fg-muted">
              Meals from {s.firstDay} to {s.lastDay}.
            </p>
          ) : null}
          <div className="space-y-1.5">
            <span className="font-medium text-fg">How to import</span>
            <Segmented<"merge" | "replace">
              label="Import mode"
              className="w-full"
              value={mode}
              onChange={setMode}
              options={[
                { value: "merge", label: "Merge with my data" },
                { value: "replace", label: "Replace my data" },
              ]}
            />
            <p className="text-xs text-fg-subtle">
              {mode === "merge"
                ? "Keeps what you have; entries with the same id are updated from the backup."
                : "Deletes your current records first, then restores the backup."}
            </p>
          </div>
        </div>
      ) : null}
    </Dialog>
  );
}

/** Export / import / delete controls for the settings drawer. */
export function DataSection() {
  const loadLog = useLogStore((s) => s.invalidate);
  const fileRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<Backup | null>(null);

  const exportData = async () => {
    try {
      const backup = await collectBackup();
      const blob = new Blob([serializeBackup(backup)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `nutrivision-backup-${toDayKey()}.json`;
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast.success("Backup downloaded (API keys are never included)");
    } catch {
      toast.error("Couldn't create the backup.");
    }
  };

  const pickFile = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > 50 * 1024 * 1024) return toast.error("That file is too large.");
    const result = parseBackup(await file.text());
    if (!result.ok) return toast.error(result.error);
    setPreview(result.backup);
  };

  const clearLog = async () => {
    const ok = await confirmAction({
      title: "Delete your meal log?",
      description:
        "Every logged meal on this device will be deleted. This cannot be undone. Export a backup first if you might want it back.",
      confirmLabel: "Delete meals",
    });
    if (!ok) return;
    await clearMeals();
    loadLog();
    toast.success("Meal log cleared");
  };

  const wipe = async () => {
    const ok = await confirmAction({
      title: "Delete all my data?",
      description:
        "This removes everything NutriVision stored in this browser: meals, favorites, water, weight, plans, chat, profile, settings, API keys, offline files and the service worker.",
      confirmLabel: "Delete everything",
      typeToConfirm: "DELETE",
    });
    if (!ok) return;
    await wipeEverything();
    toast.success("All data deleted");
    window.setTimeout(() => window.location.replace("/"), 400);
  };

  return (
    <div className="space-y-3">
      <p className="text-sm text-fg-muted">
        Everything is stored in this browser. Nothing is uploaded.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" size="sm" onClick={exportData}>
          <Download className="size-4" aria-hidden="true" /> Export backup
        </Button>
        <Button variant="secondary" size="sm" onClick={() => fileRef.current?.click()}>
          <Upload className="size-4" aria-hidden="true" /> Import backup
        </Button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="sr-only"
          tabIndex={-1}
          aria-label="Choose a backup file"
          onChange={(e) => {
            void pickFile(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </div>
      <div className="flex flex-wrap gap-2 border-t border-border pt-3">
        <Button variant="outline" size="sm" onClick={clearLog}>
          <Trash2 className="size-4" aria-hidden="true" /> Delete meal log
        </Button>
        <Button variant="danger" size="sm" onClick={wipe}>
          <Trash2 className="size-4" aria-hidden="true" /> Delete all my data
        </Button>
      </div>
      <ImportPreview backup={preview} onClose={() => setPreview(null)} />
    </div>
  );
}
