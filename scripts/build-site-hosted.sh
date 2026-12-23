#!/usr/bin/env bash
# The Cloudflare Pages build command for pages-stable: `bun run build:site:cloudflare-pages`.
# The release workflow moves pages-stable only after a release is on the registry (or when a push releases
# nothing), so the site documents the newest version users can install.
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."

export PUBLIC_URL=https://icons.master.co
# The newest published release; a build fails rather than documenting a version nobody can install.
PUBLIC_VERSION=$(npm view @master/icons version)
if [[ ! "$PUBLIC_VERSION" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]]; then
  echo "The registry serves no stable @master/icons release: '$PUBLIC_VERSION'" >&2
  exit 1
fi
export PUBLIC_VERSION

# Pages may clone only the newest commit, while the sitemaps and guides date each page from the history of its files.
# The commits and trees are enough. Without them the site is published without dates rather than with wrong ones.
if [[ "$(git rev-parse --is-shallow-repository)" == true ]]; then
  GIT_TERMINAL_PROMPT=0 git fetch --quiet --unshallow --filter=blob:none || echo "The history is unavailable; pages carry no dates." >&2
fi

bun install --frozen-lockfile
bun run build:site
