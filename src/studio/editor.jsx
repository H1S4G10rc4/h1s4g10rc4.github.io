import React, { createContext, useContext, useEffect, useReducer, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { createPortal } from 'react-dom';
import { pageTitles, recentTitle, sections } from '../lib/sections';
import { newDraft, openDocument } from './storage';
import { FormatBar, RichText } from './RichText';
import './editor.css';

const studio = document.getElementById('studio');
const page = studio.dataset.page;
const mount = document.getElementById('document');
const current = location.pathname;
const aboutName = document.querySelector('.page-intro > p')?.textContent;
const isPost = page === 'blog' && mount.matches('article');
const blogIndex = page === 'blog' && !isPost;
const recent = document.getElementById('recent-title');
const Editing = createContext(null);

function Field({ item, name, label, type = 'text', ...rest }) {
  const { change, activate } = useContext(Editing);
  return <input type={type} aria-label={label} placeholder={label} defaultValue={item[name] ?? ''}
    onFocus={() => activate(null)}
    onChange={event => {
      const value = event.target.value;
      if (!value && (name === 'updated' || name === 'url')) delete item[name];
      else item[name] = value;
      if (!event.nativeEvent.isComposing) change();
    }} onCompositionEnd={change} {...rest} />;
}

function Heading({ name, fallback }) {
  const { model, activate, change } = useContext(Editing);
  return <input aria-label={fallback + 'の見出し'} placeholder={fallback}
    defaultValue={model.data.headings?.[name] || fallback}
    onFocus={() => activate(null)} onCompositionEnd={change}
    onChange={event => {
      const headings = model.data.headings ??= {};
      const value = event.target.value.trim();
      if (value && value !== fallback) headings[name] = value;
      else delete headings[name];
      if (!event.nativeEvent.isComposing) change();
    }} />;
}

function Paragraph({ item, name = 'detail', label = '説明', article }) {
  const { model, activate, change } = useContext(Editing);
  return <RichText model={model} item={item} field={name} article={article} label={label}
    activate={activate} onChange={change} />;
}

function Picture({ item }) {
  const { model, change } = useContext(Editing);
  const file = useRef(null);
  const [preview, setPreview] = useState(item.figure?.image);
  useEffect(() => () => {
    if (preview?.startsWith('blob:')) URL.revokeObjectURL(preview);
  }, [preview]);

  async function select(event) {
    const image = event.target.files[0];
    if (!image) return;
    if (!/\.(png|jpe?g|gif|webp|avif|svg)$/i.test(image.name)) {
      window.alert('PNG・JPEG・GIF・WebP・AVIF・SVGの画像を選んでください。');
      return;
    }
    const path = '/media/research/' + crypto.randomUUID() + '.' + image.name.split('.').pop().toLowerCase();
    model.assets.set('public' + path, new Uint8Array(await image.arrayBuffer()));
    item.figure = { ...item.figure, image: path };
    setPreview(URL.createObjectURL(image));
    change();
  }
  return <div className="figure-edit">
    <input ref={file} type="file" hidden accept="image/*" onChange={select} />
    {preview && <>
      <img src={preview} alt={item.figure.alt || ''} />
      <Field item={item.figure} name="alt" label="画像の代替テキスト" />
      <Field item={item.figure} name="caption" label="図の説明" />
    </>}
    <button type="button" onClick={() => file.current.click()}>{preview ? '図を差し替える' : '図を追加'}</button>
    {preview && <button type="button" onClick={() => {
      delete item.figure;
      file.current.value = '';
      setPreview(null);
      change();
    }}>図を削除</button>}
  </div>;
}

const keys = new WeakMap();
function rowKey(item) {
  if (!keys.has(item)) keys.set(item, crypto.randomUUID());
  return keys.get(item);
}

function Entries({ data, name, title }) {
  const { change } = useContext(Editing);
  const [, redraw] = useReducer(n => n + 1, 0);
  const items = data[name] ??= [];
  const contact = name === 'links';
  const simple = page === 'home' || (page === 'research' && name === 'interests');
  const label = contact ? 'リンク名' : simple ? '分野名' : name === 'themes' ? '研究テーマ名' : '名称';
  const addLabel = name === 'themes' ? '研究を追加' : name === 'projects' ? 'プロジェクトを追加' : title + 'を追加';
  function update() {
    redraw();
    change();
  }
  function move(index, offset) {
    const [item] = items.splice(index, 1);
    items.splice(index + offset, 0, item);
    update();
  }
  return <section className={contact ? 'edit-links' : 'register'}>
    {!contact && <h2><Heading name={name} fallback={title} /></h2>}
    {page === 'home' && name === 'interests' &&
      <p className="muted quiet-link">説明の全文と画像は研究ページに表示されます。</p>}
    {items.map((item, i) => <div className="edit-row" key={rowKey(item)} id={rowKey(item)}>
      {!simple && <div className="mono"><Field item={item} name="period" label="時期・年" /></div>}
      <h3><Field item={item} name={contact ? 'label' : 'title'} label={label} /></h3>
      {!contact && <Paragraph item={item} label={simple ? 'この分野の説明' : '説明'} />}
      {(!simple || contact) && <div className="quiet-link">
        <Field item={item} name="url" type="url" label="リンク先のURL" />
      </div>}
      {name === 'themes' && <Picture item={item} />}
      <div className="item-actions">
        {items.length > 1 && <>
          <button disabled={!i} onClick={() => move(i, -1)}>上へ</button>
          <button disabled={i === items.length - 1} onClick={() => move(i, 1)}>下へ</button>
        </>}
        <button onClick={() => {
          if (Object.values(item).some(Boolean) && !window.confirm('この項目を削除しますか？')) return;
          items.splice(i, 1);
          update();
        }}>削除</button>
      </div>
    </div>)}
    <button onClick={() => {
      const item = contact ? { label: '', url: '' } : { title: '', detail: '' };
      items.push(item);
      update();
      requestAnimationFrame(() => document.getElementById(rowKey(item))?.querySelector('h3 input')?.focus());
    }}>{addLabel}</button>
  </section>;
}

function FixedPage({ data, shared }) {
  if (blogIndex) return <h1><Heading name="blog" fallback={pageTitles.blog} /></h1>;
  return <>
    {page === 'home' ? <section className="introduction">
      <header className="profile">
        <div>
          <div className="name">
            <h1><Field item={data} name="name" label="表示名" /></h1>
            <Field item={data} name="roman" label="英字表記" />
          </div>
          <div className="position">
            <Field item={data} name="affiliation" label="所属" />
            <Field item={data} name="role" label="肩書き" />
          </div>
        </div>
        <Entries data={data} name="links" title="リンク" />
      </header>
      <Paragraph item={data} name="bio" label="自己紹介" />
    </section> : <header className="page-intro">
      <h1><Heading name="title" fallback={pageTitles[page]} /></h1>
      {page === 'about' && aboutName && <p>{aboutName}</p>}
      <Paragraph item={data} name="overview" label="紹介文" />
      {page === 'research' && data.figure?.image && <Picture item={data} />}
    </header>}
    {Object.entries(sections[page]).map(([name, title]) =>
      shared && name === 'interests'
        ? <Editing.Provider key={name} value={shared}>
            <Entries data={shared.model.data} name={name} title={title} />
          </Editing.Provider>
        : <Entries key={name} data={data} name={name} title={title} />)}
  </>;
}

function Article({ model }) {
  const { data } = model;
  const { change } = useContext(Editing);
  return <>
    <header className="page-intro">
      <h1><Field item={data} name="title" label="記事タイトル" /></h1>
      <div className="dates">
        <label>投稿日<Field item={data} name="published" label="投稿日" type="date" /></label>
        <label>更新日<Field item={data} name="updated" label="更新日" type="date" /></label>
        <label>タグ<input aria-label="タグ" defaultValue={data.tags?.join(', ')} placeholder="カンマ区切り"
          onChange={event => {
            data.tags = event.target.value.split(/[,、，]/).map(item => item.trim()).filter(Boolean);
            change();
          }} /></label>
      </div>
    </header>
    <div className="post-body"><Paragraph article={model} label="記事本文" /></div>
  </>;
}

function Editor({ model, home }) {
  const [active, activate] = useReducer((_, view) => ({ view }), {});
  const [status, setStatus] = useState('このMacで編集中');
  const [error, setError] = useState('');
  const queue = useRef({ dirty: new Set(), pending: null, timer: null }).current;

  function change(source) {
    queue.dirty.add(source);
    setStatus('未保存');
    setError('');
    clearTimeout(queue.timer);
    queue.timer = setTimeout(save, 700);
  }

  function save() {
    clearTimeout(queue.timer);
    if (queue.pending) return queue.pending;
    queue.pending = (async () => {
      while (queue.dirty.size) {
        const [source] = queue.dirty;
        queue.dirty.delete(source);
        setStatus('保存中…');
        try {
          await source.save();
        } catch (reason) {
          queue.dirty.add(source);
          throw reason;
        }
        queue.updated = Date.now();
      }
      setError('');
      setStatus('このMacに保存済み');
      return true;
    })().catch(reason => {
      setError(reason.message || '保存できませんでした。');
      return false;
    }).finally(() => { queue.pending = null; });
    return queue.pending;
  }

  useEffect(() => {
    function warn(event) {
      if (queue.dirty.size || queue.pending) {
        event.preventDefault();
        event.returnValue = '';
      }
    }
    function shortcut(event) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 's') {
        event.preventDefault();
        save();
      }
    }
    async function navigate(event) {
      const link = event.target.closest('a');
      if (!link || event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey) return;
      if (link.closest('.ProseMirror')) {
        event.preventDefault();
        return;
      }
      if (link.origin !== location.origin || link.target === '_blank' || link.hash) return;
      event.preventDefault();
      if (!await save()) return;
      // Astro refreshes the blog collection asynchronously after a Markdoc edit.
      if (isPost && queue.updated) {
        const remaining = 800 - (Date.now() - queue.updated);
        if (remaining > 0) await new Promise(resolve => setTimeout(resolve, remaining));
      }
      if (!queue.dirty.size && !queue.pending) location.assign(link.href);
    }
    window.addEventListener('beforeunload', warn);
    document.addEventListener('click', navigate);
    document.addEventListener('keydown', shortcut);
    return () => {
      window.removeEventListener('beforeunload', warn);
      document.removeEventListener('click', navigate);
      document.removeEventListener('keydown', shortcut);
    };
  }, []);

  const context = source => ({ model: source, activate, change: () => change(source) });
  return <Editing.Provider value={context(model)}>
    <div className="studio-actions">
      <button onClick={save}>保存</button>
      {blogIndex && <NewDraft save={save} />}
      <a href={current}>プレビュー</a>
      <a href="/keystatic/">管理画面</a>
      <output role="status" data-error={error || undefined}>{error || status}</output>
    </div>
    {!blogIndex && <FormatBar view={active.view} article={isPost} />}
    {recent && createPortal(<Heading name="recent" fallback={recentTitle} />, recent)}
    {createPortal(isPost ? <Article model={model} /> : <FixedPage data={model.data} shared={home && context(home)} />, mount)}
  </Editing.Provider>;
}

function NewDraft({ save }) {
  async function create() {
    if (!await save()) return;
    const slug = window.prompt('新しい下書きのURL用の名前を入力してください（例：first-post）。');
    if (!slug) return;
    try {
      const url = await newDraft(slug);
      for (let attempt = 0; attempt < 12; attempt++) {
        await new Promise(resolve => setTimeout(resolve, 250));
        if ((await fetch(url)).ok) {
          location.assign(url);
          return;
        }
      }
      location.reload();
    } catch (error) { window.alert(error.message); }
  }
  return <button onClick={create}>下書きを作成</button>;
}

async function start() {
  document.querySelectorAll('nav a, .post-list a').forEach(link => { link.search = '?edit'; });
  const root = createRoot(studio);
  try {
    // Both pages edit the same interests in the home document.
    const [model, home] = await Promise.all([
      openDocument(blogIndex ? 'home' : page, current),
      page === 'research' ? openDocument('home', '/') : null,
    ]);
    mount.replaceChildren();
    recent?.replaceChildren();
    root.render(<Editor model={model} home={home} />);
  } catch (error) {
    root.render(<p role="alert">{error.message} <a href="/keystatic/">管理画面</a></p>);
  }
}

start();
