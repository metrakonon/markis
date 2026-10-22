import { useEffect, useMemo } from "react";
import { EditorContext } from "@tiptap/react";
import { useAtomValue, useSetAtom } from "jotai";
import { useNoteEditor } from "../../hooks/use-note-editor";
import { activePanelAtom, focusModeAtom, activeDocumentAtom, selectedBoardIdAtom } from "../../store/layout-atoms";
import { BoardView } from "../board/BoardView";
import { AppHeader } from "./AppHeader";
import { ActivityBar } from "./ActivityBar";
import { SidePanel } from "./SidePanel";
import { MainContent } from "./MainContent";

export function AppLayout() {
  const editor = useNoteEditor();
  const editorContext = useMemo(() => ({ editor }), [editor]);

  const focusMode = useAtomValue(focusModeAtom);
  const setFocusMode = useSetAtom(focusModeAtom);
  const activePanel = useAtomValue(activePanelAtom);
  const activeDocument = useAtomValue(activeDocumentAtom);
  const selectedBoardId = useAtomValue(selectedBoardIdAtom);

  useEffect(() => {
    if (!focusMode) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setFocusMode(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [focusMode, setFocusMode]);

  return (
    <EditorContext.Provider value={editorContext}>
      <div className="flex h-dvh flex-col overflow-hidden bg-background text-foreground">
        {!focusMode && <AppHeader />}

        <div className="flex min-h-0 flex-1">
          {!focusMode && <ActivityBar />}

          {!focusMode && activePanel && <SidePanel />}

          {activeDocument === "board" ? <BoardView key={selectedBoardId} /> : <MainContent />}
        </div>

        {focusMode && (
          <div className="group fixed top-0 right-0 z-50 flex h-20 w-32 items-start justify-end p-4">
            <button
              type="button"
              onClick={() => setFocusMode(false)}
              className="cursor-pointer rounded-lg border border-border bg-surface px-3 py-2 text-sm text-muted opacity-0 transition-opacity duration-200 group-hover:opacity-100 focus-visible:opacity-100 hover:text-foreground"
            >
              Exit Focus
            </button>
          </div>
        )}
      </div>
    </EditorContext.Provider>
  );
}
