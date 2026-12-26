#!/usr/bin/env bash
# tai-lieu.sh — PL22 E12 (AC-10): tờ áp đủ mục, lệnh có thật, ca cảnh báo của lượt nhanh; không nêu tên nguồn thật hay khoá. Thoát 0 đạt · 1 đỏ · 3 không đọc được sổ nguồn.
set -uo pipefail
cd "$(dirname "$0")/../../.." || exit 2
for B in $(compgen -e | /usr/bin/grep -E '^(SUPABASE_|SYNC_|CLOUD_)'); do unset "$B"; done
RA="$(mktemp -d "${TMPDIR:-/tmp}/pl22-tl.XXXXXX")"; trap 'rm -rf "$RA"' EXIT
DATABASE_URL=postgres://x:x@127.0.0.1:1/x node --test --test-reporter=spec --test-name-pattern='^PL22-AC-(10|8)/' scripts/canh-bao-job.test.mjs > "$RA/ra" 2>&1 || { tail -30 "$RA/ra"; exit 1; }
for C in AC-10/hong-lien AC-10/cham AC-8/doi-soat-canh-bao; do /usr/bin/grep -qE "^ *✔ PL22-$C:" "$RA/ra" || { echo "ĐỎ thiếu ca cảnh báo PL22-$C"; exit 1; }; echo "ca cảnh báo PL22-$C: đạt"; done
node _acceptance/duong-theo-tung-tin/probes/tai-lieu.mjs
