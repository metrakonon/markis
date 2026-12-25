import { useTranslation } from "../../hooks/use-translation";
import type { ReactNode } from "react";
import { useMobileLayout } from "../../hooks/use-mobile-layout";
import { ToolbarMenu } from "../ui/ToolbarMenu";
import { useAtom, useAtomValue } from "jotai";
import { useCurrentEditor, useEditorState } from "@tiptap/react";
import { lastCustomWritingColorAtom, writingStyleAtom } from "../../store/writing-style-atoms";
import { ColorSwatches } from "../appearance/ColorSwatches";
import { applyWritingStyle } from "../../features/notes/writing-style";
import { fontIds, fonts, textSteps, type TextStep } from "../../features/appearance/fonts";
import { FontOptions, FontSample } from "../appearance/FontOptions";

const stepNames: Record<TextStep, string> = { S: "Small", M: "Medium", L: "Large", XL: "Extra large" };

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
  const mobile = useMobileLayout();
  const { editor } = useCurrentEditor();
  const writingStyle = useAtomValue(writingStyleAtom);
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

  const applyColor = (color: string | null) => applyWritingStyle(editor, { color });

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

  const colorOptions = {
    presets: textColors,
    value: writingStyle.color,
    lastCustom: customColor,
    onCustomChange: (color: string) => {
      setCustomColor(color);
      applyColor(color);
    },
  };
  const divider = <span className="board-controls-divider" aria-hidden="true" />;

  return (
    <div role="group" aria-label={t("Style")} className="tool-options">
      {mobile ? <>
        <ToolbarMenu label="Font" icon={<FontSample font={writingStyle.font} />}>
          {(close) => <FontOptions value={writingStyle.font} onChange={(font) => { applyWritingStyle(editor, { font }); close(); }} />}
        </ToolbarMenu>
        <ToolbarMenu label="Size" icon={<span aria-hidden="true" className="text-xs font-medium">{writingStyle.size}</span>}>
          {(close) => textSteps.map((size) => <button key={size} type="button" className="popup-row" aria-pressed={size === writingStyle.size}
            onClick={() => { applyWritingStyle(editor, { size }); close(); }}>
            <span aria-hidden="true" className="w-5 text-center font-medium">{size}</span>
            <span>{t(stepNames[size])}</span>
          </button>)}
        </ToolbarMenu>
      </> : <>
        <div role="group" aria-label={t("Font")}>
          {fontIds.map((font) => <FormattingButton key={font} label={fonts[font].label} active={font === writingStyle.font} onClick={() => applyWritingStyle(editor, { font })}>
            <FontSample font={font} />
          </FormattingButton>)}
        </div>
        {divider}
        <div role="group" aria-label={t("Size")}>
          {textSteps.map((size) => <FormattingButton key={size} label={stepNames[size]} active={size === writingStyle.size} onClick={() => applyWritingStyle(editor, { size })}>
            <span aria-hidden="true" className="text-xs font-medium">{size}</span>
          </FormattingButton>)}
        </div>
      </>}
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
      {mobile ? <ToolbarMenu label="Text color" icon={<span aria-hidden="true" className="size-5 rounded-full" style={{ backgroundColor: writingStyle.color ?? "var(--foreground)" }} />}>
        {(close) => <div className="toolbar-menu-colors">
          <ColorSwatches {...colorOptions} onChange={(color) => { applyColor(color); close(); }} />
        </div>}
      </ToolbarMenu> : <div role="group" aria-label={t("Text color")}>
        <ColorSwatches {...colorOptions} onChange={applyColor} />
      </div>}
    </div>
  );
}
