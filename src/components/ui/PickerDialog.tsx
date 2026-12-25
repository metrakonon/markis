import { useEffect, useId, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";

export function PickerDialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const label = useId();

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  return createPortal(
    <dialog ref={dialog} aria-labelledby={label} onCancel={onClose} className="popup mx-auto mt-[18vh] w-[calc(100%-2rem)] max-w-xs p-1.5"
      onPointerDown={(event) => {
        const { left, right, top, bottom } = event.currentTarget.getBoundingClientRect();
        if (event.target === event.currentTarget && (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom)) onClose();
      }}>
      <h2 id={label} className="popup-title">{title}</h2>
      {children}
    </dialog>, document.body,
  );
}
