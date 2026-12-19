#!/usr/bin/env bash
# design-gate.sh — E12: design-gate của kit (jsdom) trên từng tệp giao diện của khung «Mức gắn».
set -uo pipefail
GOC="$(cd "$(dirname "$0")/../../.." && pwd)"
cd "$GOC" || exit 2
DG="${CLAUDE_PLUGIN_ROOT:-$(node "$HOME/.claude/plugins/marketplaces/acceptance-gate-kit/feature-loop/scripts/resolve-plugin.mjs" --plugin acceptance-gate --require scripts/design-gate.mjs)}/scripts/design-gate.mjs"
for f in app/src/components/ops/quality/muc-gan.tsx app/src/components/ops/quality/muc-gan-bang.tsx; do
  node "$DG" --jsdom app "$f" || exit $?
done
