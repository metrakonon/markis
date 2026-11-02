import { atom } from "jotai";
import { atomWithStorage } from "jotai/utils";
import { isDesktop } from "../features/storage/desktop-storage";
import { desktopSettingsStorage } from "../features/storage/settings-storage";

export type Language = "en" | "uk";

const savedLanguageAtom = atomWithStorage<unknown>(
  "markis-language",
  "en",
  isDesktop ? desktopSettingsStorage : undefined,
  { getOnInit: true },
);

export const languageAtom = atom(
  (get): Language => get(savedLanguageAtom) === "uk" ? "uk" : "en",
  (_get, set, language: Language) => set(savedLanguageAtom, language),
);
