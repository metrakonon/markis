import { useTranslation } from "../../hooks/use-translation";
import type { Editor } from "@tiptap/core";
import { useSetAtom } from "jotai";
import { writingStyleAtom } from "../../store/writing-style-atoms";
import { ToolbarPopover } from "./ToolbarPopover";

const colors = [
  { name: "Black", value: "#171717" },
  { name: "Gray", value: "#737373" },
  { name: "White", value: "#fafafa" },
  { name: "Red", value: "#ef4444" },
  { name: "Orange", value: "#f97316" },
  { name: "Amber", value: "#eab308" },
  { name: "Green", value: "#22c55e" },
  { name: "Teal", value: "#14b8a6" },
  { name: "Blue", value: "#3b82f6" },
  { name: "Violet", value: "#8b5cf6" },
  { name: "Pink", value: "#ec4899" },
  { name: "Rose", value: "#fb7185" },
];

export function TextColorControl({ editor, color }: { editor: Editor; color: string }) {
  const t = useTranslation();
  const setWritingStyle = useSetAtom(writingStyleAtom);

  const applyColor = (color: string | null, focus: boolean) => {
    if (editor.isDestroyed || !editor.isEditable) return;
    setWritingStyle((style) => ({ ...style, color }));
    const chain = editor.chain();
    if (focus) chain.focus();
    if (color) chain.setColor(color);
    else chain.unsetColor();
    chain.run();
  };

  return (
    <ToolbarPopover
      label="Text color"
      width={216}
      className="flex h-8 shrink-0 cursor-pointer items-center gap-1 rounded-md border border-border bg-background px-2 text-foreground hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-primary"
      trigger={<>
        <span aria-hidden="true" className="text-sm font-semibold leading-none" style={{ color: color || "var(--foreground)" }}>A</span>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 shrink-0" aria-hidden="true">
          <path d="M12 3a9 9 0 1 0 0 18h1a2 2 0 0 0 1.4-3.4 1.5 1.5 0 0 1 1.1-2.6H17a4 4 0 0 0 4-4c0-4.4-4-8-9-8Z" />
          <circle cx="7" cy="10" r="1.5" fill="#ef4444" stroke="none" />
          <circle cx="10.5" cy="6.5" r="1.5" fill="#eab308" stroke="none" />
          <circle cx="15.5" cy="7.5" r="1.5" fill="#3b82f6" stroke="none" />
          <circle cx="6.5" cy="15" r="1.5" fill="#22c55e" stroke="none" />
        </svg>
      </>}
    >
      {(close) => (
        <div className="p-2">
          <div role="group" aria-label={t("Text color presets")} className="grid grid-cols-6 gap-1">
            {colors.map((preset) => (
              <button
                key={preset.value}
                type="button"
                aria-label={t(preset.name)}
                title={t(preset.name)}
                aria-pressed={color.toLowerCase() === preset.value}
                className={`flex h-7 w-7 cursor-pointer items-center justify-center rounded-md hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-primary ${color.toLowerCase() === preset.value ? "ring-2 ring-primary" : ""}`}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  applyColor(preset.value, true);
                  close();
                }}
              >
                <span aria-hidden="true" className="h-5 w-5 rounded-sm border border-border" style={{ backgroundColor: preset.value }} />
              </button>
            ))}
          </div>
          <label className="mt-3 flex items-center justify-between gap-3 text-xs text-foreground">
            {t("Custom")}<input
              type="color"
              aria-label={t("Custom text color")}
              value={/^#[\da-f]{6}$/i.test(color) ? color : "#3b82f6"}
              onChange={(event) => {
                applyColor(event.currentTarget.value, false);
              }}
              className="h-7 w-9 cursor-pointer rounded border border-border bg-background p-0.5"
            />
          </label>
          <button
            type="button"
            className="mt-2 w-full cursor-pointer rounded-md px-2 py-1.5 text-left text-xs text-muted hover:bg-surface-hover hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => {
              applyColor(null, true);
              close();
            }}
          >
            {t("Reset")}</button>
        </div>
      )}
    </ToolbarPopover>
  );
}
