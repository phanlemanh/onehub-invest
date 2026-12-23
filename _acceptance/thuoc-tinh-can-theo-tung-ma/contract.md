---
schema_version: 1
feature: Ô «Chưa vào danh bạ» và hai lệnh ghi thuộc tính căn đọc lần thu mới nhất của từng mã căn; căn rời bảng hàng không mất số, mỗi lượt ghi có trần
slug: thuoc-tinh-can-theo-tung-ma
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli, ui]
status: draft
approved_by:
approved_at:
design_doc: docs/superpowers/specs/2026-12-24-thuoc-tinh-can-theo-tung-ma-design.md
---

# Acceptance Contract: thuoc-tinh-can-theo-tung-ma

## Context

Mỗi lần thu chỉ có một phần số mã căn, nhưng ba chỗ đang đọc «lần thu mới nhất» của cả nguồn hay cả dự án. Hệ quả: trang Danh bạ báo thiếu mã, lệnh ghi S16 không gặp lại căn của lần thu cũ, và lệnh
bù của DA77 chạy lại sẽ rút số của căn đã rời bảng hàng S08. Vì vậy DA77 đang bị cấm chạy `--ghi` lần hai.

**Ô nào đổi trên màn:** ô «Chưa vào danh bạ» ở trang dự án của Danh bạ (`/ops/registry/[nodeId]`, máy thu): Ocean Park 1 4 → 821, Ocean Park 3 470 → 1.262, ba dự án kia giữ 0; tổng 474 → 2.083. Lệnh đo:
`probes/dem-doc-lap.sql`.

**Thứ tự:** viết mã sau khi DA81 vào `main`; hai hàng chung tệp lệnh S16 và lớp đọc của trang.

## Criteria

- AC-1: Given bản chép DB máy thu, When mở ô phủ của từng dự án có bí danh S16, Then số «Chưa vào danh bạ» bằng câu đếm SQL độc lập đọc lần thu mới nhất của từng mã (mốc: 821 · 1.262 · 0 · 0 · 0); mã ở
  hai toà, mã mơ hồ, mã đã có căn không tính; bốn số còn lại của ô phủ và mọi dòng của lưới giữ nguyên như trước.
- AC-2: Given trang dự án lớn nhất trên cùng bản chép, When đọc bằng câu mới và câu cũ xen kẽ, Then trung vị của câu mới không quá ‹GIAY-TRAN›.
- AC-3: Given nhiều lần thu S16 mà mỗi lần thiếu một phần mã, When chạy lệnh S16, Then mỗi căn được ghi theo lần thu mới nhất có mã của nó, mang giờ của lần thu ấy; căn không có lần thu mới hơn
  không bị rút hay chèn lại; mã chỉ có ở lần thu không giờ thì không ghi, có đếm; `--snapshot` vẫn chỉ đọc đúng lần thu ấy. Trên bản chép đã qua lượt ghi của DA81: thêm 0, rút 0.
- AC-4: Given lệnh S16 giữ ô loại nhà theo luật DA81, When in kết quả, Then «giữ trống» và «giữ giá trị cũ» là hai số riêng theo dự án, lý do; «giữ trống» bằng số của DA81 (mốc 2.258) và giá trị cũ
  của 3.845 shophouse còn nguyên.
- AC-5: Given S08, S10 có nhiều lần thu, When chạy lệnh bù, Then mỗi mã lấy dòng của lần thu mới nhất có mã đó, gộp dòng trùng chỉ trong lần thu ấy; căn rời bảng hàng giữ số và được đếm riêng theo
  ngày thấy lần cuối; căn còn trong bảng mà nguồn sửa số thì số cũ rút với `gia-tri-nguon-doi` và số mới được ghi; ‹AC5-TRONG›; đầu ra có đủ các số ấy cả ở `--json`, không có mã căn hay tên nguồn.
- AC-6: Given một lượt `--ghi` của lệnh S16 hay lệnh bù cần thêm hoặc rút nhiều hơn trần, When chạy, Then không dòng nào đổi, thoát 3, in số cần thêm, cần rút theo lý do và cách khai trần; khai
  `--tran-them`, `--tran-rut` đủ thì ghi đúng số đã in; trần mặc định là ‹TRAN›.
- AC-7: Given dự án S10 đã nối có căn thấp tầng nhãn Shophouse hay TMDV, When `--ghi`, Then ô loại nhà ấy không được ghi và được đếm «giữ, chờ DA12», các ô khác của căn vẫn ghi; căn hộ, nhà thấp tầng
  nhãn khác không bị giữ.
- AC-8: Given bản chép đã qua lượt ghi của DA77 và DA81, When chạy lệnh bù bản mới, Then lượt đầu thêm ‹THEM-LAI›, rút 0; lượt hai thêm 0, rút 0; bản chiếu lên cloud trùng từng dòng trước và sau; `ap.md` có đủ lệnh áp, số chạy
  thử, sao lưu trước, cách lùi đã thử, lệnh kiểm sau và điều kiện chạy lại.

## Coverage

- Trục nguồn: S16 | S08 | S10 [thước CE: ba bảng nạp mà hai lệnh đọc]
- Trục mã qua các lần thu: có ở lần mới nhất | chỉ ở lần cũ | rời rồi quay lại | chỉ ở lần thu không giờ [thước CE: bảng phủ ca §2]
- Trục giá trị giữa hai lần thu: như cũ | nguồn sửa | thành trống | trống thành có [thước CE: bảng phủ ca §3]
- Trục nhóm so: đạt | dưới ngưỡng | thiếu mẫu | đổi phán giữa hai tuần [thước CE: bảng phủ ca §4]
- Trục chế độ chạy: đối chiếu | ghi trong trần | vượt trần | ghi lần hai | lùi [thước CE: vòng đời lệnh]
- Trục bên đọc: ô phủ và lưới của trang | bản chiếu lên cloud | giá chủ đầu tư | soát diện tích danh mục [thước CE: tìm mọi chỗ đọc bảng nạp S16 và phát biểu căn]

## Out of scope

- Ghi thuộc tính cho 3.046 căn S16: hàng DA81, đi trước.
- Tạo căn cho 2.083 mã mà ô này đếm: hàng này chỉ đếm cho đúng.
- Ghi nốt 2.258 ô loại nhà, đổi mã shophouse: sau DA12.
- Nối dự án S10 vào danh bạ: hàng DA79.
- Đổi ngưỡng 90%, 30 căn, 0,5 m² của DA77.
- Đưa số bù lên cloud; migration mới; sửa đường đồng bộ.

## Notes

- Áp lên DB máy thu sau khi gộp, từ `main`, theo `ap.md`. Chỉ có số bù ở máy thu đổi, cloud không đổi.
