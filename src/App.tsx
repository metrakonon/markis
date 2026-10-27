import { useEffect } from "react";
import { useAtomValue } from "jotai";
import { resolvedThemeAtom } from "./store/theme-atoms";
import { applyTheme } from "./themes/apply-theme";
import { AppLayout } from "./components/layout/AppLayout";
import { useBoardPersistence } from "./hooks/use-board-persistence";
import { useLibraryPersistence } from "./hooks/use-library-persistence";
import { StorageErrors } from "./components/layout/StorageErrors";

function App() {
  useBoardPersistence();
  const theme = useAtomValue(resolvedThemeAtom);
  const storageIssues = useLibraryPersistence();

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  return <AppLayout storageNotice={<StorageErrors issues={storageIssues} />} />;
}

export default App;
