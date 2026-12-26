#!/usr/bin/env bash
# BT33 luot-ngan-hien-xong-ngay — một cửa cho lệnh test của hồ sơ. Mọi ô chạm DB dựng cụm PostGIS dùng một lần (db/db-thu.sh --chay-trong).
# Ô lọc ca theo tên: không ca nào khớp, hay có ca bị bỏ qua, thì đỏ.
set -uo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/../../.." || exit 2
H=_acceptance/luot-ngan-hien-xong-ngay
KQ=$(mktemp); trap 'rm -f "$KQ"' EXIT
# ca <tên DB> <mẫu tên ca> <tệp…>: chạy các ca khớp mẫu của pipeline trong một cụm riêng
ca() {
  local db=$1 mau=$2; shift 2
  bash db/db-thu.sh "oneinvest_suite_bt33_$db" --chay-trong node --test --test-reporter=spec --test-concurrency=1 --test-name-pattern="^$mau " "$@" 2>&1 | tee "$KQ"
  local ma=${PIPESTATUS[0]}; [ "$ma" -eq 0 ] || exit "$ma"
  du "$mau"
}
du() {
  /usr/bin/grep -Eq "✔ $1 " "$KQ" || { echo "chay.sh: không ca nào khớp $1" >&2; exit 1; }
  /usr/bin/grep -Eq "^ℹ skipped 0$" "$KQ" || { echo "chay.sh: có ca bị bỏ qua" >&2; exit 1; }
}
DB=pipeline/scripts/so-luot-chay-ket-luot.test.mjs
case "${1:-}" in
  mot-buoc) ca motbuoc BT33-AC-1 $DB ;;
  bon-buoc)
    node --test --test-reporter=spec --test-name-pattern='^BT33-AC-2 ' pipeline/scripts/so-luot-chay-ket-luot-thuan.test.mjs || exit 1
    ca bonbuoc BT33-AC-2 $DB ;;
  buoc-la)
    node --test --test-reporter=spec --test-name-pattern='^BT33-AC-3 ' pipeline/scripts/so-luot-chay-ket-luot-thuan.test.mjs || exit 1
    ca buocla BT33-AC-3 $DB ;;
  migration)
    ca migration BT33-AC-5 $DB
    exec bash db/db-thu.sh oneinvest_suite_bt33_hosoap --chay-trong node $H/rang/ho-so-ap.mjs ;;
  log-that)
    node $H/rang/log-that.mjs soat || exit $?
    L=$(mktemp -d); trap 'rm -rf "$L" "$KQ"' EXIT
    # Hai cụm riêng, chạy song song: mã commit gốc với view 182, mã cây với view 186.
    bash db/db-thu.sh oneinvest_suite_bt33_loggoc --chay-trong node $H/rang/log-that.mjs nap goc "$L/goc.json" >"$L/goc.log" 2>&1 & P=$!
    bash db/db-thu.sh oneinvest_suite_bt33_logcay --chay-trong node $H/rang/log-that.mjs nap cay "$L/cay.json" >"$L/cay.log" 2>&1; C=$?
    wait "$P"; G=$?
    [ "$G$C" = 00 ] || { cat "$L/goc.log" "$L/cay.log"; echo "BT33 nạp nhật ký thật hỏng: gốc $G, cây $C"; exit 1; }
    node $H/rang/log-that.mjs so "$L/goc.json" "$L/cay.json" ;;
  bo-thu-cu)
    node $H/rang/bo-thu-cu.mjs || exit 1
    L=$(mktemp -d); trap 'rm -rf "$L" "$KQ"' EXIT
    T=(node --test --test-reporter=spec --test-concurrency=1); r=0
    "${T[@]}" pipeline/scripts/so-luot-chay-thuan.test.mjs pipeline/scripts/so-luot-chay-moi-job-thuan.test.mjs >"$L/thuan" 2>&1 & A=$!
    bash db/db-thu.sh oneinvest_suite_bt33_slc --chay-trong "${T[@]}" pipeline/scripts/so-luot-chay.test.mjs >"$L/bt5" 2>&1 & B=$!
    bash db/db-thu.sh oneinvest_suite_bt33_slm --chay-trong "${T[@]}" pipeline/scripts/so-luot-chay-moi-job.test.mjs >"$L/bt6" 2>&1 & C=$!
    (cd app && bash ../db/db-thu.sh oneinvest_suite_bt33_lco --chay-trong node --import tsx --test --test-concurrency=2 --test-reporter=spec tests/luot-chay.test.tsx tests/luot-chay-thuan.test.tsx tests/luot-chay-may-chu.test.tsx) >"$L/bt6b" 2>&1 & D=$!
    wait $A; a=$?; wait $B; b=$?; wait $C; c=$?; wait $D; d=$?
    for x in "thuan $a" "bt5 $b" "bt6 $c" "bt6b $d"; do
      read -r t m <<<"$x"; so=$(sed -nE 's/^ℹ (tests|fail|skipped|todo) ([0-9]+)$/\1 \2/p' "$L/$t" | tr '\n' ' ')
      echo "bộ thử cũ ($t): mã $m · $so"
      if [ "$m" != 0 ] || ! [[ "$so" =~ ^tests\ [1-9][0-9]*\ fail\ 0\ skipped\ 0\ todo\ 0\ $ ]]; then echo "BT33 bộ thử cũ ($t) không xanh trọn"; tail -60 "$L/$t"; r=1; fi
    done
    exit $r ;;
  chu-man)
    (cd app && env -u DATABASE_URL node --import tsx --test --test-reporter=spec --test-name-pattern='^LCO-AC-6 ' tests/luot-chay-thuan.test.tsx) || exit 1
    (cd app && bash ../db/db-thu.sh oneinvest_suite_bt33_chu --chay-trong node --import tsx --test --test-reporter=spec --test-name-pattern='^LCO-AC-3 ' tests/luot-chay.test.tsx) 2>&1 | tee "$KQ"
    ma=${PIPESTATUS[0]}; [ "$ma" -eq 0 ] || exit "$ma"
    du LCO-AC-3 ;;
  man-chup)
    command -v playwright-cli >/dev/null || { echo "chay.sh: thiếu playwright-cli" >&2; exit 2; }
    exec bash db/db-thu.sh oneinvest_suite_lco_man --chay-trong node $H/rang/man-chup.mjs ;;
  *) echo "dùng: chay.sh mot-buoc|bon-buoc|buoc-la|log-that|bo-thu-cu|migration|chu-man|man-chup" >&2; exit 2 ;;
esac
