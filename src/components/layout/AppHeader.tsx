import { useAtom, useSetAtom } from "jotai";
import { focusModeAtom } from "../../store/layout-atoms";
import { themeAtom } from "../../store/theme-atoms";

export function AppHeader() {
  const [theme, setTheme] = useAtom(themeAtom);
  const setFocusMode = useSetAtom(focusModeAtom);

  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-border bg-surface px-4">
      <div className="flex items-center gap-4">
        <span className="text-lg font-semibold text-foreground">Markis</span>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() =>
            setTheme((current) => (current === "dark" ? "light" : "dark"))
          }
          className="cursor-pointer rounded-md px-3 py-2 text-sm text-muted hover:bg-surface-hover hover:text-foreground"
        >
          {theme === "dark" ? "Light" : "Dark"}
        </button>

        <button
          type="button"
          onClick={() => setFocusMode(true)}
          className="cursor-pointer rounded-md px-3 py-2 text-sm text-muted hover:bg-surface-hover hover:text-foreground"
        >
          Focus
        </button>
      </div>
    </header>
  );
}
