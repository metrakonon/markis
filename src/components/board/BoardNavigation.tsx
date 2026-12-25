import { useCallback, useRef, useState } from "react";
import { useSetAtom } from "jotai";
import type { Board } from "../../features/boards/types";
import { useBoardExport } from "../../hooks/use-board-export";
import { useMobileLayout } from "../../hooks/use-mobile-layout";
import { useRevealGroup } from "../../hooks/use-reveal-group";
import { useTranslation } from "../../hooks/use-translation";
import { changeBoardContentAtom } from "../../store/board-history-atoms";
import { ColorPanel } from "../appearance/ColorPanel";
import { ColorIcon } from "../ui/ColorIcon";
import { ContextMenu } from "../ui/ContextMenu";
import { DocumentIcon } from "../ui/DocumentIcon";
import { MenuIcon } from "../ui/MenuIcon";
import { BoardActionIcon, ExportIcon } from "./BoardActionIcon";
import { BoardBreadcrumbs } from "./BoardBreadcrumbs";
import { BoardSnapshot } from "./BoardSnapshot";

export function BoardNavigation({ board }: { board: Board }) {
  const t = useTranslation();
  const mobile = useMobileLayout();
  const reveal = useRevealGroup();
  const changeBoard = useSetAtom(changeBoardContentAtom);
  const imageExport = useBoardExport(board);
  const [renaming, setRenaming] = useState(false);
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  const [choosingColor, setChoosingColor] = useState(false);
  const closeMenu = useCallback(() => setMenu(null), []);
  const closeColors = useCallback(() => setChoosingColor(false), []);
  const trigger = useRef<HTMLButtonElement>(null);
  const pressedWhileOpen = useRef(false);
  const exporting = Boolean(imageExport.exported);
  const label = t(exporting ? "Exporting image…" : mobile ? "Board actions" : "Export as image");
  const spinner = <span className="animate-spin"><BoardActionIcon><path d="M12 3a9 9 0 1 0 9 9" /></BoardActionIcon></span>;

  const toggleMenu = () => {
    const closing = pressedWhileOpen.current;
    pressedWhileOpen.current = false;
    closeColors();
    if (closing || !trigger.current) return;
    const bounds = trigger.current.getBoundingClientRect();
    setMenu({ x: bounds.left, y: bounds.bottom + 8 });
  };

  return (
    <div className="board-navigation board-floating-panel" data-board-overlay onPointerDown={(event) => event.stopPropagation()}>
      <BoardBreadcrumbs board={board} titleOnly={mobile} renaming={renaming} onRenamingChange={setRenaming} />
      {mobile ? <button ref={trigger} type="button" aria-label={label} title={label} aria-haspopup="menu" aria-expanded={Boolean(menu)}
        aria-busy={exporting} disabled={exporting}
        onPointerDown={() => { pressedWhileOpen.current = Boolean(menu) || choosingColor; }} onClick={toggleMenu}>
        {exporting ? spinner : <BoardActionIcon><path d="M5 12h.01M12 12h.01M19 12h.01" strokeWidth="3" /></BoardActionIcon>}
      </button> : <button type="button" aria-label={label} title={label} aria-busy={exporting} disabled={!imageExport.available} onClick={imageExport.start}>
        {exporting ? spinner : <ExportIcon />}
      </button>}
      {imageExport.failed && <p role="alert" className="board-error">{t("Could not export image.")}</p>}
      {mobile && menu && <ContextMenu {...menu} onClose={closeMenu} items={[
        { label: "Rename", icon: <MenuIcon name="rename" />, onClick: () => setRenaming(true) },
        { label: "Show in explorer", icon: <DocumentIcon type="group" />, onClick: () => reveal(board.parentGroupId) },
        { label: "Background color", icon: <ColorIcon />, onClick: () => setChoosingColor(true) },
        ...(imageExport.available ? [{ label: "Export as image", icon: <ExportIcon />, onClick: imageExport.start }] : []),
      ]} />}
      {mobile && choosingColor && <ColorPanel trigger={trigger} label="Background color" value={board.background?.color}
        onChange={(color) => { if (color !== board.background?.color) changeBoard({ background: { color } }); }}
        onReset={() => changeBoard({ background: undefined })}
        onClose={closeColors} />}
      {imageExport.exported && <BoardSnapshot board={imageExport.exported} onFinish={imageExport.finish} />}
    </div>
  );
}
