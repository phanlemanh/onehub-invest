#!/usr/bin/env bash
# HT87 — phép đo của hồ sơ tran-chung-tien-model, mỗi chế độ một nhóm tiêu chí (evals.yaml).
# Chế độ chạm DB tự dựng DB của riêng lượt (db/db-thu.sh --chay) và chỉ chạy trên máy phát triển; không chế độ nào gọi nhà cung cấp thật.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
R=_acceptance/tran-chung-tien-model/rang
lan() { # lan <đuôi tên DB> <lệnh…>: chạy trên DB của riêng lượt
  local ten=$1; shift
  if /usr/bin/grep -Eq '^(export )?VAI=["'\'']?may-thu' "${HAI_MAY_ENV:-$HOME/.config/onehub/hai-may.env}" 2>/dev/null; then
    echo "chay.sh: chế độ này chạm DB, không chạy trên máy thu" >&2; exit 2
  fi
  env -u DATABASE_URL -u AI_SPEND_DATABASE_URL bash db/db-thu.sh "oneinvest_suite_tran_$ten" --chay "$@"
}
ag() { ( cd agent && node --import tsx --test --test-concurrency=1 "$@" ); } # test của agent; tệp tính từ agent/
export -f ag
export R
case "${1:-}" in
  thu-tu) ag tests/tran-chung.test.ts ;;
  tran) lan db bash -c 'ag tests/tran-chung-db.test.ts' ;;
  mot-lop)
    node --test "$R/soat-ma.test.mjs"
    lan mot bash -c 'ag tests/mot-lop-db.test.ts' ;;
  khong-biet-tien) lan tien bash -c 'ag tests/goi-model.test.ts tests/goi-model-db.test.ts && ag "../$R/uoc-that.test.ts"' ;;
  dong-khi-ngo) lan ngo bash -c 'ag --test-name-pattern "^E5 " tests/tran-chung-lenh-db.test.ts tests/tran-chung-db.test.ts && node --test pipeline/scripts/tran-chung-pipeline.test.mjs' ;;
  dem) lan dem bash -c 'ag "../$R/phat-lai.test.ts" && ag --test-name-pattern "^E7" tests/tran-chung-lenh-db.test.ts' ;;
  gia)
    node --test pipeline/lib/ai-calls.test.mjs
    lan gia bash -c 'node --test pipeline/scripts/ai-calls.test.mjs && ag tests/dong-bo-gia.test.ts && node --test "$R/gia-that.test.mjs"' ;;
  man) lan man bash -c 'cd app && node --import tsx --test --test-concurrency=1 tests/ai-calls.test.tsx tests/ai-calls-tien-db.test.tsx' ;;
  bao)
    node --test --test-name-pattern "^HT87-AC-8 " scripts/canh-bao-day.test.mjs
    lan bao node --test "$R/bao-db.test.mjs" ;;
  chup) lan chup node "$R/chup-man.mjs" ;;
  ap) lan ap node --test "$R/ap.test.mjs" ;;
  *) echo "chay.sh: chế độ lạ «${1:-}»" >&2; exit 2 ;;
esac
