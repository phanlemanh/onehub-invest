---
schema_version: 1
feature: Đo Một Căn Nhà hằng ngày — tỉ lệ tin gắn đúng căn theo mức (căn, trục, toà) từ mẫu soát cặp tin–căn, tỉ lệ tách nhầm và gộp nhầm từ thẻ cặp, độ trễ ghi nhận tin ngừng rao; lát phường/xã, dự án, toà (và trục), ô «chưa gắn»; xem trên /ops/quality
slug: do-mot-can-nha
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [ui, db, script]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-21
design_doc: docs/superpowers/specs/2026-12-20-do-mot-can-nha-design.md
lo_trinh_ma: DO2
---

# Acceptance Contract: do-mot-can-nha

## Context

Hàng DO2 (`docs/plan/lo-trinh.json`), mốc MSD3 «vòng đêm». Cổng Đáng: Mạnh «build DO2 BT9» (20/12, `opportunity.md`).
Hôm nay tin S03 gắn danh bạ qua view `offer_registry_link` (80 tin mức căn, 990 trục, 4.801 toà trên DB máy thu 20/12); thước
tách nhầm của GT4 chỉ đo trong cùng người đăng; luật ngừng rao V6 (migration 085) chưa áp trên máy thu nên 0 tin rời chào.
Thiết kế: `design_doc`. Không migration: dùng bảng có sẵn `eval_label_items`, `eval_labels`, `review_queue`, `dq_check_results`.

## Criteria

- **AC-1** — Given tin S03 sống gắn mức `can`, `truc`, `toa` trong `offer_registry_link`, When chạy
  `pipeline/do-hang-ngay.mjs --write` ngày D (giờ VN), Then `eval_label_items` lát `do2-tin-can` có tối đa 8 thẻ của ngày D
  (`stratum` = D): mức căn ≤ 2, trục ≤ 3, toà phần còn lại, mỗi mức lấy theo thứ tự `md5(offer_id || D)`, bỏ tin đã có thẻ ở
  lát; `ref_id` là bài đầu của tin; `draft` theo khuôn `{hien:"gan-can", cach_doc:{"gan-can":{trang_thai:"co", o:{building,
  stack, floor}}}, offer_id, muc}` với tên toà, mã trục, tầng máy gắn (ô không gắn là `null`). Chạy lại ngày D không thêm thẻ.
  Không tin nào gắn tới ba mức → 0 thẻ, lệnh không lỗi.
- **AC-2** (cross-layer) — Given thẻ lát `do2-tin-can`, When người vận hành mở `/ops/labels?lat=do2-tin-can`, Then màn chỉ
  hiện ba ô Toà, Trục, Tầng, điền sẵn giá trị nháp máy gắn kèm huy hiệu nháp (lát vào danh sách ngoại lệ có tên của nháp như
  `hai-khu-truc`); lưu ghi `eval_labels` field `building`, `stack`, `floor` của thẻ. Lát khác không đổi hành vi.
- **AC-3** — Given nhãn người trên thẻ `do2-tin-can`, When chạy `do-hang-ngay.mjs --write`, Then `dq_check_results` có đúng
  một dòng `do2-gan-dung` mỗi mức (`can`, `truc`, `toa`) ngày D với tuần ISO này và tuần trước: n soát, n đúng, tỉ lệ, cận
  Wilson 95 %, chênh, `co_y_nghia`. Đúng theo mức: toà khi tên toà người ghi khớp tên toà máy gắn (chuẩn hoá bằng `chuanTen`);
  trục khi toà (nếu người ghi) và trục khớp (`chuanTruc`); căn khi toà, trục, tầng khớp. Người để trống trục mà máy gắn trục là
  sai. Mức chưa có thẻ soát trong tuần → `status = 'skip'`, `ly_do = 'chua-soat'`, không có ô tỉ lệ 0.
- **AC-4** (cross-layer) — Given cặp nghi tách và cặp cùng căn, When chạy `do-hang-ngay.mjs --write`, Then `review_queue` có tối đa 4 thẻ
  mới ngày D loại `data_quality`, mã `gom:do2-<tuần>:<offerA>|<offerB>`: nghi tách ≤ 2 (`phia = 'do2-nghi-tach'`), nghi gộp ≤ 2
  (`phia = 'do2-nghi-gop'`); evidence theo khuôn thẻ GT4 với chữ bài đã che SĐT. `/ops/review` hiện thẻ bằng GomCard với nhãn
  hai `phia` mới. Cặp đã có thẻ không ra thẻ lại. Số thẻ của GT4 (mã `gom:<tuần>:…`) không đổi. Lượt không ghi
  `sale_offer_records`, `field_assertions` hay bảng danh bạ nào.
- **AC-5** — Given tin sống gắn danh bạ và thẻ cặp đã duyệt, When chạy `do-hang-ngay.mjs --write`, Then có một dòng
  `do2-tach-nham` và một dòng `do2-gop-nham` ngày D. Tách nhầm: số cặp nghi tách hôm nay theo luật cùng toà, cùng loại tin,
  cùng số phòng ngủ, lệch diện tích ≤ 1 m², lệch giá ≤ 3 %, không cùng khoá căn (ngưỡng Hỏi-1, người chọn ở Cổng Phạm vi 21/12), đếm kèm
  ba phần theo người đăng: `cung_nguoi` (cùng băm SĐT), `khac_nguoi`, `chua_ro_nguoi` (thiếu băm một bên) — tổng ba phần bằng số
  cặp; tỉ lệ «Cùng căn» k/n trên thẻ nghi tách đã duyệt tuần này và tuần trước kèm Wilson, tách theo hai phần cùng, khác người. Hai tin mang đúng thông số của cặp ví dụ
  `offer_3cbed8a9ffbec502` / `offer_33cd107365c787fc` (cùng toà, cùng SĐT, 64,6 m², 2 PN, 3,57 tỷ, chỉ gắn toà) nằm trong
  đếm nghi tách. Gộp nhầm: số căn có ≥ 2 tin, số cặp cùng căn, tỉ lệ «Khác căn» k/n trên thẻ nghi gộp đã duyệt kèm Wilson,
  và số tuần `gop-nham` của dòng `gt4-gom-mu` chép kèm khoá nguồn; tuần chưa có dòng GT4 → ô GT4 `null` kèm lý do. Tuần chưa có
  thẻ duyệt → tỉ lệ `null`, `ly_do = 'chua-soat'`.
- **AC-6** — Given tin của S03, S05, S06, When chạy `do-hang-ngay.mjs --write`, Then có một dòng `do2-tre-ngung-rao` mỗi mã
  nguồn ngày D: tin ghi nhận rời chào trong tuần (n, p50, p90 số ngày từ lần thấy cuối tới lúc rời chào); tồn đọng (tin sống
  không thấy lại quá 21 ngày, n, p50, p90 tuổi); cờ `luat_v6` = `co` khi DB có hàm `ghi_khong_thay_lai`, `chua-ap` khi không.
  Nguồn không có tin rời chào trong tuần → p50, p90 `null`, không 0.
- **AC-7** — Given các dòng `do2-*`, When đọc detail, Then mỗi nhóm số có `lat` theo thị trường, phường/xã, dự án, toà; số
  của mức căn và trục có thêm chiều `truc`; tin không gắn tới mức của chiều vào ô `chua-gan`; tối đa 30 ô mỗi chiều + `khac`.
  Tổng các ô của mỗi chiều bằng tổng chung; lệch → dòng `status = 'fail'` kèm tên phép soát lệch.
- **AC-8** (cross-layer) — Given các dòng `do2-*`, When mở `/ops/quality`, Then khối «Một Căn Nhà» dưới «Làm giàu» hiện bốn
  hàng (Gắn đúng theo mức · Tách nhầm · Gộp nhầm · Độ trễ ngừng rao) với tuần này, tuần trước, n, cận Wilson, dấu chênh có ý
  nghĩa; lát theo `?lat-do=` chung; lát Toà có bảng phụ theo trục. Trạng thái: đang tải (Skeleton), chưa có số (Empty kèm lệnh
  chạy), chưa soát (ô «chưa soát» kèm đường tới `/ops/labels?lat=do2-tin-can` hay `/ops/review`), luật ngừng rao chưa chạy
  (Alert warning), lỗi (Alert kèm «Thử lại», phần còn lại của trang vẫn đứng). Bảng kiểm chung của trang không lặp dòng `do2-*`.
- **AC-9** — Given tin mang SĐT, băm SĐT, tên người đăng và `source_registry` có tên thật, When chạy `do-hang-ngay.mjs --write`,
  Then detail mọi dòng `do2-*` không chứa SĐT, băm SĐT, tên người đăng, tên nguồn thật, `labeler_id`; evidence thẻ cặp không
  chứa SĐT (đã che) và tên nguồn thật; bộ chặn rò là hàm dùng chung của DO1. Bản phá đưa băm SĐT vào ô lát → lệnh dừng, không
  ghi dòng `do2-*` nào.
- **AC-10** — Given bước đêm `do-hang-ngay` của `scripts/cloud-sync.sh`, When chạy `do-hang-ngay.mjs --write`, Then DO2 chạy
  sau DO1 trong cùng khoá tư vấn 56083; lỗi của DO2 in đúng một dòng `JOB WARN [do2]`, các dòng `do1-*` của lượt vẫn ghi, mã
  thoát của lệnh như khi không có DO2. `scripts/cloud-sync.sh` không đổi. `--thu` không ghi gì. Câu đo
  `_acceptance/do-mot-can-nha/rang/duong-do.sql` (mục Đường đo) trên dòng của nhiều ngày trả đúng chuỗi ngày liên tiếp dài nhất
  mỗi `check_name`, ngày `chua-soat` làm đứt chuỗi.
- **AC-11** — Given bản chép DB máy thu (DB thử `oneinvest_*`, không bao giờ DB chung), When chạy `do-hang-ngay.mjs --write`
  ngày D, Then có đủ bốn nhóm dòng `do2-*`, số cặp nghi tách > 0, cặp `offer_3cbed8a9ffbec502` / `offer_33cd107365c787fc`
  nằm trong danh sách cặp nghi tách, lát `do2-tin-can` có thẻ của ngày D, dòng `do2-tre-ngung-rao` S06 có tồn đọng > 0 và cờ
  `luat_v6` đúng với DB; lệnh in số đếm, không in SĐT hay tên.
- **AC-12** — Given thẻ `do2-tin-can` do AC-1 sinh, When người lưu nhãn bằng đúng hàm lưu của `/ops/labels` rồi chạy
  `do-hang-ngay.mjs --write`, Then `do2-gan-dung` của mức thẻ có n = 1 và số đúng theo luật AC-3, và loader của khối
  «Một Căn Nhà» đọc chính dòng ấy ra đúng n, tỉ lệ (khứ hồi màn soát → pipeline → màn xem, không fixture viết tay).

## Coverage

Bỏ quét hình thái (sổ S1 «bỏ coverage-scan»): câu giao của hàng liệt sẵn chỉ số và lát. Hai trục ấy cùng trạng thái dữ liệu:

| Trục | Giá trị | AC |
|---|---|---|
| Chỉ số | gắn đúng căn · trục · toà · tách nhầm · gộp nhầm · độ trễ ngừng rao (rời chào, tồn đọng) | AC-3, AC-5, AC-6 |
| Nguồn số | mẫu soát tin–căn · thẻ cặp nghi tách, nghi gộp · thước GT4 · trạng thái chào | AC-1, AC-2, AC-4, AC-5, AC-6 |
| Lát | tổng · thị trường · phường/xã · dự án · toà · trục · `chua-gan` · `khac` | AC-7, AC-8 |
| Trạng thái dữ liệu | chưa soát · chưa có dòng GT4 · luật V6 chưa áp · không tin gắn · chạy lại cùng ngày · lỗi bước | AC-1, AC-3, AC-5, AC-6, AC-8, AC-10 |
| Mặt | pipeline ghi · `/ops/labels` · `/ops/review` · `/ops/quality` · bước đêm · dữ liệu thật · khứ hồi | AC-2, AC-4, AC-8, AC-10, AC-11, AC-12 |
| Rò rỉ | SĐT · băm SĐT · người đăng · labeler · tên nguồn thật | AC-9 |

## Đường đo

Ngưỡng SỐNG của `opportunity.md`:
- «Bảy ngày liên tiếp có số theo tuần cho ba tỉ lệ và độ trễ tin nghỉ» → dòng `do2-gan-dung`, `do2-tach-nham`, `do2-gop-nham`,
  `do2-tre-ngung-rao` mỗi ngày (AC-3, AC-5, AC-6, AC-10); đếm bằng `_acceptance/do-mot-can-nha/rang/duong-do.sql`: với
  `do2-gan-dung`, `do2-tach-nham`, `do2-gop-nham` chỉ đếm ngày có ô tỉ lệ tuần khác `null` và `status` khác `skip`; với
  `do2-tre-ngung-rao` đếm ngày có dòng; mỗi `check_name` lấy chuỗi ngày liên tiếp dài nhất (gom `ngay − row_number`) — SỐNG khi
  cả bốn chuỗi ≥ 7. Tỉ lệ cần người soát: mỗi tuần cần ≥ 1 thẻ soát mỗi mức và ≥ 1 thẻ cặp đã duyệt mỗi phía; không có thì chuỗi
  đứt, không đọc thành SỐNG.
- «Cặp ví dụ hiện trong đếm tách nhầm» → AC-5 (fixture) và AC-11 (bản chép DB máy thu).

## Out of scope

- Đổi khoá gộp, nối hay tách căn (GT5, gắn căn); quyết trên thẻ cặp chỉ ghi vào thẻ.
- Áp migration 085 (luật ngừng rao V6) lên máy thu — bước áp riêng, cần lời của chủ kho; DO2 chỉ hiện cờ `chua-ap`.
- Bảng `properties` (cụm S06) — không phải căn đã gắn.
- Chấm đạt/đỏ theo đích (báo cáo ngày làm); chiều trục trong bộ chọn lát chung `LAT_DO`.
- Mẫu soát cho mức phân khu, dự án.

## Notes

- Mẫu soát là «máy nháp, Mạnh feedback» theo ghi chú hàng: người thấy giá trị máy gắn — tỉ lệ đo độ đồng ý của người với máy,
  không phải gắn mù. Trần 8 tin mỗi ngày giữ thời gian soát quanh 5 phút.
- Hôm nay mọi tin gắn căn, trục, toà là S03; S05, S06 vào mẫu khi danh bạ gắn tới chúng, không cần sửa DO2.
- Ngoài-1 (máy định tuyến 2026-12-21, đề xuất S4 known-limits): Các ca kiểm DO2 chỉ chạy khi người gọi tay. Nếu sau này ai đó sửa nhầm phần đo, hệ thống tự kiểm vẫn báo xanh. — `pipeline/do-mot-can-nha.test.mjs`
- Ngoài-2 (máy định tuyến 2026-12-21, đề xuất S4 known-limits): Hai nơi cùng che số điện thoại bằng hai bản luật chép riêng. Nếu một bản được vá mà bản kia không, số điện thoại dạng mới có thể lọt vào thẻ duyệt của người vận hành. — `pipeline/do-mot-can-nha.mjs`
- Ngoài-4 (máy định tuyến 2026-12-21, đề xuất S4 known-limits): Khi chỉ có vài mẫu, trang vẫn hiện phần trăm và mức chênh như thể đáng tin, trong khi hai khối khác cùng trang đánh dấu «ít mẫu». — `app/src/components/ops/quality/mot-can-nha-bang.tsx`
- Ngoài-5 (máy định tuyến 2026-12-21, đề xuất S4 known-limits): Trên màn Gắn nhãn, huy hiệu hiện «Nháp máy · gan-can» với mã kỹ thuật thay vì chữ tiếng Việt. — `pipeline/do-mot-can-nha.mjs`
- Ngoài-8 (máy định tuyến 2026-12-21, đề xuất S4 known-limits): Khi bộ đọc bài được sửa và loại nhiều bài cũ, màn có thể báo độ trễ ngừng rao tăng vọt dù không người bán nào gỡ tin. — `pipeline/do-mot-can-nha.mjs`
- Ngoài-9 (máy định tuyến 2026-12-21, đề xuất S4 known-limits): Nếu một người đăng tên đúng là «Nhâm» có tin trong mẫu, số Một Căn Nhà của cả ngày đó sẽ không được ghi và lặp lại mỗi đêm cho tới khi tin ấy rời mẫu. — `pipeline/do-mot-can-nha.mjs`
- Ngoài-11 (máy định tuyến 2026-12-21, đề xuất S4 known-limits): Một số phép kiểm chia lát cho Gộp nhầm và rời chào chỉ chạy trên dữ liệu rỗng, nên chưa chứng minh được chúng chia đúng. — `pipeline/do-mot-can-nha.test.mjs`
- Ngoài-12 (máy định tuyến 2026-12-21, đề xuất S4 known-limits): Bộ kiểm chưa chứng minh được thứ tự chọn mẫu cho mức trục và toà; nếu chọn sai thứ tự, mẫu soát vẫn có số lượng đúng. — `pipeline/do-mot-can-nha.test.mjs`
- Ngoài-13 (máy định tuyến 2026-12-21, đề xuất S4 known-limits): Bộ kiểm chỉ xem trục và tầng nháp có dạng hợp lệ, chưa chứng minh chúng đúng là của tin trên thẻ. — `pipeline/do-mot-can-nha.test.mjs`
- Ngoài-14 (máy định tuyến 2026-12-21, đề xuất S4 known-limits): Phép đếm chuỗi ngày liên tiếp được thử trên dòng «chưa soát» dựng tay, nên nếu cách ghi thật đổi, phép đếm có thể sai mà không ai biết. — `pipeline/do-mot-can-nha.test.mjs`
- Ngoài-15 (máy định tuyến 2026-12-21, đề xuất S4 known-limits): Chế độ chạy thử chưa được chứng minh bằng cách chạy lệnh thật, nên nếu sau này lỡ ghi dữ liệu thì bộ kiểm không bắt được. — `pipeline/do-mot-can-nha.test.mjs`
- Ngoài-16 (máy định tuyến 2026-12-21, đề xuất S4 known-limits): Chưa có phép kiểm chạy thật cho trường hợp tải số bị lỗi, nên thông báo lỗi kèm nút Thử lại chưa được chứng minh hiện đúng. — `app/tests/mot-can-nha-quality.test.tsx`
- Ngoài-17 (máy định tuyến 2026-12-21, đề xuất S4 known-limits): Nếu phần ghi số đổi tên một ô số, màn Một Căn Nhà có thể hiện dấu «—» mà không bộ kiểm nào báo. — `app/tests/mot-can-nha-quality.test.tsx`
- Ngoài-18 (máy định tuyến 2026-12-21, đề xuất S4 known-limits): Nháp máy trên màn Gắn nhãn chưa được thử bằng nháp do pipeline thật ghi, nên nếu hai bên lệch khuôn thì ô nháp có thể trống. — `app/tests/mot-can-nha-quality.test.tsx`
- Ngoài-19 (máy định tuyến 2026-12-21, đề xuất S4 known-limits): Phép đo tin rời chào được thử trên dòng luật dựng tay, chưa trên dòng luật thật ghi ra, nên nếu khuôn đổi thì số rời chào có thể sai. — `_acceptance/do-mot-can-nha/rang/fixture.mjs`
- Ngoài-20 (máy định tuyến 2026-12-21, đề xuất S4 known-limits): Lời hứa «không đụng vào dữ liệu danh bạ» chưa được chứng minh đầy đủ cho mọi bảng; hiện không có ghi nào thật. — `pipeline/do-mot-can-nha.test.mjs`
- Ngoài-21 (máy định tuyến 2026-12-21, đề xuất S4 known-limits): Chưa chứng minh được rằng bộ chặn thực sự bắt được tên người đăng hay tên nguồn thật nếu chúng lọt vào, dù hiện không thấy lọt. — `pipeline/do-mot-can-nha.test.mjs`
- Known limits — chọn ở Cổng Bằng chứng 2026-12-21:
  - Ngoài-10: Bộ kiểm không phát hiện được nếu một vài dòng số bị bỏ mất khỏi kết quả, nên có thể thiếu chỉ số mà vẫn báo đạt.
- Đính chính sau gộp 2026-12-21: «bước đêm» `do-hang-ngay` chạy ở cuối mỗi lượt `cloud-sync`, không phải mỗi đêm một lần; lượt đầu có DO2
  mất 106 giây, trước đó 41–61 giây. Lời tiêu chí không đổi.
