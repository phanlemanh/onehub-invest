---
schema_version: 1
feature: Tin bán S03 (chênh giá, cắt lỗ, voucher) thôi bị đọc thành tin thuê 100 triệu–1 tỷ; giá «6tr5,», «1tỷ480 Nội…» đọc đúng; câu tìm «khách 1 nữ …» là Yêu cầu
slug: s03-loc-gia-thue-sai
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [data, cli]
status: signed-off
approved_by: Mạnh
approved_at: 2026-11-28
design_doc: docs/superpowers/specs/2026-11-28-s03-loc-gia-thue-sai-design.md
---

# Acceptance Contract: s03-loc-gia-thue-sai

## Context

PL44, GS giao dãy P3 28/11, ngay sau PL43 (`s03-thu-lai-tin-roi-oan`), xếp chồng trên nhánh PL43. Ba lỗi PL43 thu phạm vi chuyển
sang: tin bán đọc thành thuê 175–200 triệu, giá «1ty490»/«4tr5», câu tìm «KH 1 nữ … in Stu». Đo DB máy thu 28/11 (chỉ đọc, luật
PL43 làm gốc): 213 bài đổi giá thuê, 7 bài đổi giá bán, 285 bài tin bán đọc nhầm thành thuê rời kho, 18 câu tìm rời kho. Hiện kho
có 50 tin thuê S03 giá ≥ 100 triệu. Bảng phủ ca: design doc.

**Phụ thuộc:** nhánh cắt từ đầu nhánh PL43 (`edb8a9cb9`). PL43 không gộp (Mạnh dừng vòng) thì PL44 tách lại từ main; PL43 đổi
phạm vi hay luật sau chữ ký này thì PL44 quay lại Cổng Phạm vi (AC-5, AC-6, AC-7 lấy luật và mã PL43 làm gốc).

## Criteria

### AC-1 — Giá «XtrY» đứng trước dấu chấm, phẩy
Given «Sẵn Stu kệ bếp Ori 5tr3. Lh», «1PN+ NTCB 6tr5, 1/12 ở được», «2PN full 7tr5 ạ», và đối chứng «6tr50 full», «2tr5.000», «5tr»,
When `parsePost` (luật mới) đọc,
Then ba câu đầu ra 5,3 · 6,5 · 7,5 triệu; đối chứng giữ đúng kết quả luật cũ (ghim giá trị trong test).

### AC-2 — Giá «NtỷYYY» có chữ đứng sau
Given «Giá : 1tỷ480 Nội thất full», «Hàng Bán S105 1pn+ Giá 1ty980 Nội thất CĐT», «Giá 2ty620 nét», và đối chứng «3 tỷ 2 ngủ»,
«8 tỷ 4 tầng», «2ty450»,
When `parsePost` (luật mới) đọc,
Then ba câu đầu ra 1,48 · 1,98 · 2,62 tỷ; đối chứng giữ đúng kết quả luật cũ (ghim giá trị).

### AC-3 — Tin thuê giá 100 triệu–1 tỷ không ghi tháng không thành tin thuê
Given «Căn 2n era lankmark cắt 700tr Thanh toán tiến độ», «Studio London cắt 600 tr gần hết thu 150 tr», «chủ làm nội thất 400triệu
2n2vs» (nhóm cả hai) và đối chứng «Villa T13 8PN Giá 100tr/ tháng», «cho thuê biệt thự 120 triệu/tháng», «Biệt thự full đồ 150tr/th», «shophouse 200tr/thang»,
«nhà phố 180 triệu 1 tháng», «biệt thự 130tr mỗi tháng», «Studio 7tr full», «cho
thuê nhà 1,2 tỷ» (đường thuê từ 1 tỷ cũ),
When `suyLoai` rồi `chinhLoaiThueTy` và `lyDoGiaPhiLy` đọc,
Then ba câu đầu không thành tin (lý do `thue-tren-100-trieu`); tám đối chứng giữ đúng kết quả luật cũ (ghim; sáu câu có đơn vị
tháng vẫn là tin thuê).

### AC-4 — Câu tìm «khách N nữ/nam» là Yêu cầu; «nhận khách 1 nữ» vẫn là tin rao
Given «khách 1 nữ ở 1pn+ tài chính 7-7.5tr», «KH 1 nữ 1/12 in Stu full 7tr khu tropical», «Khách 1 nữ chốt onl 1PN+ full 8tr» và
đối chứng «Sẵn stu bếp rèm Khu ORI 5tr/th, nhận khách 1 nữ đi làm», «Studio 6tr ưu tiên khách 1 nữ»,
When `suyLoai` đọc,
Then ba câu đầu ra nguồn `yeu-cau`; hai đối chứng là `rent_lt`; đột biến bỏ phần loại «nhận/ưu tiên» thì đối chứng đỏ gọi tên câu.

### AC-5 — Qua transform thật, chạy lại không đổi (cross-layer)
Given DB thử (ROLLBACK) với bài S03 tổng hợp: một bài «cắt 700tr», một bài «6tr5, … 1PN+», một câu «khách 1 nữ …», một tin thuê
«Villa 100tr/tháng»,
When chạy transform-zalo với luật PL43 (tiêm qua tham số), rồi luật PL44 hai lần,
Then pha PL43: bài «cắt 700tr» là tin thuê 700 triệu (chiều đỏ), bài «6tr5,» giá 6 triệu; pha PL44: bài «cắt 700tr» không thành
tin, bài «6tr5,» giá 6,5 triệu, câu tìm không thành tin, tin «Villa» y nguyên; lần hai không đổi dòng nào.

### AC-6 — Thước trên bản chép dữ liệu thật (cross-layer)
Given bản chép DB máy thu (db-thu, ROLLBACK),
When thước chạy hai lượt transform-zalo rồi 420 trên cùng bản chép (luật PL43, rồi luật PL44),
Then ở lượt PL44: tin thuê S03 sống giá > 100 triệu, < 1 tỷ, không đơn vị tháng (đếm bằng biểu thức tháng riêng của thước, độc lập
với luật) = 0; tin thuê cùng khoảng giá CÓ đơn vị tháng không đổi so với lượt PL43; tin rò ≤ 90; tin thuê «giá tốt» rò ≤ 17; tin
S03 sống giảm không quá 80 so với lượt PL43 (đo thử −48); in số tin đổi giá, tin thuê «giá tốt» hai lượt, và 20 tin rời kho chọn
ngẫu nhiên (hạt giống cố định, chữ đã che) để người đọc; vượt ngưỡng nào thì thoát 1 gọi tên ngưỡng.

### AC-7 — Không hồi quy
Given cây sau sửa,
When chạy test luật loại tin hiện có, test PL42 và PL43, và hai nửa suite pipeline,
Then xanh, và các tệp test cũ không đổi kỳ vọng nào so với đầu nhánh PL43 `edb8a9cb9` (chỉ được thêm ca).

## Coverage

- Trục A — dạng giá × loại tin: «XtrY» trước dấu [AC-1] · «NtỷYYY» có chữ sau [AC-2] · thuê 100 triệu–1 tỷ [AC-3] · câu tìm
  «khách N nữ» [AC-4]
- Trục B — đường thật: transform, chạy lại [AC-5] · dữ liệu thật, rào PL42, ô tin thuê sai [AC-6] · hồi quy [AC-7]
- Bảng phủ ca đếm từ DB máy thu, cột «ai đọc phía sau»: design doc.

## Out of scope

- Rổ hàng nhiều căn một giá (cần tách căn) — hàng riêng.
- «1tỷ4xx» che số trong rổ hàng — đường giá che số của PL43 giữ nguyên.
- Câu tìm viết tự do khác ngoài «khách N nữ/nam» — đo precision riêng.
- Bài chỉ có ảnh; dựng căn S03; màn Ops.

## Đường đo

- Ô DB một: tin thuê S03 sống giá 100 triệu–1 tỷ KHÔNG đơn vị tháng → 0 ← AC-6 (thước đếm bằng biểu thức tháng riêng).
- Ô DB hai: tin thuê S03 sống giá 100 triệu–1 tỷ CÓ đơn vị tháng: giữ nguyên giữa lượt PL43 và PL44 ← AC-6.
- Hiện kho có 50 tin thuê S03 giá ≥ 100 triệu (gồm cả hai ô).
- Ô DB: tin S03 sống giảm khoảng 48 — giảm ĐÚNG (tin bán đọc nhầm thành thuê và câu tìm), không phải mất tin rao ← AC-6.
- Rào: tin rò ≤ 90, tin thuê «giá tốt» rò ≤ 17 ← AC-6.

## Notes

- Không có lượt áp riêng: lượt `zalo-import-daily.sh` kế tiếp đưa luật vào hiệu lực sau gộp, như PL42, PL43.
- Known limits — chọn ở Cổng Bằng chứng 2026-11-29:
  - Ngoài-1: Hàm đọc tin S03 lấy luật mặc định khác nhau (đọc giá dùng luật cũ, suy loại dùng luật mới), nên công cụ đo nội bộ gọi không truyền luật có thể ra số lệch; tin trên cổng không đổi — sửa ở PL45.
  - Ngoài-2: Chạy thước PL44 với cờ ghi bằng chứng sẽ làm một lượt kiểm tự động báo đỏ giả cho tới khi thêm dòng ngoại lệ.
  - Ngoài-3: Cùng gốc với Ngoài-1 (mặc định luật không nhất quán giữa các hàm) — sửa ở PL45.
  - Ngoài-4: Số tham khảo «nhánh Yêu cầu» ở lượt luật cũ của hai thước PL43, PL44 tính bằng luật mới; ngưỡng không dùng số này — sửa cùng PL45.
  - Ngoài-5: Các dạng ghi giá theo tháng được kiểm bằng danh sách câu viết tay, chưa sinh đủ mọi tổ hợp; dạng tháng hiếm có thể bị lọc nhầm mà chưa bị bắt.
