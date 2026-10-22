import { useCallback, useEffect, useRef, useState } from "react";
import { useAtom, useAtomValue, useSetAtom } from "jotai";
import { boardAtom, boardErrorAtom, selectedPlacementIdAtom, editingPlacementIdAtom, addNotePlacementAtom, createBoardNoteAtom, updatePlacementAtom, removePlacementAtom } from "../../store/board-atoms";
import { notesAtom, notesReadyAtom, selectedNoteIdAtom } from "../../store/note-atoms";
import { boardPoint, zoomBoard } from "../../features/boards/board-utils";
import { NOTE_DRAG_TYPE } from "../../features/explorer/drag-data";
import { useBoardWheel } from "../../hooks/use-board-wheel";
import type { BoardViewport } from "../../features/boards/types";
import { useBoardGesture } from "../../hooks/use-board-gesture";
import { BoardCard } from "./BoardCard";
import { BoardNotePicker } from "./BoardNotePicker";
import { ContextMenu } from "../ui/ContextMenu";
import { BoardImage } from "./BoardImage";
import { useBoardImagePicker } from "../../hooks/use-board-image-picker";

export function BoardView() {
  const [board, setBoard] = useAtom(boardAtom);
  const error = useAtomValue(boardErrorAtom);
  const [selected, setSelected] = useAtom(selectedPlacementIdAtom);
  const [editing, setEditing] = useAtom(editingPlacementIdAtom);
  const notes = useAtomValue(notesAtom);
  const notesReady = useAtomValue(notesReadyAtom);
  const openNote = useSetAtom(selectedNoteIdAtom);
  const addPlacement = useSetAtom(addNotePlacementAtom);
  const createBoardNote = useSetAtom(createBoardNoteAtom);
  const updatePlacement = useSetAtom(updatePlacementAtom);
  const removePlacement = useSetAtom(removePlacementAtom);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; point: { x: number; y: number } } | null>(null);
  const closeContextMenu = useCallback(() => setContextMenu(null), []);
  const surface = useRef<HTMLDivElement>(null);
  const { input: imageInput, open: openImagePicker, onChange: handleImageChange, pending: imagePending, error: imageError } = useBoardImagePicker();
  const commitViewport = (viewport: BoardViewport) => setBoard((current) => current ? { ...current, viewport } : current);
  const gesture = useBoardGesture(board?.viewport ?? { x: 0, y: 0, zoom: 1 }, commitViewport, updatePlacement);
  const viewport = gesture.preview.viewport ?? board?.viewport;
  const notesById = new Map(notes.map((note) => [note.id, note]));
  useBoardWheel(surface, Boolean(board));

  useEffect(() => () => setEditing(null), [setEditing]);

  if (!board || !viewport) {
    return <main className="flex flex-1 items-center justify-center text-muted" role="status">{error || "Loading board…"}</main>;
  }

  const changeZoom = (zoom: number) => {
    const bounds = surface.current?.getBoundingClientRect();
    if (bounds) commitViewport(zoomBoard(viewport, zoom, { x: bounds.width / 2, y: bounds.height / 2 }));
  };

  return (
    <main className="board-view" aria-label="Board">
      <input ref={imageInput} type="file" accept="image/png,image/jpeg,image/webp" aria-label="Choose board image" className="hidden" onChange={handleImageChange} />
      <div className="board-toolbar">
        <h1>{board.title}</h1>
        <button type="button" disabled={!notesReady} onClick={() => {
          const bounds = surface.current?.getBoundingClientRect();
          if (!bounds) return;
          setPickerOpen(false);
          closeContextMenu();
          createBoardNote(boardPoint(viewport, { x: bounds.width / 2, y: bounds.height / 2 }));
        }}>New note</button>
        <button type="button" disabled={imagePending} onClick={() => {
          const bounds = surface.current?.getBoundingClientRect();
          if (!bounds) return;
          setPickerOpen(false);
          closeContextMenu();
          openImagePicker(boardPoint(viewport, { x: bounds.width / 2, y: bounds.height / 2 }));
        }}>{imagePending ? "Adding image…" : "Add image"}</button>
        <div className="board-add">
          <button type="button" aria-expanded={pickerOpen} onClick={() => setPickerOpen(!pickerOpen)}>Add note</button>
          {pickerOpen && <BoardNotePicker notes={notes} onAdd={(id) => {
            const bounds = surface.current?.getBoundingClientRect();
            if (!bounds) return;
            addPlacement(id, boardPoint(viewport, { x: bounds.width / 2, y: bounds.height / 2 }));
            setPickerOpen(false);
          }} />}
        </div>
        <div className="board-zoom" role="group" aria-label="Board zoom">
          <button type="button" aria-label="Zoom out" disabled={viewport.zoom <= 0.25} onClick={() => changeZoom(viewport.zoom / 1.2)}>−</button>
          <span>{Math.round(viewport.zoom * 100)}%</span>
          <button type="button" aria-label="Zoom in" disabled={viewport.zoom >= 2} onClick={() => changeZoom(viewport.zoom * 1.2)}>+</button>
          <button type="button" onClick={() => commitViewport({ x: 0, y: 0, zoom: 1 })}>Reset view</button>
        </div>
      </div>
      {error && <p role="alert" className="board-error">{error}</p>}
      {imageError && <p role="alert" className="board-error">{imageError}</p>}
      <div
        ref={surface}
        className={`board-surface${dragOver ? " is-drop-target" : ""}`}
        tabIndex={0}
        aria-label="Board surface"
        style={{ backgroundSize: `${24 * viewport.zoom}px ${24 * viewport.zoom}px`, backgroundPosition: `${viewport.x}px ${viewport.y}px` }}
        {...gesture.handlers}
        onContextMenu={(event) => {
          if (event.target !== event.currentTarget || !notesReady) return;
          event.preventDefault();
          const bounds = event.currentTarget.getBoundingClientRect();
          setPickerOpen(false);
          setContextMenu({
            x: event.clientX,
            y: event.clientY,
            point: boardPoint(viewport, { x: event.clientX - bounds.left, y: event.clientY - bounds.top }),
          });
        }}
        onDragOverCapture={(event) => {
          if (!event.dataTransfer.types.includes(NOTE_DRAG_TYPE)) return;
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
          if (!event.dataTransfer.types.includes(NOTE_DRAG_TYPE)) return;
          event.preventDefault();
          event.stopPropagation();
          const bounds = event.currentTarget.getBoundingClientRect();
          addPlacement(event.dataTransfer.getData(NOTE_DRAG_TYPE), boardPoint(viewport, { x: event.clientX - bounds.left, y: event.clientY - bounds.top }));
        }}
        onPointerDown={(event) => {
          if (event.target !== event.currentTarget || event.button !== 0) return;
          setSelected(null);
          setEditing(null);
          setPickerOpen(false);
          closeContextMenu();
          event.currentTarget.focus({ preventScroll: true });
          gesture.start(event);
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            gesture.handlers.onPointerCancel();
            setSelected(null);
            setEditing(null);
            setPickerOpen(false);
          }
        }}
      >
        {!board.placements.length && <p className="board-empty">Add a note or image.</p>}
        <div className="board-world" style={{ transform: `translate(${viewport.x}px, ${viewport.y}px) scale(${viewport.zoom})` }}>
          {board.placements.map((savedPlacement) => {
            const placement = gesture.preview.placement?.id === savedPlacement.id ? gesture.preview.placement : savedPlacement;
            const select = () => {
              setSelected(placement.id);
              if (editing !== placement.id) setEditing(null);
            };
            return "noteId" in placement ? <BoardCard
            key={placement.id}
            placement={placement}
            note={notesById.get(placement.noteId)}
            selected={selected === placement.id}
            editing={editing === placement.id}
            onSelect={select}
            onEdit={() => { setSelected(placement.id); setEditing(placement.id); }}
            onDone={() => setEditing(null)}
            onOpen={() => openNote(placement.noteId)}
            onRemove={() => removePlacement(placement.id)}
            onStart={gesture.start}
            onChange={updatePlacement}
          /> : <BoardImage
            key={placement.id}
            placement={placement}
            selected={selected === placement.id}
            onSelect={select}
            onRemove={() => removePlacement(placement.id)}
            onStart={gesture.start}
            onChange={updatePlacement}
          />;
          })}
        </div>
      </div>
      {contextMenu && <ContextMenu
        x={contextMenu.x}
        y={contextMenu.y}
        onClose={closeContextMenu}
        items={[
          { label: "New note", onClick: () => createBoardNote(contextMenu.point) },
          ...(!imagePending ? [{ label: "Add image", onClick: () => openImagePicker(contextMenu.point) }] : []),
        ]}
      />}
    </main>
  );
}
