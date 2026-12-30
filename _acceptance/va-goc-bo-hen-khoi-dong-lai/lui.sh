#!/bin/bash
# VHZ3 mục 4: lùi về bản sao lưu. KHÔNG khởi động lại gateway. Chạy: bash lui.sh <đường BAK mà cai.sh in ra>
set -euo pipefail
CHO="${CHO:-$HOME/.openclaw/extensions/zalouser}"; BAK="${1:-}"
[ -n "$BAK" ] && [ -s "$BAK/index.js" ] && [ -d "$BAK/.setup" ] || { echo "DỪNG: không thấy bản sao lưu «$BAK», chưa đụng gì"; exit 1; }
rm -rf "$CHO/dist.lui-vhz3"; cp -R "$BAK" "$CHO/dist.lui-vhz3"; diff -r "$BAK" "$CHO/dist.lui-vhz3"
trap 'ma=$?; [ "$ma" = 0 ] || echo "HỎNG GIỮA LÚC LÙI (mã $ma): dist có thể ĐÃ ĐỔI hay đang thiếu. KHÔNG khởi động lại gateway. Bản sao lưu còn nguyên, chạy lại đúng lệnh này: bash '"'"'$0'"'"' '"'"'$BAK'"'"'"' EXIT
rm -rf "$CHO/dist"; mv "$CHO/dist.lui-vhz3" "$CHO/dist"
diff -r "$BAK" "$CHO/dist"
openclaw plugins registry --refresh
openclaw config validate
echo "ĐÃ LÙI, CHƯA KHỞI ĐỘNG LẠI"
