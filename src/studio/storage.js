// The same local file API and Markdoc fields that Keystatic uses in its dashboard.
import { parse, stringify } from 'yaml';
import config from '../../keystatic.config';
import { interests, safeUrl } from '../lib/sections';

const encoder = new TextEncoder();
const decoder = new TextDecoder();
const imageName = /^[^/\\]+\.(png|jpe?g|webp|gif|avif|svg)$/i;

async function request(endpoint, body) {
  const response = await fetch('/api/keystatic/' + endpoint, {
    method: body ? 'POST' : 'GET',
    headers: { 'no-cors': '1', 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
    cache: 'no-store',
  });
  if (!response.ok) throw new Error('管理画面に接続できません。編集サーバーの起動を確認してください。');
  return response;
}

async function tree() {
  const response = await request('tree');
  return new Map((await response.json()).map(file => [file.path, file.sha]));
}

async function read(path, files) {
  const sha = files.get(path);
  if (!sha) throw new Error('ファイルが見つかりません。ページを再読み込みしてください。');
  const url = 'blob/' + sha + '/' + path.split('/').map(encodeURIComponent).join('/');
  return new Uint8Array(await (await request(url)).arrayBuffer());
}

function addition(path, bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return { path, contents: btoa(binary) };
}

function serializeArticle(data, body) {
  return encoder.encode('---\n' + stringify(data) + '---\n' + decoder.decode(body));
}

export async function newDraft(slug) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new Error('半角の英小文字・数字・ハイフンで入力してください。');
  const path = 'content/drafts/' + slug + '/index.mdoc';
  await navigator.locks.request(path, async () => {
    const files = await tree();
    if (files.has(path) || files.has('content/posts/' + slug + '/index.mdoc')) {
      throw new Error('このURLは使用中です。別の名前を指定してください。');
    }
    const published = new Date().toLocaleDateString('sv-SE');
    const bytes = serializeArticle({ title: '無題', published, tags: [] }, new Uint8Array());
    await request('update', { additions: [addition(path, bytes)], deletions: [] });
  });
  return '/blog/drafts/' + slug + '/?edit';
}

function researchImages(data) {
  const figures = [data.figure, ...(data.themes || []).map(theme => theme.figure)];
  return new Set(figures.filter(item => item?.image?.startsWith('/media/research/')).map(item => 'public' + item.image));
}

function validate(data) {
  for (const entries of Object.values(data).filter(Array.isArray)) {
    for (const item of entries) {
      if (typeof item !== 'object') continue;
      if (!(item.title ?? item.label)?.trim()) throw new Error('追加した項目の名称を入力してください。');
      if (('label' in item || item.url) && !safeUrl(item.url)) throw new Error('リンク先に https://、http://、mailto: で始まるURLを入力してください。');
    }
  }
  if ('siteTitle' in data && !data.siteTitle.trim()) throw new Error('サイト名を入力してください。');
  if ('published' in data && (!data.published || !data.title.trim())) throw new Error('記事のタイトルと投稿日を入力してください。');
}

export async function openDocument(page, pathname) {
  const article = page === 'blog';
  const parts = pathname.split('/').filter(Boolean);
  const slug = article ? decodeURIComponent(parts.at(-1)) : undefined;
  const collection = parts[1] === 'drafts' ? 'drafts' : 'posts';
  const directory = 'content/' + collection;
  const folder = directory + '/' + slug + '/';
  const path = article ? folder + 'index.mdoc' : 'content/pages/' + page + '.json';
  const files = await tree();
  const source = decoder.decode(await read(path, files));
  const assets = new Map();
  const media = 'public/media/inline/' + page;
  const images = new Map();
  let data;
  let body;
  let field;
  let tracked = new Set();
  if (article) {
    const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
    if (!match) throw new Error('記事のヘッダーを読み込めません。管理画面で確認してください。');
    data = parse(match[1]);
    field = config.collections[collection].schema.body;
    const pictures = new Map();
    for (const name of files.keys()) {
      if (!name.startsWith(folder) || !imageName.test(name.slice(folder.length))) continue;
      pictures.set(name.slice(folder.length), await read(name, files));
    }
    body = field.parse(undefined, {
      content: encoder.encode(source.slice(match[0].length)), slug,
      other: new Map(), external: new Map([[directory, pictures]]),
    });
    // Only files referenced by this entry may be removed on a later save.
    for (const [name, bytes] of field.serialize(body, { slug }).external.get(directory) || []) {
      tracked.add(folder + name);
      assets.set(folder + name, bytes);
    }
  } else {
    data = JSON.parse(source);
    if (page === 'home') data.interests = interests(data.interests);
    if (page === 'research') tracked = researchImages(data);
    // Only manage images that this page itself referenced when it was opened.
    await Promise.all([...files.keys()].filter(path =>
      path.startsWith(media + '/') && source.includes(path.slice('public'.length))
    ).map(async path => {
      const name = path.slice(media.length + 1);
      if (!imageName.test(name)) return;
      images.set(name, await read(path, files));
      tracked.add(path);
    }));
  }

  const document = {
    data, body, assets, page, media, images,
    async save() {
      validate(data);
      let content;
      const referenced = researchImages(data);
      const pending = new Map();
      if (article) {
        const serialized = field.serialize(document.body, { slug });
        content = serializeArticle(data, serialized.content);
        for (const [name, bytes] of serialized.external.get(directory) || []) {
          if (!imageName.test(name)) throw new Error('画像のファイル名または形式を確認してください。');
          referenced.add(folder + name);
          if (assets.get(folder + name) !== bytes) pending.set(folder + name, bytes);
        }
      } else {
        const json = JSON.stringify(data, null, 2) + '\n';
        content = encoder.encode(json);
        for (const name of referenced) if (assets.has(name)) pending.set(name, assets.get(name));
        for (const [name, bytes] of images) {
          if (!imageName.test(name)) throw new Error('画像のファイル名または形式を確認してください。');
          const path = media + '/' + name;
          if (!json.includes(path.slice('public'.length))) continue;
          referenced.add(path);
          if (!tracked.has(path)) pending.set(path, bytes);
        }
      }
      const deletions = [...tracked].filter(name => !referenced.has(name)).map(path => ({ path }));
      const additions = Array.from(pending, ([name, bytes]) => addition(name, bytes));
      additions.push(addition(path, content));
      await navigator.locks.request(path, async () => {
        const latest = await tree();
        for (const name of [path, ...referenced, ...tracked]) {
          if (files.get(name) !== latest.get(name)) {
            throw new Error('別の画面で更新されました。入力内容をコピーしてから再読み込みしてください。');
          }
        }
        const result = await request('update', { additions, deletions });
        const updated = new Map((await result.json()).map(file => [file.path, file.sha]));
        for (const name of [path, ...referenced, ...tracked]) files.set(name, updated.get(name));
        for (const [name, bytes] of pending) {
          if (article) assets.set(name, bytes);
          else assets.delete(name);
        }
        for (const removed of deletions) assets.delete(removed.path);
        tracked = referenced;
      });
    },
  };
  return document;
}
