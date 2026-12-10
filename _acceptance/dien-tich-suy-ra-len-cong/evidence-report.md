---
schema_version: 2
feature_slug: dien-tich-suy-ra-len-cong
verdict: PASS
failed_evals: []
reason: mọi eval máy đạt (E1–E6, E8–E11), E7 judgment PASS mang từ vòng 3 (inputs không đổi) chờ người ghi đè theo hạng T3; ca đỏ R3-1 (E4b) của vòng 3 xanh trên DB có 158; suite app_ui lượt chính exit 1 chỉ vì một ca huỷ (DTD-3 quá hạn 120 s ở tải 12–15, 0 ca đỏ), lượt bù tệp DTD ở tải 5.19 đạt 3/3 — theo phán của GS ca thời gian dưới tải cao không tính; chạy lại trọn suite app_ui 06/12 trong khe yên (tải 1.87) exit 0, 0 đỏ, 0 huỷ; soát mã phần đổi không thấy lỗi chặn
verified_by: phiên M5.MSA (chấm độc lập, chạy lệnh máy và bộ chụp trên M5; đọc bốn ảnh E6) + hội đồng E7 vòng 3 mang theo (năm tệp inputs không đổi) + soát mã phần đổi vòng 4 (tác tử riêng ngữ cảnh mới, chỉ đọc)
enforcement_mode: strict
bypass_used: false
verified_commit: 04f9961384f0764b5fa2e7af2a6e65ad79ee9fc7
human_signoff: Mạnh 2026-12-06
---

# Evidence Report: dien-tich-suy-ra-len-cong

Vòng 4 theo lời Mạnh 10:52:13Z (vượt trần 3), trên M5, sha 7ca6df3d9 (vòng 3 ở 4db5aec32 REJECT vì ca app_ui E4b: thước đếm
độc lập chưa nhận tin dải khi đã áp 158; bản sửa vòng 4 của P2 đổi thước, cho câu có vế dải chạy với `SET LOCAL jit = off`, và
sắp giá/m² để tin dải đứng sau mọi tin có m²). Chạy lại TOÀN BỘ, không mang kết quả theo `paths`, trừ E7 (judgment, năm tệp inputs
không đổi giữa 4db5aec32 và 7ca6df3d9). Lượt bắt đầu 2026-12-05T13:12:35Z (tên thư mục lượt). Giờ từng lệnh lấy từ dòng
`# sha … bắt đầu …` / `# xong …` trong nhật ký (`evidence/s4-m5-r4/`); tải M5 (1′/5′) ghi cạnh từng lệnh.

Khác vòng 3: mọi lệnh cần DB có dải (tir_doi_chieu, gc3_app, app_ui) chạy trên bản chép riêng của MỘT khuôn DB lượt dựng từ
`oneinvest_may_thu` (pg_dump | psql, áp 154, ghi dải, 158, 168, VACUUM ANALYZE; 85 s; `offer_area_band` 2457 dòng, chỉ mục 168 có;
`evidence/s4-m5-r4/dung-lan.log`). Vì vậy app_ui lần này chạy trên DB ĐÃ áp 158, như «Ghi cho vòng sau» của vòng 3 đòi.

Ghi lượt (sổ `evidence/s4-m5-r4/ket`, `bu/ket`, `e6/ket`):
- Các lệnh chờ cổng tải của M5 (tải 1′ < 9, dưới 3 làn hay lượt soát, tối đa hai pipeline_that; tir_doi_chieu chờ tải < 6 vì
  có ca đo thời gian). Dòng `[cho]` trong sổ ghi tải lúc chờ.
- app_ui (16:38:36Z–16:50:02Z, tải lúc bắt đầu 3.21/5.92, lúc xong 12.28/15.25): 1443 ca, 1423 đạt, 0 đỏ, 19 bỏ qua, **1 huỷ** —
  DTD-3 (`app/tests/doi-chieu-dem-dai.test.tsx`) quá hạn 120 s. Theo phán của GS (ca thời gian đỏ dưới tải cao không tính, chạy lại
  khi máy rỗi), lượt bù dựng lại khuôn DB y vòng 4 (17:14:00Z, 85 s) và chạy riêng tệp DTD trên bản chép ở tải 5.19/5.71
  (17:20:35Z–17:20:41Z): DTD-1, DTD-2, DTD-3 đạt, DTD-3 1,4 s (`evidence/s4-m5-r4/bu/dtd.log`). Giới hạn: lượt bù chạy
  `--test-concurrency=1` một tệp, còn suite chạy `--test-concurrency=8` cả bộ trên cùng DB; lượt bù không phân biệt được hết hạn do
  CPU hay do chờ khoá giữa các ca chạy song song.
- app_ui chạy lại trọn bộ (GS 05/12, sổ `evidence/s4-m5-r4/ui-lai/ket`): khuôn DB dựng lại y lượt chính (05:07:11Z, 93 s; 2457 tin
  dải, chỉ mục 168 có), rồi suite chạy một lượt trên bản chép trong khe yên (tải 1′ < 6, không app_ui hay pipeline_that nào khác,
  không làn ghim) từ 05:08:54Z, tải 1.87/1.56, xong 05:18:04Z: 1443 ca, 1424 đạt, 0 đỏ, 0 huỷ, 19 bỏ qua, exit 0. Khối suite app_ui
  dưới đây mang run_id lượt này.
- E6 lần đầu hỏng vì lỗi hạ tầng của phiên chấm: vòng chính tự gọi E6 khi xong, và phiên chấm còn khởi một bản E6 riêng; hai bản
  chạy chồng (17:11:46Z và 17:12:08Z) trên cùng DB `oneinvest_suite_gc3ui_e6`, bản này xoá DB của bản kia giữa lúc nạp
  (`evidence/s4-m5-r4/e6-chong/`). E6 chạy lại MỘT lần 17:20:43Z–17:25:18Z (`evidence/s4-m5-r4/e6/`).
- Cuối lượt: DB lượt đã xoá, cây sạch (`cay: 0`).

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E2b | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | ui-check | PASS |
| E7 | AC-6 | judgment | PASS (mang từ vòng 3) |
| E8 | AC-7 | script | PASS |
| E9 | AC-8 | script | PASS |
| E10 | AC-9 | script | PASS |
| E11 | AC-2 | test | PASS |

| Suite | Exit | Ghi chú |
|---|---|---|
| agent | 0 | 432 ca, 431 đạt, 1 bỏ qua |
| app | 0 | tsc + lint: 0 lỗi, 5 cảnh báo |
| ui_lint_rules | 0 | 165/165 |
| portal_static | 0 | portal-compliance ĐẠT |
| pipeline_a | 0 | 512 ca, 491 đạt, 21 bỏ qua |
| pipeline_b | 0 | 990 ca, 988 đạt, 2 bỏ qua |
| pipeline_that | 0 | 37/37 (cũng là E11) |
| app_ui | **1** | 1443 ca, 1423 đạt, 0 đỏ, 19 bỏ qua, 1 huỷ: DTD-3 quá hạn 120 s ở tải 12–15 — ca thời gian |
| app_ui · lượt bù tệp DTD | 0 | 3/3 đạt ở tải 5.19, DTD-3 1,4 s |
| app_ui · chạy lại trọn bộ 06/12 | 0 | 1443 ca, 1424 đạt, 0 đỏ, 0 huỷ, 19 bỏ qua; khe yên, tải lúc bắt đầu 1.87/1.56 (run_id m5-gc3-r4-ui-20261206T030904Z) |

Ca đỏ E4b của vòng 3 xanh: `tin-rao-doi-chieu.test.tsx` chạy riêng (tir_doi_chieu, 14:09:40Z–14:12:29Z, tải 4.38/5.58) 5/5 đạt —
E4b đối chiếu DB máy thu, E4B-AC-4 (20 tổ hợp, bản phá đỏ), E4B-AC-3 (mỗi sort dưới 700 ms, đo xen kẽ), E4B-AC-7; và trong app_ui.

## Evidence

- eval: E1
  run_id: m5-gc3-r4-20261205T131235Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.gc3_test
  verified_at: 2026-12-05T14:02:52Z
  output: |
    ✔ GC3-AC-1/view: một dòng mỗi tin có dải; loại tin có m², tin nghỉ, ba nhãn khác offer; khớp đếm độc lập; chiều đỏ bỏ lọc nhãn
    ℹ tests 2 · pass 2 · fail 0 — 9 s, tải 5.29/7.12 (evidence/s4-m5-r4/E1.log)

- eval: E2
  run_id: m5-gc3-r4-20261205T131235Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.gc3_sync
  verified_at: 2026-12-05T14:02:43Z
  output: |
    ℹ tests 55 · pass 55 · fail 0 — dưới 1 s, tải 5.29/7.12 (evidence/s4-m5-r4/E2.log)

- eval: E2b
  run_id: m5-gc3-r4-20261205T131235Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.gc3_sync_pg
  verified_at: 2026-12-05T14:03:04Z
  output: |
    ✔ GC3-AC-2/sync: cloud bằng view; tin nghỉ rời; bảng vắng bỏ qua có cảnh báo; anon không đọc được
    ℹ tests 2 · pass 2 · fail 0 — 12 s, tải 5.91/7.22 (evidence/s4-m5-r4/E2b.log)

- eval: E3
  run_id: m5-gc3-r4-20261205T131235Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.gc3_app
  verified_at: 2026-12-05T14:14:08Z
  output: |
    GC3-AC-3 sale: trước 32149 · sau 32424 · thêm 275 · đếm độc lập 275
    GC3-AC-3 rent_lt: trước 63256 · sau 64783 · thêm 1527 · đếm độc lập 1527
    ✔ GC3-AC-3 tin thêm = đếm độc lập; bảng vắng → bằng trước từng offer_id; chiều đỏ bỏ điều kiện m²
    gc3_app: ℹ tests 5 · pass 5 · fail 0 — 87 s, tải lúc bắt đầu 4.44/5.17 (evidence/s4-m5-r4/gc3_app.log)

- eval: E4
  run_id: m5-gc3-r4-20261205T131235Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.gc3_app
  verified_at: 2026-12-05T14:14:08Z
  output: |
    GC3-AC-4 inquiry: giao 0 · not_listing: giao 0 · unknown: giao 0
    ✔ GC3-AC-4 tin thêm không có nhãn inquiry/not_listing/unknown; chỉ S03 bán/thuê; đối chứng dương từng nhãn

- eval: E5
  run_id: m5-gc3-r4-20261205T131235Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.gc3_app
  verified_at: 2026-12-05T14:14:08Z
  output: |
    ✔ GC3-AC-5 lọc m² và sắp giá/m²: tin có m² bằng trước; tin dải ngoài lọc, đứng cuối khi sắp

- eval: E6
  run_id: m5-gc3-r4-e6-20261205T172043Z
  baseline: n-a
  verifier: ui-check trên M5 — pipeline/scripts/gc3-ui-db.sh (DB lượt oneinvest_suite_gc3ui_e6 chép oneinvest_may_thu, áp 154 + ghi dải + 158 + 168, 2457 tin dải) + dev :3456 của cây sha 7ca6df3d9 + playwright-cli; phiên chấm đọc bốn ảnh
  verified_at: 2026-12-05T17:25:18Z
  screenshot: [evidence/E6-step1.png, evidence/E6-step2.png, evidence/E6-step3.png, evidence/E6-step4.png]
  observed: |
    step1 (/vn/hanoi/listings/sale?ward=vn-hanoi-gia-lam, 1280 sáng): 15 thẻ trong khung, 1 thẻ dải «Căn hộ · ≈ 54–64 m² · suy ra · 2 PN»,
    giá «57–67 tr/m² · suy ra», cạnh 14 thẻ m² thật («Căn hộ · 39 m² · 1 PN», «71,1 tr/m²») không đổi. step2 (trang tin bán dải):
    tiêu đề «Căn hộ · ≈ 54–64 m² · suy ra · 2 PN», Diện tích «≈ 54–64 m² · suy ra theo phân khu», «Khoảng giá/m² 57–67 tr/m² · suy ra».
    step3 (trang tin thuê dải, vn-hcmc): Diện tích «≈ 70–75 m² · suy ra theo phân khu», giá «15 tr/tháng», không có giá/m².
    step4 (375 tối): thẻ dải «≈ 54–64 m² · suy ra · 2 PN» và «57–67 tr/m² · suy ra» đủ chữ, không tràn.
  network_observed: n-a (driver)
  note: |
    Tên người đăng được che: trên thẻ danh sách bộ chụp tự che (24 chỗ mỗi ảnh step1, step4); trên trang tin bộ chụp không khớp ô tên
    (che 0) nên phiên chấm phủ một ô xám đặc đúng ô tên sau khi chụp (step2, step3; 180×28 px tại 950,246), như vòng 3. Nút
    «1 Insight» góc dưới là chỉ báo của bản dev. Nhật ký: evidence/s4-m5-r4/e6/.

- eval: E7
  run_id: m5-gc3-r3-e7-20261205T090026Z
  baseline: n-a
  judged_by: hội đồng một tác tử ngữ cảnh mới (feature-loop:cham-doc) của vòng 3, chỉ đọc năm tệp inputs của E7 tại cây bằng 4db5aec32; mang sang vòng 4 vì `git diff --name-only 4db5aec32 7ca6df3d9 -- <năm tệp inputs>` rỗng
  verdict: PASS
  rationale: Chữ của tin dải trên thẻ, trang tin và Ops đều mang nhãn «suy ra» kèm mức, tin thuê không có giá/m², nhãn khớp thuật ngữ «Diện tích · suy ra» và «Khoảng giá/m²» của CONTEXT.md.
  verified_at: 2026-12-05T09:00:26Z
  output: |
    PASS (vòng 3). Thẻ in «≈ a–b m² · suy ra» (offer-card.tsx:34, format.ts:61); tin bán dải in «… tr/m² · suy ra» (offer-card.tsx:41);
    trang tin «Khoảng giá/m² … · suy ra» (offer-body.tsx:73) và «Diện tích ≈ … · suy ra theo <mức>» (offer-body.tsx:42); tin thuê
    không giá/m²; Ops dùng chung hàm chữ (deals-chi-tiet.ts:272, :289). Khớp CONTEXT.md, không dùng từ _Avoid_.
    Toàn văn: evidence/s4-m5-r3/E7.md. Ảnh E6 vòng 4 cho cùng chữ.
  human_override: Mạnh 2026-12-05 — Đạt

- eval: E8
  run_id: m5-gc3-r4-20261205T131235Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.gc3_app
  verified_at: 2026-12-05T14:14:08Z
  output: |
    ✔ GC3-AC-7 toPublicOffer tin dải: areaM2 null, areaBand; DEAL_GROUP tách tin dải; comps rỗng; tin có m² không đổi

- eval: E9
  run_id: m5-gc3-r4-20261205T131235Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.gc3_app
  verified_at: 2026-12-05T14:14:08Z
  output: |
    GC3-AC-8: S03 10781 · complete SQL 3636 · levelOf ≥ B1 3636 · tin dải 1802
    ✔ GC3-AC-8 tin dải là B0; câu complete của Dòng chảy dữ liệu khớp levelOf trên S03

- eval: E10
  run_id: m5-gc3-r4-20261205T131235Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.gc3_tu_vung
  verified_at: 2026-12-05T14:02:42Z
  output: |
    grep «Diện tích · suy ra» trong CONTEXT.md khớp; route-slugs: ℹ tests 11 · pass 11 · fail 0 (evidence/s4-m5-r4/E10.log)

- eval: E11
  run_id: m5-gc3-r4-20261205T131235Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-05T15:22:12Z
  output: |
    ℹ tests 37 · pass 37 · fail 0 — 3182 s, tải lúc bắt đầu 6.73/9.88 (evidence/s4-m5-r4/pipeline_that.log)

### Lệnh suite (hồi quy)

- cmd: config:executors.suite.agent
  run_id: m5-gc3-r4-20261205T131235Z
  exit_code: 0
  verified_at: 2026-12-05T15:43:47Z

- cmd: config:executors.suite.app
  run_id: m5-gc3-r4-20261205T131235Z
  exit_code: 0
  verified_at: 2026-12-05T16:24:06Z

- cmd: config:executors.suite.ui_lint_rules
  run_id: m5-gc3-r4-20261205T131235Z
  exit_code: 0
  verified_at: 2026-12-05T16:24:06Z

- cmd: config:executors.suite.portal_static
  run_id: m5-gc3-r4-20261205T131235Z
  exit_code: 0
  verified_at: 2026-12-05T16:24:07Z

- cmd: config:executors.suite.pipeline_a
  run_id: m5-gc3-r4-20261205T131235Z
  exit_code: 0
  verified_at: 2026-12-05T16:36:19Z

- cmd: config:executors.suite.pipeline_b
  run_id: m5-gc3-r4-20261205T131235Z
  exit_code: 0
  verified_at: 2026-12-05T16:38:25Z

- cmd: config:executors.suite.app_ui
  run_id: m5-gc3-r4-ui-20261206T030904Z
  exit_code: 0
  verified_at: 2026-12-06T05:18:04Z
  note: chạy lại TRỌN suite app_ui một lượt trên M5 tại sha 7ca6df3d9 (GS 05/12), trên bản chép của khuôn DB dựng y lượt chính (154, ghi dải, 158, 168; 2457 tin dải), khe yên — tải lúc bắt đầu 1.87/1.56. 1443 ca, 1424 đạt, 0 đỏ, 0 huỷ, 19 bỏ qua; 550 s (evidence/s4-m5-r4/ui-lai/app_ui.log). Lượt chính trước đó (run_id m5-gc3-r4-20261205T131235Z, xong 2026-12-05T16:50:02Z) exit 1 chỉ vì ca DTD-3 huỷ do quá hạn 120 s ở tải 12–15, 0 ca đỏ; lượt bù tệp DTD (m5-gc3-r4-bu-20261205T171400Z) 3/3 đạt

## Phép kiểm 168 (DB lượt của E6, evidence/s4-m5-r4/e6/view.log)

Chạy 17:23:50Z–17:25:18Z, tải 6.79/6.16 lúc bắt đầu.
- Chỉ mục `silver_labels_post_intent_idx` có trên DB lượt: 1.
- `EXPLAIN (ANALYZE, BUFFERS)` đọc trọn view: 310,1 ms, 2457 dòng; vế NOT EXISTS dùng `Index Only Scan using
  silver_labels_post_intent_idx` (64 790 lần dò). Đọc lần hai 224,1 ms. Đích ≤ 5 s: đạt.
- Trong một giao dịch bỏ chỉ mục: đọc trọn 87 556 ms (2457 dòng). EXCEPT ALL hai chiều: `cu_tru_moi` 0, `moi_tru_cu` 0,
  `so_dong_moi` 2457, `so_dong_cu` 2457. ROLLBACK, chỉ mục còn: 1.

## Số đo soát mã (chỉ đọc, DB lượt của E6, evidence/s4-m5-r4/e6/do-soat.log)

- Dòng view `offer_area_band`: 2457. Tin bị loại CHỈ vì nhãn lỗi model: 0. Nhãn «unknown» là dòng lỗi: 6/106. Tin dải có
  `area_m2 = 0`: 0. Đọc trọn view (có 168): 230,0 ms.
- Ba tin dải offer_id nhỏ nhất có last_seen 08/11–15/11, không tin nào rời cửa sổ trước 03:00:30.

## Soát mã phần đổi vòng 4 (tác tử ngữ cảnh mới, chỉ đọc, tệp đổi giữa 4db5aec32 và 7ca6df3d9)

Không thấy lỗi chặn trong `offers-public.ts`: `SET LOCAL jit = off` chạy sau `BEGIN READ ONLY` nên có tác dụng, nhánh lỗi ROLLBACK
và huỷ kết nối; vế `(coalesce(o.area_m2,0)>0) DESC` đặt tin dải sau mọi tin có m² ở `perm2-asc`, cả chế độ «Chỉ căn giá tốt»; vế
dải khớp view 158 (DISTINCT ON, mỗi tin một dòng); câu đếm `hienVoi(true)` của thước khớp điều kiện hiện tin của sản phẩm; bản phá
của DTD-3 gọi `pool.connect()` riêng thật nên đỏ được. Điểm «cần xác minh» (E4B-AC-4 so `perm2-asc` với gốc trước đổi thứ tự) đã
có số đo: ca đạt trên DB có 2457 tin dải. Bốn điểm của thước (DTD-3 có thể xanh khi câu chính rời ảnh chụp; tin dải chưa được soát
lộ tên nguồn và khuôn số; giao dịch mở ngoài khối bắt lỗi; chiều đỏ DTD-2 đo hai ảnh chụp) ghi ở `review-findings.md` mục «Ngoài
hợp đồng».

## Ghi cho vòng sau

- Ca DTD-3 có trần 120 s và quá trần khi app_ui chạy song song 8 ca dưới tải 12–15; chạy một mình 1,4 s. Nếu ca này còn huỷ trong
  suite ở tải cao, cần đo nó chờ khoá hay chờ CPU trước khi nới trần.
- E6 trong script vòng chính đã tự gọi bộ E6; phiên chấm không khởi thêm bản E6 riêng (hai bản dùng chung tên DB).

### Re-pin lần 1 — 2026-12-10, do lấy main sau CG12 (10dade5e), ghim lại trên đầu mới (#715, GS 10/12, P2)
run_id: repin-20261210T031230Z-26511
sha: d76f7eb5aaf03c2e695d80d70fb12931936db173 · suites: 9 lệnh exit 0 · evals: 10/10 eval máy đạt kỳ vọng · ngoài làn máy: E6, E7 (E7 không khai paths) · diff chạm vật đo ngoài làn máy: E6 — chưa chứng lại, đi vòng S4 delta · AC không có chốt máy: AC-6

### Re-pin lần 2 — 2026-12-10, do lấy main 416569be vào nhánh (GS, Mac mini) sau gộp #713, #746, #748, trước gộp GC3
run_id: repin-20261210T101827Z-13965
sha: 04f9961384f0764b5fa2e7af2a6e65ad79ee9fc7 · suites: 9 lệnh exit 0 · evals: 10/10 eval máy đạt kỳ vọng · ngoài làn máy: E6, E7 (E7 không khai paths) · AC không có chốt máy: AC-6
