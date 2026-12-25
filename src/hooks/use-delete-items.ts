import { useState } from "react";
import { useAtomValue, useSetAtom } from "jotai";
import type { ExplorerItem } from "../features/explorer/types";
import { notesAtom, deleteNoteAtom } from "../store/note-atoms";
import { groupsAtom, deleteGroupTreeAtom } from "../store/group-atoms";
import { boardsAtom } from "../store/board-library-atoms";
import { deleteBoardAtom } from "../store/board-atoms";

export function useDeleteItems() {
  const [itemsToDelete, setItemsToDelete] = useState<ExplorerItem[]>([]);
  const notes = useAtomValue(notesAtom);
  const groups = useAtomValue(groupsAtom);
  const boards = useAtomValue(boardsAtom);
  const deleteNote = useSetAtom(deleteNoteAtom);
  const deleteBoard = useSetAtom(deleteBoardAtom);
  const deleteGroupTree = useSetAtom(deleteGroupTreeAtom);
  const [first] = itemsToDelete;
  const deleteTargetName = first?.type === "group"
    ? groups.find((group) => group.id === first.id)?.name
    : first?.type === "board"
      ? boards.find((board) => board.id === first.id)?.title
      : notes.find((note) => note.id === first?.id)?.title;

  return {
    itemsToDelete,
    deleteTargetName,
    requestDelete: setItemsToDelete,
    cancelDelete: () => setItemsToDelete([]),
    confirmDelete: () => {
      for (const { id, type } of itemsToDelete) {
        if (type === "group") deleteGroupTree(id);
        else if (type === "board") deleteBoard(id);
        else deleteNote(id);
      }
      setItemsToDelete([]);
    },
  };
}
