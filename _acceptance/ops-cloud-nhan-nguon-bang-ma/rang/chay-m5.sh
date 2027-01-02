#!/usr/bin/env bash
# chay-m5.sh <so-ca-main|man> — TV19: hai việc chỉ chạy trên M5, gọi qua may-phu.mjs khi đang giữ một khe phụ.
#   so-ca-main  đo số ca của chín bộ kiểm cũ trên main (sha ở chu-truoc.json), ghi so-ca-main.json (E8 so với tệp này)
#   man         E7, E9: do-trinh-duyet.mjs trên DB của riêng lượt
set -euo pipefail
GOC="$(cd "$(dirname "$0")/../../.." && pwd)"; cd "$GOC"
R=_acceptance/ops-cloud-nhan-nguon-bang-ma/rang
grep -q '^\(export \)\{0,1\}VAI=.*may-phat-trien' "${HAI_MAY_ENV:-$HOME/.config/onehub/hai-may.env}" || { echo "chay-m5: chỉ chạy trên M5" >&2; exit 2; }
case "${1:-}" in
  so-ca-main)
    SHA=$(node -p "JSON.parse(require('fs').readFileSync('$R/chu-truoc.json','utf8')).sha")
    TAM=$(mktemp -d); trap 'git worktree remove --force "$TAM/main" 2>/dev/null; rm -rf "$TAM"' EXIT
    git worktree add -q --detach "$TAM/main" "$SHA"
    for g in app pipeline agent collector data-api; do [ -e "$g/node_modules" ] && ln -s "$(cd "$g/node_modules" && pwd -P)" "$TAM/main/$g/node_modules"; done
    TEP=$(sed -n 's/.*bo-kiem-cu\.mjs \(tests.*\)$/\1/p' _acceptance/ops-cloud-nhan-nguon-bang-ma/evals.yaml)
    # shellcheck disable=SC2086
    bash db/db-thu.sh oneinvest_suite_tv19 --chay node "$R/bo-kiem-cu.mjs" --ghi "$SHA" --app "$TAM/main/app" $TEP ;;
  man) bash db/db-thu.sh oneinvest_suite_tv19_man --chay node "$R/do-trinh-duyet.mjs" ;;
  *) echo "cách dùng: chay-m5.sh <so-ca-main|man>" >&2; exit 2 ;;
esac
