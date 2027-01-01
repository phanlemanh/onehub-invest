---
schema_version: 1
feature: Bộ thu đuôi S06 đọc địa chỉ nguồn từ cấu hình trên máy thu, mã không còn tên miền nguồn
slug: thu-duoi-s06-dia-chi-nguon-tu-cau-hinh
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli]
status: draft
approved_by:
approved_at:
design_doc: docs/superpowers/specs/2027-01-01-thu-duoi-s06-dia-chi-nguon-tu-cau-hinh-design.md
---

# Acceptance Contract: thu-duoi-s06-dia-chi-nguon-tu-cau-hinh

## Context

Bộ thu đuôi S06 lấy tin mới 5 phút một nhịp. Mã của nó nằm trên kho công khai và còn ghi tên miền thật của nguồn ở một chỗ, trong khi tên nguồn thật là thông tin
không được rời máy thu. Mạnh tách việc này thành hợp đồng riêng ngày 27/11/2026 (hồ sơ `s06-thu-duoi-do`, mục Ngoài-5).

Hàng nền, miễn số trên màn. Con số đổi: số tên miền nguồn trong mã thu đuôi, từ 1 về 0.

Source input: giám sát giao ngày 01/01/2027 (ZC24, mốc MSD6, hạn 14/01).

## Criteria

- AC-1: Given tệp cấu hình đúng khuôn trên máy thu, When bộ thu đuôi chạy một nhịp, Then địa chỉ, tham số, thứ tự trang, số lời gọi, bản thu và mã thoát giống hệt bản
  trước vòng; And biến môi trường `S06_DUOI_API` nếu có thì vẫn thắng tệp như trước.
- AC-2: Given tệp cấu hình vắng, rỗng, có hơn một dòng, sai tên khoá, không phải địa chỉ https đọc được, là liên kết mềm, hay quyền khác 600, When bộ thu đuôi
  chạy, Then nó thoát 1, không gọi nguồn lần nào, không tạo bản thu, không đổi mốc đã thu; lời báo nêu đường dẫn tệp và lý do. And lệnh xem báo cáo vẫn chạy được khi
  không có tệp.
- AC-3: Given mã, lịch chạy và ca thử của bộ thu đuôi trong kho, When quét địa chỉ ngoài máy, Then không còn chỗ nào (trừ tên
  dành riêng cho thử và dòng khai khuôn của hãng trong tệp lịch); And cấy lại một địa chỉ thì phép quét đỏ và
  nêu đúng tệp.
- AC-4: Given bộ thu đuôi chạy lành, gặp lỗi mạng, bị nguồn từ chối, hay có tệp cấu hình sai khuôn, When đọc mọi thứ nó in ra và ghi xuống đĩa, Then không chỗ nào
  chứa địa chỉ hay tên máy chủ ghi trong tệp cấu hình. Nội dung tin gốc trong bản thu không thuộc câu này: nó giữ nguyên văn theo luật bản thu bất biến.

## Coverage

Trục: địa chỉ lấy từ đâu × bộ thu làm gì tiếp.

| Ô | Ca kiểm |
|---|---|
| Tệp đúng khuôn × thu một nhịp | AC-1 |
| Biến môi trường và tệp cùng có | AC-1 |
| Chỉ có biến môi trường (ca thử với máy chủ giả) | AC-1 |
| Tệp vắng, rỗng, thừa dòng, sai khoá, không https, địa chỉ không phân tích được, liên kết mềm, quyền 644 và 640 | AC-2 |
| Lệnh xem báo cáo, không có tệp | AC-2 |
| Nạp mô-đun từ ca thử cũ, không có tệp | AC-1: bộ ca cũ giữ nguyên phải xanh |
| Lỗi mạng, 403, 404, 5xx × chữ in ra | AC-4 |
| Địa chỉ đúng khuôn nhưng trỏ sai máy chủ | ngoài phạm vi: như mất mạng hôm nay, bước áp so băm với địa chỉ đang chạy |

Ai đọc đầu ra này phía sau: lịch chạy `scripts/thu-duoi-s06.sh` đọc mã thoát (khác 0 thì dừng vòng và thoát cùng mã), cảnh báo máy thu đọc mã thoát của lịch, bước nạp
S06 đọc bản thu. Cả ba không đổi.

## Out of scope

- Bộ quét hằng ngày `pipeline/collect-chotot.mjs` còn 2 chỗ cùng tên miền; ZC43 và BT12 đang sửa tệp ấy. Là việc riêng.
- Một tài liệu khảo sát, hai tệp test của `app/` và bằng chứng của các hồ sơ cũ còn tên miền của nguồn: thuộc đợt dọn tên nguồn.
- Lịch sử git, và tên nguồn nằm trong tên tệp, tên bảng (`collect-chotot`, `stg_chotot_ads`): không đổi ở đây.
- Nhịp thu, vùng, mục, trần lời gọi, địa chỉ đang dùng, tài khoản: giữ nguyên.

## Notes

- Tệp cấu hình phải có trên máy thu trước khi gộp. Thiếu nó thì mọi nhịp thu đuôi thoát 1, cảnh báo kêu sau 6 nhịp (khoảng 30 phút); tin S06 chậm lại tới lượt quét đủ kế tiếp, không mất tin.
- Trùng tệp mã: ZC43 và ZC40 mỗi việc một tệp (`pipeline/test-nua.json`); BT12 hai tệp (thêm `pipeline/collect-s06-duoi.mjs`). Thứ tự gộp: ZC43, ZC40, BT12, ZC24.
- Không viết mã trước khi BT12 gộp: BT12 đổi chỗ bộ thu đuôi lấy vùng và mở DB.
- Một ca mới của BT12 chạy bộ thu thật khi DB chết mà không khai địa chỉ nguồn, nên sẽ đỏ với mã của ZC24. Đề nghị BT12 thêm một dòng môi trường vào ca ấy trước khi
  chấm; không kịp thì phải xin Mạnh sửa phép đo đã ký.
- Ngoài ca ấy, không phép đo đã ký nào phải sửa. Ca thử mới nằm ở tệp riêng, không nhắc bảng nhóm thu, để phép đo của sổ nhóm thu không phải khai thêm.
