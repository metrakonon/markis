import type { CSSProperties } from "react";
import { connectionControlsPosition, type Curve } from "../../features/boards/connection-geometry";
import { useTranslation } from "../../hooks/use-translation";
import { ColorButton } from "../appearance/ColorButton";
import { lineColors } from "../../features/appearance/color-presets";
import { TrashIcon } from "../ui/TrashIcon";

type BoardConnectionActionsProps = {
  curve: Curve;
  color?: string;
  zoom: number;
  onColorChange: (color?: string) => void;
  onRemove: () => void;
};

export function BoardConnectionActions({ curve, color, zoom, onColorChange, onRemove }: BoardConnectionActionsProps) {
  const t = useTranslation();
  const { x, y, placement } = connectionControlsPosition(curve, zoom);
  return (
    <div className="board-connection-controls" data-placement={placement} style={{ left: x, top: y, "--board-control-scale": 1 / zoom } as CSSProperties}>
      <div className="board-placement-actions" role="group" aria-label={t("Connection controls")} data-board-overlay
        onPointerDown={(event) => event.stopPropagation()}>
        <ColorButton label="Connection color" presets={lineColors} value={color} onChange={onColorChange} onReset={() => onColorChange(undefined)} />
        <button type="button" aria-label={t("Remove connection")} title={t("Remove connection")} onClick={onRemove}><TrashIcon /></button>
      </div>
    </div>
  );
}
