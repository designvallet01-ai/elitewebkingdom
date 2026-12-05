import React, { useEffect, useRef } from 'react';
import { EditorView, basicSetup } from 'codemirror';
import { EditorState, Compartment } from '@codemirror/state';
import { undo, redo } from '@codemirror/commands';
import { oneDark } from '@codemirror/theme-one-dark';
import { cpp } from '@codemirror/lang-cpp';
import { python } from '@codemirror/lang-python';
import { java } from '@codemirror/lang-java';
import { javascript } from '@codemirror/lang-javascript';
import { rust } from '@codemirror/lang-rust';
import { sql } from '@codemirror/lang-sql';
import { html } from '@codemirror/lang-html';

function getLanguageExtension(lang) {
  const l = (lang || '').toLowerCase();
  if (l === 'c' || l === 'cpp' || l === 'c++' || l === 'objc') return cpp();
  if (l === 'python' || l === 'py') return python();
  if (l === 'java' || l === 'jdbc') return java();
  if (l === 'javascript' || l === 'js') return javascript();
  if (l === 'typescript' || l === 'ts') return javascript({ typescript: true });
  if (l === 'rust' || l === 'rs') return rust();
  if (l === 'sql') return sql();
  if (l === 'html' || l === 'xml') return html();
  return cpp();
}

function buildThemeExtension(fontSize) {
  const size = Math.max(11, Math.min(26, fontSize || 14));
  const lineH = Math.round(size * 1.5);
  return EditorView.theme({
    '&': {
      height: '100%',
      width: '100%',
      backgroundColor: '#070b14',
      fontSize: `${size}px`,
      fontFamily: "'JetBrains Mono', 'Fira Code', Consolas, monospace"
    },
    '.cm-scroller': {
      overflow: 'auto',
      WebkitOverflowScrolling: 'touch',
      fontFamily: "'JetBrains Mono', 'Fira Code', Consolas, monospace",
      lineHeight: `${lineH}px`
    },
    '.cm-content': {
      padding: '10px 8px 36px 4px',
      caretColor: '#38bdf8',
      WebkitUserSelect: 'text',
      userSelect: 'text',
      WebkitTouchCallout: 'default'
    },
    '.cm-gutters': {
      backgroundColor: 'rgba(15, 23, 42, 0.55)',
      color: '#475569',
      borderRight: '1px solid rgba(148, 163, 184, 0.12)',
      minWidth: '38px'
    },
    '.cm-activeLineGutter': {
      backgroundColor: 'rgba(56, 189, 248, 0.08)',
      color: '#38bdf8'
    },
    '.cm-activeLine': {
      backgroundColor: 'rgba(56, 189, 248, 0.06)'
    },
    '.cm-selectionBackground, ::selection': {
      backgroundColor: 'rgba(56, 189, 248, 0.28) !important'
    },
    '&.cm-focused': {
      outline: 'none'
    }
  }, { dark: true });
}

export default function MobileCodeMirrorEditor({
  code,
  language,
  fontSize = 14,
  onChange,
  onCursorChange,
  onMountAdapter
}) {
  const containerRef = useRef(null);
  const viewRef = useRef(null);
  const langCompRef = useRef(new Compartment());
  const themeCompRef = useRef(new Compartment());
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const onCursorChangeRef = useRef(onCursorChange);
  onCursorChangeRef.current = onCursorChange;
  const isInternalUpdateRef = useRef(false);

  useEffect(() => {
    if (!containerRef.current) return;

    const updateListener = EditorView.updateListener.of((update) => {
      if (update.docChanged && !isInternalUpdateRef.current) {
        const nextVal = update.state.doc.toString();
        if (onChangeRef.current) onChangeRef.current(nextVal);
      }
      if (update.selectionSet || update.docChanged) {
        const head = update.state.selection.main.head;
        const lineObj = update.state.doc.lineAt(head);
        const line = lineObj.number;
        const col = head - lineObj.from + 1;
        if (onCursorChangeRef.current) onCursorChangeRef.current(line, col);
      }
    });

    const state = EditorState.create({
      doc: code || '',
      extensions: [
        basicSetup,
        oneDark,
        langCompRef.current.of(getLanguageExtension(language)),
        themeCompRef.current.of(buildThemeExtension(fontSize)),
        updateListener
      ]
    });

    const view = new EditorView({
      state,
      parent: containerRef.current
    });
    viewRef.current = view;

    const adapter = {
      getSelection: () => {
        const sel = view.state.selection.main;
        const sLine = view.state.doc.lineAt(sel.from);
        const eLine = view.state.doc.lineAt(sel.to);
        return {
          startLineNumber: sLine.number,
          startColumn: sel.from - sLine.from + 1,
          endLineNumber: eLine.number,
          endColumn: sel.to - eLine.from + 1
        };
      },
      getPosition: () => {
        const head = view.state.selection.main.head;
        const lineObj = view.state.doc.lineAt(head);
        return { lineNumber: lineObj.number, column: head - lineObj.from + 1 };
      },
      setPosition: (pos) => {
        if (!pos) return;
        const lineCount = view.state.doc.lines;
        const lineNum = Math.min(Math.max(1, pos.lineNumber), lineCount);
        const lineObj = view.state.doc.line(lineNum);
        const offset = Math.min(lineObj.to, lineObj.from + Math.max(0, pos.column - 1));
        view.dispatch({ selection: { anchor: offset } });
        view.focus();
      },
      executeEdits: (_source, edits) => {
        if (!edits || !edits.length) return;
        const text = edits[0].text ?? '';
        const sel = view.state.selection.main;
        const nextAnchor = sel.from + text.length;
        view.dispatch({
          changes: { from: sel.from, to: sel.to, insert: text },
          selection: { anchor: nextAnchor }
        });
        view.focus();
      },
      trigger: (_source, action) => {
        view.focus();
        if (action === 'undo') undo(view);
        else if (action === 'redo') redo(view);
      },
      getAction: (id) => {
        if (id === 'editor.action.formatDocument') {
          return {
            run: () => {
              const current = view.state.doc.toString();
              const cleaned = current
                .split('\n')
                .map((l) => l.replace(/\s+$/g, ''))
                .join('\n');
              if (cleaned !== current) {
                view.dispatch({
                  changes: { from: 0, to: current.length, insert: cleaned }
                });
              }
            }
          };
        }
        return null;
      },
      focus: () => view.focus(),
      layout: () => view.requestMeasure()
    };

    if (onMountAdapter) onMountAdapter(adapter);

    return () => {
      if (onMountAdapter) onMountAdapter(null);
      view.destroy();
      viewRef.current = null;
    };
  }, []);

  // Sync external code changes (e.g. file switch, template load, paste)
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const current = view.state.doc.toString();
    if ((code || '') !== current) {
      isInternalUpdateRef.current = true;
      view.dispatch({
        changes: { from: 0, to: current.length, insert: code || '' }
      });
      isInternalUpdateRef.current = false;
    }
  }, [code]);

  // Update language dynamically
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    view.dispatch({
      effects: langCompRef.current.reconfigure(getLanguageExtension(language))
    });
  }, [language]);

  // Update font size dynamically
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    view.dispatch({
      effects: themeCompRef.current.reconfigure(buildThemeExtension(fontSize))
    });
  }, [fontSize]);

  return (
    <div
      ref={containerRef}
      style={{
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        background: '#070b14'
      }}
    />
  );
}
