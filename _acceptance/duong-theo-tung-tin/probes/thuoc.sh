#!/usr/bin/env bash
# thuoc.sh [thuan|db] — PL22 E11 (AC-9): thước đăng đến Invest đọc cả hai đường lên cloud. thuan: bộ đọc nhật ký, thước, bảng in, không DB.
# db: ca hai đường trên cặp DB «máy thu» và «cloud» của cụm PostGIS dùng một lần, rồi trọn test của thước TT1 và thước vòng phút BT22 (BT22 vá chữ của
# câu 460). Không đối số thì cả hai. Không gọi cloud. Thoát 0 mọi ca đạt · 1 có ca đỏ, thiếu hay bị bỏ qua · 2 gõ sai.
set -uo pipefail
cd "$(dirname "$0")/../../.." || exit 2
for B in $(compgen -e | /usr/bin/grep -E '^(SUPABASE_|SYNC_|CLOUD_|S03_)'); do unset "$B"; done
case "${1:-}" in thuan|db|"") ;; *) echo "thuoc.sh: cần thuan, db hay để trống"; exit 2 ;; esac
RA="$(mktemp -d "${TMPDIR:-/tmp}/pl22-thuoc.XXXXXX")"; trap 'rm -rf "$RA"' EXIT
DO=0
chay() { # <tên> <lệnh…>: mọi ca đạt, có ca chạy, không ca nào bị bỏ qua
  local TEN="$1"; shift
  "$@" 2>&1 | tee "$RA/$TEN"; [ "${PIPESTATUS[0]}" -eq 0 ] || { echo "thuoc.sh: $TEN có ca đỏ"; DO=1; }
  /usr/bin/grep -qE '^ℹ pass [1-9]' "$RA/$TEN" || { echo "thuoc.sh: $TEN không ca nào chạy"; DO=1; }
  /usr/bin/grep -qE '^ℹ skipped 0$' "$RA/$TEN" || { echo "thuoc.sh: $TEN có ca bị bỏ qua"; DO=1; }
}
if [ "${1:-thuan}" = thuan ]; then
  chay thuan node --test --test-reporter=spec scripts/thuoc-dang-den-invest.test.mjs scripts/thuoc-dang-den-invest-noi-chay.test.mjs scripts/thuoc-vong-phut/thuoc-vong-phut.test.mjs
fi
if [ "${1:-db}" = db ]; then
  chay hai-duong bash db/db-thu.sh oneinvest_suite_pl22t --chay-trong node --test --test-concurrency=1 --test-timeout=240000 --test-reporter=spec --test-name-pattern='^PL22-AC-9/' pipeline/sync-cloud-rieng-pg.test.mjs
  /usr/bin/grep -qE '^ *✔ PL22-AC-9/duong-toi-truoc:' "$RA/hai-duong" || { echo "thuoc.sh: thiếu ca PL22-AC-9/duong-toi-truoc"; DO=1; }
  chay tt1-bt22 bash db/db-thu.sh oneinvest_suite_pl22t --chay-trong node --test --test-concurrency=1 --test-reporter=spec scripts/thuoc-dang-den-invest.db.test.mjs scripts/thuoc-vong-phut/thuoc-vong-phut.db.test.mjs
fi
[ "$DO" -eq 0 ] && echo "thuoc.sh: đạt"
exit "$DO"
