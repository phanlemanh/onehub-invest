#!/usr/bin/env bash
# E11 (AC-9): DB chưa có cột thì bước xếp hạng và màn chạy như hôm nay; cloud có cột thì lượt đẩy tự mang, chưa có thì bỏ qua kèm cảnh báo.
# Cloud ở đây là hàm giả trong bộ nhớ (day-cloud.mjs), không lời gọi nào ra ngoài.
. "$(dirname "$0")/khung.sh"
xep thieu
dat "thiếu dòng nói chưa có cột" test "$(grep -c 'chưa áp 189 — bỏ nhóm cùng căn' "$X/thieu.log")" = 1
dat "màn lỗi hoặc vẫn gom khi thiếu cột" man --moi-tin-mot-dong
do_ghim "bản sao đọc thẳng tên cột" "same_home_group does not exist" man --doc-thang
v ap $M189 || dung "không áp được 189"; xep co
dat "mã nhóm sai hình" v hinh-nhom
dat "cloud có cột mà lượt đẩy không mang" node $P/day-cloud.mjs co
dat "cloud chưa có cột mà không cảnh báo, hay vẫn gửi" node $P/day-cloud.mjs thieu
GOC=$(git merge-base origin/main HEAD) || dung "không tìm được gốc nhánh"
dat "nhánh có sửa sync-cloud.mjs" git diff --quiet "$GOC" HEAD -- pipeline/sync-cloud.mjs
ket "thieu-cot"
