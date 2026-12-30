#!/usr/bin/env bash
# tren-m5.sh — HT107: chạy đúng lệnh được giao, chỉ trên máy phát triển (M5). Máy khác thì thoát 97 (bộ chấm đọc là «sai chỗ đứng», không phải sản
# phẩm đỏ) và không mở kết nối nào: làn đối chứng nền của kit chạy ở Mac mini, nơi hàng này không được chạm DB.
#   bash _acceptance/soat-dong-bo-cloud-xanh-lai/probes/tren-m5.sh <lệnh> [đối số…]
[ $# -ge 1 ] || { echo "tren-m5.sh: thiếu lệnh"; exit 2; }
grep -qE '^(export )?VAI=.?may-phat-trien' "${HAI_MAY_ENV:-$HOME/.config/onehub/hai-may.env}" 2>/dev/null || { echo "tren-m5.sh: máy này không phải máy phát triển — không chạy, không mở kết nối nào"; exit 97; }
exec "$@"
