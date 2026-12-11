export const sections = {
  home: { interests: '関心領域' },
  about: { history: '経歴', skills: '技術・スキル', interests: '関心のあること', other: 'その他の経歴' },
  research: { themes: '研究テーマ', interests: '関心領域', publications: '論文・プレプリント', talks: '学会発表' },
  dev: { projects: '開発実績・個人プロジェクト' },
};

export const richOptions = {
  image: false, heading: [2, 3], table: false, divider: false,
} as const;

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
