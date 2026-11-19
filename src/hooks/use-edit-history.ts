import { useAtomValue, useSetAtom } from "jotai";
import { editHistoryStateAtom, travelEditHistoryAtom } from "../store/edit-history-atoms";

export function useEditHistory() {
  return { ...useAtomValue(editHistoryStateAtom), travel: useSetAtom(travelEditHistoryAtom) };
}
