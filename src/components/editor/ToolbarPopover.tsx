import { useTranslation } from "../../hooks/use-translation";
import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

type Props = {
  label: string;
  title?: string;
  trigger: ReactNode;
  className: string;
  width: number;
  role?: "dialog" | "listbox";
  children: (close: () => void) => ReactNode;
};

export function ToolbarPopover({ label, title = label, trigger, className, width, role = "dialog", children }: Props) {
  const t = useTranslation();
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState({ left: 0, top: 0 });
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const id = useId();

  useLayoutEffect(() => {
    if (!open || !button.current || !panel.current) return;
    const anchor = button.current.getBoundingClientRect();
    const popup = panel.current.getBoundingClientRect();
    const viewportBottom = window.visualViewport
      ? window.visualViewport.offsetTop + window.visualViewport.height
      : window.innerHeight;
    setPosition({
      left: Math.max(8, Math.min(anchor.left, window.innerWidth - popup.width - 8)),
      top: anchor.bottom + popup.height + 12 <= viewportBottom
        ? anchor.bottom + 4
        : Math.max((window.visualViewport?.offsetTop ?? 0) + 8, anchor.top - popup.height - 4),
    });
    const selected = panel.current.querySelector<HTMLElement>('[aria-selected="true"], [aria-pressed="true"]');
    const first = panel.current.querySelector<HTMLElement>("button, input");
    const initial = selected ?? first;
    initial?.focus({ preventScroll: true });
    initial?.scrollIntoView({ block: "nearest" });
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent | FocusEvent) => {
      if (event.target instanceof Node && !panel.current?.contains(event.target) && !button.current?.contains(event.target)) setOpen(false);
    };
    const reposition = (event: Event) => {
      if (!(event.target instanceof Node) || !panel.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("scroll", reposition, true);
    window.addEventListener("resize", reposition);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("scroll", reposition, true);
      window.removeEventListener("resize", reposition);
    };
  }, [open]);

  return (
    <>
      <button
        ref={button}
        type="button"
        aria-label={t(label)}
        title={t(title)}
        aria-haspopup={role}
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        className={className}
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => setOpen((current) => !current)}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown") {
            event.preventDefault();
            setOpen(true);
          } else if (event.key === "Escape" && open) {
            event.preventDefault();
            setOpen(false);
          }
        }}
      >
        {trigger}
      </button>
      {open && createPortal(
        <div
          ref={panel}
          id={id}
          role={role}
          aria-label={t(label)}
          style={{ ...position, position: "fixed", width, maxWidth: "calc(100vw - 16px)", maxHeight: "calc(var(--app-height, 100dvh) - 16px)" }}
          className="z-50 overflow-y-auto rounded-lg border border-border bg-surface p-1 text-foreground shadow-xl"
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.preventDefault();
              event.stopPropagation();
              setOpen(false);
              button.current?.focus();
            }
            if (event.key === "Tab") {
              const controls = Array.from(panel.current?.querySelectorAll<HTMLElement>('button:not([disabled]), input, select') ?? []);
              const index = controls.indexOf(document.activeElement as HTMLElement);
              if (role === "listbox" || (event.shiftKey ? index === 0 : index === controls.length - 1)) {
                setOpen(false);
                button.current?.focus();
              }
            }
          }}
        >
          {children(() => setOpen(false))}
        </div>,
        document.body,
      )}
    </>
  );
}
