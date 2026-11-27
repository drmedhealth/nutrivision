import { cn } from "@/lib/utils/cn";

/** Readable long-form text block for static pages (privacy, terms, support). */
export function Prose({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "glass max-w-3xl space-y-4 rounded-card p-5 text-sm leading-relaxed text-fg-muted sm:p-8 sm:text-base",
        "[&_a]:text-accent [&_a]:underline [&_a]:underline-offset-2 [&_h2]:mt-8 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-fg [&_h2:first-child]:mt-0 [&_li]:ml-5 [&_li]:list-disc [&_strong]:text-fg [&_ul]:space-y-1.5",
        className,
      )}
    >
      {children}
    </div>
  );
}
