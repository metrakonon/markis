import { useTranslation } from "../../hooks/use-translation";
import { useState } from "react";

function normalizeHexColor(value: string): string | null {
  const hex = value.trim().replace(/^#/, "");
  if (/^[\da-f]{6}$/i.test(hex)) return `#${hex.toLowerCase()}`;
  if (/^[\da-f]{3}$/i.test(hex)) return `#${[...hex].map((character) => character.repeat(2)).join("").toLowerCase()}`;
  return null;
}

export function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (color: string) => void }) {
  const t = useTranslation();
  const [draft, setDraft] = useState<string | null>(null);
  const color = normalizeHexColor(value)!;

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 py-1">
      <span className="text-xs text-foreground">{t(label)}</span>
      <div className="flex items-center gap-2">
        <input
          type="color"
          aria-label={t("{label} color", { label: t(label) })}
          value={color}
          onChange={(event) => {
            setDraft(null);
            onChange(event.target.value);
          }}
          className="h-8 w-8 cursor-pointer rounded border border-border bg-background p-0.5"
        />
        <input
          type="text"
          aria-label={t("{label} hex", { label: t(label) })}
          aria-invalid={draft !== null && normalizeHexColor(draft) === null}
          value={draft ?? color}
          spellCheck={false}
          autoComplete="off"
          onChange={(event) => {
            const next = event.target.value;
            setDraft(next);
            const normalized = normalizeHexColor(next);
            if (normalized) onChange(normalized);
          }}
          onBlur={() => setDraft(null)}
          onKeyDown={(event) => {
            if (event.key === "Enter") event.currentTarget.blur();
            if (event.key === "Escape") setDraft(null);
          }}
          className="h-8 w-24 rounded border border-border bg-background px-2 font-mono text-xs text-foreground outline-none focus-visible:border-primary"
        />
      </div>
    </div>
  );
}
