import { useState } from "react";
import { useAtomValue, useSetAtom } from "jotai";
import type { ExplorerItem } from "../features/explorer/types";
import { notesAtom, deleteNoteAtom } from "../store/note-atoms";
import { groupsAtom, deleteGroupTreeAtom } from "../store/group-atoms";
import { boardsAtom } from "../store/board-library-atoms";
import { deleteBoardAtom } from "../store/board-atoms";

export function useDeleteItem() {
  const [itemToDelete, setItemToDelete] = useState<ExplorerItem | null>(null);
  const notes = useAtomValue(notesAtom);
  const groups = useAtomValue(groupsAtom);
  const boards = useAtomValue(boardsAtom);
  const deleteNote = useSetAtom(deleteNoteAtom);
  const deleteBoard = useSetAtom(deleteBoardAtom);
  const deleteGroupTree = useSetAtom(deleteGroupTreeAtom);
  const deleteTargetName = itemToDelete?.type === "group"
    ? groups.find((group) => group.id === itemToDelete.id)?.name
    : itemToDelete?.type === "board"
      ? boards.find((board) => board.id === itemToDelete.id)?.title
      : notes.find((note) => note.id === itemToDelete?.id)?.title;

  return {
    itemToDelete,
    deleteTargetName,
    requestDelete: setItemToDelete,
    cancelDelete: () => setItemToDelete(null),
    confirmDelete: () => {
      if (!itemToDelete) return;
      if (itemToDelete.type === "group") deleteGroupTree(itemToDelete.id);
      else if (itemToDelete.type === "board") deleteBoard(itemToDelete.id);
      else deleteNote(itemToDelete.id);
      setItemToDelete(null);
    },
  };
}
