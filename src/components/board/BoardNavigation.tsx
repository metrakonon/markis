import type { Board } from "../../features/boards/types";
import { BoardBreadcrumbs } from "./BoardBreadcrumbs";

export function BoardNavigation({ board }: { board: Board }) {
  return (
    <div className="board-navigation board-floating-panel" data-board-overlay onPointerDown={(event) => event.stopPropagation()}>
      <BoardBreadcrumbs board={board} />
    </div>
  );
}
