#!/bin/bash
set -e
cd "$(dirname "$0")"
export PATH="/opt/homebrew/opt/node@24/bin:/usr/local/opt/node@24/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
if [[ $# -gt 0 ]]; then
  npm run prepare:post -- "$1"
fi
exec npm run publish:site
