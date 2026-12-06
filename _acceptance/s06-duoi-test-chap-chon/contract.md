---
schema_version: 1
feature: Tệp test thu đuôi S06 không còn đỏ ngẫu nhiên ở ca «lỗi mạng → thử lại» — nhận diện lần lùi theo vị trí, số ngẫu nhiên cố định
slug: s06-duoi-test-chap-chon
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli]
status: signed-off
design_doc: docs/superpowers/specs/2026-12-04-s06-duoi-test-chap-chon-design.md
approved_by: Mạnh
approved_at: 2026-12-05
---

# Acceptance Contract: s06-duoi-test-chap-chon

## Context

Ca «lỗi mạng → thử lại tới đủ 3 lần rồi ném lỗi thường» trong `pipeline/scripts/collect-s06-duoi.test.mjs` đỏ một lần trên CI
(PR 669, 87aea0ac7) với dãy chờ [1500, 3000, 3000] thay vì [1500, 3000]. Nguyên nhân nằm ở tệp test: bộ thu nghỉ trước mỗi lời
gọi 2000–3999 ms ngẫu nhiên, còn hàm nhận diện lần lùi lọc theo GIÁ TRỊ (1500 hoặc 3000), nên lần nghỉ đúng 3000 ms bị tính là
một lần lùi (đo 200.000 lượt: 0,149%). Phiên ZT sửa ở commit 9beb95fca (vòng claudedp-0412-3), chỉ đổi tệp test này: nhận diện
lần lùi theo vị trí (lần ngủ ngay sau một lời gọi), nguồn giả tiêm số ngẫu nhiên cố định, thêm ca tái tạo lỗi CI. Mã viết trước hồ
sơ; GS phán 04/12 dựng hồ sơ T2 riêng thay vì ghim lại hồ sơ đã ký `s06-thu-duoi-do`.

## Criteria

- AC-1: Given tệp test ở HEAD chép ra thư mục tạm và môi trường không có DATABASE_URL, When chạy tệp 30 lần liên tiếp, Then cả 30 lần
  thoát 0 với đúng 56 ca qua, 0 đỏ, 5 bỏ qua (năm ca cần DB). Đây là phép đo hồi quy tổng số ca, không đo độ chập chờn: bản cũ
  chỉ đỏ 0,15% mỗi lượt nên 30 lần không phân biệt được cũ và mới — AC-2, AC-3 mang phần đó.
- AC-2: Given tệp test ở HEAD, When chạy, Then ba ca có tên đều qua: ca tái tạo CI (tiêm số ngẫu nhiên 0,5 trong tệp, mọi lần
  nghỉ trước lời đúng 3000 ms), ca «lỗi mạng → thử lại…», ca «429 và 403…»; và Given cùng bản chép mà hàm nhận diện lần lùi bị thay
  về bản lọc theo giá trị, When chạy, Then đúng một ca đỏ là ca tái tạo, với thông điệp «trong đó bốn lần ngủ đúng bằng 3000 ms,
  nhưng chỉ hai lần là lùi» — ca tái tạo bắt được đúng lỗi đã sửa.
- AC-3: Given số ngẫu nhiên của tiến trình bị ép bằng 0,5, When chạy bản test CŨ (blob 4cf355a0d, trước 9beb95fca), Then đúng hai ca
  đỏ: ca lỗi mạng đếm dãy lùi [3000, 1500, 3000, 3000, 3000] và ca 429/403 đếm [3000] — cùng cơ chế với lần đỏ trên CI (lần nghỉ
  trước lời bằng 3000 ms bị đếm là lần lùi; trên CI chỉ lời thứ ba rơi 3000 ms nên dãy là [1500, 3000, 3000]); còn tệp ở HEAD dưới
  cùng phép ép thì xanh trọn.

## Coverage

- Trục: bản test (cũ · mới) × số ngẫu nhiên (thật · ép 0,5) × ca bị ảnh hưởng (lỗi mạng · 429/403) × hàm nhận diện (vị trí · giá trị).
- Mới × thật: AC-1 (hồi quy tổng ca). Mới với ca tái tạo trong tệp, và cấy hàm theo giá trị: AC-2. Cũ × ép, hai ca: AC-3. Cũ ×
  thật: ngoài phạm vi — đỏ 0,15% mỗi lượt, không đo được bằng lặp; AC-3 thay bằng phép ép tất định.
- Tệp ở HEAD không đọc `Math.random` (nguồn giả tiêm số cố định), nên phép ép ở AC-3 chỉ là đối chứng cho HEAD, không phải phép đo
  chính của bản mới.
- Bộ thu (`pipeline/collect-s06-duoi.mjs`) không đổi trong vòng này; năm ca cần DB không chạy (không DATABASE_URL).

## Out of scope

- Sửa bộ thu S06 hay đổi khoảng nghỉ ngẫu nhiên: hành vi bộ thu đúng thiết kế, chỉ tệp test đọc sai.
- Ghim lại hay sửa hồ sơ đã ký `s06-thu-duoi-do`: hồ sơ đó không đổi chữ nào; E8 của nó chỉ đúng trên nhánh gốc (GS phán 04/12).
- Năm ca cần DB của tệp test: không đổi, chạy ở suite pipeline của kho trên DB thử.

## Notes

- Các phép đo chạy trên bản chép `git archive HEAD pipeline` dưới thư mục tạm, không DB, không mạng, không ghi vào cây kho.
- Hồ sơ `s06-thu-duoi-do` có `paths` chứa tệp test này; lưới trước gộp chỉ soát hồ sơ trong diff PR nên PR không bị chặn vì nó.
  Lượt ghim lại sau này của hồ sơ đó sẽ thấy tệp test đổi — đó là việc của lượt ghim ấy.
- Known limits — chọn ở Cổng Bằng chứng 2026-12-06:
  - Ngoài-1: Nguồn giả của tệp test chỉ xoá cờ «vừa gọi» khi ngủ, nên một ca mới lấy hai trang trên cùng nguồn giả có thể đếm nhầm lần nghỉ trước lời đầu của trang 2 thành lần lùi.
