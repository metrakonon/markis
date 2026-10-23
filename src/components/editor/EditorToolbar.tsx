import type { ReactNode } from "react";
import { useCurrentEditor, useEditorState } from "@tiptap/react";
import { TitleAlignmentButton } from "./TitleAlignmentButton";
import { InsertImageButton } from "./InsertImageButton";
import { NoteDrawingButton } from "./NoteDrawingButton";

const FONTS = [
  {
    label: "Inter",
    value: "Inter",
    family: '"Inter", sans-serif',
  },
  {
    label: "Literata",
    value: "Literata",
    family: '"Literata", serif',
  },
  {
    label: "Lora",
    value: "Lora",
    family: '"Lora", serif',
  },
  {
    label: "Cormorant Garamond",
    value: "Cormorant Garamond",
    family: '"Cormorant Garamond", serif',
  },
  {
    label: "Caveat",
    value: "Caveat",
    family: '"Caveat", cursive',
  },
  {
    label: "Bad Script",
    value: "Bad Script",
    family: '"Bad Script", cursive',
  },
  {
    label: "Marck Script",
    value: "Marck Script",
    family: '"Marck Script", cursive',
  },
  {
    label: "Comfortaa",
    value: "Comfortaa",
    family: '"Comfortaa", sans-serif',
  },
  {
    label: "JetBrains Mono",
    value: "JetBrains Mono",
    family: '"JetBrains Mono", monospace',
  },
  {
    label: "IBM Plex Mono",
    value: "IBM Plex Mono",
    family: '"IBM Plex Mono", monospace',
  },
];

const FONT_SIZES = ["12", "14", "16", "18", "20", "24", "28", "32", "40", "48"];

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
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={active}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
      className={`flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md focus-visible:outline-2 focus-visible:outline-primary ${
        active
          ? "bg-primary/20 text-primary"
          : "text-muted hover:bg-surface-hover hover:text-foreground"
      }`}
    >
      {children}
    </button>
  );
}

export function EditorToolbar() {
  const { editor } = useCurrentEditor();

  const state = useEditorState({
    editor,
    selector: ({ editor }) => {
      if (!editor || editor.isDestroyed) return null;

      const styles = editor.getAttributes("textStyle") as {
        fontFamily?: string;
        fontSize?: string;
      };

      return {
        bold: editor.isActive("bold"),
        italic: editor.isActive("italic"),
        underline: editor.isActive("underline"),
        strike: editor.isActive("strike"),
        bulletList: editor.isActive("bulletList"),
        orderedList: editor.isActive("orderedList"),
        fontFamily: styles.fontFamily ?? "",
        fontSize: styles.fontSize || "16px",
      };
    },
  });

  if (!editor || !state || !editor.isEditable) return null;

  const fontFamily = state.fontFamily || "Inter";
  const selectedFont = FONTS.find((font) => font.value === fontFamily);
  const customFont = !selectedFont;

  const customSize = !FONT_SIZES.some((size) => `${size}px` === state.fontSize);

  const toggleList = (type: "bullet" | "numbered") => {
    const marks =
      editor.state.storedMarks ?? editor.state.selection.$from.marks();

    const chain = editor.chain().focus();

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
    <div
      role="group"
      aria-label="Text formatting"
      className="flex shrink-0 items-center gap-1"
    >
      <select
        aria-label="Font family"
        title="Font family"
        value={fontFamily}
        style={{
          fontFamily: selectedFont?.family ?? fontFamily,
        }}
        onChange={(event) => {
          const value = event.target.value;
          const chain = editor.chain().focus();

          if (value === "Inter") {
            chain.unsetFontFamily().run();
          } else {
            chain.setFontFamily(value).run();
          }
        }}
        className="h-8 w-44 cursor-pointer rounded-md border border-border bg-background px-2 text-sm text-foreground outline-none focus-visible:border-primary"
      >
        {FONTS.map((font) => (
          <option
            key={font.value}
            value={font.value}
            style={{ fontFamily: font.family }}
          >
            {font.label}
          </option>
        ))}

        {customFont && (
          <option value={fontFamily} style={{ fontFamily }}>
            {fontFamily}
          </option>
        )}
      </select>

      <select
        aria-label="Font size"
        title="Font size"
        value={state.fontSize}
        onChange={(event) => {
          editor.chain().focus().setFontSize(event.target.value).run();
        }}
        className="h-8 w-20 cursor-pointer rounded-md border border-border bg-background px-2 text-xs text-foreground outline-none focus-visible:border-primary"
      >
        {FONT_SIZES.map((size) => (
          <option key={size} value={`${size}px`}>
            {size}
          </option>
        ))}

        {customSize && <option value={state.fontSize}>{state.fontSize}</option>}
      </select>

      <span aria-hidden="true" className="mx-2 h-5 w-px shrink-0 bg-border" />

      <FormattingButton
        label="Bold"
        active={state.bold}
        onClick={() => editor.chain().focus().toggleBold().run()}
      >
        <span aria-hidden="true" className="text-sm font-bold">
          B
        </span>
      </FormattingButton>

      <FormattingButton
        label="Italic"
        active={state.italic}
        onClick={() => editor.chain().focus().toggleItalic().run()}
      >
        <span aria-hidden="true" className="font-serif text-base italic">
          I
        </span>
      </FormattingButton>

      <FormattingButton
        label="Underline"
        active={state.underline}
        onClick={() => editor.chain().focus().toggleUnderline().run()}
      >
        <span
          aria-hidden="true"
          className="text-sm underline underline-offset-2"
        >
          U
        </span>
      </FormattingButton>

      <FormattingButton
        label="Strikethrough"
        active={state.strike}
        onClick={() => editor.chain().focus().toggleStrike().run()}
      >
        <span aria-hidden="true" className="text-sm line-through">
          S
        </span>
      </FormattingButton>

      <span aria-hidden="true" className="mx-2 h-5 w-px shrink-0 bg-border" />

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

      <span aria-hidden="true" className="mx-2 h-5 w-px shrink-0 bg-border" />

      <TitleAlignmentButton />
      <InsertImageButton key={editor.instanceId} editor={editor} />
      <NoteDrawingButton key={`drawing:${editor.instanceId}`} editor={editor} />
    </div>
  );
}
