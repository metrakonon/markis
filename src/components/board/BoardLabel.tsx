import { useLayoutEffect, useRef } from "react";

type BoardLabelProps = {
  value: string;
  label: string;
  placeholder: string;
  renaming: boolean;
  onRename: (value: string) => void;
  onRenameEnd: () => void;
};

export function BoardLabel({ renaming, ...props }: BoardLabelProps) {
  if (renaming) return <BoardLabelInput {...props} />;
  return <span className="board-label" data-empty={props.value ? undefined : true}>{props.value || props.placeholder}</span>;
}

function BoardLabelInput({ value, label, placeholder, onRename, onRenameEnd }: Omit<BoardLabelProps, "renaming">) {
  const input = useRef<HTMLInputElement>(null);
  const finished = useRef(false);

  useLayoutEffect(() => {
    input.current?.focus({ preventScroll: true });
    input.current?.select();
  }, []);

  const finish = (save: boolean) => {
    if (finished.current || !input.current) return;
    finished.current = true;
    const next = input.current.value.trim();
    if (save && next !== value) onRename(next);
    onRenameEnd();
  };

  return (
    <input
      ref={input}
      type="text"
      className="board-label"
      data-board-overlay
      aria-label={label}
      placeholder={placeholder}
      defaultValue={value}
      onPointerDown={(event) => event.stopPropagation()}
      onDoubleClick={(event) => event.stopPropagation()}
      onBlur={() => finish(true)}
      onKeyDown={(event) => {
        if (event.nativeEvent.isComposing || (event.key !== "Enter" && event.key !== "Escape")) return;
        event.preventDefault();
        event.stopPropagation();
        finish(event.key === "Enter");
        event.currentTarget.closest<HTMLElement>("[tabindex]")?.focus({ preventScroll: true });
      }}
    />
  );
}
