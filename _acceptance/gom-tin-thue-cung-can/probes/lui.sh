#!/usr/bin/env bash
# Phần lùi của E8 (gt19-va-lui.sh gọi): mã trước GT21 → mã mới → mã trước GT21 trên cùng bản chép.
. "$(dirname "$0")/khung.sh"
ma_goc
xep goc "$X/goc/pipeline/xep-hang-gia.mjs"; v chup "$X/goc.json"
xep moi; grep -qE "nhóm tin thuê: [1-9]" "$X/moi.log" || dung "mã mới không gom tin thuê nào — phép lùi không đo được gì"
xep lui "$X/goc/pipeline/xep-hang-gia.mjs"; v chup "$X/lui.json"
dat "lùi xong nhóm bán khác lượt trước khi đổi mã" v so-nhom "$X/goc.json" "$X/lui.json"
dat "lùi xong hạng khác lượt trước khi đổi mã" v so-hang "$X/goc.json" "$X/lui.json"
dat "lùi xong còn tin thuê mang mã nhóm" t loai-trong rent_lt
t cay-ma-thue "$X/cay.txt" || dung "không cấy được mã nhóm"
do_ghim "để sót một mã nhóm ở tin thuê" "mang mã nhóm: $(cat "$X/cay.txt")" t loai-trong rent_lt
ket "lui"
