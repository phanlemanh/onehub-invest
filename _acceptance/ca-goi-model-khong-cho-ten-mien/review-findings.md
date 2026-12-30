# Review findings: ca-goi-model-khong-cho-ten-mien (round 1)

## Trong hợp đồng

Không có.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **E3 vẫn báo «ĐẠT AC-3» khi nhánh sửa tệp ngoài agent/ sau commit chốt**
  Người dùng thấy gì: Người dùng không bị ảnh hưởng gì. Rủi ro là phép kiểm phạm vi vẫn có thể báo đạt nếu về sau có thay đổi ngoài phần kiểm thử của trợ lý AI lọt vào đợt này, nên người ký không nên chỉ dựa vào nó.
  Căn cứ: Đợt thay đổi hiện tại không lẫn thứ gì ngoài phạm vi và không mất hay lộ dữ liệu, nên ghi thành hạn chế đã biết là đủ; nếu đợt này còn thêm thay đổi trước khi ký thì cần soát lại danh sách bằng mắt.
  file: `_acceptance/ca-goi-model-khong-cho-ten-mien/rang/do.mjs`
  severity: medium
  Đề xuất: known-limits

## Chi tiết kỹ thuật (tham khảo)

Mục «E3 vẫn báo ĐẠT AC-3», tại `_acceptance/ca-goi-model-khong-cho-ten-mien/rang/do.mjs:104`, source: bugs.

AC-3 đòi: ngoài hồ sơ, thiết kế, lộ trình và hai trang máy vẽ, tệp đổi DUY NHẤT là agent/tests/goi-model.test.ts. Phép so đủ mọi tệp (dòng 90, hàm ngoai/phu) chỉ chạy trên goc..chot. Mà chot (a4b0b5a59) là commit ĐẦU TIÊN của nhánh, chỉ chứa đúng tệp ca, nên vế này luôn xanh. Phần từ chot tới HEAD, nơi thay đổi lạc phạm vi có thể xuất hiện, đi qua sauChot với pathspec `-- agent`. Tệp ở pipeline/, app/, data-api/, scripts/, db/ bị bỏ qua im lặng.

Đã dựng lại: clone tạm của HEAD, thêm một commit sửa pipeline/lib/ai-calls.mjs và data-api/README.md, chạy `do.mjs E3`. Kết quả: cả 6 dòng ok, in «ĐẠT AC-3». Chiều đỏ có sẵn của E3 chỉ cấy tệp trong agent/ nên không lộ lỗ này.

Hiện trạng nhánh không vi phạm: diff b77b045bf...HEAD không có tệp lạ. Lỗi nằm ở phép đo, cho xanh giả với AC-3.

Cách sửa: bỏ pathspec `agent` ở dòng 104, lọc danh sách commit riêng sau chốt bằng chính hàm ngoai() của dòng 90, và cấy thêm một tệp ngoài agent/ vào chiều đỏ.

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
