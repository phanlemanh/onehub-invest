#!/bin/bash
# VHZ3 mục 1: dựng, kiểm, sao lưu, thay dist. KHÔNG khởi động lại gateway. Chạy: bash cai.sh <băm sha256 của tệp vá, ghi trong lời giao>
set -euo pipefail
KHO="${KHO:-$HOME/dev/onehub-invest}"; CHO="${CHO:-$HOME/.openclaw/extensions/zalouser}"
cd "$KHO"
# 0. chỉ cài bản ĐÃ GỘP: checkout chính, nhánh main, tệp vá và bộ dựng không sửa dở, đúng băm trong lời giao
[ "$(git rev-parse --abbrev-ref HEAD)" = main ] || { echo "DỪNG 0: $KHO không đứng ở main"; exit 1; }
[ -z "$(git status --porcelain -- collector/openclaw _acceptance/va-goc-bo-hen-khoi-dong-lai)" ] || { echo "DỪNG 0: có tệp sửa dở trong $KHO"; exit 1; }
git ls-files --error-unmatch collector/openclaw/hoi-phien-s03-extension.patch > /dev/null || { echo "DỪNG 0: main chưa có tệp vá"; exit 1; }
BAM="$(shasum -a 256 collector/openclaw/hoi-phien-s03-extension.patch | cut -d' ' -f1)"; echo "MAIN=$(git rev-parse HEAD)"; echo "BAM=$BAM"
[ "${1:-}" = "$BAM" ] || { echo "DỪNG 0: băm trong lời giao «${1:-thiếu}» khác tệp vá trên main"; exit 1; }
LUI="$PWD/_acceptance/va-goc-bo-hen-khoi-dong-lai/lui.sh"; SO="$PWD/collector/openclaw/tests/hoi-phien/so-dist.mjs"
. collector/openclaw/tests/hoi-phien/dung.sh
TAM="$(tam_that vhz3-cai)"; echo "TAM=$TAM"
# 1.0 dựng và build hai bản
hp_dung "$TAM/ban-va" "$HP_TEP_VA"; hp_dung "$TAM/ban-goc" khong
build_tu_patch "$TAM/ban-va"; build_tu_patch "$TAM/ban-goc"
MOI="$TAM/ban-va/extensions/zalouser/dist"; GOC="$TAM/ban-goc/extensions/zalouser/dist"
# 1.1 còn mã album, còn hai cờ hook, không nhập gói @openclaw ra ngoài
E1_CHI_KIEM_DIST="$MOI" bash collector/openclaw/tests/ma-album/chay-extension.sh
for CO in albumMeta pluginHooks SuppressMessageReceivedHooks; do
  grep -q "$CO" "$MOI"/.setup/monitor-*.mjs || { echo "DỪNG 1.1: monitor của bản mới thiếu $CO"; exit 1; }
done
# 1.2 bản đang chạy phải đúng bản chỉ có mã album
node "$SO" "$GOC" "$CHO/dist" || { echo "DỪNG 1.2: bản đang chạy không phải bản chỉ có mã album"; exit 1; }
# 1.3 bản có vá phải khác bản chỉ có mã album
if node "$SO" "$MOI" "$GOC" > /dev/null; then echo "DỪNG 1.3: bản có vá trùng bản không vá"; exit 1; fi
# 1.4 sao lưu, so lại từng tệp
BAK="$CHO/dist.bak-vhz3-$(date +%Y%m%d-%H%M%S)"; cp -R "$CHO/dist" "$BAK"; diff -r "$CHO/dist" "$BAK"; echo "BAK=$BAK"
# 1.5 chép vào tên mới rồi đổi tên. Từ đây hỏng ở đâu cũng phải nói rõ dist có thể đã đổi, vì mọi lần dừng trước đó đều có nghĩa «chưa đụng gì»
trap 'ma=$?; [ "$ma" = 0 ] || echo "HỎNG SAU BƯỚC 1.5 (mã $ma): dist có thể ĐÃ ĐỔI. KHÔNG khởi động lại gateway. Lùi ngay: bash '"'"'$LUI'"'"' '"'"'$BAK'"'"'"' EXIT
rm -rf "$CHO/dist.moi-vhz3"; cp -R "$MOI" "$CHO/dist.moi-vhz3"; diff -r "$MOI" "$CHO/dist.moi-vhz3"
rm -rf "$CHO/dist"; mv "$CHO/dist.moi-vhz3" "$CHO/dist"
# 1.6 kiểm sau khi thay
diff -r "$MOI" "$CHO/dist"
openclaw plugins registry --refresh
openclaw config validate
echo "ĐÃ THAY DIST, CHƯA KHỞI ĐỘNG LẠI. Lùi: bash '$LUI' '$BAK'"
