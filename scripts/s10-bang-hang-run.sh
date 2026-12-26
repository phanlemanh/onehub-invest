#!/bin/bash
# s10-bang-hang-run.sh — wrapper lịch thu bảng hàng (ZC37, claudedp-2512-7).
# Chép từ tệp bọc launchd (~/.config/onehub/s10-bang-hang-run.sh) vào kho: GIỮ NGUYÊN
# điều kiện bỏ lượt, kiểm băm env, thứ tự bước, mã thoát (0 bỏ lượt ·
# 1 thiếu env/băm lệch · mã bộ thu truyền nguyên · mã bộ nạp khi nạp hỏng).
# MỚI ZC37: (1) in giờ từng bước bằng scripts/lib/job-step.sh — lượt bỏ sớm KHÔNG in
# dòng ghim nào; thư viện vắng thì lượt vẫn chạy đủ bước cùng mã thoát. (2) bước NẠP
# sau bước thu: chỉ khi bộ thu thoát 0 VÀ ra snapshot hoàn tất mới; gọi bộ nạp chung
# của pipeline (một lệnh một tham số đường snapshot — trước ZC37 zk gõ tay sau GIAO,
# claudedp-2112-17); nạp hỏng → lượt thoát khác 0, bản thu giữ nguyên để nạp lại.
# Env tầng A vẫn ở ~/.config/onehub/<nguon>.env (600, kiểm băm) ngoài kho.
# Triển khai: tệp bọc ở ~/.config/onehub thành hai dòng gọi tệp trong kho (GIAO riêng,
# plist không đổi).
# Bỏ rào «lượt trước còn chạy» của bản cũ: mẫu pgrep mở đầu bằng «--» nên pgrep luôn báo sai tham số, rào chưa bao giờ chặn lượt nào.
# Hai lượt chồng nhau do khoá của chính bộ thu chặn: lượt sau thoát 1.
set -u
RUN_DATE="$(date +%F)"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
MARK_DIR="${S10_MARK_DIR:-$HOME/.config/onehub}"
MARK="$MARK_DIR/s10-dung-ngay-$RUN_DATE"
LOG="${S10_LOG:-$ROOT/pipeline/logs/s10-bang-hang.log}"
NODE="${S10_NODE:-/Users/manhphan/.local/bin/node}"
CLI="${S10_CLI:-$HOME/dev/onehub-invest/collector/dist/cli.js}"
KHO_SNAP="${S10_KHO_SNAP:-$HOME/dev/onehub-invest/collector/snapshots/vn}"
NAP_SCRIPT="${S10_NAP_SCRIPT:-$ROOT/pipeline/import-airbnb.mjs}"

# ZC37: in giờ từng bước — thiếu (hoặc không đọc được) thư viện thì chạy như thường
bash -n "$ROOT/scripts/lib/job-step.sh" 2>/dev/null && . "$ROOT/scripts/lib/job-step.sh" || true

say() { echo "$(date '+%Y-%m-%dT%H:%M:%S%z') [s10 wrapper] $*" >> "$LOG"; }

if [ -f "$MARK" ]; then
  say "dừng theo ngày $RUN_DATE — thoát 45/46 trước đó; không mở trình duyệt"
  exit 0
fi

f="${S10_ENV_TEP:-$HOME/.config/onehub/s10.env}"
if [ ! -f "$f" ]; then
  say "thiếu tệp env s10 — thoát khác 0, không gọi nguồn"
  exit 1
fi
# (0312-22) kiểm băm tệp env: lệch băm đã duyệt thì từ chối gọi nguồn.
# S10_HASH_DB chỉ để test đè (khuôn biến THU_SO_S06_*); mặc định là băm đã duyệt.
HASH_DB="${S10_HASH_DB:-633fc274e1077b92}"
HASH="$(/usr/bin/shasum -a 256 "$f" | cut -c1-16)"
if [ "$HASH" != "$HASH_DB" ]; then
  say "băm s10.env lệch ($HASH khác $HASH_DB) — từ chối gọi nguồn"
  exit 1
fi
set -a; . "$f"; set +a

# Bản rỗng: trang đầu không ra dự án nào thì bộ thu vẫn thoát 0 với 0 item, và bộ nạp vẫn ghi một bản 0 dòng. Trước đây người gõ lệnh nạp nhìn
# thấy, nay tệp bọc phải nói. Vài dự án hỏng là chuyện thường của lượt lành nên không tính.
nap_ban_moi() {
  local ke so hong
  ke="$(tr -d ' \n' < "$KHO_SNAP/$ban_sau/manifest.json")"
  so="$(printf '%s' "$ke" | sed -nE 's/.*"counts":\{[^}]*"items":([0-9]+).*/\1/p')"
  hong="$(printf '%s' "$ke" | sed -nE 's/.*"counts":\{[^}]*"failed":([0-9]+).*/\1/p')"
  if [ "${so:-0}" = 0 ]; then
    say "bản rỗng (${so:-không đọc được} item, ${hong:-0} hỏng) — không nạp"
    return 65
  fi
  "$NODE" "$NAP_SCRIPT" "$KHO_SNAP/$ban_sau"
}

# bản hoàn tất mới nhất trước lượt — để biết bước thu có ra bản mới hay không
ban_truoc="$(ls -1 "$KHO_SNAP" 2>/dev/null | grep -F -- "-bang-hang__" | sort | tail -n 1 || true)"

if [ "$(type -t job_step)" = "function" ]; then
  job_step "s10-bang-hang" "thu" "$NODE" "$CLI" collect --city vn --source s10-bang-hang
  CODE=$?
else
  say "thư viện in giờ vắng — chạy bước thu như thường"
  "$NODE" "$CLI" collect --city vn --source s10-bang-hang
  CODE=$?
fi

if [ "$CODE" -eq 45 ] || [ "$CODE" -eq 46 ]; then
  date +%F > "$MARK"
  say "thoát $CODE (chặn/captcha) — ghi dấu dừng ngày $RUN_DATE"
fi

# ZC37: bước NẠP — chỉ khi thu thoát 0 và có snapshot hoàn tất MỚI (khác bản trước lượt)
if [ "$CODE" -eq 0 ] && [ -n "$NAP_SCRIPT" ]; then
  ban_sau="$(ls -1 "$KHO_SNAP" 2>/dev/null | grep -F -- "-bang-hang__" | sort | tail -n 1 || true)"
  if [ -n "$ban_sau" ] && [ "$ban_sau" != "$ban_truoc" ] && [ -f "$KHO_SNAP/$ban_sau/manifest.json" ]; then
    say "bản mới hoàn tất: $ban_sau — chạy bộ nạp"
    # Lịch launchd không đặt biến này; bộ nạp S09 thiếu nó thì thoát 2. Chỉ đặt ở bước nạp, bước thu giữ nguyên môi trường.
    export DATABASE_URL="${DATABASE_URL:-postgres://oneinvest:oneinvest@localhost:5433/oneinvest}"
    if [ "$(type -t job_step)" = "function" ]; then
      job_step "s10-bang-hang" "nap" nap_ban_moi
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
