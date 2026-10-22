import { EditorToolbar } from "../editor/EditorToolbar";

export function AppHeader() {
  return (
    <header className="grid h-12 shrink-0 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 border-b border-border bg-surface px-4 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
      <span className="justify-self-start text-base font-semibold tracking-tight text-foreground">
        Markis
      </span>

      <div className="flex min-w-0 items-center overflow-x-auto sm:max-w-[65vw]">
        <EditorToolbar />
      </div>

      <div aria-hidden="true" className="hidden sm:block" />
    </header>
  );
}
