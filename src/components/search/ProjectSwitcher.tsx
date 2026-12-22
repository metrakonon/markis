import { useEffect, useRef, useState } from "react";
import type { ProjectAction, ProjectEntry } from "../../../electron/project-types";
import { folderPath, projectName } from "../../features/storage/desktop-storage";
import { switchProject } from "../../features/storage/desktop-close";
import { useTranslation } from "../../hooks/use-translation";
import icon from "../../assets/favicon.png";

function FolderIcon({ create = false }: { create?: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 7V5a2 2 0 0 1 2-2h5l3 3h6a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" />
      {create && <path d="M9 13h6m-3-3v6" />}
    </svg>
  );
}

export function ProjectSwitcher() {
  const t = useTranslation();
  const popup = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  return (
    <>
      <button className="flex min-w-0 flex-1 items-center gap-2 rounded-lg px-2 py-1.5 text-left hover:bg-surface-hover"
        popoverTarget="folder-switcher" aria-expanded={visible} title={folderPath}
        onClick={event => {
          const bounds = event.currentTarget.getBoundingClientRect();
          if (!popup.current) return;
          popup.current.style.left = Math.max(8, Math.min(bounds.left, window.innerWidth - 308)) + "px";
          popup.current.style.bottom = window.innerHeight - bounds.top + 6 + "px";
          popup.current.style.maxHeight = Math.max(0, bounds.top - 14) + "px";
        }}>
        <span className="min-w-0 flex-1 truncate text-sm font-medium">{projectName}</span>
        <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4 shrink-0 text-muted" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="m4 10 4-4 4 4" />
        </svg>
      </button>
      <div id="folder-switcher" popover="auto" role={visible ? "dialog" : undefined} ref={popup} aria-label={t("Folders")}
        onToggle={event => setVisible(event.newState === "open")}
        className="fixed inset-auto m-0 max-h-[70dvh] w-[300px] max-w-[calc(100vw-16px)] overflow-y-auto rounded-xl border border-border bg-surface p-3 text-foreground shadow-xl">
        {visible && <Folders close={() => popup.current?.hidePopover()} />}
      </div>
    </>
  );
}

export function ProjectWelcome() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-background px-6 py-12 text-foreground">
      <div className="w-full max-w-[460px]">
        <header className="mb-9 flex items-center gap-4">
          <img src={icon} width={60} height={60} alt="" />
          <h1 className="text-4xl font-semibold tracking-tight">Markis</h1>
        </header>
        <Folders />
      </div>
    </main>
  );
}

const button = "rounded-lg px-3 py-2 hover:bg-surface-hover disabled:opacity-50";
const action = "flex items-center gap-3 rounded-lg px-3 py-2.5 font-medium hover:bg-surface-hover";

function Folders({ close }: { close?: () => void }) {
  const [managing, setManaging] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const t = useTranslation();
  const [entries, setEntries] = useState<ProjectEntry[]>([]);
  const [mode, setMode] = useState<"list" | "create" | "rename" | "initialize">("list");
  const [location, setLocation] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  function refresh() {
    void window.markis.projects().then(setEntries).catch(() => setError("Could not list folders."));
  }
  useEffect(refresh, []);

  async function change(action: ProjectAction) {
    setError("");
    if (close) {
      close();
      switchProject(action);
      return;
    }
    setBusy(true);
    try {
      await window.markis.switchProject(action);
    } catch {
      setError("Check the folder name and location.");
      setBusy(false);
    }
  }

  async function choose(parent: boolean) {
    setError("");
    try {
      const folder = await window.markis.choose(parent);
      if (!folder) return;
      setLocation(folder.path);
      if (parent) return;
      if (folder.empty) setMode("initialize");
      else await change({ type: "open" });
    } catch {
      setError("Choose an empty folder or a Markis folder.");
    }
  }

  async function forget(entry: ProjectEntry) {
    if (entry.current) return change({ type: "forget", id: entry.id });
    try {
      await window.markis.forget(entry.id);
      refresh();
    } catch {
      setError("Could not remove folder from list.");
    }
  }

  const quick = Boolean(close) && !managing;
  const separator = location.includes("\\") && !location.includes("/") ? "\\" : "/";
  const destination = location && name.trim()
    ? location + (location.endsWith(separator) ? "" : separator) + name.trim()
    : location;

  return (
    <fieldset className="min-w-0 space-y-3 text-sm" disabled={busy}>
      {mode === "list" ? <>
        {quick && <ul className="max-h-[35dvh] overflow-y-auto border-b border-border pb-2">
          {entries.map(entry => (
            <li key={entry.id}>
              <button title={entry.path} disabled={!entry.available} aria-current={entry.current}
                onClick={() => entry.current ? close?.() : void change({ type: "select", id: entry.id })}
                className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-left hover:bg-surface-hover disabled:opacity-50">
                <span className="min-w-0 flex-1">
                  <span className="block truncate">{entry.name}</span>
                  {entries.some(other => other.id !== entry.id && other.name === entry.name) &&
                    <span className="block break-all text-xs text-muted">{entry.path}</span>}
                </span>
                {entry.current && <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4 text-primary" stroke="currentColor" fill="none" strokeWidth="1.6">
                  <path d="m2 8 4 4 8-8" />
                </svg>}
                {!entry.available && <span className="text-xs">{t("Unavailable")}</span>}
              </button>
            </li>
          ))}
        </ul>}
        <div className={close ? "grid" : "grid gap-3 sm:grid-cols-2"}>
          <button className={action + (close ? "" : " bg-surface py-4")} onClick={() => {
            setName("");
            setLocation("");
            setError("");
            setExpanded(null);
            setMode("create");
          }}>
            <FolderIcon create />{t("Create folder")}
          </button>
          <button className={action + (close ? "" : " bg-surface py-4")} onClick={() => void choose(false)}>
            <FolderIcon />{t("Open folder")}
          </button>
        </div>
        {close && <button type="button" className="w-full border-t border-border px-3 pt-3 text-left text-muted hover:text-foreground"
          onClick={() => { setManaging(!managing); setExpanded(null); }}>
          {t(managing ? "Back" : "Manage folders")}
        </button>}
        {!quick && entries.length > 0 && <section className="border-t border-border pt-3">
          <h2 className="mb-1 px-3 text-xs font-medium text-muted">{t("Recent folders")}</h2>
          <ul>
            {entries.map(entry => (
              <li key={entry.id}>
                <div className="flex items-center gap-2 rounded-lg px-3 hover:bg-surface-hover">
                  <button disabled={entry.current || !entry.available} onClick={() => void change({ type: "select", id: entry.id })}
                    className="min-w-0 flex-1 py-2.5 text-left" title={entry.path}>
                    <span className={entry.current ? "block truncate font-medium text-primary" : "block truncate font-medium"}>{entry.name}</span>
                    <span className="block break-all text-xs text-muted">{entry.path}</span>
                    {!entry.available && <span className="text-xs">{t("Unavailable")}</span>}
                  </button>
                  <button className="rounded-md px-2 py-1 text-muted hover:text-foreground" aria-expanded={expanded === entry.id}
                    aria-label={t("Folder actions") + " · " + entry.name}
                    onClick={() => setExpanded(expanded === entry.id ? null : entry.id)}>•••</button>
                </div>
                {expanded === entry.id && <div className="mx-2 grid rounded-lg bg-background p-1 text-left text-xs [&>button]:text-left">
                  {entry.current && <button className={button} onClick={() => {
                    setName(entry.name);
                    setLocation(entry.path.slice(0, -entry.name.length));
                    setMode("rename");
                    setError("");
                  }}>{t("Rename")}</button>}
                  {entry.available && <button className={button} onClick={() => {
                    void window.markis.openFolder(entry.id).catch(() => setError("Could not open folder."));
                  }}>{t("Show in file manager")}</button>}
                  <button className={button} onClick={() => void forget(entry)}>{t("Remove from list")}</button>
                </div>}
              </li>
            ))}
          </ul>
        </section>}
      </> : (
        <form className="space-y-4 p-2" onSubmit={event => {
          event.preventDefault();
          if (mode === "initialize") void change({ type: "open" });
          else if (mode === "rename" || mode === "create") void change({ type: mode, name: name.trim() });
        }}>
          <h2 className="text-lg font-semibold">{t(mode === "initialize" ? "Use this empty folder?" : mode === "rename" ? "Rename folder" : "Create folder")}</h2>
          {mode !== "initialize" && <>
            <label className="block">{t("Name")}
              <input autoFocus required maxLength={100} value={name} onChange={event => setName(event.target.value)}
                className="mt-1.5 w-full rounded-lg border border-border bg-background px-3 py-2 outline-primary" />
            </label>
            <div>
              <label htmlFor="folder-location">{t("Location")}</label>
              <div className="mt-1.5 flex items-center rounded-lg border border-border bg-background">
                <input id="folder-location" readOnly value={location} title={location} placeholder={t("Choose location")}
                  className="min-w-0 flex-1 truncate bg-transparent px-3 py-2 text-muted" />
                {mode === "create" && <button type="button" className={button + " text-primary"} onClick={() => void choose(true)}>{t("Browse")}</button>}
              </div>
            </div>
          </>}
          {location && (mode === "initialize" || name.trim()) && <output className="block break-all text-xs text-muted">{mode === "initialize" ? location : destination}</output>}
          <div className="flex justify-end gap-2">
            <button className={button} type="button" onClick={() => { setMode("list"); setError(""); }}>{t("Cancel")}</button>
            <button className="rounded-lg bg-primary px-4 py-2 font-medium text-background disabled:opacity-50"
              disabled={mode !== "initialize" && (!name.trim() || !location)}>
              {t(mode === "initialize" ? "Use folder" : mode === "rename" ? "Rename" : "Create")}
            </button>
          </div>
        </form>
      )}
      {error && <p role="alert">{t(error)}</p>}
    </fieldset>
  );
}
