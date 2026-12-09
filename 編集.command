#!/bin/bash
set -e
cd "$(dirname "$0")"
export PATH="/opt/homebrew/opt/node@24/bin:/usr/local/opt/node@24/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
[[ -d node_modules ]] || npm ci
npm run dev -- --background
port=$(node -p "require('./.astro/dev.json').port")
exec open "http://127.0.0.1:$port/keystatic/"
