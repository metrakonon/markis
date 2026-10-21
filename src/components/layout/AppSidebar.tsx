export function AppSidebar() {
  return (
    <aside className="flex h-full w-64 shrink-0 flex-col border-r border-border bg-surface">
      <div className="border-b border-border p-4">
        <button
          type="button"
          className="w-full cursor-pointer rounded-lg bg-primary px-4 py-3 text-sm font-medium text-white"
        >
          + Quick Note
        </button>
      </div>

      <nav className="flex flex-col gap-1 p-3">
        <button
          type="button"
          className="cursor-pointer rounded-md bg-surface-hover px-3 py-2 text-left text-sm text-foreground"
        >
          Home
        </button>

        <button
          type="button"
          className="cursor-pointer rounded-md px-3 py-2 text-left text-sm text-muted hover:bg-surface-hover hover:text-foreground"
        >
          Library
        </button>
      </nav>

      <div className="mt-auto border-t border-border p-4">
        <span className="text-xs text-muted">Your workspace</span>
      </div>
    </aside>
  );
}
