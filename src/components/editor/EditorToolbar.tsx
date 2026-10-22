import type { ReactNode } from "react";
import { useCurrentEditor, useEditorState } from "@tiptap/react";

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
        fontFamily: styles.fontFamily ?? "",
        fontSize: styles.fontSize ?? "",
      };
    },
  });

  if (!editor || !state || !editor.isEditable) return null;

  const fontFamily = state.fontFamily || "Inter";
  const selectedFont = FONTS.find((font) => font.value === fontFamily);
  const customFont = !selectedFont;

  const customSize =
    Boolean(state.fontSize) &&
    !FONT_SIZES.some((size) => `${size}px` === state.fontSize);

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
          const value = event.target.value;
          const chain = editor.chain().focus();

          if (value) {
            chain.setFontSize(value).run();
          } else {
            chain.unsetFontSize().run();
          }
        }}
        className="h-8 w-20 cursor-pointer rounded-md border border-border bg-background px-2 text-xs text-foreground outline-none focus-visible:border-primary"
      >
        <option value="">Default</option>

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
    </div>
  );
}
