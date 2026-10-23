import type { ComponentProps } from "react";
import { useBoardHistory } from "../../hooks/use-board-history";
import { DrawingTools } from "../drawing/DrawingTools";

type Props = Omit<ComponentProps<typeof DrawingTools>, "history">;

export function BoardDrawingTools(props: Props) {
  const history = useBoardHistory();
  return <DrawingTools {...props} history={history} />;
}
