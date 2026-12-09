import { execFileSync } from 'node:child_process';
import { readFile, appendFile, mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';

// Keystatic reads .gitignore when listing entries. Git's local excludes keep
// drafts editable in the CMS while protecting them from ordinary git add.
const file = execFileSync('git', ['rev-parse', '--git-path', 'info/exclude'], { encoding: 'utf8' }).trim();
await mkdir(dirname(file), { recursive: true });
const rules = await readFile(file, 'utf8').catch(error => {
  if (error.code === 'ENOENT') return '';
  throw error;
});
if (!rules.split(/\r?\n/).includes('/content/drafts/')) {
  await appendFile(file, '\n/content/drafts/\n');
}
execFileSync('git', ['check-ignore', '-q', 'content/drafts/probe/index.mdoc']);
