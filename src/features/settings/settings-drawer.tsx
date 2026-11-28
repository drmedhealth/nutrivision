"use client";

import { Eye, EyeOff, KeyRound, Lock, PlugZap, RotateCcw, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Button } from "@/components/ui/button";
import { Segmented, Switch } from "@/components/ui/controls";
import { Field, Input, Select } from "@/components/ui/field";
import { Badge } from "@/components/ui/misc";
import { Sheet } from "@/components/ui/sheet";
import { AIError } from "@/lib/ai/errors";
import { PROVIDERS } from "@/lib/ai/providers";
import { PROVIDER_IDS, type ProviderId } from "@/lib/ai/types";
import { clearAllSecrets, saveSecret } from "@/lib/crypto/keystore";
import { cn } from "@/lib/utils/cn";
import type { UnitSystem } from "@/lib/units";
import { confirmAction } from "@/stores/confirm-store";
import { useSettingsStore, type QualitySetting } from "@/stores/settings-store";
import { useUIStore } from "@/stores/ui-store";
import { getActiveProvider } from "./active-provider";
import { DataSection } from "./data-section";

function ProviderPicker() {
  const active = useSettingsStore((s) => s.activeProvider);
  const setActive = useSettingsStore((s) => s.setActiveProvider);
  const keyStatus = useUIStore((s) => s.keyStatus);
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium text-fg">Provider</legend>
      <div className="grid grid-cols-2 gap-2">
        {PROVIDER_IDS.map((id) => {
          const meta = PROVIDERS[id];
          const selected = id === active;
          const ready = !meta.requiresKey || keyStatus[id];
          return (
            <label
              key={id}
              className={cn(
                "flex cursor-pointer items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-sm transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ring",
                selected
                  ? "border-accent bg-accent-soft text-fg"
                  : "border-border-strong text-fg-muted hover:text-fg",
              )}
            >
              <input
                type="radio"
                name="provider"
                value={id}
                checked={selected}
                onChange={() => setActive(id)}
                className="sr-only"
              />
              <span className="font-medium">{meta.label}</span>
              {ready ? (
                <span className="size-2 rounded-full bg-success" aria-label="ready" />
              ) : (
                <span className="size-2 rounded-full bg-border-strong" aria-label="no key" />
              )}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

const CUSTOM = "__custom__";

/** Real dropdown of known vision models, plus "Custom model…" for any other id. */
export function ModelPicker({ id }: { id: ProviderId }) {
  const meta = PROVIDERS[id];
  const model = useSettingsStore((s) => s.configs[id].model);
  const updateConfig = useSettingsStore((s) => s.updateConfig);
  const known = meta.modelOptions.some((o) => o.id === model);
  // Set while the user is entering a custom id: the model selected when they picked
  // "Custom model…" and the text typed since. The field stays open while the stored model is
  // one of the two, even if the text passes through a listed id (e.g. "gpt-5.4-mini" on the
  // way to "gpt-5.4-mini-ft"), and collapses when "Defaults" sets a different listed id.
  const [custom, setCustom] = useState<{ from: string; text: string } | null>(null);
  const editingCustom = custom !== null && (model === custom.text || model === custom.from);
  const showCustom = !known || editingCustom;

  return (
    <div className="flex flex-col gap-3">
      <Field label="Model" hint={`Default: ${meta.defaultModel}. Vision support: ${meta.vision}.`}>
        {(props) => (
          <Select
            {...props}
            value={showCustom ? CUSTOM : model}
            onChange={(e) => {
              const next = e.target.value;
              if (next === CUSTOM) {
                setCustom({ from: model, text: "" });
                return;
              }
              setCustom(null);
              updateConfig(id, { model: next });
            }}
          >
            {meta.modelOptions.map((o) => (
              <option key={o.id} value={o.id}>
                {o.id} ({o.note})
              </option>
            ))}
            <option value={CUSTOM}>Custom model…</option>
          </Select>
        )}
      </Field>
      {showCustom ? (
        <Field label="Custom model id" hint="Use any vision-capable model id your provider offers.">
          {(props) => (
            <Input
              {...props}
              value={known && custom?.text !== model ? "" : model}
              placeholder={meta.defaultModel}
              spellCheck={false}
              autoComplete="off"
              onChange={(e) => {
                const text = e.target.value;
                setCustom({ from: custom?.from ?? model, text });
                updateConfig(id, { model: text });
              }}
            />
          )}
        </Field>
      ) : null}
    </div>
  );
}

function ProviderForm({ id }: { id: ProviderId }) {
  const meta = PROVIDERS[id];
  const config = useSettingsStore((s) => s.configs[id]);
  const updateConfig = useSettingsStore((s) => s.updateConfig);
  const resetConfig = useSettingsStore((s) => s.resetConfig);
  const hasKey = useUIStore((s) => s.keyStatus[id]);
  const refreshKeyStatus = useUIStore((s) => s.refreshKeyStatus);
  const [keyDraft, setKeyDraft] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => () => abortRef.current?.abort(), []);

  const save = async () => {
    setSaving(true);
    try {
      await saveSecret(id, keyDraft);
      setKeyDraft("");
      refreshKeyStatus();
      toast.success(
        keyDraft.trim() ? `${meta.label} key encrypted and saved on this device` : "Key removed",
      );
    } catch {
      toast.error("Couldn't save the key. Is browser storage disabled?");
    } finally {
      setSaving(false);
    }
  };

  const test = async () => {
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setTesting(true);
    try {
      if (keyDraft.trim()) {
        await saveSecret(id, keyDraft);
        setKeyDraft("");
        refreshKeyStatus();
      }
      const provider = await getActiveProvider(id);
      await provider.testConnection(AbortSignal.any([ctrl.signal, AbortSignal.timeout(20_000)]));
      toast.success(`Connected to ${meta.label} (${provider.model})`);
    } catch (err) {
      if (err instanceof AIError && err.code === "aborted") return;
      toast.error(err instanceof Error ? err.message : "Connection failed");
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="space-y-4 rounded-2xl border border-border bg-surface-2 p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="font-semibold text-fg">{meta.label}</p>
        {meta.requiresKey ? (
          hasKey ? (
            <Badge tone="success">
              <Lock className="size-3" aria-hidden="true" /> Key saved (encrypted)
            </Badge>
          ) : (
            <Badge tone="warning">No key</Badge>
          )
        ) : (
          <Badge tone="accent">No key needed</Badge>
        )}
      </div>

      {meta.requiresKey ? (
        <Field
          label="API key"
          hint={
            <>
              Stored only in this browser, encrypted with AES-GCM.{" "}
              <a
                href={meta.keyUrl}
                target="_blank"
                rel="noreferrer"
                className="text-accent underline underline-offset-2"
              >
                Get a key
              </a>
            </>
          }
        >
          {(props) => (
            <div className="flex gap-2">
              <Input
                {...props}
                type={showKey ? "text" : "password"}
                autoComplete="off"
                spellCheck={false}
                placeholder={hasKey ? "•••••••• (saved, type to replace)" : meta.keyPlaceholder}
                value={keyDraft}
                onChange={(e) => setKeyDraft(e.target.value)}
              />
              <Button
                variant="outline"
                size="icon"
                aria-label={showKey ? "Hide key" : "Show key"}
                onClick={() => setShowKey((v) => !v)}
                className="h-11 w-11"
              >
                {showKey ? (
                  <EyeOff className="size-4" aria-hidden="true" />
                ) : (
                  <Eye className="size-4" aria-hidden="true" />
                )}
              </Button>
            </div>
          )}
        </Field>
      ) : null}

      <ModelPicker id={id} />

      {meta.baseUrlEditable ? (
        <Field
          label="Base URL"
          hint={
            <>
              Start Ollama with <code className="font-mono">OLLAMA_ORIGINS</code> set to this
              site&apos;s origin so the browser may call it.
            </>
          }
        >
          {(props) => (
            <Input
              {...props}
              inputMode="url"
              spellCheck={false}
              value={config.baseUrl}
              onChange={(e) => updateConfig(id, { baseUrl: e.target.value })}
            />
          )}
        </Field>
      ) : null}

      <div className="flex flex-wrap gap-2">
        {meta.requiresKey ? (
          <Button onClick={save} loading={saving} disabled={!keyDraft.trim()} size="sm">
            <KeyRound className="size-4" aria-hidden="true" /> Save key
          </Button>
        ) : null}
        <Button variant="secondary" size="sm" onClick={test} loading={testing}>
          <PlugZap className="size-4" aria-hidden="true" /> Test connection
        </Button>
        <Button variant="ghost" size="sm" onClick={() => resetConfig(id)}>
          <RotateCcw className="size-4" aria-hidden="true" /> Defaults
        </Button>
      </div>
    </div>
  );
}

export function SettingsDrawer() {
  const open = useUIStore((s) => s.settingsOpen);
  const setOpen = useUIStore((s) => s.setSettingsOpen);
  const active = useSettingsStore((s) => s.activeProvider);
  const demoMode = useSettingsStore((s) => s.demoMode);
  const setDemoMode = useSettingsStore((s) => s.setDemoMode);
  const quality = useSettingsStore((s) => s.quality);
  const setQuality = useSettingsStore((s) => s.setQuality);
  const downgraded = useUIStore((s) => s.autoDowngraded);
  const setAutoDowngraded = useUIStore((s) => s.setAutoDowngraded);
  const refreshKeyStatus = useUIStore((s) => s.refreshKeyStatus);
  const units = useSettingsStore((s) => s.units);
  const setUnits = useSettingsStore((s) => s.setUnits);

  const clearKeys = async () => {
    const ok = await confirmAction({
      title: "Remove all saved API keys?",
      description: "Keys are deleted from this browser and the device encryption key is rotated.",
      confirmLabel: "Remove keys",
    });
    if (!ok) return;
    await clearAllSecrets();
    refreshKeyStatus();
    toast.success("All API keys cleared and device key rotated");
  };

  return (
    <Sheet
      open={open}
      onOpenChange={setOpen}
      title="Settings"
      description="Bring your own key. Everything stays on this device."
    >
      <div className="space-y-7">
        <section aria-labelledby="ai-heading" className="space-y-4">
          <h3
            id="ai-heading"
            className="text-xs font-semibold tracking-wider text-fg-subtle uppercase"
          >
            AI provider
          </h3>
          <Switch
            checked={demoMode}
            onChange={setDemoMode}
            label="Demo mode"
            description="Use sample meals and pre-computed answers. No key needed."
          />
          <ProviderPicker />
          <ProviderForm key={active} id={active} />
          <p className="text-xs leading-relaxed text-fg-subtle">
            Requests go directly from your browser to {PROVIDERS[active].label}. NutriVision has no
            server and never sees your key, photos or log.
          </p>
          <Button variant="outline" size="sm" onClick={clearKeys}>
            <Trash2 className="size-4" aria-hidden="true" /> Clear keys
          </Button>
        </section>

        <section aria-labelledby="look-heading" className="space-y-4">
          <h3
            id="look-heading"
            className="text-xs font-semibold tracking-wider text-fg-subtle uppercase"
          >
            Appearance
          </h3>
          <div className="flex items-center justify-between gap-4">
            <span className="text-sm font-medium text-fg">Theme</span>
            <ThemeToggle size="md" />
          </div>
          <div className="space-y-2">
            <span className="text-sm font-medium text-fg">3D quality</span>
            <Segmented<QualitySetting>
              label="3D quality"
              className="w-full"
              value={quality}
              onChange={(q) => {
                setQuality(q);
                setAutoDowngraded(false);
              }}
              options={[
                { value: "auto", label: "Auto" },
                { value: "high", label: "High" },
                { value: "low", label: "Low" },
                { value: "off", label: "Off" },
              ]}
            />
            {quality === "auto" && downgraded ? (
              <p className="text-xs text-fg-subtle" role="status">
                Low frame rate detected, so quality was reduced automatically.
              </p>
            ) : null}
          </div>
        </section>

        <section aria-labelledby="units-heading" className="space-y-3">
          <h3
            id="units-heading"
            className="text-xs font-semibold tracking-wider text-fg-subtle uppercase"
          >
            Units
          </h3>
          <Segmented<UnitSystem>
            label="Units"
            className="w-full"
            value={units}
            onChange={setUnits}
            options={[
              { value: "metric", label: "Metric (g, kg, cm, ml)" },
              { value: "imperial", label: "US (oz, lb, ft/in, fl oz)" },
            ]}
          />
        </section>

        <section aria-labelledby="data-heading" className="space-y-3">
          <h3
            id="data-heading"
            className="text-xs font-semibold tracking-wider text-fg-subtle uppercase"
          >
            Your data
          </h3>
          <DataSection />
        </section>
      </div>
    </Sheet>
  );
}
