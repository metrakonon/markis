import { useAtomValue, useSetAtom } from "jotai";
import { isMobileLayout } from "../../features/layout/mobile-layout";
import { useTranslation } from "../../hooks/use-translation";
import { addNotesToBoardAtom } from "../../store/board-atoms";
import { boardsAtom } from "../../store/board-library-atoms";
import { activePanelAtom } from "../../store/layout-atoms";
import { DocumentPicker } from "../ui/DocumentPicker";
import { PickerDialog } from "../ui/PickerDialog";

export function AddToBoardDialog({ noteIds, onClose }: { noteIds: string[]; onClose: () => void }) {
  const t = useTranslation();
  const boards = useAtomValue(boardsAtom);
  const add = useSetAtom(addNotesToBoardAtom);
  const setPanel = useSetAtom(activePanelAtom);

  const choose = (boardId: string | null) => {
    add(noteIds, boardId);
    onClose();
    if (isMobileLayout()) setPanel(null);
  };

  return (
    <PickerDialog title={t("Add to board")} onClose={onClose}>
      <DocumentPicker type="board" documents={boards} label={t("Search boards")} emptyText="No boards yet." onChoose={choose} onCreate={() => choose(null)} />
    </PickerDialog>
  );
}
