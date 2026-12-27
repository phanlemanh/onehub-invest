#!/bin/bash
# Bọc hai chế độ `restart` và `cleanup` của scripts/check-db-autostart.sh: hai chế độ ấy dựng container đặc quyền, nên chỉ
# được chạy trên M5 (Mạnh chốt 27/12: «chấm lại trên M5, cho sửa cách đo E6»). Khe M5 hỏng thì kit chạy lại lệnh ở máy thu,
# nơi DB thật đang chạy; lệnh này từ chối ở đó TRƯỚC khi gọi docker. Danh sách cho phép: đúng một vai, không đọc được vai là từ chối.
set -u
ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"
MODE="${1:-}"
case "$MODE" in restart|cleanup) ;; *) echo "FAIL chế độ «${MODE}» không thuộc lệnh bọc này"; exit 2 ;; esac
VAI=$(sed -n 's/^VAI=//p' "$HOME/.config/onehub/hai-may.env" 2>/dev/null | tail -1)
[ "$VAI" = may-phat-trien ] || { echo "FAIL từ chối: vai máy «${VAI:-không đọc được}», chỉ chạy trên M5 (may-phat-trien)"; exit 1; }
# Docker không trả lời thì nói đúng nguyên nhân và in lỗi thật, không báo nhầm thành thiếu ảnh.
LOI=$(docker info 2>&1 >/dev/null) || { echo "FAIL Docker không trả lời trên máy này: ${LOI:-không có thông điệp}"; exit 1; }
# Không tự tải ảnh Docker: thiếu thì dừng và nói tên ảnh.
for a in docker:28-dind alpine:3.20; do
  docker image inspect "$a" >/dev/null 2>&1 || { echo "FAIL thiếu ảnh $a trên máy này, lệnh không tự tải"; exit 1; }
done
echo "PASS vai máy: M5 (may-phat-trien); one-invest-db dưới đây là container DB của M5, không phải DB máy thu"
exec bash "$ROOT/scripts/check-db-autostart.sh" "$MODE"
