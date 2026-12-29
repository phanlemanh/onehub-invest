#!/bin/bash
# VHZ3 mục 1: dựng, kiểm, sao lưu, thay dist. KHÔNG khởi động lại gateway. Chạy: bash cai.sh
set -euo pipefail
KHO="${KHO:-$HOME/dev/onehub-invest-zcode}"; CHO="${CHO:-$HOME/.openclaw/extensions/zalouser}"
cd "$KHO"; SO="$PWD/collector/openclaw/tests/hoi-phien/so-dist.mjs"
. collector/openclaw/tests/hoi-phien/dung.sh
TAM="$(tam_that vhz3-cai)"; echo "TAM=$TAM"
# 1.0 dựng và build hai bản
hp_dung "$TAM/ban-va" "$HP_TEP_VA"; hp_dung "$TAM/ban-goc" khong
build_tu_patch "$TAM/ban-va"; build_tu_patch "$TAM/ban-goc"
MOI="$TAM/ban-va/extensions/zalouser/dist"; GOC="$TAM/ban-goc/extensions/zalouser/dist"
# 1.1 còn mã album, còn hai cờ hook, không nhập gói @openclaw ra ngoài
E1_CHI_KIEM_DIST="$MOI" bash collector/openclaw/tests/ma-album/chay-extension.sh
# 1.2 bản đang chạy phải đúng bản chỉ có mã album
node "$SO" "$GOC" "$CHO/dist" || { echo "DỪNG 1.2: bản đang chạy không phải bản chỉ có mã album"; exit 1; }
# 1.3 bản có vá phải khác bản chỉ có mã album
if node "$SO" "$MOI" "$GOC" > /dev/null; then echo "DỪNG 1.3: bản có vá trùng bản không vá"; exit 1; fi
# 1.4 sao lưu, so lại từng tệp
BAK="$CHO/dist.bak-vhz3-$(date +%Y%m%d-%H%M%S)"; cp -R "$CHO/dist" "$BAK"; diff -r "$CHO/dist" "$BAK"; echo "BAK=$BAK"
# 1.5 chép vào tên mới rồi đổi tên
rm -rf "$CHO/dist.moi-vhz3"; cp -R "$MOI" "$CHO/dist.moi-vhz3"; diff -r "$MOI" "$CHO/dist.moi-vhz3"
rm -rf "$CHO/dist"; mv "$CHO/dist.moi-vhz3" "$CHO/dist"
# 1.6 kiểm sau khi thay
diff -r "$MOI" "$CHO/dist"
openclaw plugins registry --refresh
openclaw config validate
echo "ĐÃ THAY DIST, CHƯA KHỞI ĐỘNG LẠI. Lùi: bash lui.sh '$BAK'"
