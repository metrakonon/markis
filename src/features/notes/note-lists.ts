import { InputRule } from "@tiptap/core";
import { BulletList } from "@tiptap/extension-list/bullet-list";
import { OrderedList } from "@tiptap/extension-list/ordered-list";

function spaceRules(rules: InputRule[] | undefined, find: RegExp) {
  return rules?.map((rule) => new InputRule({ ...rule, find })) ?? [];
}

export const NoteBulletList = BulletList.extend({
  addInputRules() {
    return spaceRules(this.parent?.(), /^\s*([-+*]) $/);
  },
}).configure({ keepMarks: true });

export const NoteOrderedList = OrderedList.extend({
  addInputRules() {
    return spaceRules(this.parent?.(), /^(\d+)\. $/);
  },
}).configure({ keepMarks: true });
