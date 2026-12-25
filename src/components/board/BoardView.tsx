import { useTranslation } from "../../hooks/use-translation";
import { useCallback, useEffect, useMemo, useRef, useState, type SyntheticEvent } from "react";
import { useAtom, useAtomValue, useSetAtom } from "jotai";
import { addChecklistAtom, pendingBoardNoteAtom, openBoardNoteAtom, boardAtom, boardErrorAtom, selectedPlacementIdAtom, editingPlacementIdAtom, addNotePlacementAtom, createBoardNoteAtom, updatePlacementAtom, removeBoardItemsAtom, removeFromGroupAtom } from "../../store/board-atoms";
import { notesAtom, notesReadyAtom } from "../../store/note-atoms";
import { boardPoint, DEFAULT_BOARD_ZOOM, isPlacementVisible, withPlacementFrame } from "../../features/boards/board-utils";
import { groupDropTarget, joinGroup } from "../../features/boards/group-utils";
import { nextConnectionColor } from "../../features/appearance/color-presets";
import { EXPLORER_DRAG_TYPE, NOTE_DRAG_TYPE } from "../../features/explorer/drag-data";
import { connectionSides, curveIntersectsArea, placedConnection, placementAnchor } from "../../features/boards/connection-geometry";
import { useBoardConnection } from "../../hooks/use-board-connection";
import { useBoardSpacePan } from "../../hooks/use-board-space-pan";
import { useBoardWheel } from "../../hooks/use-board-wheel";
import type { BoardPlacement, BoardViewport, ConnectionSource, DrawingPoint, DrawingTool } from "../../features/boards/types";
import { changeBoardContentAtom } from "../../store/board-history-atoms";
import { BoardRelations } from "./BoardRelations";
import { BoardConnectionActions } from "./BoardConnectionActions";
import { BoardConnectionPorts } from "./BoardConnectionPorts";
import { useBoardGesture, type GroupMove, type SelectionArea } from "../../hooks/use-board-gesture";
import { NoteStyleControls } from "../editor/NoteStyleControls";
import { BoardChecklist } from "./BoardChecklist";
import { BoardCard } from "./BoardCard";
import { BoardNoteSearch } from "./BoardNoteSearch";
import { ContextMenu } from "../ui/ContextMenu";
import { BoardMinimap } from "./BoardMinimap";
import { BoardZoom } from "./BoardZoom";
import { useBoardSurfaceSize } from "../../hooks/use-board-surface-size";
import { groupsAtom } from "../../store/group-atoms";
import { BoardImage } from "./BoardImage";
import { useBoardImagePicker } from "../../hooks/use-board-image-picker";
import { useBoardPaste } from "../../hooks/use-board-paste";
import { boardsReadyAtom } from "../../store/board-library-atoms";
import { BoardNavigation } from "./BoardNavigation";
import { BoardDrawing } from "./BoardDrawing";
import { useEditHistory } from "../../hooks/use-edit-history";
import { isFileDrop } from "../../features/images/file-drop";

const isCanvasTarget = (event: SyntheticEvent) => event.target === event.currentTarget ||
  (event.target instanceof Element && event.target.matches(".board-group"));

type AddPosition = { x: number; y: number; point: { x: number; y: number } };

export function BoardView() {
  const t = useTranslation();
  const [board, setBoard] = useAtom(boardAtom);
  const error = useAtomValue(boardErrorAtom);
  const ready = useAtomValue(boardsReadyAtom);
  const [selected, setSelected] = useAtom(selectedPlacementIdAtom);
  const [editing, setEditing] = useAtom(editingPlacementIdAtom);
  const notes = useAtomValue(notesAtom);
  const groups = useAtomValue(groupsAtom);
  const notesReady = useAtomValue(notesReadyAtom);
  const openNote = useSetAtom(openBoardNoteAtom);
  const addPlacement = useSetAtom(addNotePlacementAtom);
  const addChecklist = useSetAtom(addChecklistAtom);
  const createBoardNote = useSetAtom(createBoardNoteAtom);
  const updatePlacement = useSetAtom(updatePlacementAtom);
  const removeBoardItems = useSetAtom(removeBoardItemsAtom);
  const removeFromGroup = useSetAtom(removeFromGroupAtom);
  const changeContent = useSetAtom(changeBoardContentAtom);
  const [selection, setSelection] = useState<string[]>([]);
  const [lineSelection, setLineSelection] = useState<string[]>([]);
  const [selectedGroup, setSelectedGroup] = useState<string | null>(null);
  const [renamingGroup, setRenamingGroup] = useState<string | null>(null);
  const clearRelations = () => {
    setSelectedGroup(null);
    setSelection([]);
    setLineSelection([]);
  };
  const history = useEditHistory();
  const [dragOver, setDragOver] = useState(false);
  const [addMenu, setAddMenu] = useState<(AddPosition & { includeImage: boolean; source?: ConnectionSource }) | null>(null);
  const [selectionMenu, setSelectionMenu] = useState<{ x: number; y: number } | null>(null);
  const closeSelectionMenu = useCallback(() => setSelectionMenu(null), []);
  const [noteSearch, setNoteSearch] = useState<(AddPosition & { compact: boolean }) | null>(null);
  const closeAddMenu = useCallback(() => setAddMenu(null), []);
  const closeNoteSearch = useCallback(() => setNoteSearch(null), []);
  const surface = useRef<HTMLDivElement>(null);
  const [tool, setTool] = useState<DrawingTool | "pan">("select");
  const spaceHeld = useBoardSpacePan(surface);
  const activeTool = editing ? "select" : tool;
  const panActive = spaceHeld || activeTool === "pan";
  const [selectionBase, setSelectionBase] = useState<string[]>([]);
  const [lineSelectionBase, setLineSelectionBase] = useState<string[]>([]);
  const linesInArea = (area: SelectionArea) => {
    const ids = new Set(lineSelectionBase);
    const byId = new Map(board?.placements.map((item) => [item.id, item]));
    for (const line of board?.connections ?? []) {
      const from = byId.get(line.from);
      const to = byId.get(line.to);
      if (from && to && curveIntersectsArea(placedConnection(line, from, to).curve, area)) ids.add(line.id);
    }
    return [...ids];
  };
  const placementsInArea = (area: SelectionArea) => {
    const ids = new Set(selectionBase);
    for (const item of board?.placements ?? []) {
      if (item.x <= area.x + area.width && item.x + item.width >= area.x &&
        item.y <= area.y + area.height && item.y + item.height >= area.y) ids.add(item.id);
    }
    return [...ids];
  };
  const applySelection = (ids: string[], lines: string[]) => {
    const singlePlacement = ids.length === 1 && lines.length === 0;
    setSelected(singlePlacement ? ids[0] : null);
    setSelection(singlePlacement ? [] : ids);
    setLineSelection(lines);
  };
  const commitSelection = (area: SelectionArea) => applySelection(placementsInArea(area), linesInArea(area));
  const { input: imageInput, open: openImagePicker, onChange: handleImageChange, importFiles, pending: imagePending, error: imageError } = useBoardImagePicker();
  useBoardPaste(surface, importFiles);
  const commitViewport = (viewport: BoardViewport) => setBoard((current) => current ? { ...current, viewport } : current);
  const dropTarget = (ids: string[], point?: DrawingPoint) => board && point
    ? groupDropTarget(board.groups ?? [], board.placements, ids, point) : undefined;
  const moveMembers = (move: GroupMove, point?: DrawingPoint) => {
    if (!board) return;
    const target = dropTarget(move.members, point);
    changeContent({
      placements: board.placements.map((item) => move.members.includes(item.id)
        ? { ...item, x: item.x + move.dx, y: item.y + move.dy } : item),
      ...(target && { groups: joinGroup(board.groups ?? [], target.id, move.members) }),
    });
  };
  const commitFrame = (frame: BoardPlacement, point?: DrawingPoint) => {
    const placement = board?.placements.find((item) => item.id === frame.id);
    if (!board || !placement) return;
    const next = withPlacementFrame(placement, frame);
    const target = dropTarget([frame.id], point);
    if (!target) {
      updatePlacement(next);
      return;
    }
    changeContent({
      placements: board.placements.map((item) => item.id === next.id ? next : item),
      groups: joinGroup(board.groups ?? [], target.id, [next.id]),
    });
  };
  const gesture = useBoardGesture(board?.viewport ?? { x: 0, y: 0, zoom: DEFAULT_BOARD_ZOOM }, commitViewport, commitFrame, moveMembers, commitSelection);
  const viewport = gesture.preview.viewport ?? board?.viewport;
  const notesById = useMemo(() => new Map(notes.map((note) => [note.id, note])), [notes]);
  const placements = useMemo(() => board?.placements.map((placement) => {
    const { group, placement: active } = gesture.preview;
    if (active?.id === placement.id) return withPlacementFrame(placement, active);
    if (group?.members.includes(placement.id)) return { ...placement, x: placement.x + group.dx, y: placement.y + group.dy };
    return placement;
  }) ?? [], [board?.placements, gesture.preview]);
  const wireEnds = useMemo(() => {
    const byId = new Map(placements.map((item) => [item.id, item]));
    return (board?.connections ?? []).flatMap((wire) => {
      const from = byId.get(wire.from);
      const to = byId.get(wire.to);
      if (!from || !to) return [];
      const { fromSide, toSide, curve } = placedConnection(wire, from, to);
      return [
        { wire, placement: wire.from, side: fromSide, point: curve[0], fixed: wire.to, fixedSide: toSide, reversed: true },
        { wire, placement: wire.to, side: toSide, point: curve[3], fixed: wire.from, fixedSide: fromSide, reversed: false },
      ];
    });
  }, [board?.connections, placements]);
  const removeLine = (id: string) => {
    removeBoardItems([], [id]);
    setLineSelection([]);
  };
  const connection = useBoardConnection(placements, board?.connections, viewport, (line) => {
    if (!board) return;
    const lines = board.connections ?? [];
    if (lines.some((item) => item.id !== line.id && ((item.from === line.from && item.to === line.to) || (item.from === line.to && item.to === line.from)))) return;
    changeContent({ connections: lines.some((item) => item.id === line.id) ? lines.map((item) => item.id === line.id ? { ...item, ...line } : item) : [...lines, { ...line, color: nextConnectionColor(lines) }] });
  }, removeLine, (position, source) => {
    closeNoteSearch();
    setAddMenu({ ...position, source, includeImage: true });
  });
  const source = connection.drag && placements.find((item) => item.id === connection.drag?.from);
  const size = useBoardSurfaceSize(surface, Boolean(board));
  const [pendingNote, placeNote] = useAtom(pendingBoardNoteAtom);
  useEffect(() => {
    if (pendingNote && pendingNote.boardId === board?.id) placeNote(size.width, size.height);
  }, [pendingNote, board?.id, size, placeNote]);
  useBoardWheel(surface, Boolean(board));
  useEffect(() => () => setEditing(null), [setEditing]);

  if (!board || !viewport) {
    return <main className="flex flex-1 items-center justify-center text-muted" role="status">{error || (ready ? "Select a board." : "Loading boards…")}</main>;
  }

  const selectedPlacement = placements.find((item) => item.id === selected);
  const area = gesture.preview.area;
  const draggedItems = gesture.preview.group?.members ?? (gesture.preview.placement ? [gesture.preview.placement.id] : []);
  const dropGroup = dropTarget(draggedItems, gesture.preview.point)?.id;
  const members = area ? placementsInArea(area) : selection.filter((id) => placements.some((item) => item.id === id));
  const selectedLines = area ? linesInArea(area) : lineSelection.filter((id) => board.connections?.some((item) => item.id === id));
  const selectedNotes = selectedPlacement ? [selectedPlacement.id] : members;
  const selectionCount = members.length + selectedLines.length;
  const line = selectionCount === 1 && selectedLines.length === 1 ? board.connections?.find((item) => item.id === selectedLines[0]) : undefined;
  const fromPlacement = line && placements.find((item) => item.id === line.from);
  const toPlacement = line && placements.find((item) => item.id === line.to);
  const anchors = line && fromPlacement && toPlacement && placedConnection(line, fromPlacement, toPlacement);
  const detachedId = connection.drag?.detach?.id;
  const connectionDragColor = detachedId ? board.connections?.find((item) => item.id === detachedId)?.color : nextConnectionColor(board.connections);
  const deleteSelection = () => {
    removeBoardItems(members, selectedLines);
    clearRelations();
  };
  const canGroup = members.length >= 2 && !board.groups?.some((group) => group.members.some((id) => members.includes(id)));
  const createGroup = () => {
    if (!canGroup) return;
    const id = crypto.randomUUID();
    changeContent({ groups: [...(board.groups ?? []), { id, members, title: t("Group"), color: "#7096bd" }] });
    clearRelations();
    setSelectedGroup(id);
    setRenamingGroup(id);
  };

  return (
    <main className="board-view" aria-label={t("Board")}
      onKeyDown={(event) => {
        if (selectionCount && event.key === "Delete" && event.target === surface.current) {
          event.preventDefault();
          deleteSelection();
          return;
        }
        if (!event.defaultPrevented && event.key === "Delete" && !event.repeat && !event.ctrlKey && !event.metaKey && !event.altKey && !event.shiftKey && selected && !editing && !(event.target instanceof Element && event.target.closest("input, textarea, select, [contenteditable]"))) {
          event.preventDefault();
          gesture.cancel();
          removeBoardItems([selected]);
          return;
        }
        if (!event.defaultPrevented && !(event.target instanceof Element && event.target.closest("input, textarea, select, [contenteditable=true]")) && (event.ctrlKey || event.metaKey) && ["z", "y"].includes(event.key.toLowerCase())) {
          event.preventDefault();
          gesture.cancel();
          history.travel(event.shiftKey || event.key.toLowerCase() === "y" ? "redo" : "undo");
          return;
        }
        if (event.key === "Escape") {
          gesture.cancel();
          connection.cancel();
          clearRelations();
          setSelected(null);
          setEditing(null);
          closeAddMenu();
          closeNoteSearch();
        }
      }}
    >
      <input ref={imageInput} type="file" accept="image/png,image/jpeg,image/webp" aria-label={t("Choose board image")} className="hidden" onChange={handleImageChange} />
      {error && <p role="alert" className="board-error">{t(error)}</p>}
      {imageError && <p role="alert" className="board-error">{t(imageError)}</p>}
      <div
        ref={surface}
        className={`board-surface${panActive ? " is-pan-tool" : ""}${dragOver ? " is-drop-target" : ""}${gesture.panning ? " is-panning" : ""}`}
        tabIndex={0}
        aria-label={t("Board surface")}
        data-connecting={connection.drag ? true : undefined}
        data-dragging={gesture.preview.point ? true : undefined}
        style={{ backgroundColor: board.background?.color ?? "var(--background)" }}
        onPointerMove={(event) => connection.drag ? connection.track(event, false) : gesture.handlers.onPointerMove(event)}
        onPointerUp={(event) => connection.drag ? connection.track(event, true) : gesture.handlers.onPointerUp(event)}
        onPointerCancel={(event) => {
          if (connection.drag?.pointerId === event.pointerId) connection.cancel();
          gesture.handlers.onPointerCancel(event);
        }}
        onLostPointerCapture={(event) => {
          if (connection.drag?.pointerId === event.pointerId) connection.cancel();
          gesture.handlers.onLostPointerCapture(event);
        }}
        onPointerDownCapture={(event) => {
          if (event.target instanceof Element && event.target.closest("[data-board-overlay]")) return;
          if (connection.drag) { event.stopPropagation(); return; }
          if (gesture.startPinch(event)) {
            closeAddMenu();
            closeNoteSearch();
            return;
          }
          if (event.button === 1 || (event.button === 0 && panActive)) {
            closeAddMenu();
            closeNoteSearch();
            gesture.start(event);
            return;
          }
          if (event.button === 0) setSelectedGroup(null);
          if (event.button === 0 && event.target instanceof Element && event.target !== event.currentTarget) {
            const id = event.target.closest<HTMLElement>("[data-board-placement]")?.dataset.boardPlacement;
            const handle = event.target.closest<HTMLElement>("[data-connection-side]");
            const side = connectionSides.find((value) => value === handle?.dataset.connectionSide);
            const wireId = event.target.closest<SVGElement>("[data-wire-id]")?.dataset.wireId;
            if (!event.shiftKey && (wireId || (id && side))) {
              const bounds = event.currentTarget.getBoundingClientRect();
              const point = boardPoint(viewport, { x: event.clientX - bounds.left, y: event.clientY - bounds.top });
              const candidates = wireEnds.filter((end) => wireId ? end.wire.id === wireId : end.placement === id && end.side === side);
              const distance = (end: typeof wireEnds[number]) => Math.hypot(point.x - end.point.x, point.y - end.point.y) * viewport.zoom;
              const end = wireId ? candidates.filter((end) => distance(end) <= 36).sort((a, b) => distance(a) - distance(b))[0]
                : candidates.find((end) => end.wire.id === line?.id) ?? (candidates.length === 1 ? candidates[0] : undefined);
              if (end) {
                applySelection([], [end.wire.id]);
                connection.start(event, end.fixed, end.fixedSide, { id: end.wire.id, reversed: end.reversed, end: end.point });
                return;
              }
            }
            if (id && side) {
              clearRelations();
              setSelected(id);
              connection.start(event, id, side);
              return;
            }
            if (id && event.target.closest(".board-note-resize")) {
              clearRelations();
              setSelected(id);
              if (editing !== id) setEditing(null);
              return;
            }
            if (id && event.shiftKey && !editing) {
              event.preventDefault();
              event.stopPropagation();
              event.currentTarget.focus({ preventScroll: true });
              applySelection(selectedNotes.includes(id) ? selectedNotes.filter((member) => member !== id) : [...selectedNotes, id], selectedLines);
              return;
            }
            if (activeTool === "select" && !editing && id && selectionCount > 1 && members.includes(id)) {
              event.currentTarget.focus({ preventScroll: true });
              gesture.start(event, undefined, null, members);
              return;
            }
            if (!event.target.closest(".board-connection-hit") && !(event.shiftKey && isCanvasTarget(event))) clearRelations();
          }
        }}
        onClickCapture={(event) => {
          if (activeTool === "select" && !editing && event.shiftKey && event.target instanceof Element && event.target.closest("[data-board-placement]")) {
            event.preventDefault();
            event.stopPropagation();
          }
        }}
        onAuxClick={(event) => {
          if (event.button === 1) event.preventDefault();
        }}
        onContextMenu={(event) => {
          if (event.target instanceof Element && event.target.closest("[data-board-overlay]")) return;
          if (selectionCount >= 2) {
            event.preventDefault();
            event.stopPropagation();
            event.currentTarget.focus({ preventScroll: true });
            setSelected(null);
            closeAddMenu();
            closeNoteSearch();
            setSelectionMenu({ x: event.clientX, y: event.clientY });
            return;
          }
          if (!isCanvasTarget(event) || !notesReady) return;
          event.preventDefault();
          const bounds = event.currentTarget.getBoundingClientRect();
          closeNoteSearch();
          setAddMenu({
            x: event.clientX,
            y: event.clientY,
            point: boardPoint(viewport, { x: event.clientX - bounds.left, y: event.clientY - bounds.top }),
            includeImage: true,
          });
        }}
        onDragOverCapture={(event) => {
          if (isFileDrop(event.dataTransfer)) {
            if (event.target instanceof Element && event.target.closest('[data-board-editor="true"]')) return;
            event.preventDefault();
            event.stopPropagation();
            event.dataTransfer.dropEffect = imagePending ? "none" : "copy";
            setDragOver(!imagePending);
            return;
          }
          if (!event.dataTransfer.types.includes(NOTE_DRAG_TYPE)) {
            if (event.dataTransfer.types.includes(EXPLORER_DRAG_TYPE)) {
              event.stopPropagation();
              event.dataTransfer.dropEffect = "none";
            }
            return;
          }
          event.preventDefault();
          event.stopPropagation();
          event.dataTransfer.dropEffect = "copy";
          setDragOver(true);
        }}
        onDragLeave={(event) => {
          if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) setDragOver(false);
        }}
        onDropCapture={(event) => {
          setDragOver(false);
          if (isFileDrop(event.dataTransfer)) {
            if (event.target instanceof Element && event.target.closest('[data-board-editor="true"]')) return;
            event.preventDefault();
            event.stopPropagation();
            const bounds = event.currentTarget.getBoundingClientRect();
            void importFiles(Array.from(event.dataTransfer.files), boardPoint(viewport, { x: event.clientX - bounds.left, y: event.clientY - bounds.top }));
            return;
          }
          if (!event.dataTransfer.types.includes(NOTE_DRAG_TYPE)) {
            if (event.dataTransfer.types.includes(EXPLORER_DRAG_TYPE)) {
              event.preventDefault();
              event.stopPropagation();
            }
            return;
          }
          event.preventDefault();
          event.stopPropagation();
          const bounds = event.currentTarget.getBoundingClientRect();
          addPlacement(event.dataTransfer.getData(NOTE_DRAG_TYPE), boardPoint(viewport, { x: event.clientX - bounds.left, y: event.clientY - bounds.top }));
        }}
        onPointerDown={(event) => {
          if (!isCanvasTarget(event) || event.button !== 0 || activeTool !== "select") return;
          setLineSelectionBase(event.shiftKey ? selectedLines : []);
          setSelectionBase(event.shiftKey ? (selectedPlacement ? [selectedPlacement.id] : members) : []);
          if (!event.shiftKey) {
            setSelection([]);
            setSelected(null);
            setLineSelection([]);
          }
          setEditing(null);
          closeAddMenu();
          closeNoteSearch();
          event.currentTarget.focus({ preventScroll: true });
          const bounds = event.currentTarget.getBoundingClientRect();
          const origin = boardPoint(viewport, { x: event.clientX - bounds.left, y: event.clientY - bounds.top });
          gesture.startSelection(event, origin);
        }}
      >
        <BoardNavigation key={`navigation:${board.id}`} board={board} />
        <BoardZoom key={`zoom:${board.id}`} surface={surface} zoom={viewport.zoom} />
        {!board.placements.length && !board.strokes.length && <p className="board-empty">{t("Add a note, checklist or image.")}</p>}
        <div className="board-world" style={{ transform: `translate(${viewport.x}px, ${viewport.y}px) scale(${viewport.zoom})` }}>
          <BoardRelations selectedGroup={selectedGroup} dropGroup={dropGroup} renamingGroup={renamingGroup} onRenamingGroup={setRenamingGroup} zoom={viewport.zoom}
            onSelectGroup={(id) => { clearRelations(); setSelected(null); setEditing(null); setSelectedGroup(id); }}
            onDeleteGroup={(group) => { removeBoardItems(group.members); setSelectedGroup(null); }}
            detachedLine={connection.drag?.detach?.id} preview={source && connection.drag ? { start: placementAnchor(source, connection.drag.fromSide), end: connection.drag.end, fromSide: connection.drag.fromSide, toSide: connection.drag.toSide, reversed: connection.drag.detach?.reversed, color: connectionDragColor } : undefined} board={board} placements={placements} selectedLines={selectedLines}
            onLine={(id, additive) => {
              setEditing(null);
              const lines = additive && selectedLines.includes(id) ? selectedLines.filter((item) => item !== id) : [...selectedLines, id];
              applySelection(additive ? selectedNotes : [], additive ? lines : [id]);
              surface.current?.focus();
            }}
            onGroups={(groups) => changeContent({ groups })}
            onMove={(event, group) => gesture.start(event, undefined, null, group.members)} />
          {placements.filter((placement) => placement.id === selected || placement.id === editing || placement.id === gesture.preview.placement?.id || isPlacementVisible(placement, viewport, size)).map((placement) => {
            const select = () => {
              setSelected(placement.id);
              if (editing !== placement.id) setEditing(null);
            };
            const shared = {
              selected: selected === placement.id,
              highlighted: members.includes(placement.id),
              connectionPorts: <BoardConnectionPorts placementId={placement.id} ends={wireEnds} selectedLine={line?.id}
                drag={connection.drag} dragColor={connectionDragColor} interactive={activeTool === "select" && !editing} />,
              zoom: viewport.zoom,
              onSelect: select,
              onRemove: () => removeBoardItems([placement.id]),
              onLeaveGroup: board.groups?.some((group) => group.members.includes(placement.id)) ? () => removeFromGroup(placement.id) : undefined,
              onStart: gesture.start,
              onChange: updatePlacement,
            };
            if ("imageId" in placement) return <BoardImage key={placement.id} placement={placement} {...shared} />;
            const measuring = gesture.preview.placement?.id !== placement.id && !gesture.preview.group?.members.includes(placement.id);
            if ("items" in placement) return <BoardChecklist key={placement.id} placement={placement} measuring={measuring} {...shared} />;
            return <BoardCard
              key={placement.id}
              {...shared}
              placement={placement}
              note={notesById.get(placement.noteId)}
              editing={editing === placement.id}
              measuring={measuring}
              onEdit={() => { setSelected(placement.id); setEditing(placement.id); }}
              onOpen={() => openNote(placement.id)}
            />;
          })}
          {line && anchors && !connection.drag && <BoardConnectionActions key={line.id} curve={anchors.curve} color={line.color} zoom={viewport.zoom}
            onColorChange={(color) => {
              if (color !== line.color) changeContent({ connections: board.connections?.map((item) => item.id === line.id ? { ...item, color } : item) });
            }}
            onRemove={() => removeLine(line.id)} />}
          {area && <div className="board-selection-area" style={{ left: area.x, top: area.y, width: area.width, height: area.height }} />}
        </div>
        <BoardDrawing panning={panActive || gesture.panning} tool={activeTool} onToolChange={setTool} key={`drawing:${board.id}`} editingNote={Boolean(editing)} strokes={board.strokes} viewport={viewport} onActivate={() => { clearRelations(); setSelected(null); setEditing(null); closeAddMenu(); closeNoteSearch(); }}>
        <button type="button" disabled={!notesReady} aria-haspopup="menu" aria-expanded={Boolean(addMenu && !addMenu.includeImage)} onPointerDown={(event) => event.stopPropagation()} onClick={(event) => {
          if (addMenu) {
            closeAddMenu();
            return;
          }
          const bounds = surface.current?.getBoundingClientRect();
          if (!bounds) return;
          const trigger = event.currentTarget.getBoundingClientRect();
          closeNoteSearch();
          setAddMenu({ x: trigger.left, y: trigger.bottom + 8, point: boardPoint(viewport, { x: bounds.width / 2, y: bounds.height / 2 }), includeImage: false });
        }} aria-label={t("Add note")} title={t("Add note")}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M14 3H5v18h14V8zM14 3v5h5M8 14h8M12 10v8" /></svg>
        </button>
        <button type="button" disabled={imagePending} onClick={() => {
          const bounds = surface.current?.getBoundingClientRect();
          if (!bounds) return;
          closeAddMenu();
          closeNoteSearch();
          openImagePicker(boardPoint(viewport, { x: bounds.width / 2, y: bounds.height / 2 }));
        }} aria-label={t(imagePending ? "Adding image…" : "Add image")} title={t("Add image")}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8" cy="8" r="1.5" /><path d="m21 15-5-5L5 21" /></svg>
        </button>
          <span className="board-controls-divider" aria-hidden="true" />
        </BoardDrawing>
        {editing && <div className="board-tool-options" data-board-overlay onPointerDown={(event) => event.stopPropagation()}>
          <NoteStyleControls />
        </div>}
        <BoardMinimap placements={placements} viewport={viewport} size={size} minimapArea={board.minimapArea} onNavigate={commitViewport} />
      </div>
      {selectionMenu && selectionCount >= 2 && <ContextMenu {...selectionMenu} compact onClose={closeSelectionMenu} items={[
        ...(canGroup ? [{ label: "Create group", onClick: createGroup }] : []),
        { label: "Delete", danger: true, onClick: deleteSelection },
      ]} />}
      {addMenu && <ContextMenu
        x={addMenu.x}
        y={addMenu.y}
        onClose={closeAddMenu}
        items={addMenu.source ? [
          ...(notesReady ? [{ label: "New note", onClick: () => createBoardNote(addMenu.point, addMenu.source) }] : []),
          ...(!imagePending ? [{ label: "Add image", onClick: () => openImagePicker(addMenu.point, addMenu.source) }] : []),
        ] : [
          { label: "New note", icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M14 3H5v18h14V8zM14 3v5h5M8 14h8M12 10v8" /></svg>, onClick: () => createBoardNote(addMenu.point) },
          { label: "Checklist", icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="m2 6 3 3 5-6M12 7h10M2 14h6v6H2zM12 17h10" /></svg>, onClick: () => addChecklist(addMenu.point) },
          { label: "Existing note…", icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 5 5" /></svg>, onClick: () => setNoteSearch({ ...addMenu, compact: !addMenu.includeImage }) },
          ...(addMenu.includeImage && !imagePending ? [{ label: "Add image", onClick: () => openImagePicker(addMenu.point) }] : []),
        ]}
      />}
      {noteSearch && <BoardNoteSearch
        key={`${noteSearch.x}:${noteSearch.y}`}
        x={noteSearch.x}
        y={noteSearch.y}
        notes={notes}
        groups={groups}
        compact={noteSearch.compact}
        onClose={closeNoteSearch}
        onAdd={(id) => { closeNoteSearch(); addPlacement(id, noteSearch.point); }}
      />}
    </main>
  );
}
