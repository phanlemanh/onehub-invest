---
slug: dat-tra-nhom-land
at: 2026-12-23T22:28:41Z
verdict: findings
p0: 0
p1: 3
p2: 3
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | contract, design, evals | Căn trong danh bạ không có `propertyType`, nên câu «đất nhận ra bằng nhóm Đất» sai với căn | Căn loại đất ra trống như nhà và mặt bằng; tài liệu chỉ khách sang một trường không có | `UNIT_KEYS` ở `data-api/src/contract/property.ts` | fixed: AC-4, AC-7 và E7 tách phần tin rao khỏi phần căn; design nói rõ căn mất dấu đất; đếm số căn đất trên bản chép |
| P1 | evals E9 | Cấy tin đất có hạng giá vào fixture phá tiền đề «bảng hạng rỗng» của chính test ấy | Tin đối chứng rơi khỏi kết quả, ca đỏ oan; tệp fixture lại ngoài phạm vi AC-10 | fixture đã có sẵn tin bán đất ở phường A | fixed: E9 dùng tin có sẵn, ghim thông điệp thật của ca |
| P1 | evals E7 | Chữ `Land` đã có sẵn trong mô tả `propertyType`, vế ấy xanh suông; README chỉ đo việc vắng chữ cũ | Xoá chữ cũ mà không viết cách nhận ra đất, E7 vẫn xanh | câu dẫn ghim ở AC-7 | fixed: AC-7 ghim câu dẫn; E7 thêm chiều đỏ bỏ câu ấy khỏi README |
| P2 | contract | Bảng «Chọn khác thì sửa gì» thiếu AC-7 | Chọn để trống tin cho thuê thì câu dẫn sai với các tin ấy | bảng lựa chọn × tiêu chí | fixed: thêm AC-7, E7 |
| P2 | design | Nhật ký đòi SHA của commit đặt phiên bản; PB42 ghim số 0.3.1 trong test | Gộp kiểu squash làm SHA hỏng; tăng phiên bản làm ca của PB42 đỏ | `data-api/test/docs-tham-chieu.test.ts` | fixed: design ghi thứ tự hai commit, gộp bằng merge commit, nới ca của PB42 |
| P2 | evals E3, E6 | So với merge-base nên hỏng nghĩa sau khi gộp | Chạy lại hồ sơ đã ký thì thấy 0 ô đổi, đỏ oan | commit mốc cố định | fixed: `rang/moc.txt`; E10 ghi rõ chỉ có nghĩa trước khi gộp |
