import { InputRule } from "@tiptap/core";
import { BulletList, OrderedList, TaskItem } from "@tiptap/extension-list";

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

export const NoteTaskItem = TaskItem.extend({
  addInputRules() {
    return spaceRules(this.parent?.(), /^\s*(\[([ x])?\]) $/);
  },
}).configure({ nested: true });
