---
schema_version: 1
feature: Bài S03 là khách tìm nhà, rổ hàng hay bảng giá quảng cáo theo khoảng nhận nhãn trước khi gom — bài tìm về Yêu cầu, rổ và quảng cáo không thành tin rao một căn, không tính vào số tin trên cổng Invest, đếm riêng theo ngày trên Ops
slug: ro-quang-cao-ngoai-so-tin
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [data, ui]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-01
design_doc: docs/superpowers/specs/2026-12-01-ro-quang-cao-ngoai-so-tin-design.md
---

# Acceptance Contract: ro-quang-cao-ngoai-so-tin

## Context

Hàng GT8 (mốc MS4). Audit 10/11: 13% bản chữ S03 là rổ hàng, 5% là bài tìm; luật hiện coi gần hết là tin rao một căn, và
bảng giá quảng cáo theo khoảng (tin 514 bài) chưa có khái niệm. Mạnh chốt 10/11 (ROADMAP §3 mục 41): rổ và quảng cáo chưa
tách được thì không tính vào số tin trên cổng, đếm riêng ở Ops. Phương án và đo trước: design doc.

## Criteria

### AC-1 — Nhãn bài, hàm thuần
Given ma trận viết trước gồm ca mỗi nhãn (`tim`, `ro`, `quang-cao`, bài rao một căn) và ca ưu tiên (bài tìm có chữ «bán»;
một căn hai giá cũ → mới; một căn có giá/m² cạnh tổng giá; bảng giá có dòng liệt kê),
When gọi `nhanBaiS03(chu)` xuất từ `pipeline/transform-zalo.mjs`,
Then mỗi ca ra đúng nhãn ghim; số ca bằng số phần tử ma trận; chữ đọc NFKC như transform. Đổi thứ tự ưu tiên hay bỏ một luật
thì ca đỏ gọi tên ca.

### AC-2 — Khớp nhãn đồng thuận của audit 10/11
Given 198 bản chữ cả ba model đồng ý trong `mau-gom.json`, và tập quảng cáo rút theo tiêu chí độc lập với luật (Hỏi-1), cả hai
ghim băm sha256 trong `evidence/audit-bam.json` TRƯỚC khi viết luật (S3 task đầu),
When thước chạy `nhanBaiS03` trên từng bản,
Then trên riêng 198 bản đồng thuận: tỉ lệ khớp ≥ 95% (`ro` và `quang-cao` tính là một lớp «không thành tin»), bài `mot_can`
bị gắn nhãn khác ≤ 3%; tỉ lệ khớp trên tập quảng cáo báo riêng, không gộp vào ngưỡng 95%; bảng nhầm lẫn từng lớp ghi vào
evidence (chỉ số đếm, không chữ bài). Tệp vắng hay băm lệch thì thước thoát 2 gọi tên tệp.

### AC-3 — Transform không sinh tin từ rổ và quảng cáo, bài tìm về Yêu cầu
Given lô bài giả (một căn, rổ, quảng cáo, bài tìm có chữ «bán», bài tìm không loại) qua `runTransformZalo` trên client giả,
When transform chạy,
Then chỉ bài một căn thành tin; kết quả mang `bai_ro`, `bai_quang_cao` đúng số; bài tìm nằm trong `bai_yeu_cau`; log in một
dòng «rổ N · quảng cáo M». Tắt bước nhãn (tham số tiêm) thì ca đỏ «rổ thành tin».

### AC-4 — 0 tin rổ, quảng cáo trên cổng; số rời cổng tách theo nhãn (bản chép DB máy thu)
Given hai bản chép giống nhau của DB máy thu (`db/db-thu.sh --chay`), một chạy transform-zalo + xếp hạng giá (420) của main
làm nền, một chạy của nhánh,
When thước so hai bản,
Then trên bản nhánh: số tin S03 sống mà mọi bài nguồn mang nhãn `ro`/`quang-cao` = 0; qua điều kiện công khai `VISIBLE` của
`offers-public.ts` = 0; trong `offer_price_rank` (đường đọc của Căn giá tốt) = 0. Thước in số chạy thử = hiệu nhánh trừ nền:
tin S03 sống, tin rời cổng tách theo nhãn (`ro`, `quang-cao`, `tim`), bài thêm vào Yêu cầu — và ghi
`evidence/chay-thu.md` (chỉ số đếm). Đối chứng: trên bản nền, số tin mang nhãn `ro`/`quang-cao` > 0 và số tin mang nhãn `tim` > 0.

### AC-5 — Không làm rơi tin một căn ngoài dự kiến
Given cùng hai bản chép của AC-4,
When lấy các tin sống ở bản nền mà không sống ở bản nhánh,
Then mọi tin ấy có ít nhất một bài nguồn mang nhãn (`ro`, `quang-cao`, `tim`) — số tin rời mà không nhãn = 0. Ghi 20 tin rời
mẫu ra `.acceptance-runs/` (chữ đã gạt SĐT), không vào kho.

### AC-6 — Nhánh rổ, quảng cáo theo ngày ở data-flow, đi trọn từ 600 tới bộ đọc
Given `pipeline/lib/nhanh-bai-s03.mjs` và `600_data_flow.sql` trên cụm DB trống có bài giả mỗi nhánh,
When `napNhanhBai` rồi 600 chạy cùng phiên,
Then nhánh `ro` và `quang-cao` lấy từ chính `nhanBaiS03`; `days_json` và mốc ngày S03 mang hai khoá đếm đúng số theo ngày; cờ
nhánh tắt thì khối không có khoá như hôm nay. Khối 600 sinh ra được ghi thành fixture của app
(`app/tests/fixtures/data-flow-ro-quang-cao.json`) và ca của itest so fixture đã commit với đầu ra 600 mới — lệch thì đỏ; test
app nạp đúng fixture ấy qua `app/src/lib/data-flow-queries.ts`.

### AC-7 — Ops hiện «Rổ hàng, quảng cáo» (cross-layer)
Given `/ops/data-flow` với khối data-flow do 600 sinh (fixture của AC-6),
When người vận hành mở trang,
Then Sankey có nút «Rổ hàng, quảng cáo» rẽ từ «Bài cần đọc» cạnh «Đọc thành Yêu cầu», mang đúng số của khối (kể cả 0); số theo
ngày hiện cùng chỗ số Yêu cầu theo ngày; «Đọc được» không đổi cách tính. Khối chưa tách nhánh giữ dòng «Chưa tách…».

### AC-8 — Lời áp đủ năm thứ
Given lượt transform đêm sau gộp sẽ cho tin rổ, quảng cáo nghỉ trên máy thu rồi lên cloud,
When đọc `_acceptance/ro-quang-cao-ngoai-so-tin/ap.md`,
Then có lệnh áp (lượt transform từ main), số chạy thử từ AC-4 (`evidence/chay-thu.md`, tách theo nhãn), sao lưu trước, cách lùi (lùi mã rồi chạy lại transform; tin
nghỉ sống lại), lệnh kiểm sau với ô màn: tin S03 công khai trước → sau, số tin S03 trong Căn giá tốt và trong API listings, «Rổ hàng, quảng cáo» trên `/ops/data-flow`.

### AC-9 — Hồi quy luật đọc S03
Given test của RM1, PL42, PL43, PL44, PL46,
When chạy lại trên nhánh,
Then mọi test cũ xanh, không dòng assert cũ nào bị xoá (so với gốc cắt nhánh 2fedfce9e), trừ đúng một dòng nêu tên: dòng ghim
PL46-AC-9 đổi đích sang dòng quyết nhánh mới (Hỏi-2, Mạnh chọn A).

## Coverage

Trục: nhãn (tim · ro · quang-cao · một căn) × đường (hàm · transform · DB thật · cổng · data-flow · màn Ops) × dữ liệu
(ma trận viết trước · tập audit đồng thuận · bản chép DB máy thu). Thước CE: bảng phủ ca ở design doc.
[CE chưa kiểm chứng] Bài quảng cáo chưa có nhãn đồng thuận trong audit — tập vàng phụ thuộc Hỏi-1.

## Out of scope

- Tách rổ thành từng căn (PL18 E2).
- Bảng Yêu cầu `inquiry_records` (hồ sơ `bang-yeu-cau-noi-lai`).
- Đổi `VISIBLE` của `app/src/lib/offers-public.ts`: tin không còn được sinh nên không cần lọc thêm.
- Model gắn nhãn trên đường ống.

## Đường đo

| Ngưỡng ô cơ hội | Số từ đâu | AC |
|---|---|---|
| Khớp nhãn ≥ 95% trên tập đồng thuận audit 10/11 | thước nhãn trên `mau-gom.json` | AC-2 |
| 0 tin rổ, quảng cáo trong Bán, Cho thuê, số tin công khai | đếm qua `VISIBLE` trên bản chép, rồi lệnh kiểm sau áp | AC-4, AC-8 |
| Số rổ, quảng cáo theo ngày ở Ops | `days_json` 600 → `/ops/data-flow` | AC-6, AC-7 |

## Notes

- Ngoài-1 (máy định tuyến 2026-12-01, đề xuất S4 known-limits): Lời mô tả của bước kiểm hồi quy nói chạy đủ sáu tệp test cũ, nhưng thực tế chạy năm tệp, tệp còn lại chạy ở bước kiểm khác. Người chấm đọc có thể hiểu lệch, kết quả kiểm không sai. — `_acceptance/ro-quang-cao-ngoai-so-tin/evals.yaml`
- Ngoài-2 (máy định tuyến 2026-12-01, đề xuất S4 known-limits): Bài kiểm mới chỉ chứng minh phần lẻ sau «tỷ» không nuốt diện tích hay số phòng, chưa chứng minh giá như «3 tỷ 250» vẫn đọc đúng. Nếu sau này ai làm hỏng việc đọc phần lẻ thì bài kiểm này vẫn xanh. — `pipeline/scripts/nhan-bai-s03.test.mjs`
- Ngoài-3 (máy định tuyến 2026-12-01, đề xuất S4 known-limits): Trên trang Ops, một số bài tìm nhà mở đầu bằng «cho thuê/bán» bị đếm vào «Không đọc được» thay vì «Yêu cầu». Tin trên cổng người dùng không đổi, chỉ số đếm ở Ops lệch nhẹ. — `pipeline/lib/nhanh-bai-s03.mjs`
- Ngoài-4 (máy định tuyến 2026-12-01, đề xuất S4 known-limits): Một phép đo nội bộ về luật nhận diện bài tìm nhà có thể báo xanh hoặc đỏ không đúng lý do. Người dùng cuối không thấy ảnh hưởng. — `pipeline/transform-zalo.mjs`
- Ngoài-5 (máy định tuyến 2026-12-01, đề xuất S4 known-limits): Một số bài rao một căn có giá nhắc lại kèm diện tích có thể bị coi nhầm là rổ hàng hay quảng cáo, nên tin của căn đó biến mất khỏi cổng mà không có cảnh báo. — `pipeline/transform-zalo.mjs`
- Ngoài-6 (máy định tuyến 2026-12-01, đề xuất S4 known-limits): Một phép kiểm tự động của trang Ops chưa bắt được trường hợp bộ đọc làm rơi số rổ hàng, quảng cáo. Trang hiện vẫn hiện đúng số. — `app/tests/data-flow-ro-quang-cao.test.tsx`
- Ngoài-7 (máy định tuyến 2026-12-01, đề xuất S4 known-limits): Một phép kiểm tự động có thể báo xanh dù không đo gì thật. Số liệu trên trang Ops không bị sai vì chuyện này. — `pipeline/scripts/nhanh-ro-quang-cao.itest.mjs`
- Ngoài-8 (máy định tuyến 2026-12-01, đề xuất S4 known-limits): Một phép kiểm tự động không phân biệt được lỗi nhãn với lỗi hỏng hẳn đường đếm. Người dùng không thấy ảnh hưởng. — `pipeline/scripts/nhanh-ro-quang-cao.itest.mjs`

- Known limits — chọn ở Cổng Bằng chứng 2026-12-02:
  - Ngoài-1: Lời mô tả của bước kiểm hồi quy nói chạy đủ sáu tệp test cũ, nhưng thực tế chạy năm tệp, tệp còn lại chạy ở bước kiểm khác. Người chấm đọc có thể hiểu lệch, kết quả kiểm không sai.
  - Ngoài-2: Bài kiểm mới chỉ chứng minh phần lẻ sau «tỷ» không nuốt diện tích hay số phòng, chưa chứng minh giá như «3 tỷ 250» vẫn đọc đúng. Nếu sau này ai làm hỏng việc đọc phần lẻ thì bài kiểm này vẫn xanh.
  - Ngoài-3: Trên trang Ops, một số bài tìm nhà mở đầu bằng «cho thuê/bán» bị đếm vào «Không đọc được» thay vì «Yêu cầu». Tin trên cổng người dùng không đổi, chỉ số đếm ở Ops lệch nhẹ.
  - Ngoài-4: Một phép đo nội bộ về luật nhận diện bài tìm nhà có thể báo xanh hoặc đỏ không đúng lý do. Người dùng cuối không thấy ảnh hưởng.
  - Ngoài-5: Một số bài rao một căn có giá nhắc lại kèm diện tích có thể bị coi nhầm là rổ hàng hay quảng cáo, nên tin của căn đó biến mất khỏi cổng mà không có cảnh báo.
  - Ngoài-6: Một phép kiểm tự động của trang Ops chưa bắt được trường hợp bộ đọc làm rơi số rổ hàng, quảng cáo. Trang hiện vẫn hiện đúng số.
  - Ngoài-7: Một phép kiểm tự động có thể báo xanh dù không đo gì thật. Số liệu trên trang Ops không bị sai vì chuyện này.
  - Ngoài-8: Một phép kiểm tự động không phân biệt được lỗi nhãn với lỗi hỏng hẳn đường đếm. Người dùng không thấy ảnh hưởng.
