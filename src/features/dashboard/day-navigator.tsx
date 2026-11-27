"use client";

import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { monthGrid, shiftMonth } from "@/lib/utils/calendar";
import { cn } from "@/lib/utils/cn";
import { addDays, dayStart, relativeDayLabel } from "@/lib/utils/date";

const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

function MonthCalendar({
  selected,
  today,
  loggedDays,
  onPick,
}: {
  selected: string;
  today: string;
  loggedDays: ReadonlySet<string>;
  onPick: (day: string) => void;
}) {
  const start = dayStart(selected);
  const [view, setView] = useState({ year: start.getFullYear(), month: start.getMonth() });
  const weeks = monthGrid(view.year, view.month);
  const title = new Date(view.year, view.month, 1).toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
  });
  const atCurrentMonth =
    `${view.year}-${String(view.month + 1).padStart(2, "0")}` >= today.slice(0, 7);

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <Button
          variant="ghost"
          size="icon"
          aria-label="Previous month"
          onClick={() => setView(shiftMonth(view.year, view.month, -1))}
        >
          <ChevronLeft className="size-5" aria-hidden="true" />
        </Button>
        <p className="font-semibold" aria-live="polite">
          {title}
        </p>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Next month"
          disabled={atCurrentMonth}
          onClick={() => setView(shiftMonth(view.year, view.month, 1))}
        >
          <ChevronRight className="size-5" aria-hidden="true" />
        </Button>
      </div>
      <table className="w-full table-fixed text-center text-sm" role="grid" aria-label={title}>
        <thead>
          <tr>
            {WEEKDAYS.map((d) => (
              <th key={d} scope="col" className="pb-1 text-xs font-medium text-fg-subtle">
                {d}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((week, i) => (
            <tr key={i}>
              {week.map((day, j) => {
                if (!day) return <td key={j} />;
                const future = day > today;
                const logged = loggedDays.has(day);
                const isSelected = day === selected;
                return (
                  <td key={day} className="p-0.5">
                    <button
                      type="button"
                      disabled={future}
                      onClick={() => onPick(day)}
                      aria-pressed={isSelected}
                      aria-label={`${dayStart(day).toLocaleDateString(undefined, { dateStyle: "full" })}${logged ? ", has meals" : ""}`}
                      className={cn(
                        "relative inline-flex size-10 items-center justify-center rounded-xl tabular-nums transition-colors disabled:opacity-35",
                        isSelected
                          ? "bg-accent font-semibold text-accent-fg"
                          : day === today
                            ? "border border-accent text-fg hover:bg-surface-2"
                            : "text-fg hover:bg-surface-2",
                      )}
                    >
                      {Number(day.slice(8))}
                      {logged ? (
                        <span
                          aria-hidden="true"
                          className={cn(
                            "absolute bottom-1 size-1 rounded-full",
                            isSelected ? "bg-accent-fg" : "bg-accent-2",
                          )}
                        />
                      ) : null}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-3 text-xs text-fg-subtle">Dots mark days with logged meals.</p>
    </div>
  );
}

/** Previous / next day, a calendar picker and a jump back to today. */
export function DayNavigator({
  day,
  today,
  loggedDays,
  onChange,
}: {
  day: string;
  today: string;
  loggedDays: readonly string[];
  onChange: (day: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const isToday = day === today;
  return (
    <nav aria-label="Choose a day" className="flex flex-wrap items-center gap-2">
      <Button
        variant="outline"
        size="icon"
        aria-label="Previous day"
        onClick={() => onChange(addDays(day, -1))}
      >
        <ChevronLeft className="size-5" aria-hidden="true" />
      </Button>
      <Button variant="outline" onClick={() => setOpen(true)} aria-haspopup="dialog">
        <CalendarDays className="size-4" aria-hidden="true" />
        <span aria-live="polite">{relativeDayLabel(day, today)}</span>
      </Button>
      <Button
        variant="outline"
        size="icon"
        aria-label="Next day"
        disabled={isToday || day > today}
        onClick={() => onChange(addDays(day, 1))}
      >
        <ChevronRight className="size-5" aria-hidden="true" />
      </Button>
      {isToday ? null : (
        <Button variant="ghost" size="sm" onClick={() => onChange(today)}>
          Back to today
        </Button>
      )}
      <Dialog open={open} onOpenChange={setOpen} title="Pick a day">
        {open ? (
          <MonthCalendar
            selected={day}
            today={today}
            loggedDays={new Set(loggedDays)}
            onPick={(d) => {
              onChange(d);
              setOpen(false);
            }}
          />
        ) : null}
      </Dialog>
    </nav>
  );
}
