import { useTranslation } from "../../hooks/use-translation";
import type { Theme } from "../../themes/types";

export function ThemeOption({ theme, selected, onSelect }: { theme: Theme; selected: boolean; onSelect: () => void }) {
  const t = useTranslation();
  const colors = theme.colors;
  const noteBackground = theme.note.background === "var(--surface)" ? colors.surface : theme.note.background;

  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      className={`min-w-0 cursor-pointer rounded-lg border p-2 text-left focus-visible:outline-2 focus-visible:outline-primary ${selected ? "border-primary bg-primary/10" : "border-border hover:bg-surface-hover"}`}
    >
      <span aria-hidden="true" className="mb-2 flex h-12 overflow-hidden rounded border" style={{ background: colors.background, borderColor: colors.border }}>
        <span className="w-1/4 border-r" style={{ background: colors.surface, borderColor: colors.border }} />
        <span className="m-2 flex flex-1 flex-col gap-1 rounded border p-1" style={{ background: noteBackground, borderColor: colors.border }}>
          <span className="h-1 w-2/3 rounded" style={{ background: colors.primary }} />
          <span className="h-1 w-full rounded" style={{ background: colors.foreground }} />
          <span className="h-1 w-1/2 rounded" style={{ background: colors.muted }} />
        </span>
      </span>
      <span className="block text-xs font-medium text-foreground">{t(theme.name)}</span>
    </button>
  );
}
