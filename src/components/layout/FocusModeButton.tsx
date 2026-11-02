import { useTranslation } from "../../hooks/use-translation";
import { useAtom } from "jotai";
import { writerModeAtom } from "../../store/layout-atoms";

export function FocusModeButton() {
  const t = useTranslation();
  const [enabled, setEnabled] = useAtom(writerModeAtom);
  const label = enabled ? "Exit focus mode" : "Focus mode";

  return (
    <button type="button" aria-label={t(label)} title={t(label)} aria-pressed={enabled}
      onMouseDown={(event) => event.preventDefault()}
      onClick={() => setEnabled(!enabled)}
      className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-md hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-primary ${enabled ? "bg-primary/20 text-primary" : "text-muted hover:text-foreground"}`}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5" />
      </svg>
    </button>
  );
}
