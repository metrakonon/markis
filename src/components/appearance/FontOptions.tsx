import { fontIds, fonts, fontStyle, scaledFontSize, type FontId } from "../../features/appearance/fonts";
import { useTranslation } from "../../hooks/use-translation";

export function FontSample({ font }: { font: FontId }) {
  return <span aria-hidden="true" className="leading-none" style={{ ...fontStyle(font), fontSize: scaledFontSize(font, 14) }}>Aa</span>;
}

export function FontOptions({ value, onChange }: { value: FontId; onChange: (font: FontId) => void }) {
  const t = useTranslation();
  return fontIds.map((font) => <button key={font} type="button" className="popup-row" aria-pressed={font === value} onClick={() => onChange(font)}>
    <span style={{ ...fontStyle(font), fontSize: scaledFontSize(font, 15) }}>{t(fonts[font].label)}</span>
  </button>);
}
