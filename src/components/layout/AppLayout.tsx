import { useMemo } from "react";
import type { ReactNode } from "react";
import { EditorContext } from "@tiptap/react";
import { useAtomValue } from "jotai";
import { useNoteEditor } from "../../hooks/use-note-editor";
import { useWriterMode } from "../../hooks/use-writer-mode";
import { useWriterFullscreen } from "../../hooks/use-writer-fullscreen";
import { activePanelAtom, activeDocumentAtom, selectedBoardIdAtom } from "../../store/layout-atoms";
import { BoardView } from "../board/BoardView";
import { AppHeader } from "./AppHeader";
import { ActivityBar } from "./ActivityBar";
import { SidePanel } from "./SidePanel";
import { MainContent } from "./MainContent";

export function AppLayout({ storageNotice }: { storageNotice: ReactNode }) {
  const editor = useNoteEditor();
  const editorContext = useMemo(() => ({ editor }), [editor]);
  const writer = useWriterMode();
  useWriterFullscreen();
  const activePanel = useAtomValue(activePanelAtom);
  const activeDocument = useAtomValue(activeDocumentAtom);
  const selectedBoardId = useAtomValue(selectedBoardIdAtom);
  const hidden = writer.active && !writer.visible;

  return (
    <EditorContext.Provider value={editorContext}>
      <div className={`app-shell flex h-dvh flex-col overflow-hidden bg-background text-foreground${writer.active ? " is-writer-mode" : ""}`}>
        {storageNotice}
        <div className={`app-header-chrome${hidden ? " is-hidden" : ""}`} data-writer-chrome inert={hidden}>
          <AppHeader />
        </div>
        <div className="app-body flex min-h-0 flex-1">
          <div className={`app-navigation${hidden ? " is-hidden" : ""}`} data-writer-chrome inert={hidden}>
            <ActivityBar />
            {activePanel && <SidePanel />}
          </div>
          {activeDocument === "board" ? <BoardView key={selectedBoardId} /> : <MainContent />}
        </div>
      </div>
    </EditorContext.Provider>
  );
}
