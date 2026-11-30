// Turns a plain code textarea into the real editor (ui/editor.ts, loaded on demand). Until it has loaded,
// or if it cannot load, the textarea keeps working as before.
import { lazy } from '../lazy';
import type { EditorOpts } from './editor';

export function codeEditor(ta: HTMLTextAreaElement | null, o: EditorOpts): void {
  if (!ta) return;
  void lazy.editor().then(m => (ta.isConnected && ta.style.display !== 'none' ? m.attach(ta, o) : null)).catch(() => { /* keep the plain box */ });
}

/** the player is typing (a text box, or the code editor): game hotkeys should stay quiet */
export const isTyping = (e: Event) => !!(e.target as HTMLElement | null)?.closest?.('textarea, input, .cm-editor');
/** the editor's completion list is open (Escape closes it rather than leaving the screen) */
export const completionOpen = () => !!document.querySelector('.cm-tooltip-autocomplete');
