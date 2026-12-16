import { useTranslation } from "../../hooks/use-translation";
import type { ReactNode } from "react";
import { useAtomValue } from "jotai";
import { useCurrentEditor, useEditorState } from "@tiptap/react";
import { InsertImageButton } from "./InsertImageButton";
import { FontSizeControl } from "./FontSizeControl";
import { FontFamilyControl } from "./FontFamilyControl";
import { TextColorControl } from "./TextColorControl";
import { writingStyleAtom } from "../../store/writing-style-atoms";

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
  const t = useTranslation();
  const { editor } = useCurrentEditor();
  const writingStyle = useAtomValue(writingStyleAtom);

  const state = useEditorState({
    editor,
    selector: ({ editor }) => {
      if (!editor || editor.isDestroyed) return null;

      return {
        bold: editor.isActive("bold"),
        italic: editor.isActive("italic"),
        underline: editor.isActive("underline"),
        strike: editor.isActive("strike"),
        bulletList: editor.isActive("bulletList"),
        taskList: editor.isActive("taskList"),
        orderedList: editor.isActive("orderedList"),
      };
    },
  });

  if (!editor || !state || !editor.isEditable) return null;

  const toggleList = (type: "bullet" | "numbered" | "task") => {
    const marks =
      editor.state.storedMarks ?? editor.state.selection.$from.marks();

    const chain = editor.chain().focus();

    if (type === "bullet") {
      chain.toggleBulletList();
    } else if (type === "task") {
      chain.toggleTaskList();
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
      aria-label={t("Text formatting")}
      className="flex shrink-0 items-center gap-1"
    >
      <FontFamilyControl key={`font:${editor.instanceId}`} editor={editor} fontFamily={writingStyle.fontFamily || "Inter"} />

      <FontSizeControl key={`size:${editor.instanceId}`} editor={editor} bodySize={writingStyle.fontSize} />
      <TextColorControl key={`color:${editor.instanceId}`} editor={editor} color={writingStyle.color ?? ""} />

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

      <FormattingButton label="Checklist" active={state.taskList} onClick={() => toggleList("task")}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="3" />
          <path d="m7 12 3 3 7-7" />
        </svg>
      </FormattingButton>
      <InsertImageButton key={`image:${editor.instanceId}`} editor={editor} />
    </div>
  );
}
