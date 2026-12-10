#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
if [[ "$(git branch --show-current)" != main ]]; then
  echo '公開は main ブランチで実行してください。' >&2
  exit 1
fi
git remote get-url origin >/dev/null
if ! git diff --cached --quiet; then
  echo 'ステージ済みの変更があります。内容を確認してコミットしてから公開してください。' >&2
  exit 1
fi
npm run build
# Stage only CMS documents and image formats, including deleted files.
shopt -s nocasematch
paths=()
while IFS= read -r -d '' path; do
  case "$path" in
    content/pages/home.json|content/pages/dev.json|content/pages/research.json|content/pages/about.json|content/posts/*/index.mdoc)
      paths+=("$path") ;;
    content/posts/*/*|public/media/*)
      if [[ "$path" =~ \.(png|jpe?g|gif|webp|avif|svg|bmp|tiff?|ico)$ ]]; then
        paths+=("$path")
      fi ;;
  esac
done < <(git ls-files --modified --deleted --others --exclude-standard -z -- content/pages content/posts public/media)
if (( ${#paths[@]} )); then
  git add -A -- "${paths[@]}"
  git diff --cached --check
  git diff --cached --stat
  git commit -m "Update site content"
fi
git push -u origin main
