export interface ShoppingItem {
  name: string;
  quantity: string;
  category: string;
}

/**
 * Extract the "## Shopping list" section of a Markdown meal plan into items.
 * Lines look like "- Rolled oats: 500 g", grouped under "### Category" headings.
 */
export function parseShoppingList(markdown: string): ShoppingItem[] {
  const lines = markdown.split("\n");
  const start = lines.findIndex((l) => /^##\s+shopping list/i.test(l.trim()));
  if (start === -1) return [];
  const items: ShoppingItem[] = [];
  let category = "Other";
  for (const raw of lines.slice(start + 1)) {
    const line = raw.trim();
    if (/^##\s+/.test(line)) break;
    const heading = /^###\s+(.+)$/.exec(line);
    if (heading?.[1]) {
      category = heading[1].trim();
      continue;
    }
    const bullet = /^[-*•]\s+(.+)$/.exec(line);
    if (!bullet?.[1]) continue;
    const text = bullet[1].replace(/\*\*/g, "").trim();
    const sep = text.indexOf(":");
    items.push(
      sep > 0
        ? { name: text.slice(0, sep).trim(), quantity: text.slice(sep + 1).trim(), category }
        : { name: text, quantity: "", category },
    );
  }
  return items;
}

/** The plan without its shopping list (rendered separately as a checklist). */
export function stripShoppingList(markdown: string): string {
  const lines = markdown.split("\n");
  const start = lines.findIndex((l) => /^##\s+shopping list/i.test(l.trim()));
  if (start === -1) return markdown;
  const rest = lines.slice(start + 1);
  const next = rest.findIndex((l) => /^##\s+/.test(l.trim()));
  return [...lines.slice(0, start), ...(next === -1 ? [] : rest.slice(next))].join("\n");
}

export interface PlannedMeal {
  day: number;
  mealType: "breakfast" | "lunch" | "dinner" | "snack";
  title: string;
  kcal: number | null;
  protein: number | null;
  /** The bullet lines under the heading (ingredients). */
  details: string;
}

function mealTypeOf(label: string): PlannedMeal["mealType"] {
  const l = label.toLowerCase();
  if (l.includes("breakfast")) return "breakfast";
  if (l.includes("lunch")) return "lunch";
  if (l.includes("dinner") || l.includes("supper")) return "dinner";
  return "snack";
}

/**
 * Extract planned meals from "## Day N" sections with headings such as
 * "### Breakfast: Overnight oats (~380 kcal, 18 g protein)".
 */
export function parsePlanMeals(markdown: string): PlannedMeal[] {
  const out: PlannedMeal[] = [];
  let day = 0;
  let current: PlannedMeal | null = null;
  const details: string[] = [];
  const flush = () => {
    if (current) out.push({ ...current, details: details.join("\n").trim() });
    current = null;
    details.length = 0;
  };
  for (const raw of markdown.split("\n")) {
    const line = raw.trim();
    const dayMatch = /^##\s+day\s+(\d+)/i.exec(line);
    if (dayMatch?.[1]) {
      flush();
      day = Number(dayMatch[1]);
      continue;
    }
    if (/^##\s+/.test(line)) {
      flush();
      day = 0;
      continue;
    }
    const meal = /^###\s+([^:]+):\s*(.+)$/.exec(line);
    if (meal?.[1] && meal[2] && day > 0) {
      flush();
      const rest = meal[2].replace(/\*\*/g, "");
      const kcal = /~?\s*([\d,]+)\s*kcal/i.exec(rest);
      const protein = /([\d.]+)\s*g\s*protein/i.exec(rest);
      current = {
        day,
        mealType: mealTypeOf(meal[1]),
        title: rest
          .replace(/\s*\([^)]*\)\s*$/, "")
          .trim()
          .slice(0, 80),
        kcal: kcal?.[1] ? Number(kcal[1].replace(/,/g, "")) : null,
        protein: protein?.[1] ? Number(protein[1]) : null,
        details: "",
      };
      continue;
    }
    if (current && /^[-*•]\s+/.test(line)) details.push(line.replace(/^[-*•]\s+/, ""));
    else if (current && /^#{1,3}\s|^\*\*day total/i.test(line)) flush();
  }
  flush();
  return out;
}
