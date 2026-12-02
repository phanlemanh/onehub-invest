---
schema_version: 1
feature: Tin S03 gắn toà hay phân khu được xếp hạng giá trong nhóm toà (lùi phân khu) × loại (× số phòng ngủ) ở bảng riêng offer_price_rank_toa, mang nhãn «Giá tốt» theo định nghĩa 09/11; /ops/deals lọc theo toà, phân khu và dải tầng; trang một căn nói hạng cấp toà và lý do lùi; ô «Có hạng cấp toà» của mốc MS3 đếm toà + phân khu
slug: gia-tot-cap-toa
owner: phanlemanh@gmail.com
risk_tier: T3
surfaces: [db, pipeline, ui]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-01
design_doc: _acceptance/gia-tot-cap-toa/design.md
---

# Acceptance Contract: gia-tot-cap-toa

## Context

Hàng CG11 (`docs/plan/lo-trinh.json`), mốc MS3 «S03 tới toà», đích theo Mạnh 30/11 câu 3 = (A): ô 2 là tin có hạng cấp toà
hoặc phân khu, từ 50% ô 1. Hàng đứng trên CG10 (bảng hạng cấp dự án, #456 + 105/106), PL20, DA5, DB1b — đều đã ký. T3 vì có
migration 147. GS chốt 01/12 lối B: bảng riêng, `offer_price_rank` không đổi (design §3 D1). Định nghĩa «giá tốt» 09/11 áp
nguyên. Bảng phủ ca đo trên DB máy thu: design §2.

## Criteria

- AC-1: Given DB của riêng lượt (chuỗi migration của nhánh, view `offer_building`/`offer_project` tạm từ thân thật) và ma trận
  tin viết trước của một toà có 12 căn bán căn hộ (2PN đủ 10, 1PN 2 căn) cộng tin thuê có m² và thuê 2PN thiếu m² từ 10 căn,
  When chạy `xep-hang-gia.mjs`, Then mỗi tin bán có một dòng `offer_price_rank_toa` với `cap = toa`, `nut` = `building_key`,
  `n`/`trung_vi`/`p20`/`hang_pct`/`duoi_trung_vi_pct` bằng phép tính độc lập của test (lệch ≤ 0,1) trên phiếu theo căn (hai tin
  một căn là một phiếu); tin ≤ p20 và dưới trung vị từ 5% có `nhan = gia-tot`, tin ≤ p20 dưới 5% không nhãn; tin 2PN
  `pn_nhom = 2`, tin 1PN `pn_nhom` NULL và `pn_lui = true`; tin thuê so trong nhóm thuê, thuê thiếu m² có `thuoc = gia-thang-pn`.
  Bốn đột biến đỏ, thông điệp nêu mã tin: bỏ điều kiện 5%; nhóm theo dự án thay toà; mỗi tin một phiếu; bỏ khoá PN khỏi nhóm
  giá tháng.
- AC-2: Given ma trận viết trước, mỗi ô một ca:
  - toà dưới 10 phiếu, phân khu cha ≥ 10;
  - toà và phân khu đều dưới 10;
  - tin gắn vùng là subzone;
  - tin gắn vùng là nút `building` không có dòng `buildings`, có subzone tổ tiên;
  - toà mà nút vùng là `project` (không subzone tổ tiên);
  - tin `xung_dot`;
  - tin không có `offer_building`;
  - tin có toà mà thiếu loại hình;
  - tin bán có toà thiếu m².

  When chấm, Then lần lượt:
  - `cap = phan_khu`, `nut` = id subzone, `ly_do = toa-duoi-10`;
  - một dòng `cap` NULL không số, `ly_do = toa-pk-duoi-10`;
  - `cap = phan_khu`;
  - `cap = phan_khu` ở subzone tổ tiên;
  - dòng `toa-pk-duoi-10` khi toà dưới 10, còn toà ≥ 10 thì `cap = toa`;
  - không dòng (cả hai ca `xung_dot` và không có `offer_building`);
  - không dòng (thiếu loại hình);
  - không dòng (thiếu m²).

  Mỗi ô một assert. Nhóm phân khu gom MỌI phiếu trong phân khu — tin gắn vùng và tin của mọi toà trong phân khu, kể cả toà đã
  đủ 10 (như nhóm dự án của CG10 gom mọi phường): ô «toà A 12 căn và toà B 4 căn cùng phân khu» cho tin toà B `cap = phan_khu`,
  `n = 16`; đột biến chỉ gom tin lùi (B ra `toa-pk-duoi-10`) đỏ nêu mã tin.
- AC-3: Given tin có toà với ba nguồn tầng — `offer_unit` gắn có `floor`; `floor_raw = '15'`; `floor_raw = 'tầng trung'` —
  When chấm, Then `tang`/`tang_nguon` lần lượt là số danh bạ/`danh-ba`, 15/`tin`, NULL/NULL; tầng không đổi `n`, `trung_vi`
  của nhóm (đột biến chia nhóm theo tầng đỏ).
- AC-4: Given bốn môi trường:
  - DB không có view `offer_building`;
  - DB có view nhưng chưa áp 147;
  - DB có view dưới lược đồ không phải `public` trong `search_path`;
  - DB đủ cả hai.

  When chạy `xep-hang-gia.mjs` hai lần, Then:
  - hai ca đầu → thoát 0, đúng một dòng in («chưa có offer_building — bỏ hạng cấp toà» / «chưa áp 147 — bỏ hạng cấp toà»);
  - ca lược đồ khác → được dò thấy, có dòng `toa`; đột biến dò `public.offer_building` đỏ;
  - ở mọi môi trường `offer_price_rank` giống hệt từng cột so với lượt chạy trên nhánh chính (trừ `computed_at`, `run_id`);
  - chạy lần hai `offer_price_rank_toa` giống hệt (trừ `computed_at`, `run_id`);
  - tin rời toà giữa hai lượt → dòng đổi theo;
  - đột biến ném sau DELETE 424 → cả hai bảng giữ dòng cũ;
  - áp 147 hai lần không lỗi.
- AC-5 (cross-layer): Given DB thử có tin S03 với hạng cấp toà, cấp phân khu, dòng lùi không số và tin chỉ có hạng dự án,
  When chạy bước số mốc của `600_data_flow.sql`, Then:
  - `building_ranked` = số tin S03 căn hộ, `offer_building.status = gan`, DISTINCT `offer_id`, có `hang_pct` trong
    `offer_price_rank_toa` (toà + phân khu) — cùng tập lọc với ô 1 — đếm độc lập; fixture có thêm một tin S03 shophouse có
    hạng toà và một tin `xung_dot`, cả hai không được đếm;
  - `project_ranked` bằng giá trị khi chạy không có bảng mới;
  - DB không có bảng 147 → `building_ranked = 0`, không lỗi;
  - hai đột biến đỏ: chỉ đếm `cap = toa`; bỏ lọc căn hộ.
- AC-6 (cross-layer): Given DB thử sau AC-1…AC-3, When đọc trang một căn (`/ops/deals/[offerId]` qua lib thật) cho năm tin:
  tin bán cấp toà có nhãn, tin thuê 2PN thiếu m² cấp toà, tin cấp phân khu lùi, tin dòng lùi không số, tin không có dòng toà,
  Then câu lần lượt là:
  - «So với N căn cùng toà <tên toà> (<tên dự án>), cùng loại (căn hộ), cùng 2PN» kèm «Giá tốt», với N = `n` của bảng;
  - «… cùng 2PN, theo giá thuê tháng»;
  - «Toà chưa đủ 10 căn — so với N căn cùng phân khu <tên>»;
  - «Toà và phân khu chưa đủ 10 căn — xem hạng cấp dự án»;
  - không có khối toà.

  Mỗi câu một assert, có cặp dương/âm. Câu cấp dự án CG10 của cùng tin không đổi. Lược đồ không có bảng 147 → trang không lỗi,
  không khối toà.
- AC-7 (cross-layer): Given DB thử có hai toà (một toà 14 căn có hạng, ba căn biết tầng 5, 12, 20; một toà 0 hạng), một căn 2
  tin, When đọc danh sách `/ops/deals` với `building`, `subzone`, `floor`, Then:
  - `?building=<toà 1>` chỉ trả dòng `cap = toa` của toà ấy, mỗi căn một dòng (căn 2 tin ra `soTin = 2`), xếp theo `hang_pct`;
  - `&floor=10-20` trả đúng căn tầng 12 và 20, kèm số căn ẩn vì chưa rõ tầng;
  - `&floor=abc` → không lọc, cờ «Dải tầng không hợp lệ»;
  - `?subzone=<id>` chỉ trả dòng `cap = phan_khu` của phân khu;
  - toà có thật 0 hạng → rỗng mang tên toà (trạng thái «chưa đủ căn»);
  - khoá toà lạ → rỗng không tên (trạng thái «không tìm thấy»), không ném;
  - lược đồ không bảng 147 → rỗng, không ném.

  Đột biến lọc tầng giữ tin chưa rõ tầng đỏ.
- AC-8: Given nhánh này so với điểm tách khỏi `main`, When chạy công cụ rà ranh giới, Then diff không chạm `sync-cloud.mjs`,
  `data-api/**`, `app/src/app/api/v1/deals/**`, `pipeline/sql/420_*`, `422_*`, `423_*`, `425_*`; 0 dòng thêm chứa tên nguồn
  thật; đối chứng cây tạm sửa `423_*` và thêm dòng mang tên nguồn giả đỏ đúng. Ca CG10 (`gia-tot-du-an.test.mjs`,
  `gia-tot-du-an-doc.test.tsx`) xanh không sửa ca.
- AC-9 (cross-layer): Given DB thử chép từ DB máy thu (`db/db-thu.sh`, không chạm DB dùng chung), When áp 147, chấm hai lần và
  đếm bằng SQL viết riêng, Then:
  - bảng đếm cấp × bán/thuê × thước × (có nhãn · chỉ số · lùi theo lý do) khớp phép đếm độc lập;
  - lần hai bằng lần một;
  - 0 nhãn ở nhóm dưới 10 phiếu;
  - 0 tin so với nhóm khác toà/phân khu, khác loại, khác bán/thuê;
  - `offer_price_rank` bằng bản trước khi áp;
  - ô 2 (`building_ranked`, qua CHÍNH câu của `600_data_flow.sql`) ≥ 50% ô 1 (tin S03 căn hộ `offer_building.status = gan`) —
    tử và mẫu cùng tập lọc, in cả hai số, tỉ lệ và ô «tin có hạng nằm ngoài ô 1» (phải bằng 0);
  - in mẫu số, ghi `do-may-thu.md`.

  Hai đối chứng đỏ đúng: nhóm theo dự án thay toà → sai khoá; mỗi tin một phiếu → lệch đếm.
- AC-10: Given bản chạy `/ops/deals` trỏ DB thử của AC-9, When:
  - mở `?building=<toà có nhiều hạng nhất của OP1>`;
  - thêm `&floor=` một dải có căn;
  - mở trang một căn của một tin nhãn «Giá tốt» cấp toà và của một tin lùi phân khu;
  - mở `?building=<khoá lạ>`,

  Then:
  - tiêu đề mang tên toà và dự án, nhãn «Hạng cấp toà», mỗi căn một dòng;
  - lọc tầng nói số căn ẩn;
  - câu «So với N căn cùng toà …» và «Giá tốt»;
  - câu lùi nêu phân khu;
  - trạng thái trống «Không tìm thấy toà» có nút bỏ lọc;
  - con số khớp bảng;
  - đọc được ở sáng và tối.

## Coverage

Trục từ bảng phủ ca đo chỉ đọc 01/12 (design §2), quét bằng khung morphological entity-feature quanh «một tin có toà».

- Trục cấp × cỡ nhóm: toà ≥10 / toà <10 + phân khu ≥10 / cả hai <10 × điều kiện nhãn — AC-1, AC-2. Thước: ma trận viết trước,
  tính độc lập, đột biến đỏ.
- Trục nguồn vị trí: toà (vùng subzone · project · building) · vùng subzone · vùng building không dòng · xung_dot · không
  offer_building — AC-2, AC-9.
- Trục bán/thuê × thước: bán gia-m2 · thuê gia-m2 · thuê giá tháng × PN · PN dưới 10 · thiếu m² · thiếu loại — AC-1, AC-2.
- Trục tầng: danh bạ · tin số · tin chữ · không có — AC-3, AC-7, AC-10.
- Trục môi trường: không view · chưa 147 · lược đồ khác · chạy lại · tin rời toà · lỗi giữa chừng · áp 147 hai lần — AC-4.
- Trục không hồi quy (lối B): offer_price_rank không đổi · năm bên đọc cap=du_an không chạm · ca CG10 xanh — AC-4, AC-8, AC-9.
- Trục đường đọc: trang một căn · danh sách toà · phân khu · lọc tầng · trạng thái trống · cloud không bảng — AC-6, AC-7, AC-10.
- Trục thước mốc: building_ranked toà + phân khu · project_ranked không đổi — AC-5, AC-9.
- Ô loại có lý do: tin S06, S01 (không có offer_building — hàng nối tin S06 vào toà là việc khác); 331 tin vùng trỏ nút
  building không có dòng buildings chỉ có cấp phân khu.

## Đường đo

- «Ô 2 MS3 (Có hạng cấp toà) đổi từ 0 lên ≥ 50% ô 1» ← AC-9 trên bản chép (câu của 600), AC-5 (câu đếm đúng). Số trên DB máy
  thu sau áp đọc bằng cùng câu (lệnh kiểm sau áp ở `ap-may-thu.md`).
- «/ops/deals mở một toà OP1 ra căn giá tốt cấp toà, lọc được tầng» ← AC-7, AC-10.
- «Mạnh mở 10 tin nhãn cấp toà, ≤ 3 sai rõ» — phiên nghiệm thu sau ship, không phải eval máy.

## Out of scope

- Đẩy `offer_price_rank_toa` lên cloud và hiện hạng cấp toà trên cổng Invest (cần lời Mạnh cho DDL cloud; MS5b/sau MS3).
- Đổi `offer_price_rank`, năm bên đọc `cap = 'du_an'`, hai API deals — lối A, GS loại 01/12.
- Nối tin S06/S01 vào toà; suy tầng từ mã căn (PL36) — bộ lọc tầng phủ thêm khi PL36 xong.
- Hướng, view, nội thất (CG12); đo độ đúng nhãn (CG13).
- Áp 147 và chấm thật trên DB máy thu — theo lời áp ở Cổng Bằng chứng đủ năm thứ (`ap-may-thu.md`).

## Notes

- Lựa chọn lối B là quyết định của GS (vai giám sát, ROADMAP §3 mục 62), nêu ở Cổng Phạm vi cùng giá «mỗi tin hai hạng»; Mạnh
  muốn lối A thì sửa ở cổng.
- Migration 147 theo sổ số của GS.
- Known limits — chọn ở Cổng Bằng chứng 2026-12-02:
  - Ngoài-2: Khi DB trục trặc thoáng qua lúc đọc tên toà hay phân khu, cả trang danh sách theo toà báo lỗi thay vì một khối lỗi có nút Thử lại; tải lại trang là xem được.
  - Ngoài-3: Ca kiểm «lọc tầng không chia nhóm so sánh» chỉ khẳng định âm tính, không ghim thông điệp hay mã tin, nên một lệch khác trong nhóm có thể lọt.
  - Ngoài-4: Ca kiểm ô «Có hạng cấp toà» dùng dòng hạng viết tay; khớp với dòng bộ chấm thật chỉ được chứng ở bước đo máy thu.
  - (Ký lại vòng 4, cùng ngày: số mục theo thẻ vòng 4; Ngoài-1 vòng 4 — cột nhóm của danh sách theo toà, phân khu còn ghi phường — mở hợp đồng mới, không ghi ở đây.)
