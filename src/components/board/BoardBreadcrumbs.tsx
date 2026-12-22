import { projectName } from "../../features/storage/desktop-storage";
import { useTranslation } from "../../hooks/use-translation";
import { Fragment, useState } from "react";
import { useAtomValue, useSetAtom } from "jotai";
import type { Board } from "../../features/boards/types";
import { getGroupPath } from "../../features/search/search-utils";
import { groupsAtom, expandedGroupIdsAtom } from "../../store/group-atoms";
import { activePanelAtom, vaultRevealGroupIdAtom } from "../../store/layout-atoms";
import { searchQueryAtom } from "../../store/search-atoms";
import { renameBoardAtom } from "../../store/board-atoms";
import { InlineNameInput } from "../explorer/InlineNameInput";

export function BoardBreadcrumbs({ board }: { board: Board }) {
  const t = useTranslation();
  const groups = useAtomValue(groupsAtom);
  const setExpanded = useSetAtom(expandedGroupIdsAtom);
  const setPanel = useSetAtom(activePanelAtom);
  const setReveal = useSetAtom(vaultRevealGroupIdAtom);
  const setQuery = useSetAtom(searchQueryAtom);
  const renameBoard = useSetAtom(renameBoardAtom);
  const [renaming, setRenaming] = useState(false);
  const path = getGroupPath(board.parentGroupId, groups);

  const reveal = (groupId: string | null) => {
    if (groupId) setExpanded((ids) => [...new Set([...ids, ...getGroupPath(groupId, groups).map((group) => group.id)])]);
    setQuery("");
    setReveal(groupId);
    setPanel("vault");
  };

  return (
    <nav className="board-breadcrumbs" aria-label={t("Board path")}>
      <button type="button" onClick={() => reveal(null)}>{projectName || t("Explorer")}</button>
      {path.map((group) => <Fragment key={group.id}>
        <span aria-hidden="true">/</span>
        <button type="button" onClick={() => reveal(group.id)}>{group.name}</button>
      </Fragment>)}
      <span aria-hidden="true">/</span>
      <h1 aria-current="page" data-writer-overlay={renaming ? "" : undefined} onDoubleClick={() => setRenaming(true)}>
        {renaming ? <InlineNameInput
          initialValue={board.title}
          onSave={(title) => {
            renameBoard(board.id, title);
            setRenaming(false);
          }}
          onCancel={() => setRenaming(false)}
        /> : <>
          <span className="board-title-desktop">{board.title || t("Untitled Board")}</span>
          <button type="button" className="board-title-touch" aria-label={t("Rename")} onClick={() => setRenaming(true)}>{board.title || t("Untitled Board")}</button>
        </>}
      </h1>
    </nav>
  );
}
