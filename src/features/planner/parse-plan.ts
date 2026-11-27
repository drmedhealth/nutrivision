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
