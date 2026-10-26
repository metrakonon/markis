import { useCallback, useState } from "react";
import type { Board } from "../../features/boards/types";
import { useDeleteItem } from "../../hooks/use-delete-item";
import { BoardBreadcrumbs } from "./BoardBreadcrumbs";
import { ContextMenu } from "../ui/ContextMenu";
import { DeleteItemDialog } from "../ui/DeleteItemDialog";

export function BoardNavigation({ board }: { board: Board }) {
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  const closeMenu = useCallback(() => setMenu(null), []);
  const deletion = useDeleteItem();

  return <>
    <div className="board-navigation board-floating-panel" data-board-overlay onPointerDown={(event) => event.stopPropagation()}>
      <BoardBreadcrumbs board={board} />
      <button type="button" aria-label="Board actions" title="Board actions" aria-haspopup="menu" aria-expanded={!!menu} onClick={(event) => {
        const bounds = event.currentTarget.getBoundingClientRect();
        setMenu(menu ? null : { x: bounds.left, y: bounds.bottom + 8 });
      }}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.5" /><circle cx="12" cy="12" r="1.5" /><circle cx="19" cy="12" r="1.5" /></svg>
      </button>
    </div>
    {menu && <ContextMenu x={menu.x} y={menu.y} onClose={closeMenu} compact items={[
      { label: "Delete board", danger: true, onClick: () => deletion.requestDelete({ id: board.id, type: "board" }) },
    ]} />}
    <DeleteItemDialog item={deletion.itemToDelete} name={deletion.deleteTargetName} onConfirm={deletion.confirmDelete} onCancel={deletion.cancelDelete} />
  </>;
}
