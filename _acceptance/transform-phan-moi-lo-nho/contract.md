---
schema_version: 1
feature: "Bài S03 vừa vào bảng nạp được dựng thành tin trong vài phút, không chờ hết lượt nạp; chạy lại không nhân đôi, không cho nghỉ nhầm tin"
slug: transform-phan-moi-lo-nho
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli, db]
status: draft
design_doc: docs/superpowers/specs/2026-12-03-transform-phan-moi-lo-nho-design.md
approved_by:
approved_at:
---

# Acceptance Contract: transform-phan-moi-lo-nho

## Context

Hàng TT3 (đợt tin-tuc-thoi-2411, mốc MSV2, hạn 07/12), chỉ S03 (GS phán 03/12). Đo 03/12 trên bản chép (design §6): một lượt đầy đủ 142–154 giây, trong đó tính trong bộ nhớ 88–98 giây, ghi và phân xử 51–52 giây.
Nền 02/12 (ước): vào bảng nạp → thành tin p50 19 phút, p90 32 phút.

## Criteria

- AC-1 (bài mới thành tin): Given một bản chép DB đã chạy lượt đầy đủ, rồi thêm một bài rao S03 đủ giá, diện tích, khu vực, When chạy lô,
  Then có đúng một tin mới mang bài ấy, và mã tin bằng mã mà lượt đầy đủ cấp.
- AC-2 (bằng lượt đầy đủ): Given hai bản chép giống nhau cùng thêm 200 bài mới (bài đơn, bài đăng lại, bài làm tin nhập lại, bài làm tin tách,
  bài tìm mua, rổ, quảng cáo), When một bản chạy lô và bản kia chạy lượt đầy đủ, Then mọi cột của tin và mọi phát biểu còn sống bằng nhau
  (trừ cột giờ và mã lượt); ca chép lô chỉ đọc 200 bài thì đỏ gọi «lệch».
- AC-3 (không cho nghỉ nhầm): Given tập tin sống trước lô, When chạy lô với một bài mới, Then số tin chuyển sang nghỉ bằng đúng số mà lượt
  đầy đủ cho nghỉ; chiều đỏ: bản chép đưa danh sách mã của riêng lô cho bước cho nghỉ thì ca đỏ và gọi số tin bị nghỉ.
- AC-4 (chạy lại): Given lô vừa chạy xong, When chạy lại ngay, Then không dòng `sale_offer_records` hay `field_assertions` nào đổi (so băm toàn
  bảng); và chạy lượt đầy đủ sau đó cũng không đổi dòng nào.
- AC-5 (chỉ ghi phần đổi): Given lô có 3 bài mới, When chạy, Then số dòng tin bị ghi không quá số tin đổi (đếm bằng xmin), và tin không có bài
  mới giữ nguyên xmin.
- AC-6 (một người ghi): Given lượt đầy đủ đang giữ khoá, When chạy lô, Then lô thoát 0, in một dòng «bỏ lượt», không ghi dòng nào; và
  ngược lại; hai lô cùng lúc thì một lô bỏ lượt.
- AC-7 (không có bài mới): Given không bài nào mới từ lượt trước, When chạy lô, Then thoát 0 trong 5 giây, không mở giao dịch ghi.
- AC-8 (nhanh hơn mã cũ): Given một bản chép DB máy thu thêm 20 bài mới, When chạy xen kẽ 5 cặp «lượt đầy đủ của mã cũ, rồi lô» trong cùng một lần
  đo (mỗi lượt đặt lại cùng dữ liệu bằng ROLLBACK), Then cả 5 lô ≤ 120 giây và cả 5 lượt mã cũ > 120 giây (đối chứng: mã cũ phải đỏ ở ngưỡng
  này). Có lượt mã cũ ≤ 120 giây thì ca báo «không kết luận» và hỏng, không được xanh. In tải máy và số từng lượt.
- AC-9 (thước): Given DB máy thu, When chạy `scripts/do-nap-thanh-tin.mjs` (chỉ đọc), Then in theo ngày số bài, p50 và p90 của «vào bảng nạp → có
  trong `sale_offers`» cho S03; không bài thì nói «không có số», không in 0; đầu ra chỉ mang mã nguồn và số.
- AC-10 (không đổi phần của bên khác): Given nhánh, When so với main, Then `matchPhuong` cho cùng kết quả trên 5.000 bài thật; `write-offers`,
  `offer-key`, `assert`, `transform-chotot` và phần trên ranh giới làn của `zalo-import-daily.sh` không đổi byte nào.

## Con số trên màn

| Số | Hôm nay | Sau TT3, có dịch vụ nền | Sau TT3, không có dịch vụ nền | Lệnh |
|---|---|---|---|---|
| S03, vào bảng nạp → thành tin, 07–22h, p90 | 32 phút (02/12 cả ngày; ước) | đích ≤ 10 phút; chưa đo | gần như không đổi: chỉ bớt phần ghi của lượt 15 phút, chưa đo | AC-9 (lệnh mới) |
| S03, đăng → đủ trường để hiện, p50 và p90 | 27 và 50 phút (181 tin, 01–02/12, chưa tính đẩy cloud) | chưa đo | chưa đo | câu đo trong phiếu cơ hội |
| S03, đăng → hiện trên Invest, p50 | 739 phút (02/12, lệnh TT1) | TT1 sẽ KHÔNG đổi, vì nó đợi nhãn đọc gộp đêm | không đổi | `scripts/thuoc-dang-den-invest.mjs` |
| Một lượt transform trên bản chép | 142–154 giây | lô 91–102 giây: SUY, chưa đo | như bên trái | `probes/do-transform.mjs` |

Phần chỉ đạt khi có dịch vụ nền `com.oneinvest.transform-lo-nho`: dòng đầu. Cần lời riêng của Mạnh (Hỏi-1).

## Câu hỏi

- Hỏi-1: lô chạy theo lịch nào? Khuyến nghị **một dịch vụ nền riêng `com.oneinvest.transform-lo-nho`, mỗi 3 phút**, vì chỉ vậy lô mới chạy
  trong lúc nạp. Cần lời riêng của Mạnh và là một bước áp sau khi gộp. Lối khác: chỉ chạy trong lượt 15 phút; rẻ hơn nhưng không đạt p90 ≤ 10 phút.
- Hỏi-2: ngưỡng «p90 ≤ 10 phút» đo cả ngày hay 07–22h? Khuyến nghị **07–22h**, vì đêm chưa có lượt nạp. Lối khác: cả ngày, phải đợi ZV nạp đêm.

## Coverage

Trục: bài (mới đơn · đăng lại · nhập lại · tách · không thành tin) × lượt (lô · đầy đủ · hai lô) × trạng thái (có bài mới · không có · đang khoá).
- Bài đơn → AC-1; năm loại bài → AC-2; tin nghỉ → AC-3; chạy lại → AC-4; phần ghi → AC-5; khoá → AC-6; rỗng → AC-7; tốc độ → AC-8; thước → AC-9;
  ranh giới → AC-10.

## Đường đo

- `bat_khi` của hàng: «p90 ≤ 10 phút cho S03» → AC-9 (thước) + số sau áp; «chạy lại lô không nhân đôi bản ghi» → AC-4.
- «Lệnh TT1» trong `bat_khi` không đo chặng này; AC-9 làm lệnh riêng.

## Out of scope

- S06 (PL38); đẩy cloud (HT10); bước nạp và nạp đêm (ZV); đọc gộp (TT2); sửa TT1 (P2).
- Cài dịch vụ nền: bước áp, cần lời riêng của Mạnh.

## Notes

- Chưa khai hạng thật sự T3 hay T2: máy suy T2; chạm đường ghi tin lõi nên gap-probe xét lại.
