#!/usr/bin/env bash
# cot-cam.sh — HT85 E8 (AC-8): lệnh đo NG5 không nạp tệp đồng bộ, mẫu cột cấm một chỗ, ma trận NG5-AC-4 chạy THẬT trên DB của riêng lượt.
#   bash …/cot-cam.sh            chiều đỏ (thiếu DATABASE_URL phải đỏ), rồi chạy ba tệp test qua db/db-thu.sh --chay
#   bash …/cot-cam.sh --trong    chỉ ba tệp test trên DATABASE_URL đang có (db-thu.sh gọi)
# Thoát 0 mọi ca đạt và không ca nào bị bỏ qua · 1 có ca đỏ, có ca bị bỏ qua, hay chiều đỏ không đỏ · 2 gõ sai.
set -uo pipefail
cd "$(dirname "$0")/../../.." || exit 2
unset SUPABASE_MGMT_TOKEN SYNC_SWAP_PASSWORD SYNC_SWAP_URL SYNC_SWAP_HOST SYNC_SWAP_USER CLOUD_SYNC_KIEU CLOUD_SYNC_TRAN_GIAY CLOUD_SYNC_DOI_TOI_DA
MINH=_acceptance/bat-lai-dong-bo-tang-dan/probes/cot-cam.sh
so() { sed -nE "s/^ℹ $1 ([0-9]+)\$/\\1/p" "$2" | tail -1; }
case "${1:-}" in
  --trong)
    RA="$(mktemp "${TMPDIR:-/tmp}/ht85-cc.XXXXXX")"; trap 'rm -f "$RA"' EXIT
    node --test --test-reporter=spec pipeline/lib/cot-cam-cloud.test.mjs pipeline/sync-cloud-danh-ba-nguoi.test.mjs pipeline/scripts/do-danh-ba-nguoi-cloud.test.mjs 2>&1 | tee "$RA"
    MA=${PIPESTATUS[0]}
    DAT=$(so pass "$RA"); DO=$(so fail "$RA"); BO=$(so skipped "$RA")
    echo "cot-cam: ${DAT:-?} ca đạt, ${DO:-?} ca đỏ, ${BO:-?} ca bị bỏ qua"
    [ "$MA" -eq 0 ] || exit 1
    [ "${BO:-x}" = 0 ] || { echo "cot-cam: còn ca bị bỏ qua, phép đo không chứng được gì"; exit 1; }
    [ "${DAT:-0}" -ge 1 ] || { echo "cot-cam: không ca nào chạy"; exit 1; }
    /usr/bin/grep -qE '^ *✔ NG5-AC-4/ma-tran ' "$RA" || { echo "cot-cam: thiếu ma trận NG5-AC-4"; exit 1; } ;;
  "")
    RD="$(mktemp "${TMPDIR:-/tmp}/ht85-cd.XXXXXX")"; trap 'rm -f "$RD"' EXIT
    env -u DATABASE_URL bash "$MINH" --trong >"$RD" 2>&1; MA=$?
    { [ "$MA" -eq 1 ] && /usr/bin/grep -q 'còn ca bị bỏ qua' "$RD"; } || { echo "cot-cam: chiều đỏ không đỏ (mã $MA)"; tail -5 "$RD"; exit 1; }
    echo "chiều đỏ, thiếu DATABASE_URL: đỏ đúng ($(/usr/bin/grep '^cot-cam: .* ca đạt' "$RD"))"
    bash db/db-thu.sh oneinvest_suite_ng5s --chay bash "$MINH" --trong || exit 1 ;;
  *) echo "cot-cam: chỉ nhận --trong hoặc không đối số"; exit 2 ;;
esac
