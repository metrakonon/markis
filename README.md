# Markis

**A calm place for notes and mood boards.** Write in a clean editor, then arrange notes, images and ideas on an open canvas.

**[Try it in your browser](https://markis.pages.dev/)** · **[Download for Linux and Windows](../../releases/latest)**

The browser version opens with a finished demo board. No account needed.

<picture>
  <source media="(prefers-color-scheme: light)" srcset="docs/screenshots/board-light.png">
  <img src="docs/screenshots/board-dark.png" alt="A mood board for a coffee shop with photos, notes, a checklist and a color palette" width="100%">
</picture>

## Boards

- **Everything in one place.** Notes, checklists, images, free text and drawings on one canvas.
- **Easy to keep tidy.** Snap guides, alignment, layers and one-click tidy up.
- **Clear structure.** Colored groups and connections show what belongs together.
- **Made for images.** Paste or drop them in and crop them without losing the original.
- **Ready to share.** Export the whole board as a PNG image.

## Notes

<picture>
  <source media="(prefers-color-scheme: light)" srcset="docs/screenshots/editor-light.png">
  <img src="docs/screenshots/editor-dark.png" alt="The note editor with a handwritten heading, colored text and a list" width="100%">
</picture>

- **Simple formatting.** Three fonts, four sizes, colors and lists.
- **One note, many boards.** Edit a note once and it updates everywhere.
- **Quick to find.** Nested groups, drag and drop, and full-text search.

Light and dark themes, in English and Ukrainian.

## Your data stays with you

Everything is saved automatically on your device.

- **Desktop:** each project is a normal folder that you can move or back up. Close Markis before you do.
- **Browser:** projects are saved in that browser, so clearing its site data removes them.

The two versions do not sync.

## How it's built

- **React, TypeScript and Vite**, with Jotai for state and Tailwind CSS for styling.
- **A custom board** without a canvas library: panning, zooming, snapping, connections and drawing are written for this project.
- **Tiptap** for the editor, with custom list and link behavior.
- **Electron and SQLite** on desktop and **IndexedDB** in the browser, from one shared codebase.
- **One undo history** across notes and boards.

## Development

Requires Node.js 24. Install the dependencies with `npm ci`.

| Command | Purpose |
| --- | --- |
| `npm run dev` | Run the desktop app |
| `npm run dev:web` | Run the browser app on port 5173 |
| `npm run build` | Build the desktop app into `out/` |
| `npm run build:web` | Build the browser app into `dist/` |
| `npm run preview` | Preview the browser build |
| `npm run release` | Package the Linux and Windows downloads (on Linux, with Wine) |
| `npm run lint` | Check the code |
| `npm test` | Run the storage tests |

To update the demo, edit its project in the desktop app and run `npm run demo -- "<project folder>"`. This requires `cwebp`.

## License

[MIT](LICENSE). Copyright (c) 2026 Metrakonon.

Demo photos are [CC0 images from StockSnap](docs/demo-photos.md).
