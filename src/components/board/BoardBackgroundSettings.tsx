import { useTranslation } from "../../hooks/use-translation";
import { useAtomValue, useSetAtom } from "jotai";
import { boardAtom } from "../../store/board-state-atoms";
import { changeBoardContentAtom } from "../../store/board-history-atoms";
import { resolvedThemeAtom } from "../../store/theme-atoms";
import { ColorField } from "../appearance/ColorField";

const colors = [
  { label: "Default", value: null },
  { label: "Charcoal", value: "#22252b" },
  { label: "Plum", value: "#4a3544" },
  { label: "Cream", value: "#f3eedf" },
  { label: "Sage", value: "#c4cebb" },
  { label: "Sand", value: "#dfcdb2" },
];

export function BoardBackgroundSettings() {
  const t = useTranslation();
  const board = useAtomValue(boardAtom);
  const changeBoard = useSetAtom(changeBoardContentAtom);
  const theme = useAtomValue(resolvedThemeAtom);
  if (!board) return null;

  const selectedColor = board.background?.color?.toLowerCase() ?? null;
  const selectColor = (color: string | null) => {
    if (selectedColor === color) return;
    changeBoard({ background: color === null ? undefined : { color } }, board.id);
  };

  return (
    <section aria-label={t("Board background")} className="board-background-settings">
      <h2 className="text-xs font-semibold text-foreground">{t("Board background")}</h2>
      <div>
        <h3 className="mb-2 text-xs text-muted">{t("Colour")}</h3>
        <div className="board-background-presets" role="group" aria-label={t("Background colour presets")}>
          {colors.map(({ label, value }) => <button key={label} type="button" aria-label={t(label)} title={t(label)} aria-pressed={selectedColor === value} onClick={() => selectColor(value)}>
            <span style={{ backgroundColor: value ?? theme.colors.background }} aria-hidden="true" />
          </button>)}
        </div>
        <ColorField key={board.id} label="Custom" value={selectedColor ?? theme.colors.background} onChange={selectColor} />
      </div>
    </section>
  );
}
