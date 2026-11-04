# Markis

Markis is a writing and visual organization app built around notes and freeform boards. Keep your thoughts in one place, organize projects into groups, and arrange notes and images however you like.

## [OPEN LIVE DEMO](https://markis.pages.dev/)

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
- Images, drawing, links, and YouTube embeds inside notes.
- Boards with movable and resizable note cards and images, drawing tools, pan and zoom, and a minimap.
- Shared note references across boards: editing a note updates its placements; removing a placement keeps the original note.
- Nested groups and drag-and-drop organization, with search across document names and note content.
- Theme presets and custom colors.
- Automatic local saving. The desktop app stores documents and settings in SQLite and images as files in the application's data directory on your drive. The browser demo stores documents and images in IndexedDB and appearance settings in localStorage; its data belongs to that browser and can be lost when site data is cleared. Neither version requires an account or cloud service, and the two versions do not synchronize data.

## Technology

- React and TypeScript, built with Vite.
- Tiptap for rich-text editing, with custom extensions for images, drawing, and embeds.
- Jotai for application state and Tailwind CSS v4 for styling.
- Tauri v2 and Rust for the desktop app, with SQLite through rusqlite.

## Running locally

The desktop version runs without a traditional installer: a portable executable on Windows or an AppImage on Linux, subject to platform runtime requirements. Windows requires WebView2 Runtime. Development tools are not needed to use an already-built executable.

The instructions below are for developing or building Markis. Run commands from the repository root, using Node.js 22.12 or later and npm.

### Browser

```bash
npm ci
npm run dev
```

Open `http://localhost:5173`.

To build and preview the frontend:

```bash
npm run build
npm run preview
```

### Desktop

Install Rust 1.90 or later and the native development dependencies for Tauri v2 on your platform. Linux requires WebKitGTK 4.1 and native build tools; Windows requires the MSVC C++ build tools and WebView2 Runtime.

After `npm ci`, start the desktop app with:

```bash
npm run tauri dev
```

To create a release build:

```bash
npm run tauri build
```

Linux release builds also produce a Windows x64 executable, requiring `cargo-xwin`, LLVM tools, and the `x86_64-pc-windows-msvc` Rust target. The first build downloads Microsoft SDK/CRT files. The AppImage and Windows executable are placed under `src-tauri/target/release/bundle/`, with the executable in `windows/`.

On Windows, the build produces `src-tauri/target/release/markis.exe` without an installer. User data is stored separately from the executable.

### Checks

```bash
npm run lint
npm run build
cargo test --manifest-path src-tauri/Cargo.toml
```

## License

[MIT](LICENSE). Copyright (c) 2026 Metrakonon.
