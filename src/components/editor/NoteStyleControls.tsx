import { useTranslation } from "../../hooks/use-translation";
import type { ReactNode } from "react";
import { useAtom } from "jotai";
import { useCurrentEditor, useEditorState } from "@tiptap/react";
import { lastCustomWritingColorAtom, writingStyleAtom } from "../../store/writing-style-atoms";
import { DEFAULT_WRITING_FONT, DEFAULT_WRITING_SIZE } from "../../features/notes/writing-style";

const fonts = [
  { family: "Caveat", label: "Handwritten", icon: "m4 20 2-8 7-7 6 6-7 7-8 2Zm0 0 5.5-5.5m3.5-9.5 2-2 6 6-2 2M12 13a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0Z" },
  { family: DEFAULT_WRITING_FONT, label: "Normal", icon: "m5 19 7-14 7 14M8 14h8" },
  { family: '"Comic Shanns", monospace', label: "Code", icon: "m8 7-5 5 5 5m8-10 5 5-5 5m-2-12-4 14" },
];

const sizes = [
  { label: "S", name: "Small", value: "26px" },
  { label: "M", name: "Medium", value: DEFAULT_WRITING_SIZE },
  { label: "L", name: "Large", value: "34px" },
  { label: "XL", name: "Extra large", value: "48px" },
];

const textColors = [
  { label: "Default", value: null },
  { label: "Red", value: "var(--note-ink-red)" },
  { label: "Green", value: "var(--note-ink-green)" },
  { label: "Blue", value: "var(--note-ink-blue)" },
  { label: "Amber", value: "var(--note-ink-amber)" },
];

type FormattingButtonProps = {
  label: string;
  active: boolean;
  onClick: () => void;
  children: ReactNode;
};

function FormattingButton({
  label,
  active,
  onClick,
  children,
}: FormattingButtonProps) {
  const t = useTranslation();
  return (
    <button
      type="button"
      aria-label={t(label)}
      title={t(label)}
      aria-pressed={active}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
      className="note-formatting-button flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted hover:bg-surface-hover hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary"
    >
      {children}
    </button>
  );
}

export function NoteStyleControls() {
  const t = useTranslation();
  const { editor } = useCurrentEditor();
  const [writingStyle, setWritingStyle] = useAtom(writingStyleAtom);
  const [customColor, setCustomColor] = useAtom(lastCustomWritingColorAtom);

  const state = useEditorState({
    editor,
    selector: ({ editor }) => {
      if (!editor || editor.isDestroyed) return null;

      return {
        bulletList: editor.isActive("bulletList"),
        orderedList: editor.isActive("orderedList"),
      };
    },
  });

  if (!editor || !state || !editor.isEditable) return null;

  const applyColor = (color: string | null) => {
    setWritingStyle((style) => ({ ...style, color }));
    if (color) editor.commands.setColor(color);
    else editor.commands.unsetColor();
  };

  const toggleList = (type: "bullet" | "numbered") => {
    const marks =
      editor.state.storedMarks ?? editor.state.selection.$from.marks();

    const chain = editor.chain();

    if (type === "bullet") {
      chain.toggleBulletList();
    } else {
      chain.toggleOrderedList();
    }

    chain
      .command(({ tr }) => {
        tr.ensureMarks(marks);
        return true;
      })
      .run();
  };

  return (
    <div role="group" aria-label={t("Style")} className="note-formatting-dock flex max-w-full flex-wrap items-center justify-center gap-x-3 gap-y-1 rounded-xl border border-border bg-surface px-2 py-1 shadow-sm">
      <div role="group" aria-label={t("Font")} className="flex">
        {fonts.map(({ family, label, icon }) => (
          <FormattingButton
            key={family}
            label={label}
            active={(writingStyle.fontFamily ?? DEFAULT_WRITING_FONT) === family}
            onClick={() => {
              setWritingStyle((style) => ({ ...style, fontFamily: family }));
              editor.commands.setFontFamily(family);
            }}
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
              <path d={icon} />
            </svg>
          </FormattingButton>
        ))}
      </div>
      <div role="group" aria-label={t("Size")} className="flex">
        {sizes.map(({ label, name, value }) => (
          <FormattingButton
            key={label}
            label={name}
            active={writingStyle.fontSize === value}
            onClick={() => {
              setWritingStyle((style) => ({ ...style, fontSize: value }));
              editor.commands.setFontSize(value);
            }}
          >
            <span aria-hidden="true" className="text-xs font-medium">{label}</span>
          </FormattingButton>
        ))}
      </div>
      <div role="group" aria-label={t("Lists")} className="flex">
        <FormattingButton
          label="Bullet list"
          active={state.bulletList}
          onClick={() => toggleList("bullet")}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            className="h-4 w-4"
            aria-hidden="true"
          >
            <path d="M9 6h11M9 12h11M9 18h11" />
            <circle cx="4" cy="6" r="1" fill="currentColor" />
            <circle cx="4" cy="12" r="1" fill="currentColor" />
            <circle cx="4" cy="18" r="1" fill="currentColor" />
          </svg>
        </FormattingButton>

        <FormattingButton
          label="Numbered list"
          active={state.orderedList}
          onClick={() => toggleList("numbered")}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            className="h-4 w-4"
            aria-hidden="true"
          >
            <path d="M10 6h10M10 12h10M10 18h10" />

            <g
              fill="currentColor"
              stroke="none"
              fontSize="7"
              fontFamily="sans-serif"
            >
              <text x="2" y="8">
                1
              </text>
              <text x="2" y="14">
                2
              </text>
              <text x="2" y="20">
                3
              </text>
            </g>
          </svg>
        </FormattingButton>

      </div>
      <div role="group" aria-label={t("Text color")} className="note-color-options flex max-w-full flex-wrap justify-center">
        {textColors.map(({ label, value }) => (
          <button
            key={label}
            type="button"
            aria-label={t(label)}
            title={t(label)}
            aria-pressed={writingStyle.color === value}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => applyColor(value)}
            className="note-color-swatch grid size-7 shrink-0 cursor-pointer place-items-center rounded-md text-foreground hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-primary"
          >
            <span aria-hidden="true" className="size-4 rounded-sm" style={{ backgroundColor: value ?? "var(--foreground)" }} />
          </button>
        ))}
        <label
          className="note-color-swatch note-custom-color-swatch relative ml-1 grid size-7 shrink-0 place-items-center rounded-md text-foreground hover:bg-surface-hover has-focus-visible:outline-2 has-focus-visible:outline-primary"
          data-active={customColor !== null && writingStyle.color === customColor}
          title={t("Custom color")}
        >
          <span
            aria-hidden="true"
            className="size-4 rounded-sm"
            style={{
              background: customColor ?? "conic-gradient(var(--note-ink-red), var(--note-ink-amber), var(--note-ink-green), var(--note-ink-blue), var(--note-ink-red))",
            }}
          />
          <input
            type="color"
            aria-label={t("Custom color")}
            value={customColor ?? "#a8a5ff"}
            className="absolute inset-0 size-full cursor-pointer opacity-0"
            onMouseDown={(event) => event.preventDefault()}
            onChange={(event) => {
              const color = event.currentTarget.value;
              setCustomColor(color);
              applyColor(color);
            }}
          />
        </label>
      </div>
    </div>
  );
}
