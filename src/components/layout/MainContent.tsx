export function MainContent() {
  return (
    <main className="flex h-full min-w-0 flex-1 flex-col overflow-auto bg-background">
      <div className="mx-auto w-full max-w-5xl p-8">
        <h1 className="mb-2 text-3xl font-semibold text-foreground">
          Your Workspace
        </h1>

        <p className="mb-8 text-muted">
          A cozy place for your thoughts, notes, and ideas.
        </p>

        <div className="rounded-xl border border-border bg-surface p-8">
          <h2 className="mb-3 text-xl font-medium text-foreground">
            Welcome to Markis
          </h2>

          <p className="mb-6 text-sm text-muted">
            Your notes, groups, and inspiration boards will live here.
          </p>

          <textarea
            placeholder="Start writing something..."
            className="min-h-48 w-full resize-none rounded-lg border border-border bg-background p-4 text-foreground outline-none placeholder:text-muted focus:border-primary"
          />
        </div>
      </div>
    </main>
  );
}
