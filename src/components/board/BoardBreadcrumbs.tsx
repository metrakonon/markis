import { projectName } from "../../features/storage/desktop-storage";
import { useTranslation } from "../../hooks/use-translation";
import { Fragment } from "react";
import { useAtomValue, useSetAtom } from "jotai";
import type { Board } from "../../features/boards/types";
import { getGroupPath } from "../../features/search/search-utils";
import { useRevealGroup } from "../../hooks/use-reveal-group";
import { groupsAtom } from "../../store/group-atoms";
import { renameBoardAtom } from "../../store/board-atoms";
import { InlineNameInput } from "../explorer/InlineNameInput";

type BoardBreadcrumbsProps = {
  board: Board;
  titleOnly: boolean;
  renaming: boolean;
  onRenamingChange: (renaming: boolean) => void;
};

export function BoardBreadcrumbs({ board, titleOnly, renaming, onRenamingChange }: BoardBreadcrumbsProps) {
  const t = useTranslation();
  const groups = useAtomValue(groupsAtom);
  const renameBoard = useSetAtom(renameBoardAtom);
  const reveal = useRevealGroup();

  return (
    <nav className="board-breadcrumbs" aria-label={t("Board path")}>
      {!titleOnly && <>
        <button type="button" onClick={() => reveal(null)}>{projectName || t("Explorer")}</button>
        {getGroupPath(board.parentGroupId, groups).map((group) => <Fragment key={group.id}>
          <span aria-hidden="true">/</span>
          <button type="button" onClick={() => reveal(group.id)}>{group.name}</button>
        </Fragment>)}
        <span aria-hidden="true">/</span>
      </>}
      <h1 aria-current="page" onDoubleClick={() => onRenamingChange(true)}>
        {renaming ? <InlineNameInput
          initialValue={board.title}
          onSave={(title) => {
            renameBoard(board.id, title);
            onRenamingChange(false);
          }}
          onCancel={() => onRenamingChange(false)}
        /> : board.title || t("Untitled Board")}
      </h1>
    </nav>
  );
}
