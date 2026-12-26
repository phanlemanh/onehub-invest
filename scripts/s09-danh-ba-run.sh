#!/bin/bash
# s09-danh-ba-run.sh — wrapper lịch thu nguồn danh bạ (ZC37, claudedp-2512-7).
# Chép từ tệp bọc launchd (~/.config/onehub/s09-danh-ba-run.sh) vào kho: GIỮ NGUYÊN
# điều kiện bỏ lượt, thứ tự bước, mã thoát (0 bỏ lượt · 1 thiếu env ·
# mã bộ thu truyền nguyên · mã bộ nạp khi nạp hỏng).
# MỚI ZC37: (1) in giờ từng bước bằng scripts/lib/job-step.sh — lượt bỏ sớm
# (dừng-theo-ngày, thiếu env) KHÔNG in dòng ghim nào; thư viện vắng thì lượt vẫn chạy đủ
# bước cùng mã thoát. (2) bước NẠP sau bước thu: chỉ chạy khi bộ thu thoát 0 VÀ ra một
# snapshot hoàn tất mới trong kho so với lúc bắt đầu lượt; gọi pipeline/import-s09-danh-ba.mjs
# với cờ máy-thu; nạp hỏng → lượt thoát khác 0, bản thu giữ nguyên để nạp lại.
# Env tầng A vẫn ở ~/.config/onehub/<nguon>.env (600) ngoài kho — không nằm trong tệp này.
# Triển khai: tệp bọc ở ~/.config/onehub thành hai dòng gọi tệp trong kho (GIAO riêng,
# plist không đổi).
# Bỏ rào «lượt trước còn chạy» của bản cũ: mẫu pgrep mở đầu bằng «--» nên pgrep luôn báo sai tham số, rào chưa bao giờ chặn lượt nào.
# Hai lượt chồng nhau do khoá của chính bộ thu chặn: lượt sau thoát 1.
set -u
RUN_DATE="$(date +%F)"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
MARK_DIR="${S09_MARK_DIR:-$HOME/.config/onehub}"
MARK="$MARK_DIR/s09-dung-ngay-$RUN_DATE"
LOG="${S09_LOG:-$ROOT/pipeline/logs/s09-danh-ba.log}"
NODE="${S09_NODE:-/Users/manhphan/.local/bin/node}"
CLI="${S09_CLI:-$HOME/dev/onehub-invest/collector/dist/cli.js}"
KHO_SNAP="${S09_KHO_SNAP:-$HOME/dev/onehub-invest/collector/snapshots/vn}"
NAP_SCRIPT="${S09_NAP_SCRIPT:-$ROOT/pipeline/import-s09-danh-ba.mjs}"
NAP_CO="${S09_NAP_CO:---may-thu}"

# ZC37: in giờ từng bước — thiếu (hoặc không đọc được) thư viện thì chạy như thường
bash -n "$ROOT/scripts/lib/job-step.sh" 2>/dev/null && . "$ROOT/scripts/lib/job-step.sh" || true

say() { echo "$(date '+%Y-%m-%dT%H:%M:%S%z') [s09 wrapper] $*" >> "$LOG"; }

if [ -f "$MARK" ]; then
  say "dừng theo ngày $RUN_DATE — thoát 45/46 trước đó; không gọi nguồn"
  exit 0
fi

f="${S09_ENV_TEP:-$HOME/.config/onehub/s09.env}"
if [ ! -f "$f" ]; then
  say "thiếu tệp env s09 — thoát khác 0, không gọi nguồn"
  exit 1
fi
set -a; . "$f"; set +a
if [ -z "${S09_CHANNEL_BASE:-}" ] || [ -z "${S09_EP_INVENTORIES:-}" ] || [ -z "${S09_EP_BODY_MAU:-}" ] || [ -z "${S09_QUY_CAN_DU_AN:-}" ]; then
  say "thiếu biến env s09 (S09_CHANNEL_BASE/S09_EP_INVENTORIES/S09_EP_BODY_MAU/S09_QUY_CAN_DU_AN) — thoát khác 0 trước khi gọi nguồn"
  exit 1
fi
if [ ! -f "$S09_QUY_CAN_DU_AN" ]; then
  say "tệp danh sách dự án s09 không có tại máy — thoát khác 0"
  exit 1
fi

# Bản rỗng: bộ thu ghi item cả khi lời gọi hỏng (payload trống, đếm vào counts.failed) và vẫn thoát 0. Hỏng hết thì không có căn nào để nạp;
# trước đây người gõ lệnh nạp nhìn thấy, nay tệp bọc phải nói. Hỏng một phần vẫn nạp: view đọc tự bỏ dự án thu thiếu.
nap_ban_moi() {
  local ke so hong
  ke="$(tr -d ' \n' < "$KHO_SNAP/$ban_sau/manifest.json")"
  so="$(printf '%s' "$ke" | sed -nE 's/.*"counts":\{[^}]*"items":([0-9]+).*/\1/p')"
  hong="$(printf '%s' "$ke" | sed -nE 's/.*"counts":\{[^}]*"failed":([0-9]+).*/\1/p')"
  if [ -n "$so" ] && [ -n "$hong" ] && [ "$hong" -ge "$so" ]; then
    say "bản rỗng ($so item, ${hong:-0} hỏng) — không nạp"
    return 65
  fi
  "$NODE" "$NAP_SCRIPT" "$NAP_CO" "$KHO_SNAP/$ban_sau"
}

# bản hoàn tất mới nhất trước lượt — để biết bước thu có ra bản mới hay không
ban_truoc="$(ls -1 "$KHO_SNAP" 2>/dev/null | grep -F -- "-danh-ba__" | sort | tail -n 1 || true)"

if [ "$(type -t job_step)" = "function" ]; then
  job_step "s09-danh-ba" "thu" "$NODE" "$CLI" collect --city vn --source s09-danh-ba
  CODE=$?
else
  say "thư viện in giờ vắng — chạy bước thu như thường"
  "$NODE" "$CLI" collect --city vn --source s09-danh-ba
  CODE=$?
fi

if [ "$CODE" -eq 45 ] || [ "$CODE" -eq 46 ]; then
  date +%F > "$MARK"
  say "thoát $CODE (chặn/captcha) — ghi dấu dừng ngày $RUN_DATE"
fi

# ZC37: bước NẠP — chỉ khi thu thoát 0 và có snapshot hoàn tất MỚI (khác bản trước lượt)
if [ "$CODE" -eq 0 ] && [ -n "$NAP_SCRIPT" ]; then
  ban_sau="$(ls -1 "$KHO_SNAP" 2>/dev/null | grep -F -- "-danh-ba__" | sort | tail -n 1 || true)"
  if [ -n "$ban_sau" ] && [ "$ban_sau" != "$ban_truoc" ] && [ -f "$KHO_SNAP/$ban_sau/manifest.json" ]; then
    say "bản mới hoàn tất: $ban_sau — chạy bộ nạp"
    # Lịch launchd không đặt biến này; bộ nạp S09 thiếu nó thì thoát 2. Chỉ đặt ở bước nạp, bước thu giữ nguyên môi trường.
    export DATABASE_URL="${DATABASE_URL:-postgres://oneinvest:oneinvest@localhost:5433/oneinvest}"
    if [ "$(type -t job_step)" = "function" ]; then
      job_step "s09-danh-ba" "nap" nap_ban_moi
      NAP_CODE=$?
    else
      nap_ban_moi
      NAP_CODE=$?
    fi
    say "bộ nạp xong · mã $NAP_CODE"
    if [ "$NAP_CODE" -ne 0 ]; then
      say "nạp hỏng — lượt thoát khác 0, bản thu giữ nguyên để nạp lại"
      exit "$NAP_CODE"
    fi
  else
    say "không có snapshot hoàn tất mới — bỏ bước nạp"
  fi
fi

say "kết thúc lượt · mã $CODE"
exit "$CODE"
