import { useCallback } from "react";
import { useAtomValue } from "jotai";
import { languageAtom } from "../store/language-atoms";
import { translate } from "../features/language/translations";

export function useTranslation() {
  const language = useAtomValue(languageAtom);
  return useCallback(
    (text: string, values?: Record<string, string | number>) => translate(text, language, values),
    [language],
  );
}
