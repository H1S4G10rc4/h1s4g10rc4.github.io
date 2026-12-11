import { collection, config, fields, singleton } from '@keystatic/core';
import { block, inline } from '@keystatic/core/content-components';
import { imageFilename, recentTitle, richOptions, sections } from './src/lib/sections';

const text = (label: string, multiline = false) => fields.text({ label, multiline });
const required = (label: string) => fields.text({ label, validation: { isRequired: true } });
const strings = (label: string) => fields.array(required('項目'), {
  label, itemLabel: ({ value }) => value,
});
const headings = (labels: Record<string, string>) => fields.object(
  Object.fromEntries(Object.entries(labels).map(([key, label]) => [key, text(label)])),
  { label: '見出し（空欄で元の表記に戻す）' },
);
const rich = (label: string, page?: string) => fields.markdoc.inline({ label, options: richOptions(page) });
const figure = (folder: string) => fields.object({
  image: fields.image({ label: '画像', directory: 'public/media/' + folder, publicPath: '/media/' + folder + '/' }),
  alt: text('代替テキスト'), caption: text('図の説明'),
}, { label: '図・写真' });

const entries = (page: string, label: string, withFigure = false) => fields.array(fields.object({
  title: required('名称'), detail: rich('説明', page), period: text('時期・年'),
  url: fields.url({ label: '関連リンク' }),
  ...(withFigure ? { figure: figure('research') } : {}),
}), { label, itemLabel: ({ fields }) => fields.title.value });

const formula = { label: 'LaTeX', schema: { tex: required('数式（LaTeX）') } };

function posts(draft: boolean) {
  return collection({
    label: draft ? '下書き（このMacのみ）' : '公開用の記事',
    path: draft ? 'content/drafts/*/index' : 'content/posts/*/index',
    previewUrl: draft ? '/blog/drafts/{slug}/' : '/blog/{slug}/',
    slugField: 'title', format: { contentField: 'body' }, entryLayout: 'content',
    schema: {
      title: fields.slug({
        name: { label: '記事タイトル' },
        slug: { label: 'URL用の名前', description: '半角の英小文字・数字・ハイフンで入力します。',
          validation: { pattern: { regex: /^[a-z0-9]+(?:-[a-z0-9]+)*$/, message: '例：field-notes' } } },
      }),
      published: fields.date({ label: '投稿日', defaultValue: { kind: 'today' }, validation: { isRequired: true } }),
      updated: fields.date({ label: '更新日' }),
      tags: strings('タグ'),
      body: fields.markdoc({ label: '本文',
        options: { image: { directory: draft ? 'content/drafts' : 'content/posts', publicPath: '..', transformFilename: imageFilename } },
        components: {
        equation: block({ ...formula, label: '独立した数式' }),
        math: inline({ ...formula, label: '文中の数式' }),
      } }),
    },
  });
}

export default config({
  storage: { kind: 'local' }, locale: 'ja-JP',
  ui: { brand: { name: '個人サイト' }, navigation: { ページ: ['home', 'about', 'research', 'dev'], ブログ: ['drafts', 'posts'] } },
  singletons: {
    home: singleton({
      label: 'ホーム・プロフィール', path: 'content/pages/home', format: 'json', previewUrl: '/',
      schema: {
        headings: headings({ ...sections.home, recent: recentTitle, blog: 'ブログの見出し' }),
        siteTitle: required('サイト名（ブラウザのタブに表示）'), name: text('表示名'), roman: text('英字表記など'),
        role: text('肩書き'), affiliation: text('所属'), bio: rich('自己紹介'),
        interests: fields.array(fields.object({ title: required('分野名'), detail: rich('説明', 'home') }), {
          label: sections.home.interests, itemLabel: ({ fields }) => fields.title.value,
        }),
        links: fields.array(fields.object({ label: required('表示名'), url: fields.url({ label: 'URL（メールは mailto:）', validation: { isRequired: true } }) }),
          { label: '連絡先・外部リンク', itemLabel: ({ fields }) => fields.label.value }),
      },
    }),
    research: singleton({
      label: '研究', path: 'content/pages/research', format: 'json', previewUrl: '/research/',
      schema: {
        headings: headings({ title: 'ページの見出し', themes: sections.research.themes,
          publications: sections.research.publications, talks: sections.research.talks }),
        overview: rich('研究概要', 'research'), themes: entries('research', sections.research.themes, true), figure: figure('research'),
        publications: entries('research', '論文・プレプリント'), talks: entries('research', '学会発表'),
      },
    }),
    about: singleton({
      label: '経歴', path: 'content/pages/about', format: 'json', previewUrl: '/about/',
      schema: {
        headings: headings({ title: 'ページの見出し', ...sections.about }),
        overview: rich('紹介文', 'about'), history: entries('about', '学歴・研究歴・職歴'), skills: entries('about', sections.about.skills),
        interests: entries('about', sections.about.interests), other: entries('about', sections.about.other),
      },
    }),
    dev: singleton({
      label: '開発', path: 'content/pages/dev', format: 'json', previewUrl: '/dev/',
      schema: {
        headings: headings({ title: 'ページの見出し', ...sections.dev }),
        overview: rich('開発の概要', 'dev'), projects: entries('dev', sections.dev.projects),
      },
    }),
  },
  collections: { drafts: posts(true), posts: posts(false) },
});
