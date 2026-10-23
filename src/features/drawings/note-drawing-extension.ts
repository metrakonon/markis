import { Extension } from "@tiptap/core";

export const NoteDrawingExtension = Extension.create({
  name: "noteDrawing",

  addGlobalAttributes() {
    return [{
      types: ["doc"],
      attributes: {
        drawingStrokes: { default: [], rendered: false },
      },
    }];
  },
});
