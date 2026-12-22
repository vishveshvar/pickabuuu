import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";

export interface FaqItem {
  q: string;
  a: string;
}

export function FaqAccordion({ items }: { items: FaqItem[] }) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  if (!items || items.length === 0) return null;

  return (
    <div className="space-y-3">
      {items.map((item, i) => (
        <div
          key={i}
          className="border border-border rounded-xl overflow-hidden bg-card transition-colors hover:border-primary/40 hover:shadow-card"
        >
          <button
            onClick={() => setOpenIndex(openIndex === i ? null : i)}
            className="w-full flex items-center justify-between p-4 text-left hover:bg-secondary/50 transition-colors"
          >
            <span className="font-medium text-base text-foreground pr-4">{item.q}</span>
            {openIndex === i ? (
              <ChevronUp className="h-4 w-4 text-primary shrink-0" />
            ) : (
              <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0" />
            )}
          </button>
          {openIndex === i && (
            <div className="px-4 pb-4 text-sm text-muted-foreground leading-relaxed border-t border-border/60 pt-3">
              {item.a}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
