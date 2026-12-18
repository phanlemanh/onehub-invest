---
schema_version: 1
feature: Tin căn hộ S03 ghi tên toà mà danh bạ đã có toà nhưng thiếu bí danh (Smart City; H2, E1, E2) gắn được đúng toà
slug: bi-danh-toa-con-thieu
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli]
status: signed-off
approved_by: Mạnh
approved_at: 2026-11-30
design_doc: docs/superpowers/specs/2026-11-30-bi-danh-toa-con-thieu-design.md
---

# Acceptance Contract: bi-danh-toa-con-thieu

## Context

Đo lại ở S1 (30/11, DB máy thu, chỉ đọc) cho thấy ba lỗi, không phải thiếu bí danh:

- Smart City nằm ngoài phạm vi luật gắn PL20, vì luật chỉ nạp danh bạ OP1 và GP.
- Toà H1–H3, M1–M3 (OP1) và A1–A3 (Smart City) nằm dưới nút dự án con không có cha.
- E1, E2 ở GP trùng tên giữa hai toà.

Hàng này sửa luật gắn và đầu vào của nó: nạp Smart City, nhận dự án con của hệ, chặn tên giống đơn vị. Không migration.
E1, E2 ở GP đề xuất ra ngoài phạm vi (Hỏi-2): chạy khô luật phân xử tên trùng ra 0/127 tin, vì tin E1/E2 là bài liệt kê nhiều
toà, không phải trùng tên. Bước ghi `buocGhepToa` có sẵn tự áp ở lượt nạp S03 kế tiếp sau khi gộp; hồ sơ áp đủ năm
thứ. Bảng phủ ca ở design doc §2.

## Criteria

- AC-1: Given danh bạ có Smart City và tin căn hộ S03 của Smart City, When luật gắn dựng đầu vào, Then Smart City được xét như OP1
  và GP: tin ghi tên toà Smart City đã có trong danh bạ gắn toà ấy; `KHU_SLUG` của mẫu nhãn hai khu không đổi.
- AC-2: Given dự án cha và một dự án con khai trong hệ, When dựng danh bạ của dự án cha, Then dự án con thành vùng con (tên và bí
  danh của nó), toà của nó thành toà của vùng ấy, tin của cha ghi tên toà của con gắn đúng toà ấy, và tin của chính dự án con
  không đổi kết quả. Hệ đọc `parent_id` dự án → dự án khi có, đọc hằng khai trong mã khi chưa. Hằng gồm OP1 ← Masteri Waterfront
  và Smart City ← Lumière Evergreen (theo Hỏi-1).
- AC-3: Given chữ bài có tên toà đứng ngay sau chữ số hay «/» («75 m2», «50tr/m2», «3m2»), When dò tên toà, Then chỗ ấy không tính
  là tên toà; «toà M2», «M2-1508», «M2 tầng 12» vẫn khớp toà M2.
- AC-4 (judgment): Given kết quả chạy khô của AC-6, When rút mẫu 30 tin mới gắn toà bằng hạt giống cố định (chia theo Smart
  City, H1–H3/M1–M3 OP1, A1–A3), Then mỗi tin in mã tin, dự án, toà gắn và đoạn khớp ±30 ký tự (không in tên, SĐT người bán), và
  người chấm ở Cổng Bằng chứng thấy ≥ 27/30 tin gắn đúng toà.
- AC-5: Given hiện trạng `offer_building` trên DB máy thu, When chạy khô luật mới (chỉ đọc), Then 0 tin chuyển từ toà này sang toà
  khác. Tin đang gắn toà rời toà ≤ 3, mỗi tin in mã tin và lý do. Tin đang gắn vùng rời vùng = 0 ở cả OP1, GP, Smart City
  (chạy khô r6: rời vùng 0 ở cả ba; rời toà 10, đều ở OP1, 8 tin do «m2» chưa chặn hết).
- AC-6: Given DB máy thu, When chạy khô luật mới (chỉ đọc), Then:
  - Smart City từ 0 lên ≥ 27% số tin căn hộ S03 của dự án gắn toà (Mạnh 03/12, thay «≥ 130 tin» của Hỏi-3);
  - tin ghi H2 ở OP1: ít nhất 70 tin gắn toà H2, là số đếm, không phải tỉ lệ (Mạnh 03/12, thay «≥ 70/77»);
  - OP1 và GP gắn toà không giảm.

  Lệnh in số trước–sau theo dự án và theo tên toà, không in chữ bài.
- AC-7: Given DB lượt có fixture ba dự án và một dự án con, When chạy `buocGhepToa` hai lần, rồi gỡ dự án con khỏi hệ và chạy lần
  ba, Then lần một ghi đúng phát biểu toà cho tin của cha với `rule_id` có sẵn; lần hai không đổi dòng nào; lần ba rút đúng các
  dòng trỏ toà của dự án con.
- AC-8: Given hồ sơ áp, When đọc và diễn tập trên bản chép DB máy thu, Then hồ sơ có đủ năm thứ:
  - lệnh áp (gộp rồi lượt nạp kế, hoặc chạy tay bước gắn);
  - số chạy thử;
  - sao lưu `field_assertions` của bốn `rule_id` (`ghep-toa-cot`, `ghep-toa-cot-chuan`, `ghep-toa-chu-model`, `ghep-toa-model`)
    trước áp;
  - cách lùi (hoàn lại mã, rồi chạy bước gắn rút dòng);
  - lệnh kiểm sau.

  Diễn tập lùi đưa tập (mã bài, toà hoặc vùng, `rule_id`) đang sống của bốn `rule_id` về đúng bản sao lưu: chênh lệch 0 dòng.

## Coverage

Bảng phủ ca đếm trên DB máy thu ở design doc §2. Trục và ca:

- Phạm vi dự án: OP1, GP (không đổi), Smart City (mới) → AC-1, AC-6
- Hệ dự án con: con có trong hằng, con có `parent_id`, tin của chính dự án con, gỡ con khỏi hệ → AC-2, AC-7
- Chữ bài: tên toà thường, tên giống đơn vị sau chữ số hay «/», tên đứng trước mã căn → AC-3
- Độ đúng tin mới gắn: Smart City, OP1 dự án con, A1–A3 → AC-4
- Tên trùng E1/E2 ở GP: ngoài phạm vi (Hỏi-2, đo 0/127)
- Không lùi: toà X → toà Y, rời toà, rời vùng ở cả ba dự án → AC-5
- Dữ liệu thật: Smart City, H2, OP1/GP không giảm → AC-6
- Ghi và lùi: ghi lần một, lần hai, gỡ hệ, hồ sơ áp, diễn tập lùi → AC-7, AC-8

## Đường đo

- Tin gắn toà theo dự án: `node pipeline/scripts/bi-danh-toa/do-that.mjs --chi-doc` trên DB máy thu. Báo sau lượt nạp S03 đầu tiên
  sau khi gộp, cạnh số chạy thử của AC-6 (r6 30/11: Smart City 0 → 133; OP1 1.483 → 1.663; H2 0 → 74/77). AC-6 bảo đảm lệnh và số
  chạy thử.
- Gắn nhầm toà: cùng lệnh in số tin đổi toà (AC-5) — chỉ phủ tin đã gắn. Tin mới gắn đo bằng mẫu 30 tin chấm tay (AC-4); mẫu
  nhãn PL35 không phủ Smart City.

## Out of scope

- Đúc toà cho Imperia Sola Park và Imperia Smart City (G1–G3, I1–I5; 122 tin Smart City): ngoài phạm vi, vì danh bạ chưa có toà và
  cần nguồn danh mục.
- Đặt `parent_id` cho dự án con: ngoài phạm vi, vì là DA38 `du-an-con-tu-hau-to-khu`; hàng này chỉ đọc cha khi đã có.
- E1, E2 ở GP (127 tin chưa gắn): ngoài phạm vi theo Hỏi-2, vì chạy khô luật phân xử tên trùng ra 0 tin — bài liệt kê nhiều toà
  cần luật khác; gộp toà trùng S08↔S09 (Masteri Centre Point) là DA19.
- Đưa Masteri Centre Point vào hệ GP: ngoài phạm vi, vì chạy khô làm 283 tin đang gắn phân khu rơi về chưa gắn.
- Gắn trục, căn: ngoài phạm vi, vì là PL36 và GCH1 (GCH1 sau DA75, cùng tệp).

## Notes

- Giới hạn đã biết, giữ nguyên lời AC-3 (GS phán 03/12, Mạnh «DA75: viết lại» 04/12): chữ sau «/» không tính là tên toà, nên bài viết
  «M1/M2» hay «toà H2/M2» có thể bị hiểu là chỉ nói một toà. Số tin dính chưa đếm.
- Bài chỉ nêu tên dự án con, không nêu toà, ra lý do `du-an-con` và không gắn mức vùng: DB chỉ nhận nút phân khu ở mức vùng.
- Thẻ chấm 30 tin của AC-4 và băm nằm ở máy thu; người chấm máy không thấy, cần chữ Mạnh ở cổng.
- Known limits — chọn ở Cổng Bằng chứng 2026-12-05:
  - Ngoài-1: Tin viết hai tên toà liền nhau («M1 M2») hay số tầng đứng trước tên toà («tầng 12 M2») có thể mất tên toà thứ hai vì luật chặn đơn vị hiểu nhầm là m²; tin khi đó gắn thiếu toà, không gắn sai toà.
  - Ngoài-2: Bộ test chưa có hai mẫu chữ đó, nên thước chưa đỏ khi luật nuốt tên toà.
