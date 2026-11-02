import type { ComponentProps } from "react";
import { useBoardHistory } from "../../hooks/use-board-history";
import { DrawingTools } from "../drawing/DrawingTools";
import { BoardBackgroundButton } from "./BoardBackgroundButton";

type Props = Omit<ComponentProps<typeof DrawingTools>, "history">;

export function BoardDrawingTools(props: Props) {
  const history = useBoardHistory();
  return <DrawingTools {...props} trailingControls={<>
    <span className="board-controls-divider" aria-hidden="true" />
    <BoardBackgroundButton />
    <span className="board-controls-divider" aria-hidden="true" />
  </>} history={history} />;
}
