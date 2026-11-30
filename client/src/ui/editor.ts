// The code editor (CodeMirror 6) behind every place you type code: forges, write-it-yourself questions and
// co-op code quests. Loaded on demand through src/lazy.ts; ui/code.ts swaps it in over a plain textarea,
// which stays the source of truth: it keeps .value in step and fires 'input', and its readonly attribute
// locks the editor. Colours reuse the game's own code classes (.kw .str .num .com .bi in ui/overlay.ts),
// so each path's look applies. Completion is generic (keywords, built-ins, names already in your code):
// it never knows the answer.
import { EditorState, Compartment, type Extension } from '@codemirror/state';
import { EditorView, keymap, lineNumbers, drawSelection, highlightActiveLine, tooltips } from '@codemirror/view';
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';
import { indentOnInput, bracketMatching, syntaxHighlighting, indentUnit } from '@codemirror/language';
import { autocompletion, closeBrackets, closeBracketsKeymap, completionKeymap, completionStatus, selectedCompletion, closeCompletion } from '@codemirror/autocomplete';
import { tagHighlighter, tags as t } from '@lezer/highlight';

export type CodeLang = 'py' | 'js' | 'sql';
export interface EditorOpts {
  lang: CodeLang;
  /** Ctrl+Enter (or Cmd+Enter on a Mac) */
  onSubmit?: () => void;
  /** pixels; the box grows with the code beyond it */
  minHeight?: number;
}

/** CodeMirror's syntax tags mapped onto the game's code colour classes */
const classes = tagHighlighter([
  { tag: [t.keyword, t.controlKeyword, t.definitionKeyword, t.moduleKeyword, t.operatorKeyword, t.self, t.bool, t.null], class: 'kw' },
  { tag: [t.string, t.special(t.string), t.regexp, t.character], class: 'str' },
  { tag: [t.number, t.integer, t.float], class: 'num' },
  { tag: [t.comment, t.lineComment, t.blockComment, t.docComment], class: 'com' },
  { tag: [t.function(t.variableName), t.function(t.propertyName), t.standard(t.variableName), t.className, t.typeName], class: 'bi' },
]);

/** Enter with the list open accepts the suggestion, as in VS Code, except when it is exactly the word you
 *  already typed: then the list closes and Enter makes a new line (no wasted key press) */
function enterAfterWholeWord(view: EditorView): boolean {
  if (completionStatus(view.state) !== 'active') return false;
  const sel = selectedCompletion(view.state);
  const head = view.state.selection.main.head;
  const typed = view.state.sliceDoc(Math.max(0, head - 60), head).match(/[\w$]+$/)?.[0] ?? '';
  if (sel && typed && sel.label === typed) closeCompletion(view);
  return false; // let the next binding (accept, or a new line) handle Enter
}

/** Python: after a line that ends its block (return, pass, break, continue, raise), Enter steps back one level */
function pythonDedentEnter(view: EditorView): boolean {
  const { state } = view;
  const sel = state.selection.main;
  if (!sel.empty) return false;
  const line = state.doc.lineAt(sel.head);
  if (sel.head !== line.to) return false;
  const m = line.text.match(/^(\s*)(return|pass|break|continue|raise)\b/);
  if (!m) return false;
  const indent = m[1].replace(/\t/g, '    ');
  const back = indent.slice(0, Math.max(0, indent.length - 4));
  view.dispatch(state.update({ changes: { from: sel.head, insert: '\n' + back }, selection: { anchor: sel.head + 1 + back.length }, scrollIntoView: true, userEvent: 'input' }));
  return true;
}

/** the completion list and other pop-ups, in the game's colours (CSS variables set in ui/overlay.ts) */
const popups = EditorView.theme({
  '.cm-tooltip': { background: 'var(--cm-tip-bg)', color: 'var(--cm-tip-fg)', border: '1px solid var(--line)', fontFamily: "'JetBrains Mono', ui-monospace, monospace", fontSize: '12.5px' },
  '.cm-tooltip-autocomplete > ul > li': { padding: '2px 8px' },
  '.cm-tooltip-autocomplete > ul > li[aria-selected]': { background: 'var(--cm-tip-sel)', color: 'var(--cm-tip-fg)' },
  '.cm-completionMatchedText': { textDecoration: 'none', color: 'var(--gold)' },
  '.cm-completionDetail': { opacity: '.6' },
}, { dark: true });

/** each language is its own small file, so a player only downloads the ones their path uses */
async function language(lang: CodeLang): Promise<Extension> {
  if (lang === 'js') {
    const { javascript, javascriptLanguage, scopeCompletionSource } = await import('@codemirror/lang-javascript');
    // JavaScript built-ins offered by completion (also after a dot: Math., JSON., Array., Object. …)
    const scope = {
      Array, Object, Math, JSON, Number, String, Boolean, Symbol, BigInt, Map, Set, WeakMap, WeakSet, Promise, Date, RegExp,
      Error, TypeError, RangeError, Reflect, Proxy, Intl, structuredClone, parseInt, parseFloat, isNaN, isFinite,
      setTimeout, clearTimeout, queueMicrotask, console: { log: console.log, error: console.error, warn: console.warn, table: console.table },
    };
    return [javascript(), javascriptLanguage.data.of({ autocomplete: scopeCompletionSource(scope) })];
  }
  if (lang === 'sql') { const { sql, SQLite } = await import('@codemirror/lang-sql'); return sql({ dialect: SQLite, upperCaseKeywords: true }); }
  const { python } = await import('@codemirror/lang-python');
  return python();
}

/** put the editor in place of `ta` (hidden, kept in step); resolves to the view, or null if the box left the page meanwhile */
export async function attach(ta: HTMLTextAreaElement, o: EditorOpts): Promise<EditorView | null> {
  const lang = await language(o.lang);
  if (!ta.isConnected || ta.style.display === 'none') return null;
  const lock = new Compartment();
  const locked = () => [EditorView.editable.of(!ta.readOnly), EditorState.readOnly.of(ta.readOnly)];
  const host = document.createElement('div');
  host.className = 'code-editor';
  host.style.setProperty('--cm-min', `${o.minHeight ?? 160}px`);
  ta.after(host);
  const hadFocus = document.activeElement === ta;
  ta.style.display = 'none';

  const view = new EditorView({
    parent: host,
    state: EditorState.create({
      doc: ta.value,
      extensions: [
        lineNumbers(), EditorView.lineWrapping, history(), drawSelection(), highlightActiveLine(),
        indentOnInput(), bracketMatching(), closeBrackets(),
        autocompletion({ icons: false }),
        // the completion list floats above the game's windows instead of being clipped by them
        tooltips({ parent: document.body }), popups,
        syntaxHighlighting(classes),
        // the game's JavaScript is written with 2-space indents, its Python (and SQL) with 4
        indentUnit.of(o.lang === 'js' ? '  ' : '    '), EditorState.tabSize.of(o.lang === 'js' ? 2 : 4),
        lang,
        keymap.of([
          { key: 'Mod-Enter', run: () => { o.onSubmit?.(); return true; } },
          { key: 'Ctrl-Enter', run: () => { o.onSubmit?.(); return true; } }, // the buttons say Ctrl+Enter, on a Mac too
          { key: 'Enter', run: enterAfterWholeWord },
          ...completionKeymap.filter(b => b.key === 'Enter'), // accept a suggestion before the Python step-back below
          ...(o.lang === 'py' ? [{ key: 'Enter', run: pythonDedentEnter }] : []),
          ...closeBracketsKeymap, ...completionKeymap, ...defaultKeymap, ...historyKeymap, indentWithTab,
        ]),
        lock.of(locked()),
        EditorView.contentAttributes.of({ autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', 'aria-label': 'Code editor' }),
        EditorView.updateListener.of(u => {
          if (!u.docChanged) return;
          ta.value = u.state.doc.toString();
          ta.dispatchEvent(new Event('input'));
        }),
      ],
    }),
  });
  // keys typed here never reach the game behind (walking, hotkeys); capture-phase handlers check isTyping()
  host.addEventListener('keydown', e => e.stopPropagation());
  host.addEventListener('keyup', e => e.stopPropagation());
  // readonly on the textarea (while grading, after answering) locks the editor too
  new MutationObserver(() => view.dispatch({ effects: lock.reconfigure(locked()) })).observe(ta, { attributes: true, attributeFilter: ['readonly'] });
  // code that focuses the textarea focuses the editor instead
  ta.focus = () => view.focus();
  if (hadFocus) view.focus();
  if (import.meta.env.DEV) (host as unknown as { view?: EditorView }).view = view; // play-testing handle
  return view;
}
