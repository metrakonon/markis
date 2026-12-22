# Markis

Markis is a writing and visual organization app built around notes and freeform boards. Keep your thoughts in one place, organize projects into groups, and arrange notes and images however you like.

## [OPEN IN BROWSER](https://markis.pages.dev/)

## [DOWNLOAD DESKTOP APP](../../releases/latest)

## Screenshots

### Board

<a href="docs/screenshots/board.png"><img src="docs/screenshots/board.png" alt="Board" width="100%"></a>

### Editor / Themes

<p>
  <a href="docs/screenshots/editor.png"><img src="docs/screenshots/editor.png" alt="Note editor" width="49%"></a>
  <a href="docs/screenshots/appearance.png"><img src="docs/screenshots/appearance.png" alt="Appearance settings" width="49%"></a>
</p>

## Features

- Rich-text notes with fonts, text sizes and colors, formatting, and nested bullet and numbered lists.
- Boards with movable and resizable note cards and images, drawing tools, pan and zoom, and a minimap.
- Shared note references across boards: editing a note updates its placements; removing a placement keeps the original note.
- Nested groups and drag-and-drop organization, with search across document names and note content.
- Theme presets and custom colors.
- Automatic local saving. The desktop app stores documents and settings in SQLite and images as files in the application's data directory on your drive. The browser app stores documents and images in IndexedDB and appearance settings in localStorage; its data belongs to that browser and can be lost when site data is cleared. Neither version requires an account or cloud service, and the two versions do not synchronize data.

## Technology

- React and TypeScript, built with Vite.
- Tiptap for rich-text editing, with custom extensions for images, drawing, and embeds.
- Jotai for application state and Tailwind CSS v4 for styling.
- Electron, TypeScript and SQLite for the desktop app.

## Running locally

Choose **Create folder** to enter a name and browse for a location. **Open folder** opens an existing Markis folder or asks for confirmation before using an empty one. Click the folder name at the bottom of the sidebar to switch folders. Choose **Manage folders** to rename the active folder on disk, show it in the file manager, or remove it from the list while keeping its files. Press Ctrl+Shift+F to search names and note content.

Close Markis before moving or copying a folder with its `markis.db` and `images`, then open it at its new location. Theme and language are shared across folders. Each folder remembers its open document, board viewports, expanded groups and sidebar layout.

Use Node.js 24 and npm. Run `npm ci` from the repository root.

### Desktop

Run `npm run build` to update the local desktop build in `out/`. Run `npm run dev` for live development.

Run `npm run release` on Linux with Wine to build both x64 downloads, `release/Markis.AppImage` and `release/Markis.exe`.

### Browser

Run `npm run dev:web` to start Vite on port 5173. Run `npm run build:web` to build the browser app in `dist/` and `npm run preview` to preview it.

### Checks

```bash
npm run lint
npm test
npm run build
npm run build:web
```

## License

[MIT](LICENSE). Copyright (c) 2026 Metrakonon.
