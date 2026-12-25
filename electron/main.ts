import { app, BrowserWindow, dialog, ipcMain, shell } from "electron";
import { dirname, join } from "node:path";
import { randomUUID } from "node:crypto";
import { readdirSync, realpathSync } from "node:fs";
import { Projects } from "./projects.ts";
import type { ProjectAction } from "./project-types";

function launch() {
  const projects = new Projects(join(app.getPath("userData"), "preferences.db"));
  let sessionId = randomUUID();
  let selection: { path: string; parent: boolean; empty: boolean } | null = null;
  function current() {
    if (!projects.active) throw new Error("No active project");
    return projects.active;
  }
  let guarded = false;
  const window = new BrowserWindow({
    width: 1200,
    height: 800,
    title: "Markis",
    icon: join(app.getAppPath(), "build/icon.png"),
    autoHideMenuBar: true,
    webPreferences: {
      preload: join(import.meta.dirname, "../preload/preload.cjs"),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
    },
  });
  window.removeMenu();
  const page = window.webContents;
  page.setWindowOpenHandler(() => ({ action: "deny" }));
  page.on("will-navigate", event => event.preventDefault());
  page.on("before-input-event", (event, input) => {
    const toggle = input.key === "F11" || (input.key === "Enter" && input.alt && !input.control && !input.meta && !input.shift);
    if (!toggle || input.type !== "keyDown") return;
    event.preventDefault();
    if (!input.isAutoRepeat) window.setFullScreen(!window.isFullScreen());
  });
  page.session.setPermissionRequestHandler((_contents, _permission, callback) => callback(false));
  window.on("close", event => {
    if (guarded && !page.isCrashed()) {
      event.preventDefault();
      page.send("closing");
    }
  });
  window.on("closed", () => projects.close());

  ipcMain.on("session", event => {
    event.returnValue = event.senderFrame === page.mainFrame ? sessionId : null;
  });

  function handle<T extends unknown[]>(channel: string, action: (...args: T) => unknown) {
    ipcMain.handle(channel, (event, session, ...args: T) => {
      if (event.senderFrame !== page.mainFrame || session !== sessionId) throw new Error("Inactive session");
      return action(...args);
    });
  }

  handle("projects", () => projects.list());
  handle("choose", async (parent: boolean) => {
    const recent = projects.list().find((project) => project.available);
    const defaultPath = recent ? dirname(recent.path) : app.getPath("documents");
    const result = await dialog.showOpenDialog(window, { defaultPath, properties: ["openDirectory", "createDirectory"] });
    if (result.canceled) return null;
    const path = realpathSync.native(result.filePaths[0]);
    const files = readdirSync(path);
    if (!parent && files.length && !files.includes("markis.db")) throw new Error("Unrelated folder");
    selection = { path, parent, empty: !files.length };
    return selection;
  });
  handle("forget", (id: string) => {
    if (projects.path(id) === projects.active?.directory) throw new Error("Active project");
    projects.forget(id);
  });
  handle("switch", (action: ProjectAction) => {
    switch (action.type) {
      case "create":
        if (!selection?.parent) throw new Error("Choose a location");
        projects.create(selection.path, action.name);
        break;
      case "open":
        if (!selection || selection.parent) throw new Error("Choose a folder");
        projects.open(selection.path, selection.empty);
        break;
      case "select":
        projects.open(projects.path(action.id));
        break;
      case "rename":
        projects.rename(action.name);
        break;
      case "forget":
        projects.forget(action.id);
        break;
      default:
        throw new Error("Unknown project action");
    }
    selection = null;
    sessionId = randomUUID();
    guarded = false;
    page.reload();
  });
  handle("load", (key: string) => current().load(key));
  handle("save", (key: string, rows: { id: string }[]) => current().save(key, rows));
  handle("settings", () => projects.active?.settings() ?? Object.fromEntries(
    projects.db.prepare("SELECT * FROM preferences WHERE key LIKE 'markis-%'").all()
      .map(row => [String(row.key), JSON.parse(String(row.value))]),
  ));
  handle("saveSettings", (settings: Record<string, unknown>) => current().saveSettings(settings));
  handle("saveImage", (bytes: Uint8Array) => current().saveImage(bytes));
  handle("loadImage", (id: string) => current().loadImage(id));
  handle("folder", async (id: string) => {
    const error = await shell.openPath(projects.path(id));
    if (error) throw new Error(error);
  });
  handle("link", (value: string) => {
    const url = new URL(value);
    if (!["https:", "http:"].includes(url.protocol)) throw new Error("Invalid link");
    return shell.openExternal(url.href);
  });
  handle("guard", () => { guarded = true; });
  handle("finish", () => {
    guarded = false;
    window.close();
  });
  const devUrl = process.env.ELECTRON_RENDERER_URL;
  if (!app.isPackaged && devUrl) return window.loadURL(devUrl);
  return window.loadFile(join(import.meta.dirname, "../renderer/index.html"));
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on("second-instance", () => {
    const window = BrowserWindow.getAllWindows()[0];
    window?.restore();
    window?.focus();
  });
  app.on("window-all-closed", () => app.quit());
  app.whenReady().then(launch).catch(error => {
    dialog.showErrorBox("Could not open Markis", String(error));
    app.quit();
  });
}
