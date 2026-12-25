import { useTranslation } from "../../hooks/use-translation";
import type { ReactNode } from "react";
import { useAtom } from "jotai";
import { useCurrentEditor, useEditorState } from "@tiptap/react";
import { lastCustomWritingColorAtom, writingStyleAtom } from "../../store/writing-style-atoms";
import { ColorSwatches } from "../appearance/ColorSwatches";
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

const textColors: { label: string; value: string | null }[] = [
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

  const divider = <span className="board-controls-divider" aria-hidden="true" />;

  return (
    <div role="group" aria-label={t("Style")} className="tool-options">
      <div role="group" aria-label={t("Font")}>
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
      {divider}
      <div role="group" aria-label={t("Size")}>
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
      {divider}
      <div role="group" aria-label={t("Lists")}>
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
      {divider}
      <div role="group" aria-label={t("Text color")}>
        <ColorSwatches presets={textColors} value={writingStyle.color} lastCustom={customColor} onChange={applyColor} onCustomChange={(color) => {
          setCustomColor(color);
          applyColor(color);
        }} />
      </div>
    </div>
  );
}
