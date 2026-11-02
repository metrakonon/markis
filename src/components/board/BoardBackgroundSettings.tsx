import { useAtom, useAtomValue } from "jotai";
import { boardAtom } from "../../store/board-state-atoms";
import { resolvedThemeAtom } from "../../store/theme-atoms";
import type { BoardBackground } from "../../features/boards/types";
import { ColorField } from "../appearance/ColorField";

const patterns = [
  { value: "none", label: "None" },
  { value: "dots", label: "Dots" },
  { value: "grid", label: "Grid" },
] as const;

const colors = [
  { label: "Charcoal", value: "#22252b" },
  { label: "Plum", value: "#4a3544" },
  { label: "Cream", value: "#f3eedf" },
  { label: "Sage", value: "#c4cebb" },
  { label: "Sand", value: "#dfcdb2" },
];

export function BoardBackgroundSettings() {
  const [board, setBoard] = useAtom(boardAtom);
  const theme = useAtomValue(resolvedThemeAtom);
  if (!board) return null;

  const background = board.background ?? { pattern: "dots", color: null };
  const update = (changes: Partial<BoardBackground>) => {
    setBoard((current) => current ? {
      ...current,
      background: { pattern: "dots", color: null, ...current.background, ...changes },
    } : current);
  };

  return (
    <section aria-label="Board background" className="board-background-settings">
      <h2 className="text-xs font-semibold text-foreground">Board background</h2>
      <div>
        <h3 className="mb-2 text-xs text-muted">Pattern</h3>
        <div className="board-background-patterns" role="group" aria-label="Background pattern">
          {patterns.map(({ value, label }) => <button key={value} type="button" aria-pressed={background.pattern === value} onClick={() => update({ pattern: value })}>
            <span className="board-background-preview" data-pattern={value} aria-hidden="true" />
            {label}
          </button>)}
        </div>
      </div>
      <div>
        <h3 className="mb-2 text-xs text-muted">Colour</h3>
        <div className="board-background-presets" role="group" aria-label="Background colour presets">
          {colors.map(({ label, value }) => <button key={value} type="button" aria-label={label} title={label} aria-pressed={background.color?.toLowerCase() === value} onClick={() => update({ color: value })}>
            <span style={{ backgroundColor: value }} aria-hidden="true" />
          </button>)}
        </div>
        <ColorField key={board.id} label="Custom" value={background.color ?? theme.colors.background} onChange={(color) => update({ color })} />
      </div>
      <div className="board-background-actions">
        <button type="button" disabled={background.color === null} onClick={() => update({ color: null })}>Use theme</button>
        <button type="button" disabled={background.pattern === "dots" && background.color === null} onClick={() => setBoard((current) => current ? { ...current, background: undefined } : current)}>Reset</button>
      </div>
    </section>
  );
}
