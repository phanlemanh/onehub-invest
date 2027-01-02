#!/usr/bin/env bash
# pham-vi.sh — LC3 E9b (AC-9): nhánh không chạm migration, đường gửi cloud, lịch chạy, 450_dq_checks.sql. Chỉ đọc git; ca đối chứng dựng trong bản nhân tạm.
# Mốc so: probes/khoang.txt, commit main lấy vào nhánh gần nhất. Lấy main lần nữa thì ghi lại tệp ấy.
set -uo pipefail
cd "$(dirname "$0")/../../.." || exit 2
MOC=$(cat _acceptance/kiem-luat-cau-truc-hang-dem/probes/khoang.txt)
CAM=(db/migrations pipeline/sync-cloud.mjs pipeline/push-ops-facts.mjs pipeline/sql/450_dq_checks.sql scripts/cloud-sync.sh scripts/cloud-sync-do.sh)
git merge-base --is-ancestor "$MOC" HEAD || { echo "pham-vi: mốc $MOC không phải tổ tiên của đầu nhánh"; exit 1; }
if CHUNG=$(git merge-base HEAD origin/main 2>/dev/null) && [ "$CHUNG" != "$MOC" ] && git merge-base --is-ancestor "$MOC" "$CHUNG" && ! git merge-base --is-ancestor HEAD origin/main; then
  echo "pham-vi: mốc cũ, nhánh đã lấy main tới $CHUNG"; exit 1
fi
soat() { git -C "$1" diff --name-only "$MOC" "$2" -- "${CAM[@]}"; }
TAM=$(mktemp -d "${TMPDIR:-/tmp}/lc3-pv.XXXXXX"); trap 'rm -rf "$TAM"' EXIT
git clone -q --shared --no-checkout . "$TAM/k" && git -C "$TAM/k" read-tree HEAD || exit 2
MOI=$(printf 'echo thu\n' | git -C "$TAM/k" hash-object -w --stdin)
git -C "$TAM/k" update-index --cacheinfo "100755,$MOI,scripts/cloud-sync.sh"
DO=$(git -C "$TAM/k" -c user.name=thu -c user.email=thu@local.test commit-tree "$(git -C "$TAM/k" write-tree)" -p HEAD -m thu)
soat "$TAM/k" "$DO" | /usr/bin/grep -qx scripts/cloud-sync.sh || { echo "pham-vi: đối chứng sửa cloud-sync.sh mà phép soát không thấy"; exit 1; }
echo "đối chứng: thấy scripts/cloud-sync.sh"
LO=$(soat . HEAD)
[ -z "$LO" ] || { echo "pham-vi: nhánh chạm tệp ngoài ranh giới:"; echo "$LO"; exit 1; }
echo "pham-vi: từ $MOC tới $(git rev-parse HEAD) không chạm sáu đường"
