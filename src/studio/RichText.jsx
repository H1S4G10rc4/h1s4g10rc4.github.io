import React, { useLayoutEffect, useRef } from 'react';
import { fields } from '@keystatic/core';
import { EditorView } from 'prosemirror-view';
import { setBlockType, toggleMark } from 'prosemirror-commands';
import { undo, redo } from 'prosemirror-history';
import { richOptions, safeUrl } from '../lib/sections';
import 'prosemirror-view/style/prosemirror.css';

function link(view) {
  const { state } = view;
  const { $from, empty } = state.selection;
  let { from, to } = state.selection;
  const type = state.schema.marks.link;
  const current = type.isInSet($from.marks());
  if (empty && current) {
    while (from > $from.start() && state.doc.rangeHasMark(from - 1, from, type)) from--;
    while (to < $from.end() && state.doc.rangeHasMark(to, to + 1, type)) to++;
  }
  const href = window.prompt('リンク先を入力してください。空欄にするとリンクを解除します。', current?.attrs.href || 'https://');
  if (href == null) return;
  if (href && !safeUrl(href)) return window.alert('URLを確認してください。');
  const tr = state.tr;
  if (from === to && href) {
    tr.insertText(href, from);
    to = from + href.length;
  }
  tr.removeMark(from, to, type);
  if (href) tr.addMark(from, to, type.create({ href }));
  view.dispatch(tr);
  view.focus();
}

function formulaNode(node, view, position) {
  const dom = document.createElement(node.type.name === 'math' ? 'span' : 'div');
  dom.className = 'formula';
  const tex = node.attrs.props.value.tex;
  dom.textContent = tex;
  import('katex').then(({ default: katex }) => {
    katex.render(tex, dom, { displayMode: node.type.name === 'equation', throwOnError: false });
  });
  dom.ondblclick = () => {
    const value = window.prompt('数式（LaTeX）', tex);
    if (value) view.dispatch(view.state.tr.setNodeMarkup(position(), undefined, formulaProps(value)));
  };
  return { dom };
}

function formulaProps(tex) {
  return { props: { value: { tex }, extraFiles: [] } };
}

export function RichText({ model, item, field, label, article, onChange, activate }) {
  const mount = useRef(null);
  useLayoutEffect(() => {
    const rich = fields.markdoc.inline({
      label, options: richOptions(field === 'bio' ? undefined : model.page),
    });
    const state = article?.body ?? rich.parse(item[field] || '', {
      slug: undefined, other: new Map(), external: new Map([[model.media, model.images]]),
    });
    const view = new EditorView(mount.current, {
      state,
      attributes: { role: 'textbox', 'aria-multiline': 'true', 'aria-label': label },
      nodeViews: { math: formulaNode, equation: formulaNode },
      handleDOMEvents: {
        focus(editor) { activate(editor); },
        compositionend() { queueMicrotask(onChange); },
        dblclick(editor, event) {
          if (!event.target.matches('img[data-filename]')) return false;
          const pos = editor.posAtDOM(event.target, 0);
          const node = editor.state.doc.nodeAt(pos);
          if (node?.type.name !== 'image') return false;
          event.preventDefault();
          const alt = window.prompt('画像の代替テキスト', node.attrs.alt || '');
          if (alt !== null) editor.dispatch(editor.state.tr.setNodeMarkup(pos, undefined, { ...node.attrs, alt }));
          return true;
        },
      },
      handleKeyDown(editor, event) {
        if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
          link(editor);
          return true;
        }
        return false;
      },
      dispatchTransaction(transaction) {
        const next = this.state.apply(transaction);
        this.updateState(next);
        if (this.hasFocus()) activate(this);
        if (!transaction.docChanged) return;
        if (article) article.body = next;
        else {
          const { value, external } = rich.serialize(next, { slug: undefined });
          item[field] = value;
          for (const [name, bytes] of external.get(model.media) || []) model.images.set(name, bytes);
        }
        if (!this.composing) onChange();
      },
    });
    return () => view.destroy();
  }, [model, item, field, article]);
  return <div className="writing" data-placeholder={label} ref={mount} />;
}

export function FormatBar({ view, article }) {
  const active = view && !view.isDestroyed ? view : null;
  function command(action) {
    if (!active) return;
    active.focus();
    action(active.state, active.dispatch, active);
  }
  function tool(label, callback, pressed, disabled = false) {
    return <button type="button" disabled={!active || disabled} aria-pressed={pressed} onMouseDown={event => event.preventDefault()}
      onClick={callback}>{label}</button>;
  }
  function mark(label, name) {
    const state = active?.state;
    const type = state?.schema.marks[name];
    const selected = state && (state.selection.empty
      ? type.isInSet(state.storedMarks || state.selection.$from.marks()) != null
      : state.doc.rangeHasMark(state.selection.from, state.selection.to, type));
    return tool(label, () => command(toggleMark(type)), selected);
  }
  function block(name, attrs) {
    command(setBlockType(active.state.schema.nodes[name], attrs));
  }
  const current = active?.state.selection.$from.parent;
  function insertFormula(name) {
    const value = window.prompt('数式（LaTeX）');
    if (!value) return;
    const { state } = active;
    active.dispatch(state.tr.replaceSelectionWith(state.schema.nodes[name].create(formulaProps(value))));
    active.focus();
  }
  return <div className="format" role="toolbar" aria-label="本文の書式">
    {tool('元に戻す', () => command(undo))}
    {tool('やり直す', () => command(redo))}
    {tool('本文', () => block('paragraph'), current?.type.name === 'paragraph')}
    {tool('見出し', () => block('heading', { level: 2 }), current?.attrs.level === 2)}
    {tool('小見出し', () => block('heading', { level: 3 }), current?.attrs.level === 3)}
    {mark('太字', 'bold')}
    {mark('斜体', 'italic')}
    {tool('リンク', () => link(active))}
    {tool('箇条書き', () => {
      const list = active.state.schema.nodes.unordered_list;
      command(list.spec.insertMenu.command(list));
    })}
    {tool('コード', () => block('code_block'))}
    {tool('画像', () => {
      const image = active.state.schema.nodes.image;
      command(image.spec.insertMenu.command(image));
    }, undefined, !active?.state.schema.nodes.image)}
    {article && <>
      {tool('文中数式', () => insertFormula('math'))}
      {tool('独立数式', () => insertFormula('equation'))}
    </>}
  </div>;
}
