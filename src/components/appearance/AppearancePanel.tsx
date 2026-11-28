import { useTranslation } from "../../hooks/use-translation";
import { useAtom, useAtomValue } from "jotai";
import { customThemeAtom, resolvedThemeAtom, themeAtom } from "../../store/theme-atoms";
import { themes } from "../../themes/presets";
import { createCustomTheme, isThemeId, resolveCustomTheme } from "../../themes/custom-theme";
import type { ThemeColors, ThemeId } from "../../themes/types";
import { ColorField } from "./ColorField";
import { ThemeOption } from "./ThemeOption";
import { languageAtom } from "../../store/language-atoms";

const COLOR_FIELDS: { key: keyof ThemeColors; label: string }[] = [
  { key: "background", label: "Background" },
  { key: "surface", label: "Panels" },
  { key: "surfaceHover", label: "Hover" },
  { key: "foreground", label: "Text" },
  { key: "muted", label: "Muted text" },
  { key: "primary", label: "Accent" },
  { key: "border", label: "Borders" },
];

export function AppearancePanel() {
  const t = useTranslation();
  const [language, setLanguage] = useAtom(languageAtom);
  const [selection, setSelection] = useAtom(themeAtom);
  const [custom, setCustom] = useAtom(customThemeAtom);
  const resolved = useAtomValue(resolvedThemeAtom);
  const customPreview = custom ? resolveCustomTheme(custom) : { ...resolved, id: "custom", name: "Custom" };
  const presetIds = Object.keys(themes) as ThemeId[];

  return (
    <section aria-label={t("Appearance")} className="flex min-h-0 flex-1 flex-col">
      <h1 className="appearance-heading border-b border-border px-4 py-3 text-sm font-semibold text-foreground">{t("Appearance")}</h1>
      <div className="flex-1 overflow-y-auto p-3">
        <div role="group" aria-labelledby="appearance-language-label" className="mb-4 flex items-center justify-between border-b border-border pb-4">
          <h2 id="appearance-language-label" className="text-xs font-semibold text-foreground">{t("Language")}</h2>
          <div className="flex gap-1">
            {([{ value: "en", name: "English" }, { value: "uk", name: "Українська" }] as const).map(({ value, name }) => (
              <button
                key={value}
                type="button"
                aria-label={name}
                aria-pressed={language === value}
                onClick={() => setLanguage(value)}
                className={`flex h-9 w-10 cursor-pointer items-center justify-center rounded-md border focus-visible:outline-2 focus-visible:outline-primary ${language === value ? "border-primary bg-primary/20" : "border-transparent hover:bg-surface-hover"}`}
              >
                {value === "en" ? (
                  <svg viewBox="0 0 60 40" aria-hidden="true" className="h-4 w-6 rounded-sm">
                    <path fill="#012169" d="M0 0h60v40H0z" />
                    <path stroke="#fff" strokeWidth="8" d="m0 0 60 40M60 0 0 40" />
                    <path stroke="#c8102e" strokeWidth="3" d="m0 0 60 40M60 0 0 40" />
                    <path stroke="#fff" strokeWidth="13" d="M30 0v40M0 20h60" />
                    <path stroke="#c8102e" strokeWidth="8" d="M30 0v40M0 20h60" />
                  </svg>
                ) : (
                  <svg viewBox="0 0 60 40" aria-hidden="true" className="h-4 w-6 rounded-sm">
                    <path fill="#0057b7" d="M0 0h60v20H0z" />
                    <path fill="#ffd700" d="M0 20h60v20H0z" />
                  </svg>
                )}
              </button>
            ))}
          </div>
        </div>
        <h2 className="mb-2 text-xs font-semibold text-muted">{t("Presets")}</h2>
        <div className="grid grid-cols-2 items-start gap-2">
          {presetIds.map((id) => <ThemeOption key={id} theme={themes[id]} selected={selection === id} onSelect={() => setSelection(id)} />)}
          <ThemeOption theme={customPreview} selected={selection === "custom"} onSelect={() => setSelection("custom")} />
        </div>
        {selection === "custom" && custom && (
          <div className="mt-5 border-t border-border pt-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="text-xs font-semibold text-muted">{t("Custom colors")}</h2>
              <button type="button" onClick={() => setCustom(createCustomTheme(custom.basePreset))} className="cursor-pointer rounded px-2 py-1 text-xs text-muted hover:bg-surface-hover hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary">{t("Reset")}</button>
            </div>
            <label className="mb-3 block text-xs text-foreground">
              {t("Start from")}<select
                value={custom.basePreset}
                onChange={(event) => {
                  if (isThemeId(event.target.value)) setCustom(createCustomTheme(event.target.value));
                }}
                className="mt-1 w-full cursor-pointer rounded border border-border bg-background px-2 py-1.5 text-xs text-foreground outline-none focus-visible:border-primary"
              >
                {presetIds.map((id) => <option key={id} value={id}>{themes[id].name}</option>)}
              </select>
            </label>
            <label className="mb-3 block text-xs text-foreground">
              {t("Color scheme")}<select
                value={custom.colorScheme}
                onChange={(event) => {
                  const colorScheme = event.target.value;
                  if (colorScheme === "dark" || colorScheme === "light") setCustom({ ...custom, colorScheme });
                }}
                className="mt-1 w-full cursor-pointer rounded border border-border bg-background px-2 py-1.5 text-xs text-foreground outline-none focus-visible:border-primary"
              >
                <option value="dark">{t("Dark")}</option>
                <option value="light">{t("Light")}</option>
              </select>
            </label>
            {COLOR_FIELDS.map(({ key, label }) => <ColorField key={key} label={label} value={custom.colors[key]} onChange={(color) => setCustom({ ...custom, colors: { ...custom.colors, [key]: color } })} />)}
            <ColorField label="Note / card" value={custom.noteBackground} onChange={(noteBackground) => setCustom({ ...custom, noteBackground })} />
          </div>
        )}
      </div>
    </section>
  );
}
