import { useTranslation } from "../../hooks/use-translation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAtom, useAtomValue, useSetAtom } from "jotai";
import { addChecklistAtom, pendingBoardNoteAtom, openBoardNoteAtom, boardAtom, boardErrorAtom, selectedPlacementIdAtom, editingPlacementIdAtom, addNotePlacementAtom, createBoardNoteAtom, updatePlacementAtom, removePlacementAtom } from "../../store/board-atoms";
import { notesAtom, notesReadyAtom } from "../../store/note-atoms";
import { boardPoint, DEFAULT_BOARD_ZOOM, isPlacementVisible, MAX_BOARD_ZOOM, MIN_BOARD_ZOOM, nextBoardZoom, zoomBoard } from "../../features/boards/board-utils";
import { EXPLORER_DRAG_TYPE, NOTE_DRAG_TYPE } from "../../features/explorer/drag-data";
import { useBoardWheel } from "../../hooks/use-board-wheel";
import type { BoardViewport } from "../../features/boards/types";
import { useBoardGesture } from "../../hooks/use-board-gesture";
import { NoteStyleControls } from "../editor/NoteStyleControls";
import { BoardChecklist } from "./BoardChecklist";
import { BoardCard } from "./BoardCard";
import { BoardNoteSearch } from "./BoardNoteSearch";
import { ContextMenu } from "../ui/ContextMenu";
import { BoardMinimap } from "./BoardMinimap";
import { useBoardSurfaceSize } from "../../hooks/use-board-surface-size";
import { groupsAtom } from "../../store/group-atoms";
import { BoardImage } from "./BoardImage";
import { useBoardImagePicker } from "../../hooks/use-board-image-picker";
import { boardsReadyAtom } from "../../store/board-library-atoms";
import { BoardNavigation } from "./BoardNavigation";
import { BoardDrawing } from "./BoardDrawing";
import { useEditHistory } from "../../hooks/use-edit-history";
import { isFileDrop } from "../../features/images/file-drop";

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
  const removePlacement = useSetAtom(removePlacementAtom);
  const history = useEditHistory();
  const [dragOver, setDragOver] = useState(false);
  const [addMenu, setAddMenu] = useState<(AddPosition & { includeImage: boolean }) | null>(null);
  const [noteSearch, setNoteSearch] = useState<(AddPosition & { compact: boolean }) | null>(null);
  const closeAddMenu = useCallback(() => setAddMenu(null), []);
  const closeNoteSearch = useCallback(() => setNoteSearch(null), []);
  const surface = useRef<HTMLDivElement>(null);
  const { input: imageInput, open: openImagePicker, onChange: handleImageChange, importFiles, pending: imagePending, error: imageError } = useBoardImagePicker();
  const commitViewport = (viewport: BoardViewport) => setBoard((current) => current ? { ...current, viewport } : current);
  const gesture = useBoardGesture(board?.viewport ?? { x: 0, y: 0, zoom: DEFAULT_BOARD_ZOOM }, commitViewport, updatePlacement);
  const viewport = gesture.preview.viewport ?? board?.viewport;
  const notesById = useMemo(() => new Map(notes.map((note) => [note.id, note])), [notes]);
  const placements = useMemo(() => board?.placements.map((placement) => gesture.preview.placement?.id === placement.id ? gesture.preview.placement : placement) ?? [], [board?.placements, gesture.preview.placement]);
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

  const changeZoom = (zoom: number) => {
    const bounds = surface.current?.getBoundingClientRect();
    if (bounds) commitViewport(zoomBoard(viewport, zoom, { x: bounds.width / 2, y: bounds.height / 2 }));
  };

  return (
    <main className="board-view" aria-label={t("Board")}
      onKeyDown={(event) => {
        if (!event.defaultPrevented && event.key === "Delete" && !event.repeat && !event.ctrlKey && !event.metaKey && !event.altKey && !event.shiftKey && selected && !editing && !(event.target instanceof Element && event.target.closest("input, textarea, select, [contenteditable]"))) {
          event.preventDefault();
          gesture.cancel();
          removePlacement(selected);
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
        className={`board-surface${dragOver ? " is-drop-target" : ""}${gesture.panning ? " is-panning" : ""}`}
        tabIndex={0}
        aria-label={t("Board surface")}
        data-pattern={board.background?.pattern ?? "dots"}
        style={{
          backgroundColor: board.background?.color ?? "var(--board-background)",
          backgroundPosition: `${viewport.x}px ${viewport.y}px`,
        }}
        {...gesture.handlers}
        onPointerDownCapture={(event) => {
          if (event.target instanceof Element && event.target.closest("[data-board-overlay]")) return;
          if (gesture.startPinch(event)) {
            closeAddMenu();
            closeNoteSearch();
            return;
          }
          if (event.button !== 1) return;
          closeAddMenu();
          closeNoteSearch();
          gesture.start(event);
        }}
        onAuxClick={(event) => {
          if (event.button === 1) event.preventDefault();
        }}
        onContextMenu={(event) => {
          if (event.target !== event.currentTarget || !notesReady) return;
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
          if (event.target !== event.currentTarget || event.button !== 0) return;
          setSelected(null);
          setEditing(null);
          closeAddMenu();
          closeNoteSearch();
          event.currentTarget.focus({ preventScroll: true });
          gesture.start(event);
        }}
      >
        <BoardNavigation key={`navigation:${board.id}`} board={board} />
        <div className="board-zoom board-floating-panel" data-board-overlay onPointerDown={(event) => event.stopPropagation()} role="group" aria-label={t("Board zoom")}>
          <button type="button" aria-label={t("Zoom out")} disabled={viewport.zoom <= MIN_BOARD_ZOOM} onClick={() => changeZoom(nextBoardZoom(viewport.zoom, "out"))}>−</button>
          <span>{Math.round(viewport.zoom * 100)}%</span>
          <button type="button" aria-label={t("Zoom in")} disabled={viewport.zoom >= MAX_BOARD_ZOOM} onClick={() => changeZoom(nextBoardZoom(viewport.zoom, "in"))}>+</button>
          <button type="button" onClick={() => commitViewport({ x: 0, y: 0, zoom: DEFAULT_BOARD_ZOOM })} aria-label={t("Reset view")} title={t("Reset view (100%)")}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 11a9 9 0 1 1 2.6 7M3 4v7h7" /></svg></button>
        </div>
        {!board.placements.length && !board.strokes.length && <p className="board-empty">{t("Add a note, checklist or image.")}</p>}
        <div className="board-world" style={{ transform: `translate(${viewport.x}px, ${viewport.y}px) scale(${viewport.zoom})` }}>
          {placements.filter((placement) => placement.id === selected || placement.id === editing || placement.id === gesture.preview.placement?.id || isPlacementVisible(placement, viewport, size)).map((placement) => {
            const select = () => {
              setSelected(placement.id);
              if (editing !== placement.id) setEditing(null);
            };
            const shared = {
              selected: selected === placement.id,
              zoom: viewport.zoom,
              onSelect: select,
              onRemove: () => removePlacement(placement.id),
              onStart: gesture.start,
              onChange: updatePlacement,
            };
            if ("imageId" in placement) return <BoardImage key={placement.id} placement={placement} {...shared} />;
            const measuring = gesture.preview.placement?.id !== placement.id;
            if ("items" in placement) return <BoardChecklist key={placement.id} placement={placement} measuring={measuring} {...shared} />;
            return <BoardCard
              key={placement.id}
              {...shared}
              placement={placement}
              note={notesById.get(placement.noteId)}
              editing={editing === placement.id}
              measuring={measuring}
              onEdit={() => { setSelected(placement.id); setEditing(placement.id); }}
              onDone={() => setEditing(null)}
              onOpen={() => openNote(placement.id)}
            />;
          })}
        </div>
        <BoardDrawing key={`drawing:${board.id}`} editingNote={Boolean(editing)} strokes={board.strokes} viewport={viewport} onActivate={() => { setSelected(null); setEditing(null); closeAddMenu(); closeNoteSearch(); }}>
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
        {editing && <div className="board-writing-dock" data-board-overlay onPointerDown={(event) => event.stopPropagation()}>
          <NoteStyleControls />
        </div>}
        <BoardMinimap placements={placements} viewport={viewport} size={size} minimapArea={board.minimapArea} onNavigate={commitViewport} />
      </div>
      {addMenu && <ContextMenu
        x={addMenu.x}
        y={addMenu.y}
        onClose={closeAddMenu}
        items={[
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
