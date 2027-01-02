#!/usr/bin/env bash
# canh-cum.sh <lệnh…>: chạy lệnh với DBV_PG_SERVER trỏ về cụm dùng một lần của db-thu.sh --chay-trong (đọc từ DATABASE_URL).
# Cụm chung ở cổng 5433, hay biến đã trỏ sang cụm khác, thì thoát 4 và KHÔNG chạy lệnh. Chiều đỏ: canh-cum-do.sh.
set -uo pipefail
tu() { echo "canh-cum: $*, không chạy"; exit 4; }
cum="${DATABASE_URL:-}"; cum="${cum%/*}"
[[ "$cum" =~ :([0-9]+)$ ]] || tu "không thấy cụm của lượt"
[ "${BASH_REMATCH[1]}" != 5433 ] || tu "đang trỏ cụm chung cổng 5433"
[ -z "${DBV_PG_SERVER:-}" ] || [ "$DBV_PG_SERVER" = "$cum" ] || tu "DBV_PG_SERVER trỏ cụm khác cụm của lượt"
export DBV_PG_SERVER="$cum" NB16_CUM="$cum"   # ca thử so cổng đang nối thật với NB16_CUM
exec "$@"
