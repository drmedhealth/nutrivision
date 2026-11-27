"use client";

import { Search } from "lucide-react";
import { useEffect, useId, useState } from "react";
import { Spinner } from "@/components/ui/spinner";
import { searchFoods, type FoodCandidate } from "@/lib/food/open-food-facts";

/** Debounced Open Food Facts search; picking a result hands it back for review. */
export function FoodSearch({ onPick }: { onPick: (c: FoodCandidate) => void }) {
  const id = useId();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<FoodCandidate[]>([]);
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) return;
    const ctrl = new AbortController();
    const timer = window.setTimeout(() => {
      setState("loading");
      searchFoods(q, ctrl.signal)
        .then((r) => {
          setResults(r);
          setState("done");
        })
        .catch((err: unknown) => {
          if (ctrl.signal.aborted) return;
          setError(err instanceof Error ? err.message : "Search failed.");
          setState("error");
        });
    }, 400);
    return () => {
      window.clearTimeout(timer);
      ctrl.abort();
    };
  }, [query]);

  const short = query.trim().length < 2;

  return (
    <div className="space-y-3">
      <label htmlFor={id} className="text-sm font-medium text-fg">
        Search Open Food Facts
      </label>
      <div className="relative">
        <Search
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-fg-subtle"
          aria-hidden="true"
        />
        <input
          id={id}
          type="search"
          value={query}
          autoComplete="off"
          placeholder="e.g. greek yogurt, oat milk"
          onChange={(e) => setQuery(e.target.value)}
          className="h-11 w-full rounded-xl border border-border-strong bg-surface-solid pr-10 pl-9 text-fg placeholder:text-fg-subtle"
        />
        {state === "loading" && !short ? (
          <Spinner className="absolute top-1/2 right-3 size-4 -translate-y-1/2 text-accent" />
        ) : null}
      </div>
      <p className="text-xs text-fg-subtle">
        Only your search text is sent to Open Food Facts. Packaged-food data is crowd-sourced, so
        check it against the label.
      </p>
      <div aria-live="polite">
        {state === "error" && !short ? (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        ) : null}
        {state === "done" && !short && results.length === 0 ? (
          <p className="text-sm text-fg-muted">No matches with nutrition data. Try another name.</p>
        ) : null}
        {!short && results.length ? (
          <ul className="max-h-72 space-y-1 overflow-y-auto" aria-label="Search results">
            {results.map((r, i) => (
              <li key={`${r.code}-${i}`}>
                <button
                  type="button"
                  onClick={() => onPick(r)}
                  className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-sm hover:bg-surface-2"
                >
                  <span className="min-w-0">
                    <span className="block truncate font-medium text-fg">{r.name}</span>
                    {r.brand ? (
                      <span className="block truncate text-xs text-fg-muted">{r.brand}</span>
                    ) : null}
                  </span>
                  <span className="shrink-0 text-xs text-fg-muted tabular-nums">
                    {Math.round(r.per100g.calories)} kcal / 100 g
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </div>
  );
}
