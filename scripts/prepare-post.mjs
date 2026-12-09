import { access, mkdir, rename, readdir } from 'node:fs/promises';

const slug = process.argv[2];
if (!slug) {
  const drafts = await readdir('content/drafts', { withFileTypes: true }).catch(error => {
    if (error.code === 'ENOENT') return [];
    throw error;
  });
  console.log('npm run prepare:post -- 記事のURL用の名前');
  console.log('下書き一覧', drafts.filter(entry => entry.isDirectory()).map(entry => entry.name));
  process.exit(0);
}
if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new Error('記事のURL用の名前を指定してください。');
const source = 'content/drafts/' + slug;
const destination = 'content/posts/' + slug;
await access(source + '/index.mdoc');
await mkdir('content/posts', { recursive: true });
try {
  await access(destination);
  throw new Error('同じ名前の公開記事があります。下書きのURL用の名前を変更してください。');
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}
await rename(source, destination);
console.log('本文と画像を公開用の記事に移しました。プレビューで確認してから公開してください。');
