import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "../../hooks/use-translation";

type ToolbarMenuProps = {
  label: string;
  icon: ReactNode;
  children: (close: () => void) => ReactNode;
};

export function ToolbarMenu({ label, icon, children }: ToolbarMenuProps) {
  const t = useTranslation();
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState({ left: 8, top: 8 });
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const openedByKeyboard = useRef(false);
  const id = useId();

  const close = () => {
    if (panel.current?.contains(document.activeElement)) trigger.current?.focus({ preventScroll: true });
    setOpen(false);
  };

  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      if (!trigger.current || !panel.current) return;
      const anchor = trigger.current.getBoundingClientRect();
      const bounds = panel.current.getBoundingClientRect();
      setPosition({
        left: Math.max(8, Math.min(anchor.left, window.innerWidth - bounds.width - 8)),
        top: anchor.bottom + 8,
      });
    };
    place();
    if (openedByKeyboard.current) panel.current?.querySelector("button")?.focus({ preventScroll: true });
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: PointerEvent) => {
      if (event.target instanceof Node && !panel.current?.contains(event.target) && !trigger.current?.contains(event.target)) setOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      if (panel.current?.contains(document.activeElement)) trigger.current?.focus({ preventScroll: true });
      setOpen(false);
    };
    document.addEventListener("pointerdown", closeOutside, true);
    document.addEventListener("keydown", closeOnEscape, true);
    return () => {
      document.removeEventListener("pointerdown", closeOutside, true);
      document.removeEventListener("keydown", closeOnEscape, true);
    };
  }, [open]);

  return <>
    <button ref={trigger} type="button" className="toolbar-menu-trigger" aria-label={t(label)} title={t(label)}
      aria-haspopup="dialog" aria-expanded={open} aria-controls={open ? id : undefined}
      onMouseDown={(event) => event.preventDefault()}
      onClick={(event) => {
        openedByKeyboard.current = event.detail === 0;
        setOpen(!open);
      }}>
      {icon}
      <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 9 7 7 7-7" /></svg>
    </button>
    {open && createPortal(
      <div ref={panel} id={id} role="dialog" aria-label={t(label)} data-board-overlay className="popup toolbar-menu" style={position}
        onMouseDown={(event) => event.preventDefault()} onPointerDown={(event) => event.stopPropagation()}>
        {children(close)}
      </div>, document.body,
    )}
  </>;
}
