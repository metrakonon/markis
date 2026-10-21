import { useSetAtom } from "jotai";
import { countAtom } from "../store/atoms";

export function Counter() {
  const setCount = useSetAtom(countAtom);

  return (
    <div className="flex items-center gap-4">
      <button
        onClick={() => setCount((value) => value - 1)}
        className="rounded-lg bg-slate-800 px-4 py-2 text-white"
      >
        -
      </button>

      <button
        onClick={() => setCount((value) => value + 1)}
        className="rounded-lg bg-slate-800 px-4 py-2 text-white"
      >
        +
      </button>
    </div>
  );
}
