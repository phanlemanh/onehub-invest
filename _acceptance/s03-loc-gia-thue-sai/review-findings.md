# Review findings: s03-loc-gia-thue-sai (round 3)

## Trong hợp đồng

Không có finding nào.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Mặc định luật lệch nhau giữa các hàm xuất của transform-zalo: parsePost/laYeuCau/coDauHieuBds mặc định luật CŨ, còn suyLoai/chinhLoaiThueTy/tangLoai mặc định LUAT_PL44**
  Người dùng thấy gì: Hai công cụ đo nội bộ có thể in ra con số không khớp với cả luật cũ lẫn luật mới. Tin trên cổng không bị ảnh hưởng, chỉ số đo của đội vận hành có thể lệch.
  Căn cứ: Chỉ làm sai số đo nội bộ, không mất hay lộ dữ liệu người dùng, và người vận hành chạy lại hoặc đối chiếu được; sửa có thể gom vào đợt dọn sau.
  file: `pipeline/transform-zalo.mjs`
  severity: medium
  Đề xuất: known-limits

- **Thiếu ngoại lệ suite-neu-doi cho tệp evidence của PL44 mà do-gia-thue-sai.mjs ghi khi chạy --ghi-evidence**
  Người dùng thấy gì: Sau khi nộp tệp bằng chứng, một lượt kiểm tra tự động có thể báo đỏ giả. Người dùng cuối không bị ảnh hưởng.
  Căn cứ: Chỉ gây một lần báo đỏ giả ở khâu kiểm tra nội bộ, không ảnh hưởng dữ liệu hay người dùng, và thêm một dòng ngoại lệ là xong khi gặp.
  file: `scripts/suite-neu-doi.test.mjs`
  severity: low
  Đề xuất: known-limits

- **Default luật không nhất quán: suyLoai/chinhLoaiThueTy mặc định PL44 trong khi parsePost/laYeuCau/coDauHieuBds mặc định luật trước PL43**
  Người dùng thấy gì: Một số công cụ đo nội bộ trộn hai bộ luật nên số liệu in ra có thể sai lệch. Tin hiển thị cho người dùng không đổi.
  Căn cứ: Ảnh hưởng chỉ ở số đo nội bộ, không mất hay lộ dữ liệu, chạy lại được; sửa sau không đắt.
  file: `pipeline/transform-zalo.mjs`
  severity: medium
  Đề xuất: known-limits

- **khoi() tính nhánh Yêu cầu bằng luật PL44 cố định, kể cả ở lượt «trước» (luật cũ) của hai thước PL43/PL44**
  Người dùng thấy gì: Báo cáo đo có một con số tham khảo về tin «Yêu cầu» của lượt cũ bị sai. Kết quả nghiệm thu và tin trên cổng không đổi.
  Căn cứ: Con số chỉ để người đọc tham khảo, ngưỡng đạt/trượt không dùng đến, nên hậu quả rất nhẹ và không mất dữ liệu.
  file: `pipeline/lib/nhanh-bai-s03.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 5 — tuyên «nhận mọi dạng tháng» và «thước, luật đồng ý» cho cả lớp nhưng ma trận chỉ là điểm-case viết tay, không sinh từ DANG_THANG × SO_TIEN**
  Người dùng thấy gì: Một vài cách viết «giá theo tháng» hiếm có thể chưa được kiểm tự động, nên tin thuê viết lạ có thể bị lọc nhầm mà chưa ai phát hiện sớm.
  Căn cứ: Rủi ro nhỏ và chỉ ở vài cách viết hiếm; nếu lọc nhầm thì tin chỉ bị bỏ khỏi kho và lượt thu sau sửa luật là lấy lại được.
  file: `pipeline/scripts/do-gia-thue-sai.test.mjs`
  severity: medium
  Đề xuất: known-limits

## Chưa adversarial-verify (refuter chết)

Không có.

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
