import { useAtom, useSetAtom } from "jotai";
import { writerModeAtom } from "../../store/layout-atoms";
import { requestWriterFullscreenAtom } from "../../store/writer-fullscreen-atoms";

export function WriterModeButton() {
  const [enabled, setEnabled] = useAtom(writerModeAtom);
  const requestFullscreen = useSetAtom(requestWriterFullscreenAtom);
  const label = enabled ? "Exit Writer Mode" : "Writer Mode";

  return (
    <button type="button" aria-label={label} title={label} aria-pressed={enabled}
      onMouseDown={(event) => event.preventDefault()}
      onClick={() => {
        setEnabled(!enabled);
        if (!enabled) requestFullscreen();
      }}
      className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-md hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-primary ${enabled ? "bg-primary/20 text-primary" : "text-muted hover:text-foreground"}`}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" />
      </svg>
    </button>
  );
}
