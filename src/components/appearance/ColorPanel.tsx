import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { createPortal } from "react-dom";
import { backgroundColors, type ColorPreset } from "../../features/appearance/color-presets";
import { useTranslation } from "../../hooks/use-translation";
import { ColorSwatches } from "./ColorSwatches";

type ColorPanelProps = {
  id?: string;
  trigger: RefObject<HTMLButtonElement | null>;
  label: string;
  presets?: ColorPreset[];
  value?: string;
  onChange: (color: string) => void;
  onReset?: () => void;
  onClose: () => void;
};

export function ColorPanel({ id, trigger, label, presets = backgroundColors, value, onChange, onReset, onClose }: ColorPanelProps) {
  const t = useTranslation();
  const [position, setPosition] = useState({ left: 8, top: 8 });
  const panel = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (!trigger.current || !panel.current) return;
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
  }, [trigger]);

  useEffect(() => {
    const outside = (event: PointerEvent) => {
      if (event.target instanceof Node && !panel.current?.contains(event.target) && !trigger.current?.contains(event.target)) onClose();
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      event.preventDefault();
      event.stopPropagation();
      onClose();
      trigger.current?.focus({ preventScroll: true });
    };
    const focus = (event: FocusEvent) => {
      if (event.target instanceof Node && !panel.current?.contains(event.target) && !trigger.current?.contains(event.target)) onClose();
    };
    const resize = () => onClose();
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
  }, [trigger, onClose]);

  return createPortal(
    <div ref={panel} id={id} role="dialog" aria-label={t(label)} data-board-overlay className="popup color-button-panel" style={position}
      onPointerDown={(event) => event.stopPropagation()}
      onKeyDown={(event) => {
        event.stopPropagation();
        if (event.key !== "Escape" || event.defaultPrevented) return;
        event.preventDefault();
        onClose();
        trigger.current?.focus({ preventScroll: true });
      }}>
      <ColorSwatches presets={presets} value={value ?? null} onChange={onChange} onCustomChange={onChange} />
      {onReset && <button type="button" className="color-button-reset" onClick={onReset}>{t("Reset")}</button>}
    </div>,
    document.body,
  );
}
