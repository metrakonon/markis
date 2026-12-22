import { useEffect, useMemo, useSyncExternalStore } from "react";
import type { ReactNode } from "react";
import { EditorContext } from "@tiptap/react";
import { useAtom, useAtomValue } from "jotai";
import { useEditHistoryShortcuts } from "../../hooks/use-edit-history-shortcuts";
import { useNoteEditor } from "../../hooks/use-note-editor";
import { useWriterMode } from "../../hooks/use-writer-mode";
import { useFullscreen } from "../../hooks/use-fullscreen";
import { activePanelAtom, activeDocumentAtom, selectedBoardIdAtom } from "../../store/layout-atoms";
import { BoardView } from "../board/BoardView";
import { AppHeader } from "./AppHeader";
import { SidePanel } from "./SidePanel";
import { MainContent } from "./MainContent";
import { useDeleteItem } from "../../hooks/use-delete-item";
import { selectedNoteIdAtom } from "../../store/note-atoms";
import { DeleteItemDialog } from "../ui/DeleteItemDialog";

import { mobileLayoutQuery, isMobileLayout } from "../../features/layout/mobile-layout";

const subscribeToLayout = (notify: () => void) => {
  const media = window.matchMedia(mobileLayoutQuery);
  media.addEventListener("change", notify);
  return () => media.removeEventListener("change", notify);
};

export function AppLayout({ storageNotice }: { storageNotice: ReactNode }) {
  const editor = useNoteEditor();
  useEditHistoryShortcuts();
  const editorContext = useMemo(() => ({ editor }), [editor]);
  const writer = useWriterMode();
  useFullscreen();
  const [activePanel, setActivePanel] = useAtom(activePanelAtom);
  const mobile = useSyncExternalStore(subscribeToLayout, isMobileLayout);
  const activeDocument = useAtomValue(activeDocumentAtom);
  const selectedBoardId = useAtomValue(selectedBoardIdAtom);
  const selectedNoteId = useAtomValue(selectedNoteIdAtom);
  const deletion = useDeleteItem();
  const hidden = writer.active && !writer.visible;

  useEffect(() => {
    if (!mobile) return;
    const viewport = window.visualViewport;
    if (!viewport) return;
    const update = () => {
      document.documentElement.style.setProperty("--app-height", `${viewport.height}px`);
      document.documentElement.style.setProperty("--app-top", `${viewport.offsetTop}px`);
    };
    update();
    viewport.addEventListener("resize", update);
    viewport.addEventListener("scroll", update);
    return () => {
      viewport.removeEventListener("resize", update);
      viewport.removeEventListener("scroll", update);
      document.documentElement.style.removeProperty("--app-height");
      document.documentElement.style.removeProperty("--app-top");
    };
  }, [mobile]);

  return (
    <EditorContext.Provider value={editorContext}>
      <div className={`app-shell flex h-dvh flex-col overflow-hidden bg-background text-foreground${writer.active ? " is-writer-mode" : ""}`}
        onKeyDownCapture={(event) => {
          if (event.defaultPrevented || event.nativeEvent.isComposing || event.repeat || event.key !== "Delete" || !event.ctrlKey || !event.shiftKey || event.metaKey || event.altKey) return;
          if (activeDocument !== "note" || !selectedNoteId || !(event.target instanceof Element)) return;
          if (!event.target.closest("main, .app-header-chrome") || event.target.closest('[role="dialog"], [role="alertdialog"], [role="menu"]')) return;
          if (document.querySelector('[role="dialog"], [role="alertdialog"], [role="menu"]')) return;
          event.preventDefault();
          event.stopPropagation();
          deletion.requestDelete({ id: selectedNoteId, type: "note" });
        }}
        onKeyDown={(event) => {
          if (mobile && activePanel && event.key === "Escape" && !event.defaultPrevented && !document.querySelector('[role="dialog"], [role="alertdialog"], [role="menu"]')) {
            setActivePanel(null);
          }
          if (event.defaultPrevented || event.key !== "Delete" || event.repeat || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey || !(event.target instanceof Element)) return;
          if (event.target.closest("input, textarea, select, [contenteditable], [role=dialog], [role=alertdialog], [role=menu], .board-view")) return;
          const row = event.target.closest<HTMLElement>("[data-delete-id]");
          const type = row?.dataset.deleteType;
          const id = row?.dataset.deleteId;
          if (id && (type === "note" || type === "board" || type === "group")) {
            event.preventDefault();
            deletion.requestDelete({ id, type });
          } else if (event.target.closest("main") && activeDocument === "note" && selectedNoteId) {
            event.preventDefault();
            deletion.requestDelete({ id: selectedNoteId, type: "note" });
          }
        }}>
        {storageNotice}
        <div className="app-body flex min-h-0 flex-1">
          <div className={`app-navigation${hidden ? " is-hidden" : ""}`} data-writer-chrome inert={hidden}>
            <SidePanel />
          </div>
          <div className="flex min-h-0 min-w-0 flex-1 flex-col" inert={mobile && !!activePanel && !hidden}>
            <div className={`app-header-chrome${hidden ? " is-hidden" : ""}`} data-writer-chrome inert={hidden}>
              <AppHeader />
            </div>
            <div className="flex min-h-0 min-w-0 flex-1">
              {activeDocument === "board" ? <BoardView key={selectedBoardId} /> : <MainContent />}
            </div>
          </div>
        </div>
        <DeleteItemDialog item={deletion.itemToDelete} name={deletion.deleteTargetName} onConfirm={deletion.confirmDelete} onCancel={deletion.cancelDelete} />
      </div>
    </EditorContext.Provider>
  );
}
