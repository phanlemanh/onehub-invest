#!/bin/bash
# dung.sh (VHZ3) — dựng bản chép gateway + plugin từ TỆP .patch, chép phép đo vào; không ghi gì vào kho nguồn ~/dev/openclaw.
# hp_dung <thư mục mới> <tệp vá thứ hai | khong>
HP_DAY="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
. "$HP_DAY/../ma-album/dung-tu-patch.sh"
HP_TEP_VA="$(cd "$HP_DAY/../.." && pwd)/hoi-phien-s03-extension.patch"
hp_noi_goi_con() { # gói con của kho nguồn có node_modules riêng; nối từng gói bằng lối tắt
  local src d g
  src="$(cd "${OPENCLAW_SRC:-$HOME/dev/openclaw}" && pwd -P)"
  for d in "$src"/packages/*/node_modules; do
    g="${d#"$src"/}"
    [ -d "$1/${g%/node_modules}" ] || continue
    noi_goi "$d" "$1/$g" || return 1
  done
}
hp_dung() {
  dung_tu_patch "$1" || return 1
  if [ "$2" != khong ]; then
    [ -s "$2" ] || { echo "thiếu tệp vá hỏi phiên: $2"; return 1; }
    git -C "$1" apply "$2" || { echo "tệp vá hỏi phiên không áp được lên bản có mã album"; return 1; }
  fi
  hp_noi_goi_con "$1" || { echo "không nối được gói con"; return 1; }
  mkdir -p "$1/src/gateway/hoi-phien" && cp "$HP_DAY"/*.ts "$1/src/gateway/hoi-phien/"
}
# hp_vitest <bản dựng> <tên tệp test> <json ra> <tệp dòng kết quả ra> <1 nếu là bản trước vòng>
hp_vitest() {
  (cd "$1" && env -u DATABASE_URL HOME="$1/.nha-gia" CI=true HP_RA="$4" HP_TRUOC="$5" \
    node_modules/.bin/vitest run --config test/vitest/vitest.gateway-core.config.ts "src/gateway/hoi-phien/$2.test.ts" \
    --reporter=json --outputFile="$3") > "$3.log" 2>&1
  echo $? > "$3.ma"
  [ -s "$3" ] || { echo "vitest không ra kết quả:"; tail -20 "$3.log"; return 1; }
}
# hp_test_plugin <bản dựng> <json ra>: bộ test có sẵn của plugin, đúng cấu hình vitest của kho gateway cho plugin này
hp_test_plugin() {
  (cd "$1" && env -u DATABASE_URL HOME="$1/.nha-gia" CI=true node_modules/.bin/vitest run --config test/vitest/vitest.extension-zalo.config.ts \
    extensions/zalouser --reporter=json --outputFile="$2") > "$2.log" 2>&1
  echo $? > "$2.ma"
  [ -s "$2" ] || { echo "bộ test plugin không ra kết quả:"; tail -20 "$2.log"; return 1; }
}
