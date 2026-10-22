import { Fragment } from "react";
import { useAtomValue, useSetAtom } from "jotai";
import type { Board } from "../../features/boards/types";
import { getGroupPath } from "../../features/search/search-utils";
import { groupsAtom, expandedGroupIdsAtom } from "../../store/group-atoms";
import { activePanelAtom, vaultRevealGroupIdAtom } from "../../store/layout-atoms";
import { searchQueryAtom } from "../../store/search-atoms";

export function BoardBreadcrumbs({ board }: { board: Board }) {
  const groups = useAtomValue(groupsAtom);
  const setExpanded = useSetAtom(expandedGroupIdsAtom);
  const setPanel = useSetAtom(activePanelAtom);
  const setReveal = useSetAtom(vaultRevealGroupIdAtom);
  const setQuery = useSetAtom(searchQueryAtom);
  const path = getGroupPath(board.parentGroupId ?? null, groups);

  const reveal = (groupId: string | null) => {
    if (groupId) setExpanded((ids) => [...new Set([...ids, ...getGroupPath(groupId, groups).map((group) => group.id)])]);
    setQuery("");
    setReveal(groupId);
    setPanel("vault");
  };

  return (
    <nav className="board-breadcrumbs" aria-label="Board path">
      <button type="button" onClick={() => reveal(null)}>Vault</button>
      {path.map((group) => <Fragment key={group.id}>
        <span aria-hidden="true">/</span>
        <button type="button" onClick={() => reveal(group.id)}>{group.name}</button>
      </Fragment>)}
      <span aria-hidden="true">/</span>
      <h1 aria-current="page">{board.title || "Untitled Board"}</h1>
    </nav>
  );
}
