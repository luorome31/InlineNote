// src/pages/content/types/shortcut.types.ts

export interface SingleShortcut {
  key: string;
  modifiers: ('alt' | 'ctrl' | 'shift')[];
}

export interface ShortcutConfig {
  createNote: SingleShortcut;
}

export const DEFAULT_SHORTCUTS: ShortcutConfig = {
  createNote: { key: 'click', modifiers: ['alt'] },
};
