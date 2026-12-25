import { useTranslation } from "../../hooks/use-translation";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ColorSwatches } from "./ColorSwatches";
import { backgroundColors, type ColorPreset } from "../../features/appearance/color-presets";

type Props = {
  label?: string;
  presets?: ColorPreset[];
  value?: string;
  onChange: (color: string) => void;
  onReset?: () => void;
};

export function ColorButton({ label = "Background color", presets = backgroundColors, value, onChange, onReset }: Props) {
  const t = useTranslation();
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState({ left: 8, top: 8 });
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const id = useId();

  useLayoutEffect(() => {
    if (!open || !trigger.current || !panel.current) return;
    const button = trigger.current;
    let anchor = button.getBoundingClientRect();
    const bounds = panel.current.getBoundingClientRect();
    const left = Math.max(8, Math.min(anchor.left, window.innerWidth - bounds.width - 8));
    const top = Math.max(8, Math.min(anchor.bottom + 8, window.innerHeight - bounds.height - 8));
    const offset = { left: left - anchor.left, top: top - anchor.top };
    setPosition({ left, top });
    const swatch = panel.current.querySelector<HTMLButtonElement>('button[aria-pressed="true"]')
      ?? panel.current.querySelector<HTMLButtonElement>("button");
    swatch?.focus({ preventScroll: true });
    let frame = 0;
    const follow = () => {
      const next = button.getBoundingClientRect();
      if (next.left !== anchor.left || next.top !== anchor.top) {
        anchor = next;
        setPosition({ left: next.left + offset.left, top: next.top + offset.top });
      }
      frame = window.requestAnimationFrame(follow);
    };
    frame = window.requestAnimationFrame(follow);
    return () => window.cancelAnimationFrame(frame);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      if (event.target instanceof Node && !panel.current?.contains(event.target) && !trigger.current?.contains(event.target)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
      trigger.current?.focus({ preventScroll: true });
    };
    const focus = (event: FocusEvent) => {
      if (event.target instanceof Node && !panel.current?.contains(event.target) && !trigger.current?.contains(event.target)) setOpen(false);
    };
    const resize = () => setOpen(false);
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    document.addEventListener("focusin", focus);
    window.addEventListener("resize", resize);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
      document.removeEventListener("focusin", focus);
      window.removeEventListener("resize", resize);
    };
  }, [open]);

  return (
    <>
      <button ref={trigger} type="button" aria-label={t(label)} title={t(label)} aria-haspopup="dialog" aria-expanded={open} aria-controls={open ? id : undefined} onClick={() => setOpen(!open)}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 2a10 10 0 0 0 0 20c.93 0 1.65-.75 1.65-1.69 0-.44-.18-.83-.44-1.12-.29-.29-.44-.65-.44-1.13a1.64 1.64 0 0 1 1.67-1.67h2c3.05 0 5.56-2.5 5.56-5.55C22 6 17.5 2 12 2z" />
          <path d="M6.5 12.5h.01M8.5 7.5h.01M13.5 6.5h.01M17.5 10.5h.01" strokeWidth="2.6" />
        </svg>
      </button>
      {open && createPortal(
        <div ref={panel} id={id} role="dialog" aria-label={t(label)} data-board-overlay className="popup color-button-panel" style={position}
          onPointerDown={(event) => event.stopPropagation()}
          onKeyDown={(event) => {
            event.stopPropagation();
            if (event.key !== "Escape" || event.defaultPrevented) return;
            event.preventDefault();
            setOpen(false);
            trigger.current?.focus({ preventScroll: true });
          }}>
          <ColorSwatches presets={presets} value={value ?? null} onChange={onChange} onCustomChange={onChange} />
          {onReset && <button type="button" className="color-button-reset" onClick={onReset}>{t("Reset")}</button>}
        </div>, document.body,
      )}
    </>
  );
}
