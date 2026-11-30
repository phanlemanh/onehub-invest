---
schema_version: 1
feature: Nhà đầu tư mở trang Bán hay Cho thuê của một thị trường trên cổng Invest và thấy các căn máy chấm «Giá tốt» cấp dự án của S03 và S06, mỗi căn kèm «so với N căn ở <dự án>, thấp hơn trung vị X%» và dấu «Chưa xác minh»; tin «Cần xác minh» xếp cuối và tắt được; tin cùng người bán, cùng dự án, cùng cỡ gom thành một dòng «+N tin tương tự»
slug: can-gia-tot-tren-invest
owner: phanlemanh@gmail.com
risk_tier: T3
surfaces: [ui]
status: signed-off
approved_by: Mạnh
approved_at: 2026-11-30
design_doc: docs/superpowers/specs/2026-11-30-can-gia-tot-tren-invest-design.md
---

# Acceptance Contract: can-gia-tot-tren-invest

## Context

Hàng CG7 (`docs/plan/lo-trinh.json`), mốc MS5a. Cổng Đáng: Mạnh «Theo khuyến nghị» 30/11 08:21Z, câu 2 của ROADMAP §3 mục 69
(«CG7 làm thêm hai việc hiển thị: tin «Cần xác minh» xếp cuối; tin cùng người, cùng dự án, cùng cỡ gom thành một dòng «+N tin
tương tự». CG7 vẫn qua Cổng 1.5. Đích chỉ chốt sau khi đếm được `offer_price_rank` trên cloud»). Đếm cloud 30/11 (chỉ đọc):
bảng đã lên cloud, 2.092 tin giá tốt cấp dự án qua điều kiện hiện công khai, 2.010 tin khi bỏ tin rẻ quá 50%, 1.622 dòng sau gom;
Invest hôm nay hiện 0. Hàng không sửa `sync-cloud`, không DDL, không ghi dữ liệu: chỉ đọc bảng hạng đã có và hiển thị (luật 10).
Thiết kế và số đo: `design_doc`.

## Criteria

- AC-1 (cross-layer): Given tin hiện công khai có dòng hạng `cap = 'du_an'`, `nhan = 'gia-tot'`, dưới trung vị từ 5% đến 50%, When
  mở trang Bán hay Cho thuê ở bất kỳ chế độ nào, Then thẻ của tin hiện Badge «Giá tốt» và dòng «So với {n} căn ở {tên dự án} · thấp
  hơn trung vị {X}%» (X dấu phẩy thập phân, một chữ số), cùng Badge «Chưa xác minh»; tin cấp phường («Rẻ trong phường»), tin không
  nhãn, tin cấp dự án không nhãn, tin rẻ quá 50% và tin không có dòng hạng thì không có Badge «Giá tốt»; thứ tự và tổng của chế độ
  thường không đổi so với trước hàng.
- AC-2 (cross-layer): Given một thị trường có tin giá tốt lẫn tin thường, When bật «Chỉ căn giá tốt» (`?deal=1`), Then danh sách chỉ
  gồm các dòng đạt AC-1 (sau gom AC-5), số trên công tắc và tổng của danh sách bằng số dòng đó trên toàn tập lọc, các bộ lọc
  phường, loại hình, giá, diện tích, phòng ngủ, có SĐT vẫn áp; `deal` nhận giá trị khác `1` thì bỏ qua; bật hay tắt về trang 1.
- AC-3 (cross-layer): Given tập giá tốt có tin dưới 35% và tin «Cần xác minh» (quá 35%), When ở chế độ giá tốt với kiểu sắp mặc
  định «Giá tốt nhất» và với từng kiểu sắp khác, Then mọi tin «Cần xác minh» đứng sau mọi tin còn lại; mặc định trong mỗi nhóm
  mức dưới trung vị giảm dần, cùng mức thì mã tin tăng dần; thẻ «Cần xác minh» có thêm Badge «Cần xác minh» kèm lời giải thích.
- AC-4 (cross-layer): Given chế độ giá tốt, When bật «Ẩn tin cần xác minh» (`?hide_suspect=1`), Then không còn tin «Cần xác minh»,
  số trên công tắc và tổng giảm đúng số dòng đó; tắt lại thì chúng trở về cuối danh sách; `hide_suspect` không có tác dụng khi
  `deal` tắt.
- AC-5 (cross-layer): Given các tin giá tốt cùng khoá người bán (`seller_phone_hash`, không có thì `seller_ref`), cùng dự án, cùng
  loại tin, cùng số phòng ngủ, cùng m² làm tròn, When ở chế độ giá tốt, Then chúng hiện thành một thẻ đại diện (tin không «Cần xác minh» trước, rồi mức dưới
  trung vị lớn nhất, rồi mới thấy gần nhất, rồi mã tin) ghi «+{N} tin tương tự»; mở ra thấy đúng N tin còn lại (giá, m², «Thấy từ …», liên
  kết Trang tin, tối đa 10 dòng rồi «và M tin khác»); khác một trong năm khoá thì không gom; đi hết các trang thì hợp các thẻ đại
  diện và tin trong nhóm bằng đúng tập AC-2 trước gom, không trùng, không sót.
- AC-6 (cross-layer): Given Trang tin `/listing/<offer_id>` của một tin giá tốt (kể cả tin nằm trong nhóm gom, không phải đại
  diện), When mở trang, Then trang hiện cùng Badge, dòng lý do và dấu như AC-1, AC-3; tin không giá tốt không có khối này.
- AC-7 (cross-layer): Given mọi chế độ, trang 1 và trang 2, When đọc HTML và dữ liệu gửi xuống trình duyệt của trang Bán, Cho
  thuê, Trang tin, Then không có SĐT, `seller_phone_hash`, `seller_ref`, mã nguồn `S0x`, tên nguồn thật hay `run_id`; tin S02,
  S08 không bao giờ xuất hiện dù có dòng hạng `gia-tot`; số chỉ ra qua «Xem số» như trước.
- AC-8: Given từng trạng thái `ST-offers-*` của đặc tả UX, When dựng vùng tin rao, Then chế độ giá tốt trống có «Chưa có căn giá tốt
  ở {thị trường}» và nút «Xem tất cả tin», lọc rỗng có «Xoá bộ lọc», lược đồ không có bảng hạng thì không có công tắc và trang chạy
  như trước, lỗi có «Thử lại», lúc tải có skeleton đang có.
- AC-9: Given chữ mới của hàng, When dựng thẻ, công tắc, lời giải thích và trang Phương pháp, Then nhãn khớp CONTEXT.md (thêm
  «Chỉ căn giá tốt», «+N tin tương tự»; sửa «Căn giá tốt», «Tin cần xác minh» có mặt trên Invest), trang Phương pháp có mục
  `#gia-tot` được lời giải thích trỏ tới, hàng nhãn của tin không có hai Badge cùng chữ (nhãn «Chưa xác minh» cạnh «Xem số» của TR1 giữ nguyên), và chữ trên cổng không có «thước», tên nguồn, mã nguồn.
- AC-10 (cross-layer): Given bản chép DB máy thu trên M5 và (sau khi gộp, triển khai) cloud, When bật «Chỉ căn giá tốt» ở năm thị
  trường × Bán, Cho thuê và đọc số trên công tắc, Then tổng bằng đúng số của câu đếm độc lập `probes/dem-gia-tot.sql` chạy chỉ đọc
  trên cùng DB, lệch 0, và trên cloud không dưới đích chốt ở Cổng Phạm vi (đề xuất 1.500; đo 30/11: 1.622).
- AC-11 (cross-layer): Given tin hiện công khai có dòng hạng `cap = 'du_an'` với bất kỳ nhãn nào (giá tốt hay không), When mở
  trang Bán hay Cho thuê ở bất kỳ chế độ nào và Trang tin, Then thẻ và Trang tin hiện tên dự án (tên nút `asset_nodes` của dòng
  hạng) đứng trước phường ở dòng vị trí, «{tên dự án} · {phường}»; tin không có dòng hạng cấp dự án, hay nút không có tên, thì
  dòng vị trí như trước, không đoán tên; thứ tự và tổng chế độ thường không đổi; tổng tin mang tên dự án ở năm thị trường × Bán,
  Cho thuê bằng đúng câu đếm độc lập `probes/dem-ten-du-an.sql` trên cùng DB (bản chép M5 30/11: 10.143; cloud 30/11: 10.646).

## Câu hỏi ở Cổng Phạm vi

Mạnh trả lời 30/11: «Duyệt CG7 theo khuyến nghị cả 5 câu, có AC-11». AC-11 là lời đề xuất «hiện tên dự án cho mọi tin có hạng
cấp dự án» trình cùng thẻ (từ `docs/research/vi-tri-tin-tren-invest-3011.md` §3 mục 3).

- Hỏi-1 chỗ hiện: công tắc «Chỉ căn giá tốt (N)», mặc định tắt.
- Hỏi-2 chữ «Chưa xác minh»: một Badge, lời giải thích gộp.
- Hỏi-3 «cùng cỡ»: m² làm tròn bằng nhau.
- Hỏi-4 đích và ship: ≥ 1.500 dòng trên cloud, không rào.
- Hỏi-5 tin rẻ hơn trung vị quá 50%: không mang nhãn trên Invest, cùng ngưỡng loại của Ops.

## Coverage

Quét theo khuôn ma trận kiểm thử (`morphological-scan`, preset test-matrix). Số trong ô đếm trên cloud 30/11, giao dịch chỉ đọc,
trên tập hiện công khai (`VISIBLE`). Đối chiếu ngành: nhãn «giá tốt so với vùng» kèm mức chênh trung vị trên thẻ tin và bộ lọc bật/tắt
là mẫu của [NGÀNH: Zillow «Great deal», CarGurus deal rating].

| Trục | Giá trị và số tin | Ai đọc đầu ra | AC |
|---|---|---|---|
| Nguồn × loại tin | S03 bán 418 · S03 thuê 159 · S06 bán 395 · S06 thuê 1.120 (tin giá tốt cấp dự án hiện được) | Nhà đầu tư | AC-1, AC-2 |
| Cấp × nhãn | du_an gia-tot · du_an không nhãn · phuong re-trong-phuong · phuong không nhãn · không hạng | Thẻ | AC-1 |
| Mức dưới trung vị | 5–35%: 1.880 · 35–50% (Cần xác minh): 130 · quá 50%: 82 | Thứ tự, công tắc ẩn | AC-1, AC-3, AC-4 |
| Gom | 2.010 tin → 1.622 dòng; khoá người bán: hash · seller_ref; khác một trong năm khoá | Thẻ «+N» | AC-5 |
| Thị trường | Hà Nội · Hồ Chí Minh · Đà Nẵng · Hải Phòng (0) · Hưng Yên | Công tắc (N) | AC-2, AC-8, AC-10 |
| Kiểu sắp | Giá tốt nhất · Mới cập nhật · Giá thấp → cao · Giá cao → thấp · Giá/m² thấp → cao | Danh sách | AC-3 |
| Màn | Bán/Cho thuê · Trang tin · Phương pháp | Nhà đầu tư | AC-1, AC-6, AC-9 |
| Nguồn ẩn | S02, S08 có dòng hạng | Không ai | AC-7 |
| Nơi chạy | bản chép máy thu trên M5 · cloud · lược đồ không có bảng hạng | Trang | AC-8, AC-10 |
| Trạng thái vùng | tải · danh sách · trống · lọc rỗng · không bảng hạng · lỗi | Nhà đầu tư | AC-8 |
| Tên dự án | có dòng hạng du_an có tên · nút không tên · không có dòng du_an (bản chép M5: 10.143 / 93.238 tin hiện có tên) | Dòng vị trí thẻ, Trang tin | AC-11 |

Ô bỏ, ngoài phạm vi: «Đã xác minh» và ngày gọi (chưa có kết quả gọi trên cloud); tin thuê thiếu m² (không qua `VISIBLE`); cấp toà,
phân khu. `[GIẢ ĐỊNH]` không có dòng nào.

## Đường đo

- Nửa cloud của AC-10 (E16) chạy SAU khi PR gộp và Vercel triển khai: không chứng được trước Cổng Bằng chứng, khai `status: not-run`
  trong evals; số đo ghi vào hồ sơ áp cạnh số chạy thử trên bản chép M5.

- Ô trên màn: số trên công tắc «Chỉ căn giá tốt (N)», cộng năm thị trường × Bán, Cho thuê. Trước 0; sau trên cloud 30/11 là 1.622.
  Số độc lập: `_acceptance/can-gia-tot-tren-invest/probes/dem-gia-tot.sql` (viết lại điều kiện từ đặc tả, không gọi mã app) — AC-10.
- Ô thứ hai (AC-11): số tin trên Invest mang tên dự án. Trước 0; sau trên cloud 30/11 là 10.646; câu đếm `probes/dem-ten-du-an.sql`.
- Bản chép DB máy thu trên M5: đo trước gộp (AC-10, E10). Cloud: đo sau khi PR gộp và Vercel triển khai, đọc trang Invest thật
  không đăng nhập và câu đếm chỉ đọc qua Management API (ghi vào hồ sơ áp; không ghi gì lên cloud).

## Out of scope

- Dấu «Đã xác minh» và ngày xác minh: chờ CG5 có kết quả gọi trên cloud (ghi chú hàng CG7: song song, không chặn).
- Tên dự án của tin chưa có dòng hạng cấp dự án, toà, phân khu, tầng, căn (hàng VT1 đề xuất, cần DDL cloud).
- Nhãn «Rẻ trong phường», hạng cấp toà/phân khu, «Giá tốt · suy ra» của CG16 trên Invest.
- data-api (`/v1/listings` đã có `priceRank`), `sync-cloud`, DDL hay index trên cloud, tốc độ `/ops/deals` (CG19).
- Gom tin trong chế độ thường; gom nhiều người bán rao cùng một căn (mốc MS4 «một căn một dòng»); đổi luật chấm hạng hay ngưỡng của CG10.
- Rào trước khi hiện (gọi thử mẫu, giấu tin rẻ quá 35%): QĐ3 14/11 bỏ, chỉ dựng sau khi Mạnh dùng thật.

## Notes

- Phụ thuộc (giám sát báo 30/11): CG16 `khoang-gia-m2-suy-ra` đang chấm, trong vùng của hàng này chỉ sửa `CONTEXT.md` (đo
  `git diff origin/main...origin/feat/khoang-gia-m2-suy-ra`); GT9 `bai-anh-thanh-tin-s03` không chạm vùng. Khi CG16 vào main, nhánh
  này rebase lên main mới trước lượt chấm S4 (không merge main vào nhánh trên M5).

- Tệp ngoài vùng M5 mà hàng phải chạm: `app/src/lib/offers-public.ts`, `app/src/lib/offers-filters.ts` (loader và bộ lọc của trang
  tin rao) — đã báo giám sát; CONTEXT.md theo luật đặt tên.

- Known limits — chọn ở Cổng Bằng chứng 2026-12-01:
  - Ngoài-1: Trên thẻ tin giá tốt, bấm vào dòng lý do hay khoảng trống cạnh nhãn không mở Trang tin (bấm giá vẫn mở).
  - Ngoài-2: API tin rao công khai nhận tham số deal, hide_suspect, sort=best-deal mà không lọc hay báo lỗi; danh sách sắp theo mới nhất.
  - Ngoài-3: DB chưa có bảng hạng mà đường dẫn có deal=1: ô «Xếp theo» hiện giá trị lạ, danh sách sắp theo mới nhất.
  - Ngoài-4: Test dựng dòng hạng bằng tay, không qua bên chấm hạng thật: cách chấm hạng đổi nghĩa thì test vẫn xanh.
  - Ngoài-5: Phép đo số tin có tên dự án so hai câu đếm, không đếm trên trang; trang nhân đôi thẻ thì phép đo không thấy.
  - Ngoài-6: Test chống lộ SĐT, tên nguồn chưa có đối chứng dương rằng màn đã dựng đúng các tin cấy dò.
  - Ngoài-7: Test tên dự án không ghim dòng vị trí phường của tin không có tên dự án.
  - Ngoài-9: Test chữ trên màn và thuật ngữ CONTEXT.md đọc hai bản chuỗi riêng, không buộc chúng khớp nhau.
