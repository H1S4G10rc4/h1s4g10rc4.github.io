export const sections = {
  home: { interests: '関心領域' },
  about: { history: '学歴・研究歴・職歴', skills: '技術・スキル', interests: '関心のあること', other: 'その他の経歴' },
  research: { themes: '研究テーマ', interests: '関心領域', publications: '論文・プレプリント', talks: '学会発表' },
  dev: { projects: '開発実績・個人プロジェクト' },
};

// Clipboard images often share a name such as image.png.
export function imageFilename(filename: string) {
  const extension = filename.match(/\.(png|jpe?g|gif|webp|avif|svg)$/i)?.[1];
  if (!extension) throw new Error('PNG、JPEG、GIF、WebP、AVIF、SVGの画像を選んでください。');
  return crypto.randomUUID() + '.' + extension.toLowerCase();
}

export function richOptions(page?: string) {
  const publicPath = '/media/inline/' + page;
  return {
    image: page ? { directory: 'public' + publicPath, publicPath, transformFilename: imageFilename } : false,
    heading: [2, 3], table: false, divider: false,
  } as const;
}

export function interests(items: (string | { title: string; detail?: string })[] = []) {
  return items.map(item => typeof item === 'string' ? { title: item } : item);
}

export function safeUrl(value?: string | null) {
  if (!value) return undefined;
  try {
    const url = new URL(value);
    if (['https:', 'http:', 'mailto:'].includes(url.protocol)) return value;
  } catch {
    return undefined;
  }
}

export const pageTitles = { about: '経歴', research: '研究', dev: '開発', blog: 'ブログ' };
export const recentTitle = '最近の記事';
