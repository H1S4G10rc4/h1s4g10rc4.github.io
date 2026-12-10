import { collection, config, fields, singleton } from '@keystatic/core';
import { block, inline } from '@keystatic/core/content-components';
import { richOptions, sections } from './src/lib/sections';

const text = (label: string, multiline = false) => fields.text({ label, multiline });
const required = (label: string) => fields.text({ label, validation: { isRequired: true } });
const strings = (label: string) => fields.array(required('項目'), {
  label, itemLabel: ({ value }) => value,
});
const rich = (label: string) => fields.markdoc.inline({ label, options: richOptions });
const figure = (folder: string) => fields.object({
  image: fields.image({ label: '画像', directory: 'public/media/' + folder, publicPath: '/media/' + folder + '/' }),
  alt: text('代替テキスト'), caption: text('図の説明'),
}, { label: '図・写真' });

const entries = (label: string, withFigure = false) => fields.array(fields.object({
  title: required('名称'), detail: rich('説明'), period: text('時期・年'),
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
        options: { image: { directory: draft ? 'content/drafts' : 'content/posts', publicPath: '..' } },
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
      label: 'Home · プロフィール', path: 'content/pages/home', format: 'json', previewUrl: '/',
      schema: {
        siteTitle: required('サイト名（ブラウザのタブに表示）'), name: text('表示名'), roman: text('英字表記など'),
        role: text('肩書き'), affiliation: text('所属'), bio: rich('自己紹介'),
        interests: fields.array(fields.object({ title: required('分野名'), detail: rich('説明') }), {
          label: sections.home.interests, itemLabel: ({ fields }) => fields.title.value,
        }),
        links: fields.array(fields.object({ label: required('表示名'), url: fields.url({ label: 'URL（メールは mailto:）', validation: { isRequired: true } }) }),
          { label: '連絡先・外部リンク', itemLabel: ({ fields }) => fields.label.value }),
      },
    }),
    research: singleton({
      label: 'Research · 研究', path: 'content/pages/research', format: 'json', previewUrl: '/research/',
      schema: {
        overview: rich('研究概要'), themes: entries(sections.research.themes, true), figure: figure('research'),
        publications: entries('論文・プレプリント'), talks: entries('学会発表'),
      },
    }),
    about: singleton({
      label: 'About · 経歴', path: 'content/pages/about', format: 'json', previewUrl: '/about/',
      schema: {
        overview: rich('紹介文'), history: entries('学歴・研究歴・職歴'), skills: entries(sections.about.skills),
        interests: entries(sections.about.interests), other: entries(sections.about.other),
      },
    }),
    dev: singleton({
      label: 'Dev · 開発', path: 'content/pages/dev', format: 'json', previewUrl: '/dev/',
      schema: { overview: rich('開発の概要'), projects: entries(sections.dev.projects) },
    }),
  },
  collections: { drafts: posts(true), posts: posts(false) },
});
