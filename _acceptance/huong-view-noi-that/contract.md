---
schema_version: 1
feature: Người vận hành lọc Căn giá tốt theo hướng, view, nội thất, pháp lý; giá trị đến từ trường nguồn S06 và chữ bài S03, S06 thành phát biểu có bằng chứng, và bộ lọc nói phủ bao nhiêu tin
slug: huong-view-noi-that
owner: phanlemanh@gmail.com
risk_tier: T3
surfaces: [db, pipeline, ui]
status: implemented
design_doc: docs/superpowers/specs/2026-12-02-huong-view-noi-that-design.md
lo_trinh_ma: CG12
veto_state:
approved_by: Mạnh
approved_at: 2026-12-03
---

# Acceptance Contract: huong-view-noi-that

## Context

Hàng CG12 (mốc MS5c, 10/12), Cổng Đáng «CG12 build» (Mạnh 02/12). Hôm nay tin S06 và S03 chưa có phát biểu hướng, nội thất,
pháp lý, view nào (85.042 dòng hướng là căn S16); `/ops/deals` không lọc được các thông số này. Vòng này: migration 161 mở ba
trường phát biểu và bốn cột tin; S06 ghi từ trường nguồn, S03 và S06 ghi từ chữ bài bằng luật xác định; `/ops/deals` thêm
bốn ô lọc nói độ phủ. Bảng phủ ca đếm từ bản chép máy thu: design doc §2. Tệp ngoài vùng M5 (`app/src/app/ops/**`,
`app/src/components/ops/**`, `pipeline/**`, `db/migrations/161_*`): GS đã cho.

## Acceptance Criteria

> Lời AC-1, 2, 3, 4, 7, 8, 9, 10 đổi ngày 08/12 khi làm lại trên nền TS1 (169): Mạnh «CG12 đổi lời: đồng ý cả 8 theo khuyến
> nghị» (từng chỗ đổi ở `decisions.jsonl`, dòng d-20261207T230107Z-41…48). Hướng, nội thất, pháp lý là cột của 169
> (`direction_faces`, `furnished` năm mã `furnished_level`, `documents_available` chín mã); vòng này chỉ thêm `view` (170).

- **AC-1** Given DB của riêng lượt đã áp mọi migration đứng trước 170 có trong main (gồm 169 của TS1), When áp
  `db/migrations/170_*.sql` hai lần, Then `field_assertions` nhận `view` (CHECK dựng lại từ danh sách đang có cộng `view`, không
  viết tay); trigger miền từ chối `view = 'lake,sea'` (mã lạ), `view = 'river,lake'` (chưa sắp xếp), `view = 'lake,lake'`
  (trùng), thông điệp nêu trường và giá trị; nhận `view = 'lake,river'`; `sale_offer_records` có cột `view` NULL được, chiếu từ
  giá trị thắng (gợi ý suy luận và giá trị ngoài miền thành NULL), và `sale_offers` mang bốn cột ở cuối (ba của 169 + `view`);
  lần áp thứ hai không đổi gì (băm định nghĩa bằng nhau); tệp lùi `170-lui.sql` đưa schema về đúng trước 170.
- **AC-2** Given bộ đọc trường nguồn S06 của TS1 (`docDacTrungS06`, đọc CHỮ nguồn của chính tin), When chạy các ca của TS1 trong
  `pipeline/lib/dac-trung-s06.test.mjs`, Then bảng «Giá trị viết trước» đọc đủ 8 hướng, 9 pháp lý, 5 nội thất; căn hộ chỉ có
  hướng cửa → không phát biểu hướng; căn hộ có cả cửa và ban công → lấy ban công; ban công ngoài 1–8 không phát biểu; nội thất
  mã 3 ra hai mã khác nhau theo tin bán, tin thuê; chiều đỏ: bộ đọc theo mã số làm sai ca mã 3 nội thất và ca pháp lý mã 4.
  Bộ đọc mã S06 riêng của CG12 bỏ.
- **AC-3** Given ma trận viết trước câu chữ bài — mỗi mã view có ít nhất một câu khớp, «view đẹp» → `other`, hai view trong
  một bài → danh sách sắp xếp, câu phủ định («không có view», «bị chắn view»), câu «nội thất» mơ hồ («nội thất tuỳ khách»), câu
  nêu hai mức nội thất khác nhau, «sổ hồng chính chủ», «sổ đỏ riêng, SHR», «HĐMB», «chờ sổ», «giấy tay», «ban công hướng Đông
  Nam», chữ hoa và không dấu (`view ho`), When chạy bộ luật chữ, Then mỗi câu ra đúng phát biểu theo mã của TS1 (năm mã nội
  thất; pháp lý mã `documents_available`: «sổ hồng chính chủ» → `da_co_so`, «sổ hồng/đỏ riêng», «SHR» → `so_hong_rieng`)
  (`e1_rule`, `observed`, `rule_id`, `evidence.trich` chứa chỗ khớp, ≤ 120 ký tự) hoặc không ra gì; chiều đỏ: bỏ luật phủ định
  thì câu «không có view» đỏ, thông điệp nêu câu.
- **AC-4** Given DB của riêng lượt có tin S06 (payload mẫu từ khuôn bên ghi thật của transform, không viết tay) và tin S03 có
  bài, When chạy transform S06, transform S03 rồi phân xử như đường đêm, Then `sale_offer_records` có bốn cột (ba của 169 qua
  phân xử, `view` qua trigger chiếu của 170) đúng giá trị thắng theo mã của TS1; tin có cả trường nguồn và chữ khác giá trị →
  cột theo trường nguồn, `field_provenance` ghi `lower_disagree`; chạy lại lần hai không thêm phát biểu nào (đếm bằng nhau);
  chiều đỏ: tắt trigger chiếu cột view thì ca nêu «cột view trống».
- **AC-5** Given lược đồ tạm có tin với đủ tổ hợp bốn cột (có/thiếu từng cột, view hai mã), When gọi đọc danh sách theo trang
  của `/ops/deals` với từng tham số `direction`, `view`, `furnished`, `legal` và tổ hợp với kind, vị trí, loại hình, Then danh sách
  chỉ chứa tin khớp mọi điều kiện, tổng và phân trang đúng; tham số sai mã bị bỏ qua (như `type` sai hôm nay); URL đọc ra viết
  lại bằng nhau (round-trip `urlThamSoDeal`); chiều đỏ: bỏ điều kiện view trong SQL thì ca nêu tham số `view`.
- **AC-6** Given cùng lược đồ tạm, When đọc số cho thanh lọc, Then (a) mỗi trường trả «có giá trị x / y tin» đúng bằng câu đếm
  độc lập viết trong test (lệch 0) trong phạm vi kind + vị trí + loại hình đang chọn; (b) số cạnh từng lựa chọn của Hướng, View,
  Nội thất, Pháp lý = số căn danh sách hiện khi chọn lựa chọn đó, theo tab đang mở và cùng mọi ô lọc khác đang bật (lệch 0, mọi
  tổ hợp của ma trận viết trước × bốn tab); (c) hai câu đếm đọc bảng tin một lượt trên lược đồ giống cloud; (d) khi một ô đang
  lọc, số «đang ẩn N tin chưa có <trường>» = y − x của trường đó; chiều đỏ: đếm trên toàn bảng thay vì phạm vi thì ca đỏ, nêu
  phạm vi; đếm theo tin đại diện của căn, hay bỏ chiều tab, thì ca (b) đỏ.
- **AC-7** Given `deals.ts` và lược đồ tạm cloud thiếu bốn cột, When đọc `/ops/deals`, Then câu rơi về bản cloud không có bốn
  cột, trả `coDacDiem = false`, thanh lọc ẩn bốn ô và hiện dòng «chỉ có ở máy thu …»; `CLOUD_ALLOW.sale_offers` có đủ bốn
  cột lọc; tệp DDL catch-up của vòng này tồn tại, chỉ `ADD COLUMN IF NOT EXISTS` cột `view` (ba cột kia đi tệp của TS1); chiều đỏ: thêm `field_provenance` vào `CLOUD_ALLOW`
  thì ca canh cột bị cấm đỏ.
- **AC-8** Given bản chạy của chính nhánh trên DB của riêng lượt mà AC-9 dựng (bản chép máy thu, đã áp 169, 170 và chạy transform + phân xử; kiểm trước `sale_offers` có bốn cột, thiếu thì BLOCKED), đăng nhập vai ops, When mở `/ops/deals` ở 1280 px sáng, tối
  và 390 px, chọn «Căn hộ», Nội thất «Đủ nội thất», rồi thêm View «Hồ», Then bốn ô hiện cạnh «Loại hình» với «Có giá trị x / y
  tin» (ô Nội thất ba mức gom từ năm chữ nguồn bằng bảng ở tầng đọc, ô Pháp lý chín mã `documents_available`); danh sách chỉ còn tin khớp; dòng «Đang ẩn N tin chưa có …» hiện; «Xoá bộ lọc» xoá cả bốn; 390 px không cuộn ngang,
  thanh lọc tối đa ba dòng ô chọn (chỉ đếm dòng có ô chọn hay nút bộ chọn; dòng chữ số phủ, «Đang ẩn», «Xoá bộ lọc» không
  đếm) và chữ trong ô chọn không bị cắt, trừ tên vị trí dài ở ô Vị trí được cắt bằng «…» và bấm vào thấy đủ tên; mở sheet một
  căn thấy Hướng, View, Nội thất, Pháp lý; mọi khung che ảnh tin, tên, SĐT, chữ bài. (cross-layer)
- **AC-9** Given bản chép DB máy thu vào DB của riêng lượt, áp 169 (khi vắng) và 170 rồi chạy transform S06 + S03 + phân xử trên
  bản chép, When chạy `pipeline/scripts/do-phu-dac-diem.mjs`, Then căn hộ bán S06 có nội thất ≥ 50% và pháp lý ≥ 40% số tin
  (ngưỡng ô cơ hội; pháp lý là cột `documents_available`, đếm mọi phát biểu đã có — từ chữ bài và từ chữ nguồn S06 của TS1;
  không có lối «chưa đo»); mỗi trường (hướng,
  view, nội thất, pháp lý) của căn hộ bán S06 và tin bán S03 in tỉ lệ, dưới 20% là đỏ (ngưỡng CHẾT) — trừ hướng và pháp lý của
  tin bán S03: chỉ in tỉ lệ, không xét ngưỡng (Known limits, Mạnh chọn lối (a) 02/12); số theo nguồn × loại ×
  kind ở cột mới bằng câu đếm độc lập từ payload/chữ (lệch 0); hàm đếm phủ thật của `deals.ts` trên cùng DB cho từng tổ hợp
  kind × loại hình bằng số của lệnh đo (lệch 0); lệnh không ghi DB chung của máy thu.
- **AC-10** Given `pipeline/mappings.yaml`, `CONTEXT.md` và `db/migrations/170_*.sql`, When người đọc, Then sổ có mã `view` trong
  `assertion_field` (dd_lookup View) và cột `sale_offers.view`, KHÔNG có trục hay cột trùng nghĩa với `furnished`,
  `documents_available` của TS1 (pháp lý một nguồn theo RESO DD); bảng gom năm chữ nội thất về ba mức lọc khớp ghi chú Furnished
  của sổ; `vocab --check-db` khớp CHECK của 170 trên DB của lượt; `CONTEXT.md` ghi tham số lọc `furnished`, `legal` ở `/ops/deals`
  trên hai thuật ngữ Nội thất, Pháp lý của TS1. (judgment)

## Coverage

Quét hình thái preset `entity-feature` (sổ: dòng approach S1). Trục và thước:

- Trục A — trường: hướng (AC-2, AC-3) | nội thất (AC-2, AC-3) | pháp lý (AC-2, AC-3, Hỏi-1) | view (AC-3).
- Trục B — nguồn của giá trị: trường S06 (AC-2) | chữ S06 (AC-3, AC-4) | chữ S03 (AC-3, AC-4) | hai nguồn lệch (AC-4).
- Trục C — loại × kind: căn hộ · nhà · đất · mặt bằng · phòng × bán · thuê [thước CE: chín dòng bảng phủ ca design doc §2,
  đếm 02/12] (AC-2 ma trận, AC-9 trên dữ liệu thật).
- Trục D — giá trị: có · vắng · mã lạ · phủ định · nhiều giá trị (AC-1, AC-2, AC-3).
- Trục E — bề mặt và người đọc phía sau: DB (AC-1) | pipeline (AC-4) | lọc máy chủ (AC-5) | số phủ (AC-6) | cloud thiếu cột
  (AC-7) | màn thật (AC-8) | dữ liệu thật (AC-9) | từ vựng (AC-10) [CE chưa kiểm chứng: cloud SAU khi áp DDL chỉ đọc lại
  được sau Hỏi-2].

## Đường đo

- «Căn hộ bán S06 có nội thất ≥ 50%, pháp lý ≥ 40%» · số từ `do-phu-dac-diem.mjs` trên bản chép (AC-9), sau áp chạy lại trên
  DB máy thu · AC-9.
- «Số trên bộ lọc khớp câu đếm độc lập, lệch 0» · AC-6 (lược đồ tạm) + AC-9 (dữ liệu thật).
- «Bộ lọc không che tin thiếu giá trị» · dòng «Đang ẩn N tin» · AC-6, AC-8.
- «Dưới 20% tin có giá trị sau transform là CHẾT» · cùng lệnh AC-9, in tỉ lệ từng trường.

## Out of scope

- View, nội thất, pháp lý đọc bằng model (ba model được phép) — vòng sau nếu luật xác định phủ dưới ngưỡng (Hỏi-3; nếu Mạnh
  chọn model ngay thì AC-3 đổi thành đọc bằng model kèm audit và hợp đồng duyệt lại).
- Hướng và pháp lý của tin bán S03 đạt ngưỡng 20%: luật chữ đo trên bản chép máy thu 02/12 chỉ phủ hướng 3,6%, pháp lý 13,0%.
  Mạnh chọn lối (a) 02/12 («Đồng ý theo khuyến nghị»): vế này sang Known limits, đọc bằng model cho S03 là hàng riêng (Hỏi-3).
- Pháp lý từ mã nguồn S06 ngoài mã 6 của căn hộ: nhà, đất chưa có nhãn; mã 2, 5 trả `chua-nhan` (khớp chữ 26% và 62,8%), mã
  4 trả `ma-la`, mã 1 chưa nhãn (48.644 tin thô) — nhãn mới là hàng riêng.
- «area:…» hiện ở ô Vị trí khi phạm vi có 0 căn (tái hiện: Cầu Giấy + Đất) — lỗi có sẵn của ô Vị trí, hàng riêng.
- Hiện bốn thông số trên cổng Invest (thẻ tin, trang tin) — hàng khác của MS5c.
- Chế độ lọc phía trình duyệt cũ `DealsGrid` (chỉ chạy khi thiếu bảng xếp hạng).
- Áp DDL lên Supabase và áp 170 lên máy thu (161 cũ bỏ 08/12): việc của hồ sơ áp sau Cổng Bằng chứng (Hỏi-2), không phải AC.
- S05, S01, S02, S08, S16 (S16 đã có hướng ở căn, không phải tin).

## Notes

- Duyệt lại 2026-12-03 (Mạnh gõ ở phiên M5.MS5c): «CG12: đồng ý cả bốn» — số cạnh lựa chọn theo tab (AC-6 b), sheet thêm bốn
  trường (AC-8), đếm dòng ô chọn (AC-8), chạy vòng 4 sau khi chạy lẻ và làm thử E8 xanh; «CG12: chỉ đếm dòng ô chọn; tên vị trí
  dài cắt bằng …» (AC-8); «CG12: đồng ý thêm hvn_so_can» (E6b). Căn cứ: vòng 3 REJECT ở 2de688079, E8 FAIL.

- Ô cơ hội ghi «hướng đã thành phát biểu (85.042)»: đó là căn S16, không phải tin — design doc §1.
- Migration 161 do GS cấp (04/12); 08/12 làm lại trên nền TS1 (169), 161 bỏ, thay bằng 170 chỉ thêm view (GS phán, Mạnh duyệt
  đổi lời tám tiêu chí: «CG12 đổi lời: đồng ý cả 8 theo khuyến nghị»). Áp 170 lên máy thu theo hồ sơ áp (lệnh áp, số chạy thử = AC-9, sao lưu, cách lùi, lệnh kiểm).
