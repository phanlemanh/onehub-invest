#!/usr/bin/env bash
# lap-20.sh — HT75 E5: 20 lượt NỐI TIẾP (không song song) bốn ca W5 chạy chồng, W8, W17 ép trễ, W18 ép trễ.
set -u
GOC="$(cd "$(dirname "$0")/../../.." && pwd)"
MAU='^(W5 chạy chồng thật|W8 wrapper nhận TERM|W17 ép trễ bộ thu giả|W18 ép trễ script)'
XANH=0
echo "node $(node --version) · $(uname -s) · bắt đầu $(date -u +%Y-%m-%dT%H:%M:%SZ)"
for i in $(seq 1 20); do
  H="$(mktemp -d)"
  t0=$(date +%s)
  HOME="$H" node --test --test-reporter=tap --test-name-pattern="$MAU" "$GOC/scripts/thu-so-s06-run.test.mjs" > "$H/ra.tap" 2>&1
  RC=$?
  P="$(sed -n 's/^# pass \([0-9][0-9]*\)$/\1/p' "$H/ra.tap" | tail -1)"
  F="$(sed -n 's/^# fail \([0-9][0-9]*\)$/\1/p' "$H/ra.tap" | tail -1)"
  echo "lượt $i: thoát $RC · pass ${P:-?} · fail ${F:-?} · $(( $(date +%s) - t0 )) s"
  if [ "$RC" = 0 ] && [ "${P:-}" = 4 ] && [ "${F:-}" = 0 ]; then XANH=$((XANH + 1)); else grep -vE '^ok ' "$H/ra.tap" | head -60; fi
  rm -rf "$H"
done
echo "$XANH/20 lượt xanh · xong $(date -u +%Y-%m-%dT%H:%M:%SZ)"
[ "$XANH" = 20 ] && echo "20/20 lượt xanh" && exit 0
exit 1
