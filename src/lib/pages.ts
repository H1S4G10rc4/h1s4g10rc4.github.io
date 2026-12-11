import { readFileSync } from 'node:fs';

type Entry = {
  title: string;
  detail?: string;
  period?: string;
  url?: string;
  figure?: Figure;
};
type Figure = { image?: string | null; alt?: string; caption?: string };
type Pages = {
  home: {
    siteTitle: string; name?: string; roman?: string; role?: string; affiliation?: string;
    bio?: string; interests?: (Entry | string)[]; links?: { label: string; url: string }[];
  };
  about: { overview?: string; history?: Entry[]; skills?: Entry[]; interests?: Entry[]; other?: Entry[] };
  research: { overview?: string; themes?: Entry[]; figure?: Figure; publications?: Entry[]; talks?: Entry[] };
  dev: { overview?: string; projects?: Entry[] };
};

// A preview can arrive before Vite invalidates an imported JSON module.
export function pageData<Name extends keyof Pages>(name: Name): Pages[Name] & { headings?: Record<string, string> } {
  return JSON.parse(readFileSync('content/pages/' + name + '.json', 'utf8'));
}
