import { atom } from "jotai";
import { getGroupPath, searchVault } from "../features/search/search-utils";
import {
  expandedGroupIdsAtom,
  groupsAtom,
  groupsReadyAtom,
} from "./group-atoms";
import { activePanelAtom, vaultRevealGroupIdAtom } from "./layout-atoms";
import { notesAtom, notesReadyAtom, selectedNoteIdAtom } from "./note-atoms";
import { boardsAtom, boardsReadyAtom } from "./board-library-atoms";
import { selectBoardAtom } from "./board-atoms";

export const searchQueryAtom = atom("");

export const searchReadyAtom = atom(
  (get) => get(notesReadyAtom) && get(groupsReadyAtom) && get(boardsReadyAtom),
);

export const searchResultsAtom = atom((get) =>
  searchVault(get(searchQueryAtom), get(notesAtom), get(groupsAtom), get(boardsAtom)),
);

export const openSearchResultAtom = atom(
  null,
  (get, set, result: { id: string; kind: "note" | "board" | "group" }) => {
    if (result.kind === "board") {
      set(selectBoardAtom, result.id);
      return;
    }
    if (result.kind === "note") {
      if (get(notesAtom).some((note) => note.id === result.id)) {
        set(selectedNoteIdAtom, result.id);
      }

      return;
    }

    const groups = get(groupsAtom);

    if (!groups.some((group) => group.id === result.id)) return;

    const path = getGroupPath(result.id, groups);

    set(expandedGroupIdsAtom, (ids) => [
      ...new Set([...ids, ...path.map((group) => group.id)]),
    ]);

    set(searchQueryAtom, "");
    set(vaultRevealGroupIdAtom, result.id);
    set(activePanelAtom, "vault");
  },
);
