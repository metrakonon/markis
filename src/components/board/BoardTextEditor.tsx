import { useLayoutEffect, useRef, type CSSProperties } from "react";
import { useTranslation } from "../../hooks/use-translation";

export type EditedText = { text: string; width: number; height: number };

type BoardTextEditorProps = {
  text: string;
  autoWidth: boolean;
  style: CSSProperties;
  onFinish: (edited: EditedText) => void;
};

export function BoardTextEditor({ text, autoWidth, style, onFinish }: BoardTextEditorProps) {
  const t = useTranslation();
  const input = useRef<HTMLTextAreaElement>(null);
  const finished = useRef(false);

  useLayoutEffect(() => {
    const element = input.current;
    element?.focus({ preventScroll: true });
    element?.setSelectionRange(element.value.length, element.value.length);
  }, []);

  const finish = () => {
    const element = input.current;
    if (finished.current || !element) return;
    finished.current = true;
    onFinish({ text: element.value.trimEnd(), width: element.offsetWidth, height: element.offsetHeight });
  };

  return (
    <textarea
      ref={input}
      rows={1}
      className="board-text-content"
      data-auto-width={autoWidth || undefined}
      data-board-overlay
      aria-label={t("Text")}
      placeholder={t("Text")}
      defaultValue={text}
      style={style}
      onPointerDown={(event) => event.stopPropagation()}
      onDoubleClick={(event) => event.stopPropagation()}
      onBlur={finish}
      onKeyDown={(event) => {
        if (event.nativeEvent.isComposing || event.key !== "Escape") return;
        event.preventDefault();
        event.stopPropagation();
        const container = event.currentTarget.closest<HTMLElement>("[tabindex]");
        finish();
        container?.focus({ preventScroll: true });
      }}
    />
  );
}
