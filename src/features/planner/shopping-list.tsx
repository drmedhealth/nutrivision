"use client";

import { ClipboardCopy, ShoppingBasket } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { cn } from "@/lib/utils/cn";
import type { ShoppingItem } from "./parse-plan";

export function ShoppingList({ items }: { items: ShoppingItem[] }) {
  const [checked, setChecked] = useState<Set<string>>(() => new Set());
  const groups = useMemo(() => {
    const map = new Map<string, ShoppingItem[]>();
    for (const item of items) map.set(item.category, [...(map.get(item.category) ?? []), item]);
    return [...map.entries()];
  }, [items]);

  const copy = async () => {
    const text = groups
      .map(
        ([cat, list]) =>
          `${cat}\n${list.map((i) => `- ${i.name}${i.quantity ? `: ${i.quantity}` : ""}`).join("\n")}`,
      )
      .join("\n\n");
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Shopping list copied");
    } catch {
      toast.error("Clipboard access was blocked");
    }
  };

  return (
    <Card>
      <CardHeader
        icon={<ShoppingBasket className="size-5" aria-hidden="true" />}
        title="Shopping list"
        description={`${checked.size} of ${items.length} items checked`}
        action={
          <Button variant="secondary" size="sm" onClick={copy}>
            <ClipboardCopy className="size-4" aria-hidden="true" /> Copy
          </Button>
        }
      />
      <div className="grid gap-5 sm:grid-cols-2">
        {groups.map(([category, list]) => (
          <fieldset key={category}>
            <legend className="mb-2 text-xs font-semibold tracking-wider text-fg-subtle uppercase">
              {category}
            </legend>
            <ul className="space-y-1">
              {list.map((item) => {
                const id = `${category}:${item.name}`;
                const on = checked.has(id);
                return (
                  <li key={id}>
                    <label className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-1.5 text-sm hover:bg-surface-2">
                      <input
                        type="checkbox"
                        checked={on}
                        onChange={() =>
                          setChecked((prev) => {
                            const next = new Set(prev);
                            if (next.has(id)) next.delete(id);
                            else next.add(id);
                            return next;
                          })
                        }
                        className="size-4 accent-[var(--accent)]"
                      />
                      <span
                        className={cn("flex-1", on ? "text-fg-subtle line-through" : "text-fg")}
                      >
                        {item.name}
                      </span>
                      {item.quantity ? (
                        <span className="text-xs text-fg-muted">{item.quantity}</span>
                      ) : null}
                    </label>
                  </li>
                );
              })}
            </ul>
          </fieldset>
        ))}
      </div>
    </Card>
  );
}
