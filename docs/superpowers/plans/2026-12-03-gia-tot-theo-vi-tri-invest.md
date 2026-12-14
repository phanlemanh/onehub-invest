# CG14 — Kế hoạch thi công: chọn dự án và độ tin cậy cho căn giá tốt

Hồ sơ: `_acceptance/gia-tot-theo-vi-tri-invest/` (T3, Cổng Phạm vi Mạnh duyệt 03/12). Thiết kế:
`docs/superpowers/specs/2026-12-02-gia-tot-theo-vi-tri-invest-design.md`. Hạng T3 nên kế hoạch này chờ Cổng 1.5 trước khi viết mã.

Mục tiêu: trong chế độ «Chỉ căn giá tốt», thêm bộ lọc «Dự án» (`?project=<id>,<id>`) và vế «· độ tin cậy {mức}» trên dòng lý do.
Không DDL, không ghi dữ liệu, không đổi luật hạng, `sync-cloud`, data-api.

## Nhiệm vụ (tuần tự; mỗi nhiệm vụ một commit)

### T0 — Đưa nhánh về main
- Gộp `origin/main` vào `feat/gia-tot-theo-vi-tri-invest` (VT0, HG1, CG7b và PL37 có thể đã chạm `offers-public.ts`, `offer-deal.tsx`,
  `offer-body.tsx`). Trên M5 hook git-secrets của công ty chặn commit gộp, nên nhờ Mac mini gộp rồi kéo về; không `--no-verify`.
- Xong khi: `git merge-base --is-ancestor origin/main HEAD` và `npx tsc --noEmit` trong `app/` sạch.

### T1 — Tham số `project` (AC-2, AC-4)
- `app/src/lib/offers-filters.ts`: `OfferFilters.projects: string[]`. `parseOfferFilters` đọc `project`, tách dấu phẩy, giữ mã khớp
  `^[1-9]\d*$`, bỏ trùng, giữ thứ tự. Tham số vẫn được giữ khi `deal` tắt.
- `app/src/components/listing/offer-filter-query.ts`: dựng và đọc lại `project` như `ward`. Đổi dự án thì xoá `page`. `toggleDealQuery`
  KHÔNG xoá `project` khi tắt giá tốt (AC-4: bật lại thì lọc áp lại).
- Kiểm (lược đồ không cần): ma trận viết tay cho parse — rỗng, một mã, nhiều mã, mã lạ («abc», «0», «-3», «1.5»), trùng.

### T2 — Loader: lọc dự án và danh sách lựa chọn (AC-1, AC-2, AC-3, AC-5)
- `app/src/lib/offers-public.ts`:
  - `whereOf` nhận thêm cờ `deal`; chỉ khi `deal && f.projects.length` thêm `h.nut = ANY($n::text[])`. Điều kiện nằm trong `where`
    nên chạy TRƯỚC bước gom của `dealSetSql`, và số trên công tắc (`countDealOffers`) dùng cùng điều kiện. Chế độ thường không có
    `h` trong `FROM`, nên điều kiện tuyệt đối không được thêm (AC-4).
  - `getOfferDealProjects(marketId, kind)`: mỗi nút có ≥ 1 tin giá tốt hiện được trong thị trường × loại tin (cùng `VISIBLE` +
    `DEAL_JOIN`, chưa gom), tên `NULLIF(btrim(asset_nodes.name), '')` khác rỗng, kèm `n` = số tin trước gom, sắp theo tên.
  - `getProjectNames(ids)`: tên nút cho mã trên URL không có trong danh sách lựa chọn (AC-5); nút không tên hay không có thì không
    trả, phía UI ghi «dự án đã chọn».
- Kiểm (lược đồ tạm, `tests/gia-tot-theo-vi-tri-invest.test.tsx`, chạy qua `cg14_app`): ma trận dự án × bộ lọc (phường, loại hình,
  giá, diện tích, phòng ngủ, có số, ẩn cần xác minh, ô giá + diện tích + hai dự án); người bán có tin ở hai dự án; thứ tự «Giá tốt
  nhất» và từng kiểu sắp; chế độ thường có `project` bằng y hệt không có (thứ tự, tổng, công tắc, Badge, dòng vị trí); danh sách lựa
  chọn đúng nút, đúng `n`, không nút không tên. Đột biến trên bản sao loader trong `app/tests/_cg14-mut/` (tự xoá sau mỗi ca, thêm vào
  `.gitignore`): bỏ điều kiện dự án, đặt điều kiện sau bước gom, áp điều kiện ở chế độ thường — mỗi đột biến làm ca tương ứng đỏ.

### T3 — Độ tin cậy trên dòng lý do (AC-6)
- `app/src/components/listing/offer-deal.tsx`: hàm thuần `dealConfidence(n)` (≥ 50 «cao», 20–49 «trung bình», 10–19 «thấp», còn lại
  `null`); dòng lý do nối «· độ tin cậy {mức}» khi khác `null`. Chữ thường, không Badge mới, không lớp màu trạng thái. Hằng chữ đặt
  một chỗ (`offers-filters.ts`) để test và probe so chuỗi.
- Lời giải thích «Giá tốt» (`offer-label-help.tsx`) và mục `#gia-tot` của trang Phương pháp thêm một câu: độ tin cậy theo số căn đem
  so, ba mức, ngưỡng 20 và 50.
- Kiểm: ma trận n → mức gồm biên 9/10/19/20/49/50; HTML thẻ và Trang tin có đúng vế; tin không giá tốt không có vế; đột biến đổi
  ngưỡng 50 → 51 làm ca đỏ.

### T4 — Giao diện (AC-1, AC-5, AC-8)
- Nạp skill `reui` rồi `onehub-ui` trước khi sửa; viết bản kế hoạch UI theo `.agents/skills/reui/SKILL.md` trong lời trả.
- `offers-region.tsx`: khi `deal` bật gọi thêm `getOfferDealProjects` và (nếu có mã lạ) `getProjectNames`; truyền xuống explorer.
- `offers-explorer.tsx`: thêm trường «Dự án» cùng khuôn chọn nhiều của «Phường» (thanh lọc ReUI `filters`), mô tả «{N} căn giá tốt»,
  chỉ hiện khi `deal` bật và danh sách khác rỗng. Trạng thái trống khi có lọc dự án mà không còn tin: «Chưa có căn giá tốt ở {tên dự
  án}» (nhiều dự án: «ở các dự án đã chọn»; không tên: «ở dự án đã chọn») và nút «Xem mọi dự án» bỏ `project`. Thị trường không có
  tin giá tốt giữ trạng thái trống CG7.
- Kiểm: phần HTML trong T2; ảnh 390 px tối và 1280 px sáng ở E8 (ui-check, lượt chấm); `cg14_gate`, sàn thiết kế, tự soát ReUI.

### T5 — Từ vựng và rò dữ liệu (AC-7, AC-11)
- `CONTEXT.md`: sửa mục «Độ tin cậy» (thêm nghĩa trên căn giá tốt: theo số căn của nhóm so, ba mức, ngưỡng 20 và 50); thêm nhãn bộ lọc
  «Dự án» (code `project`, slug tham số `project`). Cùng commit với chữ mới; chạy lại bước sinh `vocab.generated.*` nếu kho đòi.
- Kiểm rò (trong test T2): HTML và dữ liệu gửi xuống trình duyệt của Bán, Cho thuê, Trang tin ở mọi chế độ có và không `project` không
  có SĐT, `seller_phone_hash`, `seller_ref`, mã `S0x`, tên nguồn thử, `run_id`, chữ «thước»; lựa chọn dự án chỉ mang mã, tên, số.
- `probes/tu-vung.mjs` (E14): CONTEXT.md có hai mục; hằng chữ dùng một chỗ.

### T6 — Phép đo trên dữ liệu (AC-9, AC-10)
- `_acceptance/gia-tot-theo-vi-tri-invest/probes/dem-du-an.sql`: câu đếm độc lập theo `nut` (cùng định nghĩa tập của CG7
  `dem-gia-tot.sql`, không gọi mã app).
- `probes/do-may-thu.mts` (E9): trên bản chép DB máy thu, giao dịch READ ONLY; với mỗi thị trường × Bán, Cho thuê, mỗi dự án trong
  `getOfferDealProjects`: số tin loader trả khi lọc dự án (trước gom) bằng câu đếm; số dự án bằng; tổng các dự án bằng số tin giá tốt
  trước gom; mức độ tin cậy mỗi dòng khớp `n` của dòng hạng. Đối chứng đỏ trong cùng lệnh: câu đếm bỏ điều kiện tên nút phải lệch.
- `probes/do-cloud.mjs` (E10, `status: not-run` trong lượt chấm): sau triển khai, chỉ đọc, số dự án chọn được ≥ 200 và bằng câu đếm.

## Thứ tự và cách kiểm
T0 → T1 → T2 → T3 → T4 → T5 → T6; T3 và T5 độc lập với T2 về tệp nhưng làm tuần tự cho gọn (một người viết). Sau mỗi nhiệm vụ chạy
`cd app && npx tsc --noEmit` và tệp test của hàng qua `cg14_app`. Trước S4: `npm run lint`, `cg14_gate`, sàn thiết kế, `cg14_tu_vung`,
`cg14_dem_may_thu` lẻ trên M5 khi tải ≤ 8.

## Rủi ro
- Nhánh lệch main ở `offers-public.ts` (PL37 thêm cột, dò cột): làm T0 trước, không viết mã trên nền cũ.
- Lọc dự án đặt nhầm sau bước gom thì số trên công tắc lệch tổng: có đột biến riêng ở T2.
- Danh sách lựa chọn quét bảng hạng mỗi lượt xem: đo thời gian trên bản chép máy thu ở E9; nếu > 300 ms thì báo trước khi thêm chỉ
  mục (chỉ mục là DDL, cần lời riêng).
