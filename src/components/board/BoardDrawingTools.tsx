import { useTranslation } from "../../hooks/use-translation";
import type { ComponentProps } from "react";
import { useMobileLayout } from "../../hooks/use-mobile-layout";
import { useEditHistory } from "../../hooks/use-edit-history";
import { DrawingTools } from "../drawing/DrawingTools";
import { useAtomValue, useSetAtom } from "jotai";
import { boardAtom } from "../../store/board-state-atoms";
import { changeBoardContentAtom } from "../../store/board-history-atoms";
import { ColorButton } from "../appearance/ColorButton";

type Props = Omit<ComponentProps<typeof DrawingTools>, "history" | "panControl"> & { onPan: () => void };

export function BoardDrawingTools({ onPan, ...props }: Props) {
  const t = useTranslation();
  const mobile = useMobileLayout();
  const history = useEditHistory();
  const board = useAtomValue(boardAtom);
  const changeBoard = useSetAtom(changeBoardContentAtom);
  return <DrawingTools {...props} panControl={
    <button type="button" aria-label={t("Pan")} title={t("Pan (hold Space)")} aria-pressed={props.panning} onClick={onPan}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
        <path d="M8 13V6a1.5 1.5 0 0 1 3 0v5-7a1.5 1.5 0 0 1 3 0v7-6a1.5 1.5 0 0 1 3 0v7-4a1.5 1.5 0 0 1 3 0v7a7 7 0 0 1-12 5l-5-6a1.6 1.6 0 0 1 2.4-2z" />
      </svg>
    </button>
  } trailingControls={<>
    {!mobile && <>
      <span className="board-controls-divider" aria-hidden="true" />
      <ColorButton
        value={board?.background?.color}
        onChange={(color) => { if (color !== board?.background?.color) changeBoard({ background: { color } }); }}
        onReset={() => changeBoard({ background: undefined })}
      />
    </>}
    <span className="board-controls-divider" aria-hidden="true" />
  </>} history={history} />;
}
