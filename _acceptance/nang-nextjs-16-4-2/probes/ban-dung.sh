#!/usr/bin/env bash
# E3–E5: dựng bản thật rồi đo một phần trên bản dựng. Dùng: bash ban-dung.sh nen|proxy|ban-do
set -u
case "${1:-}" in nen|proxy|ban-do) ;; *) echo "Dùng: ban-dung.sh nen|proxy|ban-do"; exit 2;; esac
DIR="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(git -C "$DIR" rev-parse --show-toplevel)"
cd "$ROOT/app" || exit 9
LOG="$(mktemp)"; trap 'rm -f "$LOG"; git -C "$ROOT" checkout -- app/next-env.d.ts 2>/dev/null' EXIT
if ! npx next build >"$LOG" 2>&1; then echo "FAIL next build hỏng"; tail -15 "$LOG" | cut -c1-200; exit 2; fi
node "$DIR/soi-ban-dung.mjs" "$1"
