#!/usr/bin/env bash
# lich.sh [lenh-gia|that] — PL22 E9 (AC-7): tệp bọc nạp S03 và nhịp 15 phút theo công tắc. lenh-gia: `node` giả, không DB. that: bộ nạp và bộ dựng tin
# thật trong cụm PostGIS dùng một lần. Không đối số thì cả hai. Không gọi cloud. Thoát 0 mọi ca đạt · 1 có ca đỏ, thiếu hay bị bỏ qua.
set -uo pipefail
cd "$(dirname "$0")/../../.." || exit 2
for B in $(compgen -e | /usr/bin/grep -E '^(SUPABASE_|SYNC_|CLOUD_)'); do unset "$B"; done
RA="$(mktemp -d "${TMPDIR:-/tmp}/pl22-lich.XXXXXX")"; trap 'rm -rf "$RA"' EXIT
CA=""; DO=0
if [ "${1:-lenh-gia}" = lenh-gia ]; then
  node --test --test-timeout=60000 --test-reporter=spec scripts/s03-lan-nhanh-job.test.mjs 2>&1 | tee -a "$RA/ra"; [ "${PIPESTATUS[0]}" -eq 0 ] || DO=1
  CA="$CA khoa-cheo dem-dang-doc hai-luot-nhanh chet-giua-nap nhip-15 nhip-15-hong nhip-15-luot-dem nhip-15-treo nhip-15-cong-tac-hong"
fi
if [ "${1:-that}" = that ]; then
  bash db/db-thu.sh oneinvest_suite_pl22l --chay-trong node --test --test-timeout=400000 --test-reporter=spec scripts/s03-lan-nhanh-that.itest.mjs 2>&1 | tee -a "$RA/ra"
  [ "${PIPESTATUS[0]}" -eq 0 ] || DO=1
  CA="$CA that that-nhip-15 that-khoa-db"
fi
[ -n "$CA" ] || { echo "lich.sh: cần lenh-gia, that hay để trống"; exit 2; }
for C in $CA; do /usr/bin/grep -qE "^ *✔ PL22-AC-7/$C:" "$RA/ra" || { echo "lich.sh: thiếu ca hay ca không đạt: PL22-AC-7/$C"; DO=1; }; done
if /usr/bin/grep -qE '^ℹ skipped [1-9]' "$RA/ra"; then echo "lich.sh: có ca bị bỏ qua"; DO=1; fi
[ "$DO" -eq 0 ] && echo "lich.sh: đạt"
exit "$DO"
