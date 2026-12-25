import { useTranslation } from "../../hooks/use-translation";

type ColorSwatchesProps<T extends string | null> = {
  presets: { label: string; value: T }[];
  value: string | null;
  lastCustom?: string | null;
  onChange: (color: T) => void;
  onCustomChange: (color: string) => void;
};

const fallbackColor = "#7096bd";

export function ColorSwatches<T extends string | null>({ presets, value, lastCustom, onChange, onCustomChange }: ColorSwatchesProps<T>) {
  const t = useTranslation();
  const selected = value?.toLowerCase() ?? null;
  const isPreset = presets.some((preset) => preset.value === selected);
  const custom = selected && !isPreset ? selected : null;
  const pickerColor = [selected, lastCustom].find((color) => color && /^#[\da-f]{6}$/i.test(color)) ?? fallbackColor;

  return (
    <>
      {presets.map((preset) => <button key={preset.label} type="button" className="color-swatch" aria-label={t(preset.label)} title={t(preset.label)}
        aria-pressed={selected === preset.value} onMouseDown={(event) => event.preventDefault()} onClick={() => onChange(preset.value)}>
        <span style={{ backgroundColor: preset.value ?? "var(--foreground)" }} aria-hidden="true" />
      </button>)}
      <label className="color-swatch" title={t("Custom color")} data-active={custom ? true : undefined}>
        <span className="color-swatch-custom" style={{ background: custom ?? lastCustom ?? undefined }} aria-hidden="true" />
        <input type="color" aria-label={t("Custom color")} value={pickerColor}
          onMouseDown={(event) => event.preventDefault()} onChange={(event) => onCustomChange(event.target.value)} />
      </label>
    </>
  );
}
