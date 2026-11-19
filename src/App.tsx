import { desktopClose } from "./features/storage/desktop-close";
import { DesktopCloseNotice } from "./components/layout/DesktopCloseNotice";
import { useEffect, useLayoutEffect, useSyncExternalStore } from "react";
import { useAtomValue } from "jotai";
import { resolvedThemeAtom } from "./store/theme-atoms";
import { applyTheme } from "./themes/apply-theme";
import { AppLayout } from "./components/layout/AppLayout";
import { useBoardPersistence } from "./hooks/use-board-persistence";
import { useLibraryPersistence } from "./hooks/use-library-persistence";
import { StorageErrors } from "./components/layout/StorageErrors";
import { languageAtom } from "./store/language-atoms";
import { isDesktop } from "./features/storage/desktop-storage";
import { hideBrowserLoading, showBrowserLoading } from "./features/browser-loading";
import { notesReadyAtom } from "./store/note-atoms";
import { groupsReadyAtom } from "./store/group-atoms";
import { boardsReadyAtom } from "./store/board-library-atoms";
import { boardErrorAtom } from "./store/board-state-atoms";

function App() {
  const language = useAtomValue(languageAtom);
  const closeStatus = useSyncExternalStore(desktopClose.subscribe, desktopClose.getSnapshot);
  useBoardPersistence();
  const theme = useAtomValue(resolvedThemeAtom);
  const { issues: storageIssues, loadFailed } = useLibraryPersistence();
  const notesReady = useAtomValue(notesReadyAtom);
  const groupsReady = useAtomValue(groupsReadyAtom);
  const libraryReady = notesReady && groupsReady;
  const boardsReady = useAtomValue(boardsReadyAtom);
  const boardError = useAtomValue(boardErrorAtom);
  const progress = 60 + (libraryReady ? 25 : 0) + (boardsReady ? 15 : 0);
  const startupFailed = loadFailed || (!boardsReady && Boolean(boardError));

  useLayoutEffect(() => {
    if (isDesktop) return;
    if (startupFailed) {
      hideBrowserLoading();
      return;
    }
    showBrowserLoading(progress);
    if (progress === 100) {
      const timeout = window.setTimeout(hideBrowserLoading, 120);
      return () => window.clearTimeout(timeout);
    }
  }, [progress, startupFailed]);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  if (!isDesktop && progress < 100 && !startupFailed) return null;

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
