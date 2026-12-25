import { useCallback, useId, useRef, useState } from "react";
import type { ColorPreset } from "../../features/appearance/color-presets";
import { useTranslation } from "../../hooks/use-translation";
import { ColorIcon } from "../ui/ColorIcon";
import { ColorPanel } from "./ColorPanel";

type Props = {
  label?: string;
  presets?: ColorPreset[];
  value?: string;
  onChange: (color: string) => void;
  onReset?: () => void;
};

export function ColorButton({ label = "Background color", ...options }: Props) {
  const t = useTranslation();
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const id = useId();
  const close = useCallback(() => setOpen(false), []);

  return (
    <>
      <button ref={trigger} type="button" aria-label={t(label)} title={t(label)} aria-haspopup="dialog" aria-expanded={open} aria-controls={open ? id : undefined} onClick={() => setOpen(!open)}>
        <ColorIcon />
      </button>
      {open && <ColorPanel id={id} trigger={trigger} label={label} onClose={close} {...options} />}
    </>
  );
}
