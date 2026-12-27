#!/usr/bin/env bash
# chay.sh <khop|ca|nhanh|lam-tuoi|data-api|luoc-do-mau|ap-lui> — HT108: bảy phép đo của evals.yaml, mỗi phép một DB của riêng lượt.
# Cần Postgres: chạy ở khe phụ M5, hay ở máy thu khi giữ khoá s4.
set -euo pipefail
cd "$(dirname "$0")/../../.."
R=_acceptance/dem-tin-theo-toa-nhanh-lai/rang
thu() { bash db/db-thu.sh "oneinvest_suite_ht108$1" "${@:2}"; }
case "${1:-}" in
  khop) thu khop --chay node $R/do-that.mjs khop ;;
  nhanh) thu nhanh --chay node $R/do-that.mjs nhanh ;;
  lam-tuoi) thu lamtuoi --chay node $R/do-that.mjs lam-tuoi ;;
  luoc-do-mau) thu luocdo --chay node $R/luoc-do-mau.mjs ;;
  ca) thu ca --chay-trong node --test --test-reporter=spec pipeline/tests/dem-tin-theo-toa.itest.mjs ;;
  ap-lui)
    T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
    cp db/migrations/*.sql "$T/"; rm -f "$T"/190_*.sql
    [ "$(ls db/migrations/*.sql | wc -l)" -eq $(( $(ls "$T"/*.sql | wc -l) + 1 )) ] || { echo "ap-lui: không đọc được 190"; exit 1; }
    export DB_THU_TRONG_INIT="node scripts/ci-db-init.mjs --migrations '$T'"
    thu aplui --chay-trong node $R/ap-lui.mjs ;;
  data-api)
    T=$(mktemp -d); trap 'rm -rf "$T"' EXIT; export HT108_TAM="$T"; t0=$(date +%s); r=0
    # Khúc trong sh -c là lệnh của executors.test.dapi_nad, thêm một bộ báo cáo để đếm tệp đã chạy.
    thu api --chay sh -c 'node '"$R"'/ap-190.mjs && cd data-api && node --import tsx --test --test-reporter=spec --test-reporter-destination=stdout --test-reporter=../pipeline/thoi-luong-tep.mjs --test-reporter-destination="$HT108_TAM/tep" --test-concurrency=1 test/*.test.ts' \
      > "$T/ra" 2>&1 || r=$?
    grep -aE '^(ap-190|db-thu|✖|ℹ )|HT108' "$T/ra" | head -120 || true
    [ "$r" -eq 0 ] || tail -40 "$T/ra"
    echo "data-api: mã $r, $(( ($(date +%s) - t0) / 60 )) phút"
    [ -f "$T/tep" ] || { echo "data-api: bộ kiểm không chạy tới bước báo cáo"; exit 1; }
    node $R/kiem-data-api.mjs "$T/ra" "$T/tep" "$(ls data-api/test/*.test.ts | wc -l | tr -d ' ')" || r=$?
    exit "$r" ;;
  *) echo "chay.sh: phần phải là khop, ca, nhanh, lam-tuoi, data-api, luoc-do-mau hoặc ap-lui"; exit 2 ;;
esac
