import { useTranslation } from "../../hooks/use-translation";
import { useRef, type KeyboardEvent } from "react";
import type { Editor } from "@tiptap/core";
import { useSetAtom } from "jotai";
import { writingStyleAtom } from "../../store/writing-style-atoms";
import { ToolbarPopover } from "./ToolbarPopover";

const groups = [
  { name: "Sans", fallback: "sans-serif", fonts: ["Inter", "Comfortaa"] },
  { name: "Serif", fallback: "serif", fonts: ["Literata", "Lora", "Cormorant Garamond"] },
  { name: "Handwriting", fallback: "cursive", fonts: ["Caveat", "Bad Script", "Marck Script"] },
  { name: "Monospace", fallback: "monospace", fonts: ["JetBrains Mono", "IBM Plex Mono"] },
];

export function FontFamilyControl({ editor, fontFamily }: { editor: Editor; fontFamily: string }) {
  const t = useTranslation();
  const search = useRef({ value: "", time: 0 });
  const setWritingStyle = useSetAtom(writingStyleAtom);

  const navigate = (event: KeyboardEvent<HTMLDivElement>) => {
    const options = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="option"]'));
    const index = options.indexOf(document.activeElement as HTMLButtonElement);
    let next: number | undefined;
    if (event.key === "ArrowDown") next = (index + 1) % options.length;
    if (event.key === "ArrowUp") next = (index - 1 + options.length) % options.length;
    if (event.key === "Home") next = 0;
    if (event.key === "End") next = options.length - 1;
    if (event.key.length === 1 && event.key !== " " && !event.ctrlKey && !event.metaKey && !event.altKey) {
      const now = Date.now();
      search.current = { value: (now - search.current.time < 700 ? search.current.value : "") + event.key.toLowerCase(), time: now };
      const match = options.findIndex((option) => option.dataset.font?.toLowerCase().startsWith(search.current.value));
      if (match >= 0) next = match;
    }
    if (next !== undefined) {
      event.preventDefault();
      options[next]?.focus();
      options[next]?.scrollIntoView({ block: "nearest" });
    }
  };

  return (
    <ToolbarPopover
      label="Font family"
      role="listbox"
      width={248}
      className="flex h-8 w-44 shrink-0 cursor-pointer items-center justify-between gap-2 rounded-md border border-border bg-background px-2 text-sm text-foreground hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-primary"
      trigger={<><span className="truncate">{fontFamily}</span><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" className="h-3 w-3 shrink-0" aria-hidden="true"><path d="m4 6 4 4 4-4" /></svg></>}
    >
      {(close) => (
        <div onKeyDown={navigate} className="max-h-96 overflow-y-auto">
          {groups.map((group) => (
            <div key={group.name} role="group" aria-label={t(group.name)}>
              <div aria-hidden="true" className="px-3 pt-3 pb-1 text-xs font-medium text-muted">{t(group.name)}</div>
              {group.fonts.map((font) => (
                <button
                  key={font}
                  type="button"
                  role="option"
                  aria-selected={fontFamily === font}
                  data-font={font}
                  tabIndex={-1}
                  style={{ fontFamily: `"${font}", ${group.fallback}` }}
                  className={`flex w-full cursor-pointer items-center justify-between rounded-md px-3 py-2 text-left text-base hover:bg-surface-hover focus-visible:bg-surface-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary ${fontFamily === font ? "bg-primary/10 text-primary" : "text-foreground"}`}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => {
                    if (!editor.isDestroyed && editor.isEditable) {
                      setWritingStyle((style) => ({ ...style, fontFamily: font === "Inter" ? null : font }));
                      const chain = editor.chain().focus();
                      if (font === "Inter") chain.unsetFontFamily().run();
                      else chain.setFontFamily(font).run();
                    }
                    close();
                  }}
                >
                  {font}
                  {fontFamily === font && <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" className="h-4 w-4 shrink-0" aria-hidden="true"><path d="m3 8 3 3 7-7" /></svg>}
                </button>
              ))}
            </div>
          ))}
        </div>
      )}
    </ToolbarPopover>
  );
}
