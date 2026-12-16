import { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import { useAtomValue, useSetAtom } from "jotai";
import { isMobileLayout } from "../../features/layout/mobile-layout";
import { getGroupPath } from "../../features/search/search-utils";
import { useTranslation } from "../../hooks/use-translation";
import { addNoteToBoardAtom } from "../../store/board-atoms";
import { boardsAtom } from "../../store/board-library-atoms";
import { groupsAtom } from "../../store/group-atoms";
import { activePanelAtom } from "../../store/layout-atoms";

export function AddToBoardDialog({ noteId, onClose }: { noteId: string; onClose: () => void }) {
  const t = useTranslation();
  const dialog = useRef<HTMLDialogElement>(null);
  const label = useId();
  const boards = useAtomValue(boardsAtom);
  const groups = useAtomValue(groupsAtom);
  const add = useSetAtom(addNoteToBoardAtom);
  const setPanel = useSetAtom(activePanelAtom);

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  const choose = (boardId: string | null) => {
    add(noteId, boardId);
    onClose();
    if (isMobileLayout()) setPanel(null);
  };

  return createPortal(
    <dialog ref={dialog} aria-labelledby={label} onCancel={onClose}
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-xl border border-border bg-surface p-4 text-foreground shadow-xl backdrop:bg-black/60">
      <h2 id={label} className="mb-2 font-semibold">{t("Add to board")}</h2>
      <div className="flex max-h-[50vh] flex-col overflow-y-auto">
        {boards.map((board) => {
          const path = getGroupPath(board.parentGroupId, groups).map(({ name }) => name);
          return <button key={board.id} type="button" className="min-h-11 shrink-0 rounded-md px-2 text-left break-words hover:bg-surface-hover"
            onClick={() => choose(board.id)}>{[...path, board.title || t("Untitled")].join(" / ")}</button>;
        })}
      </div>
      <div className="mt-2 flex justify-between">
        <button type="button" className="min-h-11 rounded-md bg-primary/20 px-3" onClick={() => choose(null)}>{t("New Board")}</button>
        <button type="button" className="min-h-11 rounded-md px-3 hover:bg-surface-hover" onClick={onClose}>{t("Cancel")}</button>
      </div>
    </dialog>, document.body,
  );
}
