import type { ReactNode } from "react";
import { useAtom, useAtomValue, useSetAtom } from "jotai";
import { activePanelAtom } from "../../store/layout-atoms";
import type { ActivePanel } from "../../store/layout-atoms";
import { createNoteAtom, notesReadyAtom } from "../../store/note-atoms";

type ActivityButtonProps = {
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
};

function ActivityButton({
  label,
  active = false,
  disabled = false,
  onClick,
  children,
}: ActivityButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
      className={`relative flex h-11 w-11 cursor-pointer items-center justify-center rounded-md transition-colors hover:bg-surface-hover disabled:cursor-not-allowed disabled:opacity-40 ${
        active ? "text-primary" : "text-muted hover:text-foreground"
      }`}
    >
      {active && (
        <span className="absolute top-2 bottom-2 left-0 w-0.5 rounded-full bg-primary" />
      )}
      {children}
    </button>
  );
}

export function ActivityBar() {
  const [activePanel, setActivePanel] = useAtom(activePanelAtom);
  const createNote = useSetAtom(createNoteAtom);
  const notesReady = useAtomValue(notesReadyAtom);

  const togglePanel = (panel: Exclude<ActivePanel, null>) => {
    setActivePanel((current) => (current === panel ? null : panel));
  };

  return (
    <nav
      aria-label="Application navigation"
      className="flex w-12 shrink-0 flex-col items-center gap-1 border-r border-border bg-surface py-2"
    >
      <ActivityButton
        label="Explorer"
        active={activePanel === "explorer"}
        onClick={() => togglePanel("explorer")}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-5 w-5"
          aria-hidden="true"
        >
          <rect x="7" y="3" width="12" height="15" rx="1.5" />
          <path d="M5 7H4a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-1" />
        </svg>
      </ActivityButton>

      <ActivityButton
        label="Search"
        active={activePanel === "search"}
        onClick={() => togglePanel("search")}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          className="h-5 w-5"
          aria-hidden="true"
        >
          <circle cx="10.8" cy="10.8" r="6.8" />
          <path d="m16 16 5 5" />
        </svg>
      </ActivityButton>

      <ActivityButton
        label="Quick Note"
        disabled={!notesReady}
        onClick={() => createNote()}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          className="h-5 w-5"
          aria-hidden="true"
        >
          <path d="M12 5v14M5 12h14" />
        </svg>
      </ActivityButton>

      <div className="mt-auto">
        <ActivityButton label="Settings" disabled onClick={() => {}}>
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-5 w-5"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="4" />
            <path d="M19 12a7 7 0 0 0-.1-1l2-1.6-2-3.5-2.5 1a8 8 0 0 0-1.8-1L14.2 3h-4.4l-.4 2.9a8 8 0 0 0-1.8 1l-2.5-1-2 3.5 2.5-1a8 8 0 0 0 0 2l-2 1.6 2 3.5 2.5-1a8 8 0 0 0 1.8 1l.4 2.9h4.4l.4-2.9a8 8 0 0 0 1.8-1l2.5 1 2-3.5-2-1.6a7 7 0 0 0 .1-1Z" />
          </svg>
        </ActivityButton>
      </div>
    </nav>
  );
}
