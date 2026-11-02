import { desktopClose } from "./features/storage/desktop-close";
import { DesktopCloseNotice } from "./components/layout/DesktopCloseNotice";
import { useEffect, useSyncExternalStore } from "react";
import { useAtomValue } from "jotai";
import { resolvedThemeAtom } from "./store/theme-atoms";
import { applyTheme } from "./themes/apply-theme";
import { AppLayout } from "./components/layout/AppLayout";
import { useBoardPersistence } from "./hooks/use-board-persistence";
import { useLibraryPersistence } from "./hooks/use-library-persistence";
import { StorageErrors } from "./components/layout/StorageErrors";
import { languageAtom } from "./store/language-atoms";

function App() {
  const language = useAtomValue(languageAtom);
  const closeStatus = useSyncExternalStore(desktopClose.subscribe, desktopClose.getSnapshot);
  useBoardPersistence();
  const theme = useAtomValue(resolvedThemeAtom);
  const storageIssues = useLibraryPersistence();

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  return (
    <>
      <div className="contents" inert={closeStatus.phase !== "idle"}>
        <AppLayout storageNotice={<StorageErrors issues={storageIssues} />} />
      </div>
      <DesktopCloseNotice />
    </>
  );
}

export default App;
