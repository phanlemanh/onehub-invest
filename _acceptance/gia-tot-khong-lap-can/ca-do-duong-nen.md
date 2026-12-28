# Sáu ca đỏ của lượt đường nền: ca nào do GT19, ca nào có sẵn

Lượt đường nền chạy trên `956357aca`, lúc nhánh đã có mã GT19, nên `duong-nen.md` (tệp máy sinh, giữ nguyên) ghi «DO SAN» cho ba bộ
là chưa đúng: hai bộ `app_ui` và `pipeline_b` đỏ hoàn toàn do GT19. Bảng này thay cho ba dòng ấy.

| Bộ | Ca | Do ai | Căn cứ | Kết cục |
|---|---|---|---|---|
| app_ui | GT19-AC-6 chiều đỏ: danh sách theo toà về khoá mã tin | GT19 | ca của chính GT19; chuỗi cần đổi khớp hai chỗ sau khi thêm `tinCungCanToaSql` | sửa ca test cho khớp đúng một chỗ |
| app_ui | ON12-AC-1 danh sách tệp quét bằng đúng danh sách viết trước | GT19 | tệp mới `deal-cung-can.tsx` chưa kê | kê tệp vào danh sách quét |
| app_ui | ON12-AC-1 danh sách tệp quét thiếu một tệp | GT19 | cùng tệp ấy | như trên |
| app_ui | ON12-AC-1 0 từ `_Avoid_` trên chuỗi hiển thị | GT19 | GT19 đưa «gắn căn» vào `_Avoid_` của «Tin cùng căn», mà «Gắn căn» là nhãn đúng của bậc B3 ở chín chỗ | bỏ «gắn căn» khỏi `_Avoid_`; định nghĩa vẫn nói «không phải Gắn căn» |
| pipeline_b | VL-AC-5 ma trận kiểm kê | GT19 | `doc-tin-cung-can.mjs` viết tay bốn mã hướng | đọc mã từ `vocab.generated.mjs` |
| pipeline_that | SLT-DC-7 nhóm gộp không lẫn bài khác PN hay khác DT | có sẵn | 25 nhóm; GT19 không sửa tệp nào của đường nạp S03. Commit `8cef50c0b` đo trên nhánh khác, không có GT19, cũng ra 25 và nêu gốc là công tắc GT17 bật 26/12 | bản sửa là `8cef50c0b`, chưa vào main lúc ghi bảng này |

Năm ca do GT19, một ca có sẵn. Ca nào trong sáu ca cũng không nằm trong danh sách ca đỏ sẵn của HT107 (`ca-do-san-main.md`, nhánh HT85).

Sau khi sửa, chạy lại trên M5 sáu tệp test: ba tệp app (DB chép của lượt) và ba tệp pipeline (cụm trống), 129 ca đạt, 0 đỏ, 0 bỏ qua;
`tsc` của app sạch. Chưa chạy lại trọn hai bộ `app_ui`, `pipeline_b`: lượt chấm S4 sẽ chạy.
