import { readFileSync, renameSync, writeFileSync } from 'node:fs';

function readPage(name) {
  return JSON.parse(readFileSync('content/pages/' + name + '.json', 'utf8'));
}

function updatePage(name, value) {
  const path = 'content/pages/' + name + '.json';
  const temporary = path + '.' + process.pid + '.tmp';
  writeFileSync(temporary, JSON.stringify(value, null, 2) + '\n');
  renameSync(temporary, path);
}

// Keystatic requires the new object shape before it can open legacy data.
const home = readPage('home');
if (home.interests?.some(item => typeof item === 'string')) {
  home.interests = home.interests.map(item => typeof item === 'string' ? { title: item, detail: '' } : item);
  updatePage('home', home);
}

const about = readPage('about');
if (about.projects?.length) {
  const dev = readPage('dev');
  const existing = new Set(dev.projects.map(item => JSON.stringify(item)));
  dev.projects.push(...about.projects.filter(item => !existing.has(JSON.stringify(item))));
  updatePage('dev', dev);
  delete about.projects;
  updatePage('about', about);
}
