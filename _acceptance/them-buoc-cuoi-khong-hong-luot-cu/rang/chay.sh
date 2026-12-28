#!/usr/bin/env bash
# BT35 them-buoc-cuoi-khong-hong-luot-cu — một cửa cho lệnh đo của hồ sơ. Ô chạm DB dựng cụm PostGIS dùng một lần (db/db-thu.sh --chay-trong).
# Ô lọc ca theo tên: không ca nào khớp, hay có ca bị bỏ qua, thì đỏ.
set -uo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/../../.." || exit 2
R=_acceptance/them-buoc-cuoi-khong-hong-luot-cu/rang
L=$(mktemp -d); trap 'rm -rf "$L"' EXIT
P=pipeline/scripts/so-luot-chay-them-buoc
# ca <tên cụm> <mẫu>: các ca khớp mẫu, phần thuần rồi phần có DB
ca() {
  node --test --test-reporter=spec --test-name-pattern="^$2 " $P-thuan.test.mjs 2>&1 | tee "$L/thuan"
  [ "${PIPESTATUS[0]}" -eq 0 ] || exit 1
  bash db/db-thu.sh "oneinvest_suite_bt35_$1" --chay-trong node --test --test-reporter=spec --test-name-pattern="^$2 " $P.test.mjs 2>&1 | tee "$L/db"
  local ma=${PIPESTATUS[0]} t; [ "$ma" -eq 0 ] || exit "$ma"
  for t in thuan db; do
    /usr/bin/grep -Eq "^✔ $2 " "$L/$t" || { echo "chay.sh: không ca nào khớp $2 ($t)" >&2; exit 1; }
    /usr/bin/grep -Eq "^ℹ skipped 0$" "$L/$t" || { echo "chay.sh: có ca bị bỏ qua ($t)" >&2; exit 1; }
  done
}
case "${1:-}" in
  luot-sau-mo) ca luotsau BT35-AC-1 ;;
  qua-gio) ca quagio BT35-AC-2 ;;
  buoc-moi-da-thay) ca dathay BT35-AC-3 ;;
  log-that)
    node $R/log-that.mjs soat || exit $?
    exec bash db/db-thu.sh oneinvest_suite_bt35_log --chay-trong node $R/log-that.mjs do ;;
  on-dinh)
    node $R/bo-thu-cu.mjs || exit 1
    # Ba cụm song song: ca của vòng này, bộ thử pipeline và scripts, bộ thử app. Tệp nào không xanh trọn thì đỏ.
    bash $R/chay.sh ca-on-dinh >"$L/ca" 2>&1 & A=$!
    bash db/db-thu.sh oneinvest_suite_bt35_cu --chay-trong node --test --test-reporter=spec --test-concurrency=2 $(node $R/bo-thu-cu.mjs --ds pipeline) >"$L/pipeline" 2>&1 & B=$!
    (cd app && bash ../db/db-thu.sh oneinvest_suite_bt35_app --chay-trong node --import tsx --test --test-reporter=spec --test-concurrency=2 $(cd .. && node $R/bo-thu-cu.mjs --ds app)) >"$L/app" 2>&1 & C=$!
    wait $A; a=$?; wait $B; b=$?; wait $C; c=$?; r=0
    for x in "ca $a" "pipeline $b" "app $c"; do
      read -r t m <<<"$x"; so=$(sed -nE 's/^ℹ (tests|fail|cancelled|skipped|todo) ([0-9]+)$/\1 \2/p' "$L/$t" | tr '\n' ' ')
      echo "$t: mã $m · $so"
      if [ "$m" != 0 ] || /usr/bin/grep -Eq '^ℹ (fail|cancelled|skipped|todo) [1-9]' "$L/$t" || ! /usr/bin/grep -Eq '^ℹ tests [1-9]' "$L/$t"; then
        echo "BT35 bộ thử không xanh trọn: $t"; tail -80 "$L/$t"; r=1
      fi
    done
    [ $r = 0 ] && echo "BT35-AC-5 đạt: ca ổn định của vòng này và 12 tệp thử có nhập mã sổ đều xanh trọn, không ca bỏ qua"
    exit $r ;;
  ca-on-dinh) ca ondinh BT35-AC-5 ;;
  pham-vi) exec node $R/pham-vi.mjs ;;
  cau-nhac) exec node $R/cau-nhac.mjs ;;
  *) echo "dùng: chay.sh luot-sau-mo|qua-gio|buoc-moi-da-thay|log-that|on-dinh|pham-vi|cau-nhac" >&2; exit 2 ;;
esac
