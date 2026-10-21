import { useAtomValue } from "jotai";
import { Counter } from "./components/Counter";
import { countAtom } from "./store/atoms";

function App() {
  const count = useAtomValue(countAtom);
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-8 bg-slate-950 text-white">
      <h1 className="text-5xl font-bold text-white">Markis</h1>
      <p className="mt-4 text-lg text-slate-400">COUNTER: {count}</p>
      <Counter />
    </main>
  );
}

export default App;
