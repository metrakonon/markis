import { useTranslation } from "../../hooks/use-translation";
import { useCallback, useEffect, useMemo, useRef, useState, type SyntheticEvent } from "react";
import { useAtom, useAtomValue, useSetAtom } from "jotai";
import { addChecklistAtom, addTextAtom, pendingBoardNotesAtom, openBoardNoteAtom, boardAtom, boardErrorAtom, selectedPlacementIdAtom, editingPlacementIdAtom, addNotePlacementsAtom, createBoardNoteAtom, updatePlacementAtom, removeBoardItemsAtom, removeFromGroupAtom } from "../../store/board-atoms";
import { notesAtom, notesReadyAtom } from "../../store/note-atoms";
import { boardPoint, DEFAULT_BOARD_ZOOM, isPlacementVisible, visibleBoardArea, withPlacementFrame, DEFAULT_TEXT_SIZE, isTextPlacement } from "../../features/boards/board-utils";
import { groupDropTarget, groupFrame, joinGroup } from "../../features/boards/group-utils";
import { clipCenter, copyClip, createClip, withClip, type BoardClip } from "../../features/boards/board-clip";
import { boundsOf, type SnapGuide } from "../../features/boards/snap-guides";
import { insertClipAtom } from "../../store/board-clip-atoms";
import { nextConnectionColor } from "../../features/appearance/color-presets";
import { draggedNoteIds, EXPLORER_DRAG_TYPE, NOTE_DRAG_TYPE } from "../../features/explorer/drag-data";
import { connectionSides, curveIntersectsArea, placedConnection, placementAnchor } from "../../features/boards/connection-geometry";
import { useBoardConnection } from "../../hooks/use-board-connection";
import { useBoardSpacePan } from "../../hooks/use-board-space-pan";
import { useBoardWheel } from "../../hooks/use-board-wheel";
import type { BoardPlacement, BoardViewport, ConnectionSource, DrawingPoint, DrawingTool } from "../../features/boards/types";
import { changeBoardContentAtom } from "../../store/board-history-atoms";
import { BoardRelations } from "./BoardRelations";
import { BoardSnapGuides } from "./BoardSnapGuides";
import { BoardSelectionActions } from "./BoardSelectionActions";
import { ArrangeIcon } from "./BoardActionIcon";
import { arrangePlacements, layerPlacements, type Arrangement } from "../../features/boards/arrange";
import { BoardConnectionActions } from "./BoardConnectionActions";
import { BoardConnectionPorts } from "./BoardConnectionPorts";
import { useBoardGesture, type GroupMove, type SelectionArea } from "../../hooks/use-board-gesture";
import { NoteStyleControls } from "../editor/NoteStyleControls";
import { BoardChecklist } from "./BoardChecklist";
import { contrastingThemeStyle } from "../../themes/apply-theme";
import { HomeScreen } from "../layout/HomeScreen";
import { BoardCard } from "./BoardCard";
import { BoardText } from "./BoardText";
import { BoardTextEditor } from "./BoardTextEditor";
import { BoardNoteSearch } from "./BoardNoteSearch";
import { ContextMenu, type ContextMenuAction } from "../ui/ContextMenu";
import { DocumentIcon } from "../ui/DocumentIcon";
import { MenuIcon } from "../ui/MenuIcon";
import { TrashIcon } from "../ui/TrashIcon";
import { BoardMinimap } from "./BoardMinimap";
import { BoardZoom } from "./BoardZoom";
import { useBoardSurfaceSize } from "../../hooks/use-board-surface-size";
import { BoardImage } from "./BoardImage";
import { useBoardImagePicker } from "../../hooks/use-board-image-picker";
import { useBoardClipboard } from "../../hooks/use-board-clipboard";
import { boardsReadyAtom } from "../../store/board-library-atoms";
import { BoardNavigation } from "./BoardNavigation";
import { BoardDrawing } from "./BoardDrawing";
import { useEditHistory } from "../../hooks/use-edit-history";
import { isFileDrop } from "../../features/images/file-drop";

const isCanvasTarget = (event: SyntheticEvent) => event.target === event.currentTarget ||
  (event.target instanceof Element && event.target.matches(".board-group"));

const previewId = (id: string) => `copy:${id}`;

type AddPosition = { x: number; y: number; point: { x: number; y: number } };

export function BoardView() {
  const t = useTranslation();
  const [board, setBoard] = useAtom(boardAtom);
  const error = useAtomValue(boardErrorAtom);
  const ready = useAtomValue(boardsReadyAtom);
  const [selected, setSelected] = useAtom(selectedPlacementIdAtom);
  const [editing, setEditing] = useAtom(editingPlacementIdAtom);
  const notes = useAtomValue(notesAtom);
  const notesReady = useAtomValue(notesReadyAtom);
  const openNote = useSetAtom(openBoardNoteAtom);
  const addPlacements = useSetAtom(addNotePlacementsAtom);
  const addChecklist = useSetAtom(addChecklistAtom);
  const addText = useSetAtom(addTextAtom);
  const createBoardNote = useSetAtom(createBoardNoteAtom);
  const updatePlacement = useSetAtom(updatePlacementAtom);
  const removeBoardItems = useSetAtom(removeBoardItemsAtom);
  const removeFromGroup = useSetAtom(removeFromGroupAtom);
  const insertClip = useSetAtom(insertClipAtom);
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
  const [addMenu, setAddMenu] = useState<(AddPosition & { onCanvas: boolean; source?: ConnectionSource }) | null>(null);
  const [selectionMenu, setSelectionMenu] = useState<{ x: number; y: number } | null>(null);
  const closeSelectionMenu = useCallback(() => setSelectionMenu(null), []);
  const [noteSearch, setNoteSearch] = useState<AddPosition | null>(null);
  const closeAddMenu = useCallback(() => setAddMenu(null), []);
  const closeNoteSearch = useCallback(() => setNoteSearch(null), []);
  const [textDraft, setTextDraft] = useState<{ point: DrawingPoint; source?: ConnectionSource } | null>(null);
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
  const insertCopies = (clip: BoardClip, offset: DrawingPoint, point: DrawingPoint) => {
    const copies = insertClip(clip, offset, point);
    if (!copies) return;
    const group = copies.groups.find((item) => item.members.length === copies.placements.length);
    applySelection(group ? [] : copies.placements.map((item) => item.id), []);
    setSelectedGroup(group?.id ?? null);
    surface.current?.focus({ preventScroll: true });
  };
  const selectedClip = () => {
    if (!board) return null;
    const ids = selected ? [selected] : selection.length ? selection : board.groups?.find((group) => group.id === selectedGroup)?.members ?? [];
    const clip = createClip(board, notes, ids, selected ? null : selectedGroup);
    return clip.placements.length ? clip : null;
  };
  const duplicate = (clip: BoardClip) => {
    const center = clipCenter(clip);
    insertCopies(clip, { x: 24, y: 24 }, { x: center.x + 24, y: center.y + 24 });
  };
  useBoardClipboard(surface, { importFiles, selectedClip, insertCopies, duplicate });
  const commitViewport = (viewport: BoardViewport) => setBoard((current) => current ? { ...current, viewport } : current);
  const dropTarget = (ids: string[], point?: DrawingPoint, target = board) => target && point
    ? groupDropTarget(target.groups ?? [], target.placements, ids, point) : undefined;
  const moveMembers = (move: GroupMove, point?: DrawingPoint) => {
    if (!board) return;
    if (move.copy) {
      if (point) insertCopies(createClip(board, notes, move.members, selectedGroup), { x: move.dx, y: move.dy }, point);
      return;
    }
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
  const size = useBoardSurfaceSize(surface, Boolean(board));
  const [groupGuides, setGroupGuides] = useState<SnapGuide[]>([]);
  const snapTargets = (ids: string[]) => {
    if (!board) return [];
    const frames = (board.groups ?? []).flatMap((group) => {
      if (group.members.some((id) => ids.includes(id))) return [];
      const items = board.placements.filter((item) => group.members.includes(item.id));
      return items.length ? [groupFrame(items, group.margins)] : [];
    });
    return [...board.placements.filter((item) => !ids.includes(item.id)), ...frames].filter((frame) => isPlacementVisible(frame, board.viewport, size, 0));
  };
  const snapScene = (ids: string[], copy: boolean) => {
    const items = board?.placements.filter((item) => ids.includes(item.id)) ?? [];
    if (!items.length) return null;
    const group = board?.groups?.find((item) => item.members.length === ids.length && item.members.every((id) => ids.includes(id)));
    return { frame: group ? groupFrame(items, group.margins) : boundsOf(items), targets: snapTargets(copy ? [] : ids) };
  };
  const gesture = useBoardGesture(board?.viewport ?? { x: 0, y: 0, zoom: DEFAULT_BOARD_ZOOM }, commitViewport, commitFrame, moveMembers, commitSelection, snapScene);
  const viewport = gesture.preview.viewport ?? board?.viewport;
  const copiedItems = gesture.preview.group?.copy ? gesture.preview.group.members : undefined;
  const copies = useMemo(() => board && copiedItems ? copyClip(createClip(board, notes, copiedItems, selectedGroup), previewId) : null, [board, notes, copiedItems, selectedGroup]);
  const shownBoard = useMemo(() => board && copies ? { ...board, ...withClip(board, copies) } : board, [board, copies]);
  const shownId = (id: string) => copies ? previewId(id) : id;
  const notesById = useMemo(() => new Map([...notes, ...(copies?.notes ?? [])].map((note) => [note.id, note])), [notes, copies]);
  const placements = useMemo(() => {
    const { group, placement: active } = gesture.preview;
    const moved = new Set(group?.copy ? group.members.map(previewId) : group?.members);
    return shownBoard?.placements.map((placement) => {
      if (active?.id === placement.id) return withPlacementFrame(placement, active);
      if (group && moved.has(placement.id)) return { ...placement, x: placement.x + group.dx, y: placement.y + group.dy };
      return placement;
    }) ?? [];
  }, [shownBoard?.placements, gesture.preview]);
  const wireEnds = useMemo(() => {
    const byId = new Map(placements.map((item) => [item.id, item]));
    return (shownBoard?.connections ?? []).flatMap((wire) => {
      const from = byId.get(wire.from);
      const to = byId.get(wire.to);
      if (!from || !to) return [];
      const { fromSide, toSide, curve } = placedConnection(wire, from, to);
      return [
        { wire, placement: wire.from, side: fromSide, point: curve[0], fixed: wire.to, fixedSide: toSide, reversed: true },
        { wire, placement: wire.to, side: toSide, point: curve[3], fixed: wire.from, fixedSide: fromSide, reversed: false },
      ];
    });
  }, [shownBoard?.connections, placements]);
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
    setAddMenu({ ...position, source, onCanvas: true });
  });
  const source = connection.drag && placements.find((item) => item.id === connection.drag?.from);
  const [pendingNotes, placeNotes] = useAtom(pendingBoardNotesAtom);
  useEffect(() => {
    if (!pendingNotes || pendingNotes.boardId !== board?.id) return;
    const added = placeNotes(size.width, size.height);
    if (added.length > 1) setSelection(added);
  }, [pendingNotes, board?.id, size, placeNotes]);
  useBoardWheel(surface, Boolean(board));
  useEffect(() => () => setEditing(null), [setEditing]);

  if (!board || !shownBoard || !viewport) {
    if (ready && !error) return <HomeScreen />;
    return <main className="flex flex-1 items-center justify-center text-muted" role="status">{t(error || "Loading…")}</main>;
  }

  const selectedPlacement = placements.find((item) => item.id === selected);
  const editingNote = placements.some((item) => item.id === editing && "noteId" in item);
  const area = gesture.preview.area;
  const draggedItems = gesture.preview.group?.members.map(shownId) ?? (gesture.preview.placement ? [gesture.preview.placement.id] : []);
  const dropGroup = dropTarget(draggedItems, gesture.preview.point, shownBoard)?.id;
  const members = area ? placementsInArea(area) : selection.filter((id) => placements.some((item) => item.id === id));
  const shownSelection = selected && shownId(selected);
  const highlightedItems = members.map(shownId);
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
  const arrange = (arrangement: Arrangement) => {
    const arranged = arrangePlacements(board, members, arrangement);
    if (arranged) changeContent({ placements: arranged });
  };
  const selectedFrames = members.length > 1 && !area && !gesture.preview.point && activeTool === "select" && !connection.drag
    ? placements.filter((item) => members.includes(item.id)) : [];
  const changeLayer = (layer: "front" | "back") => {
    const layered = layerPlacements(board.placements, selectedNotes, layer);
    if (layered) changeContent({ placements: layered });
    if (layer === "back") setSelected(null);
  };
  const startText = (point: DrawingPoint, source?: ConnectionSource) => {
    clearRelations();
    setSelected(null);
    setEditing(null);
    setTool("select");
    setTextDraft({ point, source });
  };
  const textDraftFrame = textDraft && { x: textDraft.point.x, y: textDraft.point.y - DEFAULT_TEXT_SIZE * 0.7 };
  const canGroup = members.length >= 2 && !board.groups?.some((group) => group.members.some((id) => members.includes(id)));
  const createGroup = () => {
    if (!canGroup) return;
    const id = crypto.randomUUID();
    changeContent({ groups: [...(board.groups ?? []), { id, members, title: t("Group"), color: "#7096bd" }] });
    clearRelations();
    setSelectedGroup(id);
    setRenamingGroup(id);
  };

  const menuNote = selectedPlacement && "noteId" in selectedPlacement && notesById.has(selectedPlacement.noteId) ? selectedPlacement : undefined;
  const menuText = selectedPlacement && isTextPlacement(selectedPlacement) ? selectedPlacement : undefined;
  const menuActions: ContextMenuAction[] = [
    ...(selectedPlacement && "imageId" in selectedPlacement ? [{ label: "Crop image", icon: <MenuIcon name="crop" />, onClick: () => setEditing(selectedPlacement.id) }] : []),
    ...(menuText ? [{ label: "Edit text", icon: <MenuIcon name="rename" />, onClick: () => setEditing(menuText.id) }] : []),
    ...(menuNote ? [
      { label: "Edit note", icon: <MenuIcon name="rename" />, onClick: () => setEditing(menuNote.id) },
      { label: "Open note", icon: <MenuIcon name="open" />, onClick: () => openNote(menuNote.id) },
    ] : []),
    ...(members.length > 1 && !selectedPlacement ? [{ label: "Tidy up", icon: <ArrangeIcon arrangement="tidy" />, onClick: () => arrange("tidy") }] : []),
    ...(canGroup && !selectedPlacement ? [{ label: "Create group", icon: <DocumentIcon type="group" create />, onClick: createGroup }] : []),
    ...(selectedNotes.length ? [
      { label: "Duplicate", icon: <MenuIcon name="duplicate" />, shortcut: "Ctrl+D", onClick: () => duplicate(createClip(board, notes, selectedNotes, null)) },
      { label: "Bring to front", icon: <MenuIcon name="front" />, separator: true, onClick: () => changeLayer("front") },
      { label: "Send to back", icon: <MenuIcon name="back" />, onClick: () => changeLayer("back") },
    ] : []),
    ...(selectedPlacement ? [{ label: "Remove from board", icon: <TrashIcon />, shortcut: "Del", separator: true, danger: true, onClick: () => removeBoardItems([selectedPlacement.id]) }]
      : selectionCount >= 2 ? [{ label: "Delete", icon: <TrashIcon />, shortcut: "Del", separator: true, danger: true, onClick: deleteSelection }] : []),
  ];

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
          const id = event.target instanceof Element ? event.target.closest<HTMLElement>("[data-board-placement]")?.dataset.boardPlacement : undefined;
          if (id && (editing === id || (event.target instanceof Element && event.target.closest("input:not([type=checkbox])")))) return;
          const single = id !== undefined && !(selectionCount >= 2 && members.includes(id));
          if (single || selectionCount >= 2) {
            event.preventDefault();
            event.stopPropagation();
            event.currentTarget.focus({ preventScroll: true });
            setEditing(null);
            if (single) {
              setSelectedGroup(null);
              applySelection([id], []);
            } else setSelected(null);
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
            onCanvas: true,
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
          const added = addPlacements(draggedNoteIds(event.dataTransfer), boardPoint(viewport, { x: event.clientX - bounds.left, y: event.clientY - bounds.top }));
          if (!added.length) return;
          setSelectedGroup(null);
          applySelection(added, []);
          event.currentTarget.focus({ preventScroll: true });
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
        {!board.placements.length && !board.strokes.length && !textDraft && <p className="board-empty">{t("Add a note, checklist or image.")}</p>}
        <div className="board-world" style={{ transform: `translate(${viewport.x}px, ${viewport.y}px) scale(${viewport.zoom})` }}>
          <BoardRelations selectedGroup={selectedGroup && shownId(selectedGroup)} dropGroup={dropGroup} renamingGroup={renamingGroup} onRenamingGroup={setRenamingGroup} zoom={viewport.zoom}
            onSelectGroup={(id) => { clearRelations(); setSelected(null); setEditing(null); setSelectedGroup(id); }}
            onDeleteGroup={(group) => { removeBoardItems(group.members); setSelectedGroup(null); }}
            detachedLine={connection.drag?.detach?.id} preview={source && connection.drag ? { start: placementAnchor(source, connection.drag.fromSide), end: connection.drag.end, fromSide: connection.drag.fromSide, toSide: connection.drag.toSide, reversed: connection.drag.detach?.reversed, color: connectionDragColor } : undefined} board={shownBoard} placements={placements} selectedLines={selectedLines}
            onLine={(id, additive) => {
              setEditing(null);
              const lines = additive && selectedLines.includes(id) ? selectedLines.filter((item) => item !== id) : [...selectedLines, id];
              applySelection(additive ? selectedNotes : [], additive ? lines : [id]);
              surface.current?.focus();
            }}
            onGroups={(groups) => changeContent({ groups })}
            snapTargets={snapTargets}
            onGuides={setGroupGuides}
            onMove={(event, group) => gesture.start(event, undefined, null, group.members)} />
          {placements.filter((placement) => placement.id === selected || placement.id === editing || placement.id === gesture.preview.placement?.id || isPlacementVisible(placement, viewport, size)).map((placement) => {
            const select = () => {
              setSelected(placement.id);
              if (editing !== placement.id) setEditing(null);
            };
            const shared = {
              selected: shownSelection === placement.id,
              highlighted: highlightedItems.includes(placement.id),
              connectionPorts: <BoardConnectionPorts placementId={placement.id} ends={wireEnds} selectedLine={line?.id}
                drag={connection.drag} dragColor={connectionDragColor} interactive={activeTool === "select" && !editing} />,
              zoom: viewport.zoom,
              onSelect: select,
              editing: editing === placement.id,
              onEdit: () => { setSelected(placement.id); setEditing(placement.id); },
              onEditEnd: () => setEditing((current) => current === placement.id ? null : current),
              onRemove: () => removeBoardItems([placement.id]),
              onLeaveGroup: board.groups?.some((group) => group.members.includes(placement.id)) ? () => removeFromGroup(placement.id) : undefined,
              onStart: gesture.start,
              onChange: updatePlacement,
            };
            if ("imageId" in placement) return <BoardImage key={placement.id} placement={placement} {...shared} />;
            const measuring = !draggedItems.includes(placement.id);
            if ("items" in placement) return <BoardChecklist key={placement.id} placement={placement} measuring={measuring} {...shared} />;
            if (isTextPlacement(placement)) return <BoardText
              key={placement.id}
              {...shared}
              placement={placement}
              background={board.background?.color}
              measuring={measuring}
            />;
            return <BoardCard
              key={placement.id}
              {...shared}
              placement={placement}
              note={notesById.get(placement.noteId)}
              measuring={measuring}
              onOpen={() => openNote(placement.id)}
            />;
          })}
          {textDraft && textDraftFrame && <div className="board-text" style={{ left: textDraftFrame.x, top: textDraftFrame.y, width: "max-content" }}>
            <BoardTextEditor text="" autoWidth style={{ ...(board.background && contrastingThemeStyle(board.background.color)), fontSize: DEFAULT_TEXT_SIZE, color: "var(--foreground)" }} onFinish={(edited) => {
              setTextDraft(null);
              if (edited.text.trim()) addText({ ...edited, ...textDraftFrame }, textDraft.point, textDraft.source);
            }} />
          </div>}
          {line && anchors && !connection.drag && <BoardConnectionActions key={line.id} curve={anchors.curve} color={line.color} zoom={viewport.zoom}
            onColorChange={(color) => {
              if (color !== line.color) changeContent({ connections: board.connections?.map((item) => item.id === line.id ? { ...item, color } : item) });
            }}
            onRemove={() => removeLine(line.id)} />}
          {selectedFrames.some((item) => isPlacementVisible(item, viewport, size, 0)) && <BoardSelectionActions frames={selectedFrames} visible={visibleBoardArea(viewport, size)} zoom={viewport.zoom} onArrange={arrange}
            onGroup={canGroup ? createGroup : undefined} onDelete={deleteSelection} />}
          <BoardSnapGuides guides={gesture.preview.guides ?? groupGuides} zoom={viewport.zoom} background={board.background?.color} />
          {area && <div className="board-selection-area" style={{ left: area.x, top: area.y, width: area.width, height: area.height }} />}
        </div>
        <BoardDrawing panning={panActive || gesture.panning} tool={activeTool} onToolChange={setTool} key={`drawing:${board.id}`} editingNote={Boolean(editing)} strokes={board.strokes} viewport={viewport} onActivate={() => { clearRelations(); setSelected(null); setEditing(null); closeAddMenu(); closeNoteSearch(); }}>
        <button type="button" disabled={!notesReady} aria-haspopup="menu" aria-expanded={Boolean(addMenu && !addMenu.onCanvas)} onPointerDown={(event) => event.stopPropagation()} onClick={(event) => {
          if (addMenu) {
            closeAddMenu();
            return;
          }
          const bounds = surface.current?.getBoundingClientRect();
          if (!bounds) return;
          const trigger = event.currentTarget.getBoundingClientRect();
          closeNoteSearch();
          setAddMenu({ x: trigger.left, y: trigger.bottom + 8, point: boardPoint(viewport, { x: bounds.width / 2, y: bounds.height / 2 }), onCanvas: false });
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
        <button type="button" onClick={() => {
          closeAddMenu();
          closeNoteSearch();
          startText(boardPoint(viewport, { x: size.width / 2, y: size.height / 2 }));
        }} aria-label={t("Add text")} title={t("Add text")}><MenuIcon name="text" size={18} /></button>
          <span className="board-controls-divider" aria-hidden="true" />
        </BoardDrawing>
        {editingNote && <div className="board-tool-options" data-board-overlay onPointerDown={(event) => event.stopPropagation()}>
          <NoteStyleControls />
        </div>}
        <BoardMinimap placements={placements} viewport={viewport} size={size} minimapArea={board.minimapArea} onNavigate={commitViewport} />
      </div>
      {selectionMenu && menuActions.length > 0 && <ContextMenu {...selectionMenu} onClose={closeSelectionMenu} items={menuActions} />}
      {addMenu && <ContextMenu
        x={addMenu.x}
        y={addMenu.y}
        onClose={closeAddMenu}
        items={addMenu.source ? [
          ...(notesReady ? [{ label: "New note", icon: <DocumentIcon type="note" create />, onClick: () => createBoardNote(addMenu.point, addMenu.source) }] : []),
          ...(!imagePending ? [{ label: "Add image", icon: <MenuIcon name="image" />, onClick: () => openImagePicker(addMenu.point, addMenu.source) }] : []),
          { label: "Add text", icon: <MenuIcon name="text" />, onClick: () => startText(addMenu.point, addMenu.source) },
        ] : [
          { label: "New note", icon: <DocumentIcon type="note" create />, onClick: () => createBoardNote(addMenu.point) },
          { label: "Checklist", icon: <MenuIcon name="checklist" />, onClick: () => addChecklist(addMenu.point) },
          { label: "Existing note…", icon: <MenuIcon name="search" />, onClick: () => setNoteSearch(addMenu) },
          ...(addMenu.onCanvas && !imagePending ? [{ label: "Add image", icon: <MenuIcon name="image" />, onClick: () => openImagePicker(addMenu.point) }] : []),
          ...(addMenu.onCanvas ? [{ label: "Add text", icon: <MenuIcon name="text" />, onClick: () => startText(addMenu.point) }] : []),
        ]}
      />}
      {noteSearch && <BoardNoteSearch
        key={`${noteSearch.x}:${noteSearch.y}`}
        x={noteSearch.x}
        y={noteSearch.y}
        notes={notes}
        onClose={closeNoteSearch}
        onAdd={(id) => { closeNoteSearch(); addPlacements([id], noteSearch.point); }}
      />}
    </main>
  );
}
