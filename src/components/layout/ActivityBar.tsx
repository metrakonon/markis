import type { ReactNode } from "react";
import { useAtom, useAtomValue, useSetAtom } from "jotai";
import {
  activePanelAtom,
  workspaceGroupIdAtom,
  activeDocumentAtom,
} from "../../store/layout-atoms";
import type { ActivePanel } from "../../store/layout-atoms";
import { createNoteAtom, notesReadyAtom } from "../../store/note-atoms";
import { editingPlacementIdAtom } from "../../store/board-atoms";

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
  const [activeDocument, setActiveDocument] = useAtom(activeDocumentAtom);
  const setEditingPlacement = useSetAtom(editingPlacementIdAtom);
  const workspaceGroupId = useAtomValue(workspaceGroupIdAtom);
  const notesReady = useAtomValue(notesReadyAtom);
  const createNote = useSetAtom(createNoteAtom);

  const togglePanel = (panel: Exclude<ActivePanel, null>) => {
    setActivePanel((current) => (current === panel ? null : panel));
  };

  return (
    <nav
      aria-label="Application navigation"
      className="flex w-12 shrink-0 flex-col items-center gap-1 border-r border-border bg-surface py-2"
    >
      <ActivityButton
        label={workspaceGroupId ? "Workspace" : "Workspace — not selected"}
        active={activePanel === "workspace"}
        onClick={() => togglePanel("workspace")}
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
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <path d="M9 3v18M9 9h12" />
        </svg>
      </ActivityButton>

      <ActivityButton
        label="Vault"
        active={activePanel === "vault"}
        onClick={() => togglePanel("vault")}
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
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <path d="M3 9h18M10 14h4" />
        </svg>
      </ActivityButton>

      <ActivityButton
        label="Board"
        active={activeDocument === "board"}
        onClick={() => {
          if (activeDocument !== "board") setEditingPlacement(null);
          setActiveDocument("board");
        }}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" className="h-5 w-5" aria-hidden="true">
          <rect x="3" y="3" width="7" height="10" rx="1" />
          <rect x="14" y="5" width="7" height="6" rx="1" />
          <rect x="12" y="15" width="8" height="6" rx="1" />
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
        <ActivityButton label="Appearance" active={activePanel === "appearance"} onClick={() => togglePanel("appearance")}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden="true">
            <path d="M12 3a9 9 0 1 0 0 18h1a2 2 0 0 0 1.4-3.4 1.5 1.5 0 0 1 1.1-2.6H17a4 4 0 0 0 4-4c0-4.4-4-8-9-8Z" />
            <circle cx="7.5" cy="10" r="0.75" />
            <circle cx="10.5" cy="6.5" r="0.75" />
            <circle cx="15" cy="7.5" r="0.75" />
          </svg>
        </ActivityButton>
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
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1 1 0 0 0 .2 1.1l-1.8 1.8a1 1 0 0 0-1.1-.2l-1.3.5-.5 1.4h-2.6l-.5-1.4-1.3-.5a1 1 0 0 0-1.1.2l-1.8-1.8a1 1 0 0 0 .2-1.1l-.5-1.3L5 13.2v-2.4l1.4-.5.5-1.3a1 1 0 0 0-.2-1.1l1.8-1.8a1 1 0 0 0 1.1.2l1.3-.5.5-1.4h2.6l.5 1.4 1.3.5a1 1 0 0 0 1.1-.2l1.8 1.8a1 1 0 0 0-.2 1.1l.5 1.3 1.4.5v2.4l-1.4.5Z" />
          </svg>
        </ActivityButton>
      </div>
    </nav>
  );
}
