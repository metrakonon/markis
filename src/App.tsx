import { useEffect } from "react";
import { useAtomValue } from "jotai";
import { themeAtom } from "./store/theme-atoms";
import { applyTheme } from "./themes/apply-theme";
import { AppLayout } from "./components/layout/AppLayout";

function App() {
  const theme = useAtomValue(themeAtom);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  return <AppLayout />;
}

export default App;
