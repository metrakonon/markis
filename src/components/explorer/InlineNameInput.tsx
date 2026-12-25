import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent } from "react";

type InlineNameInputProps = {
  initialValue: string;
  onSave: (value: string) => void;
  onCancel: () => void;
};

export function InlineNameInput({
  initialValue,
  onSave,
  onCancel,
}: InlineNameInputProps) {
  const [value, setValue] = useState(initialValue);
  const inputRef = useRef<HTMLInputElement>(null);
  const finishedRef = useRef(false);

  useEffect(() => {
    inputRef.current?.focus();
    inputRef.current?.select();
  }, []);

  const save = () => {
    if (finishedRef.current) return;

    finishedRef.current = true;
    onSave(value.trim());
  };

  const cancel = () => {
    if (finishedRef.current) return;

    finishedRef.current = true;
    onCancel();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      save();
    }

    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      cancel();
    }
  };

  return (
    <input
      ref={inputRef}
      type="text"
      value={value}
      onChange={(event) => setValue(event.target.value)}
      onKeyDown={handleKeyDown}
      onBlur={save}
      onClick={(event) => event.stopPropagation()}
      className="inline-name-input"
    />
  );
}
