#!/usr/bin/env bash
# chay-thu.sh [ô…]: chạy thử trên M5 các ca của NB6 cùng hai tệp test bị chạm và bước build, tối đa hai ô cùng lúc (trần hai cụm DB thử). Không phải lượt chấm.
set -uo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/../../.." || exit 2
/usr/bin/grep -Eq '^(export +)?VAI="?may-phat-trien' "${HAI_MAY_ENV:-$HOME/.config/onehub/hai-may.env}" 2>/dev/null || { echo "dừng: chỉ chạy trên M5"; exit 3; }
R=_acceptance/danh-tinh-rieng-tro-ly-gan-nhan/rang
O=("$@"); [ "$#" -gt 0 ] || O=(AC-9 AC-2 AC-10 AC-1 AC-3 AC-4 AC-5 AC-6 AC-7 AC-8 kiem-ke build)
L=$(mktemp -d); trap 'rm -rf "$L"' EXIT; trap 'exit 143' TERM INT
mot() {
  case "$1" in
    AC-*) bash "$R/do.sh" "$1" ;;
    kiem-ke) (cd app && bash ../db/db-thu.sh oneinvest_suite_nb6kk --chay node --import tsx --test tests/viewer-the-duyet.test.tsx tests/api-surface*.test.tsx) ;;
    build) (cd app && npm run build) ;;
    *) echo "ô lạ: $1"; return 2 ;;
  esac
}
o() {
  local t0=$SECONDS ma; mot "$1" >"$L/$1" 2>&1 </dev/null; ma=$?; echo "$ma" >"$L/$1.ma"
  { echo "== $1: mã $ma, $((SECONDS - t0)) s"
    if [ "$ma" = 0 ]; then /usr/bin/grep -E "^ *(ok [0-9]+ - NB6|# (đã|pass|fail|skipped)|ℹ (pass|fail|skipped))|đạt:" "$L/$1" | cut -c1-220 | head -14
    else /usr/bin/grep -nE "^ *not ok|^✖" "$L/$1" | cut -c1-200 | head -20; tail -70 "$L/$1" | cut -c1-500; fi; } >"$L/$1.ra"; cat "$L/$1.ra"
}
for x in "${O[@]}"; do while [ "$(jobs -rp | wc -l)" -ge 2 ]; do sleep 1; done; o "$x" & done; wait
r=0; for x in "${O[@]}"; do [ "$(cat "$L/$x.ma")" = 0 ] || r=1; done; exit $r
