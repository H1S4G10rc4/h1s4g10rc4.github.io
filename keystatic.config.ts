import { collection, config, fields, singleton } from '@keystatic/core';
import { block, inline } from '@keystatic/core/content-components';

const text = (label: string, multiline = false) => fields.text({ label, multiline });
const required = (label: string) => fields.text({ label, validation: { isRequired: true } });
const strings = (label: string) => fields.array(required('項目'), {
  label, itemLabel: ({ value }) => value,
});
const entries = (label: string) => fields.array(fields.object({
  title: required('名称'), detail: text('説明', true), period: text('時期・年'),
  url: fields.url({ label: '関連リンク' }),
}), { label, itemLabel: ({ fields }) => fields.title.value });

const figure = (folder: string) => fields.object({
  image: fields.image({ label: '画像', directory: 'public/media/' + folder, publicPath: '/media/' + folder + '/' }),
  alt: text('代替テキスト'), caption: text('図の説明'),
}, { label: '図・写真' });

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
  ui: { brand: { name: '個人サイト' }, navigation: { ページ: ['home', 'research', 'about'], ブログ: ['drafts', 'posts'] } },
  singletons: {
    home: singleton({
      label: 'Home · プロフィール', path: 'content/pages/home', format: 'json', previewUrl: '/',
      schema: {
        siteTitle: required('サイト名'), name: required('表示名'), roman: text('英字表記など'),
        role: text('肩書き'), affiliation: text('所属'), bio: text('自己紹介', true),
        interests: strings('研究上の関心'),
        links: fields.array(fields.object({ label: required('表示名'), url: fields.url({ label: 'URL（メールは mailto:）', validation: { isRequired: true } }) }),
          { label: '連絡先・外部リンク', itemLabel: ({ fields }) => fields.label.value }),
        figure: figure('home'),
      },
    }),
    research: singleton({
      label: 'Research · 研究', path: 'content/pages/research', format: 'json', previewUrl: '/research/',
      schema: {
        overview: text('研究概要', true), themes: entries('研究テーマ'), figure: figure('research'),
        publications: entries('論文・プレプリント'), talks: entries('学会発表'),
      },
    }),
    about: singleton({
      label: 'About · 経歴', path: 'content/pages/about', format: 'json', previewUrl: '/about/',
      schema: {
        history: entries('学歴・研究歴・職歴'), skills: entries('技術・スキル'),
        interests: entries('関心のあること'), projects: entries('開発実績・個人プロジェクト'), other: entries('その他の経歴'),
      },
    }),
  },
  collections: { drafts: posts(true), posts: posts(false) },
});
