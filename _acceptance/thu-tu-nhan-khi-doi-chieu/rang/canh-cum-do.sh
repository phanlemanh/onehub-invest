#!/usr/bin/env bash
# canh-cum-do.sh: chiều đỏ của phép đo nối nhầm cụm. Không mở DB nào: tệp dựng DB và node là bản giả trong thư mục tạm.
# Đường ca.sh → canh-cum.sh là bản thật: cụm chung thì phải thoát 4 trước khi tới node; cụm của lượt thì chạy; không ca nào khớp thì thoát 3.
set -uo pipefail
R="$(cd "$(dirname "$0")" && pwd)"; T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
hong=0; muc() { if [ "$2" = "$3" ]; then echo "đạt · $1"; else echo "ĐỎ · $1: cần «$2», thấy «$3»"; hong=1; fi; }
mkdir -p "$T/_acceptance/x/rang" "$T/db" "$T/app" "$T/bin"; cp "$R/ca.sh" "$R/canh-cum.sh" "$T/_acceptance/x/rang/"
printf '#!/usr/bin/env bash\nshift 2; export DATABASE_URL="$GIA_URL"; "$@"\n' > "$T/db/db-thu.sh"
printf '#!/usr/bin/env bash\necho "$DBV_PG_SERVER" > "$GIA_DAU"; echo "$GIA_RA"\n' > "$T/bin/node"; chmod +x "$T/bin/node"
chay() { # <url> <DBV_PG_SERVER đặt sẵn> <dòng node in ra>
  rm -f "$T/dau"; ( unset DBV_PG_SERVER NB16_CUM; [ -n "$2" ] && export DBV_PG_SERVER="$2"; GIA_URL="$1" GIA_RA="$3" GIA_DAU="$T/dau" PATH="$T/bin:$PATH" bash "$T/_acceptance/x/rang/ca.sh" AC-1 ) > "$T/ra" 2>&1
  ma=$?; toi=$([ -e "$T/dau" ] && cat "$T/dau" || echo "không tới node")
}
OK='ok 1 - NB16-AC-1 thử'
chay postgres://a:a@localhost:5433/t "" "$OK";                            muc "cụm chung cổng 5433 bị từ chối" "4 không tới node" "$ma $toi"
chay "" "" "$OK";                                                         muc "không có cụm của lượt bị từ chối" "4 không tới node" "$ma $toi"
chay postgres://a:a@localhost:61234/t postgres://a:a@localhost:5433 "$OK"; muc "biến trỏ cụm khác bị từ chối" "4 không tới node" "$ma $toi"
chay postgres://a:a@localhost:61234/t "" "$OK";                           muc "cụm của lượt thì chạy, đúng cụm" "0 postgres://a:a@localhost:61234" "$ma $toi"
chay postgres://a:a@localhost:61234/t "" "ok 1 - ca khác";                muc "không ca nào khớp tên thì đỏ" "3" "$ma"
for f in ca.sh chung-thu-tu.sh; do muc "$f: mọi lệnh dựng DB đi qua canh-cum.sh" "$(/usr/bin/grep -cE '^[^#]*--chay-trong' "$R/$f")" "$(/usr/bin/grep -cE '^[^#]*--chay-trong bash "\$[A-Z]+/canh-cum\.sh"' "$R/$f")"; done
[ "$hong" = 0 ] && echo "ĐẠT: phép đo nối nhầm cụm thì đỏ"; exit "$hong"
