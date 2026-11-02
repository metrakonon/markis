import { useTranslation } from "../../hooks/use-translation";
import { useAtomValue, useSetAtom } from "jotai";
import { fullscreenActiveAtom, fullscreenBusyAtom, toggleFullscreenAtom } from "../../store/fullscreen-atoms";

export function FullscreenButton() {
  const t = useTranslation();
  const enabled = useAtomValue(fullscreenActiveAtom);
  const busy = useAtomValue(fullscreenBusyAtom);
  const toggleFullscreen = useSetAtom(toggleFullscreenAtom);
  const label = enabled ? "Exit fullscreen" : "Fullscreen";

  return (
    <button type="button" aria-label={t(label)} title={t(label)} aria-pressed={enabled} disabled={busy}
      onMouseDown={(event) => event.preventDefault()}
      onClick={() => { void toggleFullscreen(); }}
      className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-md hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-default disabled:opacity-50 ${enabled ? "bg-primary/20 text-primary" : "text-muted hover:text-foreground"}`}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" />
      </svg>
    </button>
  );
}
