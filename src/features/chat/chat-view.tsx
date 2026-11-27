"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Bot, Eraser, SendHorizonal, Square, UserRound } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Disclaimer } from "@/components/ui/disclaimer";
import { Markdown } from "@/components/ui/markdown";
import { Badge, Skeleton } from "@/components/ui/misc";
import { DEMO_CHAT_FALLBACK, DEMO_CHAT_REPLIES } from "@/features/demo/sample-meals";
import { fakeStream } from "@/features/demo/fake-stream";
import { useLog } from "@/features/dashboard/use-log";
import { useTargets } from "@/features/profile/use-targets";
import { getActiveProvider, useAIMode } from "@/features/settings/active-provider";
import { useTextStream } from "@/hooks/use-text-stream";
import { chatSystemPrompt } from "@/lib/ai/prompts";
import type { ChatTurn } from "@/lib/schemas";
import { cn } from "@/lib/utils/cn";
import { createId } from "@/lib/utils/id";
import { HydrationGate } from "@/components/layout/hydration-gate";
import { getChatHistory, saveChatHistory } from "@/lib/db/records";
import { toast } from "sonner";
import { confirmAction } from "@/stores/confirm-store";
import { useProfileStore } from "@/stores/profile-store";
import { useUIStore } from "@/stores/ui-store";
import { toProviderHistory } from "./history";

const SUGGESTIONS = [
  "What should I eat for dinner to hit my protein target?",
  "How is my sodium looking today?",
  "Suggest a healthy snack that fits my remaining budget.",
];

function Bubble({
  turn,
  streaming,
}: {
  turn: Pick<ChatTurn, "role" | "content">;
  streaming?: boolean;
}) {
  const user = turn.role === "user";
  return (
    <motion.li
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn("flex gap-3", user && "flex-row-reverse")}
    >
      <span
        aria-hidden="true"
        className={cn(
          "inline-flex size-8 shrink-0 items-center justify-center rounded-xl",
          user ? "bg-accent-2-soft text-accent-2" : "bg-accent-soft text-accent",
        )}
      >
        {user ? <UserRound className="size-4" /> : <Bot className="size-4" />}
      </span>
      <div
        className={cn(
          "max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed",
          user ? "bg-accent text-accent-fg" : "bg-surface-2 text-fg",
        )}
      >
        <span className="sr-only">{user ? "You said:" : "NutriVision said:"}</span>
        {user ? (
          <p className="whitespace-pre-wrap">{turn.content}</p>
        ) : (
          <Markdown text={turn.content || "…"} />
        )}
        {streaming ? (
          <span
            className="ml-0.5 inline-block h-3.5 w-1.5 animate-pulse bg-accent align-middle"
            aria-hidden="true"
          />
        ) : null}
      </div>
    </motion.li>
  );
}

export function ChatView() {
  return (
    <HydrationGate fallback={<Skeleton className="h-[60vh]" />}>
      <ChatInner />
    </HydrationGate>
  );
}

function ChatInner() {
  const profile = useProfileStore((s) => s.profile);
  const targets = useTargets();
  const { today } = useLog();
  const mode = useAIMode();
  const openSettings = useUIStore((s) => s.openSettings);
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [historyLoaded, setHistoryLoaded] = useState(false);
  const [input, setInput] = useState("");

  // Restore the conversation saved on this device, then keep it saved.
  useEffect(() => {
    let alive = true;
    getChatHistory()
      .then((saved) => {
        if (alive) setTurns((current) => (current.length ? current : saved));
      })
      .catch(() => undefined)
      .finally(() => {
        if (alive) setHistoryLoaded(true);
      });
    return () => {
      alive = false;
    };
  }, []);
  useEffect(() => {
    if (historyLoaded) void saveChatHistory(turns).catch(() => undefined);
  }, [turns, historyLoaded]);

  const clearChat = async () => {
    const ok = await confirmAction({
      title: "Clear this conversation?",
      description: "The chat history saved on this device will be deleted.",
      confirmLabel: "Clear chat",
    });
    if (!ok) return;
    const previous = turns;
    setTurns([]);
    toast("Conversation cleared", {
      action: { label: "Undo", onClick: () => setTurns(previous) },
    });
  };
  const listRef = useRef<HTMLOListElement>(null);

  const onDone = useCallback((content: string) => {
    if (content) setTurns((t) => [...t, { id: createId(), role: "assistant", content }]);
  }, []);
  const { text, status, error, start, stop } = useTextStream(onDone);
  const streaming = status === "streaming";

  useEffect(() => {
    listRef.current?.lastElementChild?.scrollIntoView({ block: "end", behavior: "smooth" });
  }, [turns.length, text]);

  const send = (content: string) => {
    const message = content.trim();
    if (!message || streaming) return;
    if (mode === "none") {
      openSettings();
      return;
    }
    const history: ChatTurn[] = [...turns, { id: createId(), role: "user", content: message }];
    setTurns(history);
    setInput("");
    void start(async function* (signal) {
      if (mode === "demo") {
        const reply =
          DEMO_CHAT_REPLIES.find((r) => r.match.test(message))?.reply ?? DEMO_CHAT_FALLBACK;
        yield* fakeStream(reply, signal);
        return;
      }
      const provider = await getActiveProvider();
      yield* provider.streamText(toProviderHistory(history), {
        system: chatSystemPrompt(profile, targets, today.meals),
        signal,
        maxTokens: 4000,
      });
    });
  };

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
      <Card className="flex min-h-[60vh] flex-col p-0 sm:p-0">
        <div className="flex items-center justify-between gap-2 border-b border-border px-5 py-3">
          <div className="flex items-center gap-2">
            <Badge tone="accent">{today.meals.length} meals in context</Badge>
            {mode === "demo" ? <Badge tone="orange">Demo</Badge> : null}
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => void clearChat()}
            disabled={!turns.length || streaming}
          >
            <Eraser className="size-4" aria-hidden="true" /> Clear
          </Button>
        </div>

        <ol
          ref={listRef}
          className="flex-1 space-y-4 overflow-y-auto p-5"
          aria-live="polite"
          aria-label="Conversation"
        >
          {turns.length === 0 && !streaming ? (
            <li className="text-center">
              <p className="mb-1 font-semibold text-fg">Ask about your day</p>
              <p className="mb-4 text-sm text-fg-muted">
                Answers are grounded in today&apos;s log and your profile.
              </p>
              <div className="flex flex-col items-center gap-2">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => send(s)}
                    className="rounded-full border border-border-strong px-4 py-2 text-sm text-fg-muted transition-colors hover:border-accent hover:text-fg"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </li>
          ) : null}
          <AnimatePresence initial={false}>
            {turns.map((t) => (
              <Bubble key={t.id} turn={t} />
            ))}
          </AnimatePresence>
          {streaming ? <Bubble turn={{ role: "assistant", content: text }} streaming /> : null}
          {error ? (
            <li role="alert" className="rounded-xl bg-danger-soft p-3 text-sm">
              {error}
            </li>
          ) : null}
        </ol>

        <form
          className="flex items-end gap-2 border-t border-border p-3"
          onSubmit={(e) => {
            e.preventDefault();
            send(input);
          }}
        >
          <label htmlFor="chat-input" className="sr-only">
            Message
          </label>
          <textarea
            id="chat-input"
            rows={1}
            value={input}
            maxLength={2000}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send(input);
              }
            }}
            placeholder={
              mode === "none" ? "Add an API key in Settings to chat…" : "Ask NutriVision…"
            }
            className="max-h-40 min-h-11 flex-1 resize-none rounded-xl border border-border-strong bg-surface-solid px-3 py-2.5 text-sm text-fg placeholder:text-fg-subtle"
          />
          {streaming ? (
            <Button
              variant="outline"
              size="icon"
              className="h-11 w-11"
              onClick={stop}
              aria-label="Stop generating"
            >
              <Square className="size-4" aria-hidden="true" />
            </Button>
          ) : (
            <Button
              type="submit"
              size="icon"
              className="h-11 w-11"
              aria-label="Send message"
              disabled={!input.trim()}
            >
              <SendHorizonal className="size-4" aria-hidden="true" />
            </Button>
          )}
        </form>
      </Card>
      <div className="space-y-4">
        <Card>
          <p className="mb-2 text-sm font-semibold text-fg">What NutriVision sees</p>
          <ul className="space-y-1 text-sm text-fg-muted">
            <li>Your goal, conditions, allergies and diet</li>
            <li>Your daily targets ({targets.calories} kcal)</li>
            <li>Today&apos;s {today.meals.length} logged meal(s) and totals</li>
          </ul>
          <p className="mt-3 text-xs text-fg-subtle">
            Sent only to your selected provider, only when you send a message.
          </p>
        </Card>
        <Disclaimer />
      </div>
    </div>
  );
}
