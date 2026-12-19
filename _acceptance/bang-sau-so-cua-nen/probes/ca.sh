#!/usr/bin/env bash
# ca.sh <n> <số ca> — chạy đúng các ca «BT1-AC-<n> …» của scripts/ranh-gioi.test.mjs, đòi đúng <số ca> ca xanh và 0 ca đỏ.
# Mẫu tên khớp 0 ca (đổi tên ca, xoá ca) là đỏ: lọc tên không được thành đường im lặng bỏ đo.
set -euo pipefail
n="$1"; can="$2"
goc="$(git -C "$(dirname "$0")" rev-parse --show-toplevel)"
out="$(cd "$goc" && node --test --test-reporter=tap --test-name-pattern="^BT1-AC-${n} " scripts/ranh-gioi.test.mjs 2>&1)" || true
dat="$(grep -cE "^ok [0-9]+ - BT1-AC-${n} " <<<"$out" || true)"
do_="$(grep -cE "^not ok [0-9]+ - " <<<"$out" || true)"
grep -E "^(not )?ok [0-9]+ - BT1-AC-${n} " <<<"$out" || true
if [[ "$dat" -eq "$can" && "$do_" -eq 0 ]]; then
  echo "ĐẠT BT1-AC-${n}: ${dat}/${can} ca xanh"
else
  echo "$out" | grep -vE "^\s+(duration_ms|type):" | tail -60
  echo "LỆCH BT1-AC-${n}: ${dat} ca xanh, ${do_} ca đỏ, cần đúng ${can} ca xanh" >&2
  exit 1
fi
