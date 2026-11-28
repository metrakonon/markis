import { useTranslation } from "../../hooks/use-translation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

export type ContextMenuAction = {
  label: string;
  icon?: ReactNode;
  onClick: () => void;
  danger?: boolean;
  separator?: boolean;
};

type ContextMenuProps = {
  x: number;
  y: number;
  items: ContextMenuAction[];
  onClose: () => void;
  compact?: boolean;
};

export function ContextMenu({ x, y, items, onClose, compact = false }: ContextMenuProps) {
  const t = useTranslation();
  const menuRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState({ x, y });

  useEffect(() => {
    const menu = menuRef.current;
    if (!menu) return;

    const rect = menu.getBoundingClientRect();

    const top = window.visualViewport?.offsetTop ?? 0;
    const bottom = top + (window.visualViewport?.height ?? window.innerHeight);
    setPosition({
      x: Math.max(8, Math.min(x, window.innerWidth - rect.width - 8)),
      y: Math.max(top + 8, Math.min(y, bottom - rect.height - 8)),
    });
  }, [x, y, items]);

  useEffect(() => {
    const previousFocus = document.activeElement as HTMLElement | null;
    const menu = menuRef.current;
    menuRef.current?.querySelector("button")?.focus();

    const handlePointerDown = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        !menuRef.current?.contains(event.target)
      ) {
        onClose();
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        onClose();
      }

      if (event.key !== "ArrowDown" && event.key !== "ArrowUp") {
        return;
      }

      const buttons = Array.from(
        menuRef.current?.querySelectorAll("button") ?? [],
      );

      const index = buttons.indexOf(
        document.activeElement as HTMLButtonElement,
      );

      const direction = event.key === "ArrowDown" ? 1 : -1;
      const nextIndex = (index + direction + buttons.length) % buttons.length;

      event.preventDefault();
      buttons[nextIndex]?.focus();
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown, true);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown, true);

      if (previousFocus?.isConnected && (!document.activeElement || document.activeElement === document.body || menu?.contains(document.activeElement))) {
        previousFocus.focus();
      }
    };
  }, [onClose]);

  return createPortal(
    <div
      ref={menuRef}
      role="menu"
      aria-label={t("Item actions")}
      style={{
        position: "fixed",
        left: position.x,
        top: position.y,
      }}
      onContextMenu={(event) => event.preventDefault()}
      className={`app-context-menu z-50 max-w-[calc(100vw-16px)] overflow-y-auto rounded-lg border border-border bg-surface p-1 shadow-xl ${compact ? "min-w-36" : "min-w-48"}`}
    >
      {items.map((item, index) => (
        <div key={`${t(item.label)}-${index}`}>
          {item.separator && <div className="my-1 h-px bg-border" />}

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onClose();
              item.onClick();
            }}
            className={`flex w-full cursor-pointer items-center gap-3 rounded-md text-left transition-colors hover:bg-surface-hover focus-visible:bg-surface-hover focus-visible:outline-none ${compact ? "px-2 py-1.5 text-xs" : "px-3 py-2 text-sm"} ${
              item.danger ? "text-red-400" : "text-foreground"
            }`}
          >
            {item.icon && <span aria-hidden="true" className="flex h-5 w-5 shrink-0 items-center justify-center text-muted">{item.icon}</span>}
            {t(item.label)}
          </button>
        </div>
      ))}
    </div>,
    document.body,
  );
}
