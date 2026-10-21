import { useEffect } from "react";
import { useAtom } from "jotai";
import { themeAtom } from "./store/theme-atoms";
import { applyTheme } from "./themes/apply-theme";

function App() {
  const [theme, setTheme] = useAtom(themeAtom);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((current) => (current === "dark" ? "light" : "dark"));
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-6 text-foreground">
      <div className="w-full max-w-md rounded-xl border border-border bg-surface p-8">
        <div className="mb-8 flex items-center justify-between">
          <h1 className="text-2xl font-semibold">Markis</h1>

          <button
            onClick={toggleTheme}
            className="cursor-pointer rounded-lg border border-border bg-surface-hover px-4 py-2 text-sm transition-colors hover:text-primary"
          >
            {theme === "dark" ? "Light mode" : "Dark mode"}
          </button>
        </div>

        <h2 className="mb-3 text-lg font-medium text-primary">
          A cozy place to write
        </h2>

        <p className="mb-6 text-sm leading-relaxed text-muted">
          Every idea deserves a place to grow. Start with a thought, a
          character, or a little story.
        </p>

        <textarea
          placeholder="Start writing something..."
          className="min-h-36 w-full resize-none rounded-lg border border-border bg-background p-4 text-sm text-foreground outline-none placeholder:text-muted focus:border-primary"
        />
      </div>
    </main>
  );
}

export default App;
