#!/usr/bin/env bash
# weekly-collect.sh — chạy hàng tuần: discovery + listing batches + finalize.
# Gọi bằng launchd (com.oneinvest.collector.plist) hoặc tay:
#   bash pipeline/scripts/weekly-collect.sh
#   SKIP_COLLECT=1 bash pipeline/scripts/weekly-collect.sh   # chỉ chạy khúc pipeline
set -euo pipefail

# Mọi đường dẫn neo theo gốc monorepo — launchd chạy với cwd=/
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
COLLECTOR_DIR="$ROOT/collector"
PIPELINE_DIR="$ROOT/pipeline"
CITY="${1:-hanoi}"
LOG="${LOG:-$PIPELINE_DIR/logs}"

mkdir -p "$LOG"
exec >>"$LOG/weekly-$CITY-$(date +%Y%m%d).log" 2>&1
echo "=== $(date) start weekly collect: $CITY ==="

if [ "${SKIP_COLLECT:-0}" != "1" ]; then
  # 1. Discovery (full pagination). Đầu ra vào log như trước; lỗi thì in nguyên đầu ra rồi dừng.
  if ! out_discovery=$(cd "$COLLECTOR_DIR" && npm run collect -- collect --city "$CITY" --source airbnb-discovery 2>&1); then
    echo "$out_discovery"
    exit 1
  fi
  echo "$out_discovery"

  # Tên bản danh sách mà chính lượt này vừa ghi — ghim cho cả vòng lô (claudedp-2112-12). Mỗi lô là một tiến trình
  # riêng và lấy bản discovery mới nhất theo tên; bản thử 20:00 hằng ngày (1 trang, 18 căn) đè lên bản tuần
  # (15 trang, khoảng 250 căn) khi vòng lô còn chạy sau giờ đó — lượt 20/12 còn 7 căn thay vì 110.
  DANH_SACH=$(echo "$out_discovery" | grep -oE "done: [0-9]+ items, [0-9]+ file\(s\) → [^ ]+" | tail -1 | awk '{print $NF}' || true)
  if [ -z "$DANH_SACH" ]; then
    echo "không lấy được tên bản danh sách từ đầu ra discovery — bỏ qua vòng lô chi tiết"
  else
    export S01_DISCOVERY_SNAPSHOT="$DANH_SACH"
    echo "ghim bản danh sách cho vòng lô: $DANH_SACH"

    # 2. Listing batches — lặp tới khi hết (mỗi batch 25, ~4 phút), tối đa 20 lô
    for i in $(seq 1 20); do
      lo_rc=0
      out=$(cd "$COLLECTOR_DIR" && npm run collect -- collect --city "$CITY" --source airbnb-listing 2>&1) || lo_rc=$?
      # BT12 nấc 1 (claudedp-2612-4): tệp có set -euo pipefail — mọi ống grep phải
      # chịu được «không khớp» (|| true), không thì lô bị chặn quyền làm chết cả tệp
      # trước khi tới phép so mã 3. Cli in «nguồn ⟨S0x⟩ không được thu (⟨ly_do⟩)».
      echo "$out" | grep -E "\[airbnb-listing" | tail -1 || true
      if [ "$lo_rc" -eq 3 ]; then
        echo "$out" | grep -E "không được thu" | tail -1 || true
        echo "lô $i bị chặn quyền — dừng vòng lô, giữ bản thu các lô trước"
        break
      fi
      if [ "$lo_rc" -ne 0 ]; then echo "$out" | tail -3; exit "$lo_rc"; fi
      if echo "$out" | grep -q "không còn việc"; then
        echo "hết listing cần fetch"
        break
      fi
      # Lô ra 0 item — hết hàng đợi, bị bộ thu bỏ qua, hoặc cả lô lỗi: dừng, không ghi thêm bản rỗng. Trước đây vòng
      # lặp đủ 20 lô (câu «không còn việc» chỉ nằm trong manifest, không in ra stdout) nên lượt 20/12 để lại 19 bản 0 item.
      so_item=$(echo "$out" | grep -oE "\] done: [0-9]+ items" | tail -1 | awk '{print $3}' || true)
      if [ -z "$so_item" ] || [ "$so_item" = "0" ]; then
        echo "lô $i ra 0 item ($(echo "$out" | grep -c "FAIL") dòng FAIL) — dừng vòng lô, không ghi thêm bản rỗng"
        break
      fi
      sleep 3
    done
  fi
else
  echo "SKIP_COLLECT=1 — bỏ qua collector"
fi

# 3. Finalize: import → reassign-areas (phường theo tọa độ, G0-b) → transform
#    → 300_metrics → 400_breakdowns → 410_listing_stats. Thứ tự nằm trong finalize-hanoi.sh,
#    psql đi qua docker compose ở $ROOT/db (DB_DIR).
bash "$PIPELINE_DIR/finalize-hanoi.sh"

echo "=== $(date) done ==="
