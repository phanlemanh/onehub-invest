---
schema_version: 2
feature_slug: dien-tich-suy-ra-len-cong
verdict: REJECT
failed_evals: [SUITE-app_ui]
reason: mọi eval của hồ sơ đạt (E1–E11) và bản sửa 168 đạt mục tiêu (view đọc trọn 0,36 s, EXCEPT hai chiều 0/0), nhưng suite app_ui đỏ một ca do GC3 — E4b (tin-rao-doi-chieu) đếm độc lập «tin đang hiện» chỉ nhận area_m2 > 0 trong khi đường đọc công khai có offer_area_band thì nhận cả tin dải, nên total lệch (vn-hanoi sale 5397 so với 5325); ca chỉ lộ trên DB đã áp 158, tức sẽ đỏ trên máy thu sau khi áp
verified_by: phiên M5.MSA (chấm độc lập, chạy lệnh máy và bộ chụp trên M5) + hội đồng E7 (tác tử riêng ngữ cảnh mới, chỉ đọc; vòng 3) + soát mã phần đổi 168 (tác tử riêng ngữ cảnh mới, chỉ đọc; vòng 3)
enforcement_mode: strict
bypass_used: false
verified_commit: 4db5aec323985904dfbfb68cb99cba1ec0f3f139
human_signoff:
---

# Evidence Report: dien-tich-suy-ra-len-cong

Vòng 3, trên M5, sha 4db5aec32 (vòng 2 ở 075d8f9d1 REJECT vì năm ca suite do GC3; bản sửa vòng 3 của P2/U1 gồm năm ca đó và
migration 168 — chỉ mục `silver_labels (post_id, listing_intent)` để view 158 đọc nhanh). Chạy lại TOÀN BỘ, không mang kết quả
theo `paths`. Lượt bắt đầu 2026-12-05T06:21:40Z (tên thư mục lượt). Giờ từng lệnh lấy từ dòng `# sha … bắt đầu …` / `# xong …`
trong nhật ký (`evidence/s4-m5-r3/`); tải M5 (1′/5′) ghi cạnh từng lệnh.

Ghi lượt (sổ `evidence/s4-m5-r3/ket`):
- 08:1xZ phiên chấm dừng tay lượt đầu lúc suite agent đang chạy (luật tải tạm của GS: một suite nặng trên M5, trừ làn DA14);
  lượt nối tiếp chạy lại từ agent (dòng `[noi-tiep] 2026-12-05T08:16:13Z`). Nhật ký agent là của lượt nối tiếp.
- app_ui lượt đầu (bắt đầu 08:43:41Z, xong 08:54:32Z) đỏ một ca ON12-AC-5: DB lượt mặc định chép từ DB gốc M5 có dòng
  `dq_check_results` mới nhất 2026-11-28 08:56:21Z, nên cửa sổ 7 ngày chỉ còn 1 loại kiểm (ca đòi ≥ 2). GC3 không chạm
  `dq_check_results` hay đường /ops/quality. GS phán 08:59Z (lối c): chạy lại riêng app_ui trên DB lượt dựng từ
  `oneinvest_may_thu` (chép 2026-12-04T12:35:00Z).
- DB lượt `oneinvest_suite_gc3ui_r3` dựng 09:01:28Z–09:03:10Z (102 s) như DB của E6: pg_dump | psql, áp 154, ghi dải, 158,
  168, VACUUM ANALYZE. Trên DB đó: 31 loại kiểm trong 7 ngày (mới nhất 2026-12-04 11:47Z), `offer_area_band` 2457 dòng, chỉ
  mục 168 có. app_ui lượt lại 09:03:10Z–09:15:16Z: ON12-AC-5 xanh (1369 dòng, 24 loại trong cửa sổ của ca), đỏ E4b. DB lượt đã
  xoá (`[db-con] 0`), cây sạch.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E2b | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | ui-check | PASS |
| E7 | AC-6 | judgment | PASS |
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
| pipeline_a | 0 | 512 ca, 491 đạt, 21 bỏ qua (CN-1 vòng 2 xanh) |
| pipeline_b | 0 | 990 ca, 988 đạt, 2 bỏ qua |
| pipeline_that | 0 | 37/37 (cũng là E11) |
| app_ui (lượt đầu) | **1** | 1440 ca, 1 đỏ ON12-AC-5 — môi trường (DB gốc M5 quá cửa sổ 7 ngày), không do GC3 |
| app_ui (lượt lại) | **1** | 1440 ca, 1420 đạt, 19 bỏ qua, 1 đỏ E4b — do GC3 |

Bốn ca app_ui đỏ của vòng 2 (CG7-AC-5, SG-AC-7, VT0-AC-6, E4) xanh ở cả hai lượt; CN-1 của pipeline_a xanh.

## Ca đỏ do GC3 (sửa ở vòng 4)

- **app_ui · E4b «đối chiếu DB máy thu»** (`app/tests/tin-rao-doi-chieu.test.tsx:68` → `app/tests/helpers/doi-chieu-dem.ts:61`):
  «vn-hanoi sale: total lệch đếm độc lập — 5397 !== 5325». Câu đếm độc lập `CAU_DEM` dùng điều kiện `HIEN` có
  `o.area_m2 > 0` (doi-chieu-dem.ts:12). `getPublicOffers` của GC3 thay vế đó bằng `DIEN_TICH_DAI` = `(o.area_m2 > 0 OR EXISTS
  (… offer_area_band …))` khi bảng/view có mặt (`app/src/lib/offers-public.ts:53-54, 63, 76`). Hai phép đếm đọc cùng một ảnh
  chụp REPEATABLE READ trên DB lượt đứng yên, nên lệch 72 là tin dải mà đường đọc nhận còn thước không nhận — không phải ghi chen.
  Con số 72 suy từ mã, phiên chấm không đếm riêng tin dải của ô vn-hanoi sale (DB lượt đã xoá theo luật).
  Lượt đầu và mọi vòng trước không thấy ca này vì DB lượt mặc định chép từ DB gốc M5, chưa có 158: `to_regclass('offer_area_band')`
  rỗng → đường đọc giữ chuỗi cũ. Sau khi áp 158 lên máy thu, ca này đỏ trên máy thu ở mọi lượt app_ui.

Chi tiết và hướng sửa: `review-findings.md` mục «Trong hợp đồng».

## Evidence

- eval: E1
  run_id: m5-gc3-r3-20261205T062140Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.gc3_test
  verified_at: 2026-12-05T06:46:31Z
  output: |
    ℹ tests 2 · pass 2 · fail 0 — 154 s, tải lúc bắt đầu 7.31/11.55 (evidence/s4-m5-r3/E1.log)

- eval: E2
  run_id: m5-gc3-r3-20261205T062140Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.gc3_sync
  verified_at: 2026-12-05T06:43:57Z
  output: |
    ℹ tests 55 · pass 55 · fail 0 — dưới 1 s, tải 7.31/11.55 (evidence/s4-m5-r3/E2.log)

- eval: E2b
  run_id: m5-gc3-r3-20261205T062140Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.gc3_sync_pg
  verified_at: 2026-12-05T06:46:42Z
  output: |
    ℹ tests 2 · pass 2 · fail 0 — 11 s, tải 5.95/9.29 (evidence/s4-m5-r3/E2b.log)

- eval: E3
  run_id: m5-gc3-r3-20261205T062140Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.gc3_app
  verified_at: 2026-12-05T06:59:15Z
  output: |
    GC3-AC-3 sale: trước 26556 · sau 26799 · thêm 243 · đếm độc lập 243
    GC3-AC-3 rent_lt: trước 51723 · sau 53015 · thêm 1292 · đếm độc lập 1292
    ✔ GC3-AC-3 tin thêm = đếm độc lập; bảng vắng → bằng trước từng offer_id; chiều đỏ bỏ điều kiện m²
    gc3_app: ℹ tests 5 · pass 5 · fail 0 — 753 s, tải lúc bắt đầu 6.12/9.21 (evidence/s4-m5-r3/gc3_app.log)

- eval: E4
  run_id: m5-gc3-r3-20261205T062140Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.gc3_app
  verified_at: 2026-12-05T06:59:15Z
  output: |
    GC3-AC-4 inquiry: giao 0 · not_listing: giao 0 · unknown: giao 0
    ✔ GC3-AC-4 tin thêm không có nhãn inquiry/not_listing/unknown; chỉ S03 bán/thuê; đối chứng dương từng nhãn

- eval: E5
  run_id: m5-gc3-r3-20261205T062140Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.gc3_app
  verified_at: 2026-12-05T06:59:15Z
  output: |
    ✔ GC3-AC-5 lọc m² và sắp giá/m²: tin có m² bằng trước; tin dải ngoài lọc, đứng cuối khi sắp

- eval: E6
  run_id: m5-gc3-r3-20261205T062140Z
  baseline: n-a
  verifier: ui-check trên M5 — pipeline/scripts/gc3-ui-db.sh (DB lượt oneinvest_suite_gc3ui_e6 chép oneinvest_may_thu, áp 154 + ghi dải + 158 + 168, 2457 tin dải) + dev :3456 của cây sha 4db5aec32 + playwright-cli
  verified_at: 2026-12-05T08:59:45Z
  screenshot: [evidence/E6-step1.png, evidence/E6-step2.png, evidence/E6-step3.png, evidence/E6-step4.png]
  observed: |
    step1 (/vn/hanoi/listings/sale?ward=vn-hanoi-gia-lam, 1280 sáng): 15 thẻ trong khung, 1 thẻ dải «Căn hộ · ≈ 54–64 m² · suy ra · 2 PN»,
    giá «57–67 tr/m² · suy ra», cạnh 14 thẻ m² thật không đổi. step2 (trang tin bán dải): tiêu đề «≈ 54–64 m² · suy ra · 2 PN»,
    Diện tích «≈ 54–64 m² · suy ra theo phân khu», «Khoảng giá/m² 57–67 tr/m² · suy ra». step3 (trang tin thuê dải): Diện tích
    «≈ 70–75 m² · suy ra theo phân khu», không có giá/m². step4 (375 tối): thẻ dải đủ chữ, không tràn.
  network_observed: n-a (driver)
  note: |
    Tên người đăng được che: trên thẻ danh sách bộ chụp tự che (24 chỗ mỗi ảnh step1, step4); trên trang tin bộ chụp không khớp ô tên
    (che 0) nên phiên chấm phủ một ô xám đặc đúng ô tên sau khi chụp (step2, step3; 180×28 px tại 950,246). Nút «1 Insight» góc dưới
    là chỉ báo của bản dev. Nhật ký: evidence/s4-m5-r3/e6/.

- eval: E7
  run_id: m5-gc3-r3-e7-20261205T090026Z
  baseline: n-a
  verifier: hội đồng một tác tử ngữ cảnh mới (feature-loop:cham-doc), chỉ đọc năm tệp inputs của E7 tại cây bằng 4db5aec32
  verified_at: 2026-12-05T09:00:26Z
  output: |
    PASS. Thẻ in «≈ a–b m² · suy ra» (offer-card.tsx:34, format.ts:61); tin bán dải in «45–60 tr/m² · suy ra» (offer-card.tsx:41);
    trang tin «Khoảng giá/m² … · suy ra» (offer-body.tsx:73) và «Diện tích ≈ … · suy ra theo <mức>» (offer-body.tsx:42); tin thuê
    không giá/m²; Ops dùng chung hàm chữ (deals-chi-tiet.ts:272, :289). Khớp CONTEXT.md:442–455, không dùng từ _Avoid_.
    Điểm nhẹ: thẻ không có tiền tố «Khoảng giá/m²»; tiêu đề nối «suy ra» như mục riêng; MUC_DAI_VI không có giá trị dự phòng.
    Toàn văn: evidence/s4-m5-r3/E7.md.

- eval: E8
  run_id: m5-gc3-r3-20261205T062140Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.gc3_app
  verified_at: 2026-12-05T06:59:15Z
  output: |
    ✔ GC3-AC-7 toPublicOffer tin dải: areaM2 null, areaBand; DEAL_GROUP tách tin dải; comps rỗng; tin có m² không đổi

- eval: E9
  run_id: m5-gc3-r3-20261205T062140Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.gc3_app
  verified_at: 2026-12-05T06:59:15Z
  output: |
    GC3-AC-8: S03 9870 · complete SQL 3486 · levelOf ≥ B1 3486 · tin dải 1535
    ✔ GC3-AC-8 tin dải là B0; câu complete của Dòng chảy dữ liệu khớp levelOf trên S03

- eval: E10
  run_id: m5-gc3-r3-20261205T062140Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.gc3_tu_vung
  verified_at: 2026-12-05T06:43:56Z
  output: |
    grep «Diện tích · suy ra» trong CONTEXT.md khớp; route-slugs: ℹ tests 11 · pass 11 · fail 0 (evidence/s4-m5-r3/E10.log)

- eval: E11
  run_id: m5-gc3-r3-20261205T062140Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-05T08:14:07Z
  output: |
    ℹ tests 37 · pass 37 · fail 0 — 3048 s, tải lúc bắt đầu 8.95/10.18 (evidence/s4-m5-r3/pipeline_that.log)

### Lệnh suite (hồi quy)

- cmd: config:executors.suite.agent
  run_id: m5-gc3-r3-20261205T062140Z
  exit_code: 0
  verified_at: 2026-12-05T08:20:56Z

- cmd: config:executors.suite.app
  run_id: m5-gc3-r3-20261205T062140Z
  exit_code: 0
  verified_at: 2026-12-05T08:21:19Z

- cmd: config:executors.suite.ui_lint_rules
  run_id: m5-gc3-r3-20261205T062140Z
  exit_code: 0
  verified_at: 2026-12-05T08:21:20Z

- cmd: config:executors.suite.portal_static
  run_id: m5-gc3-r3-20261205T062140Z
  exit_code: 0
  verified_at: 2026-12-05T08:21:20Z

- cmd: config:executors.suite.pipeline_a
  run_id: m5-gc3-r3-20261205T062140Z
  exit_code: 0
  verified_at: 2026-12-05T08:33:10Z

- cmd: config:executors.suite.pipeline_b
  run_id: m5-gc3-r3-20261205T062140Z
  exit_code: 0
  verified_at: 2026-12-05T08:43:41Z

- cmd: config:executors.suite.app_ui
  run_id: m5-gc3-r3-20261205T062140Z
  exit_code: 1
  verified_at: 2026-12-05T09:15:16Z
  note: lượt lại trên DB lượt oneinvest_suite_gc3ui_r3 (evidence/s4-m5-r3/app_ui_lai.log); lượt đầu xong 08:54:32Z cũng exit 1 (evidence/s4-m5-r3/app_ui.log)

## Phép kiểm 168 (DB lượt của E6, evidence/s4-m5-r3/e6/view.log)

Chạy 08:59:49Z–09:01:23Z, tải 8.76/10.62 lúc bắt đầu.
- Chỉ mục `silver_labels_post_intent_idx` có trên DB lượt: 1.
- `EXPLAIN (ANALYZE, BUFFERS)` đọc trọn view: 358,6 ms, 2457 dòng; vế NOT EXISTS dùng `Index Only Scan using
  silver_labels_post_intent_idx` (64 790 lần dò, 0,002 ms mỗi lần). Đích ≤ 5 s: đạt.
- Trong một giao dịch bỏ chỉ mục: đọc trọn 93 138 ms (2457 dòng). EXCEPT ALL hai chiều: `cu_tru_moi` 0, `moi_tru_cu` 0,
  `so_dong_moi` 2457, `so_dong_cu` 2457. ROLLBACK, chỉ mục còn: 1.

## Số đo soát mã (chỉ đọc, DB lượt của E6, evidence/s4-m5-r3/e6/do-soat.log)

- Dòng view `offer_area_band`: 2457. Tin bị loại CHỈ vì nhãn lỗi model: 0. Nhãn «unknown» là dòng lỗi: 6/106. Tin dải có
  `area_m2 = 0`: 0. Đọc trọn view lần hai (có 168): 258,4 ms.
- Ba tin dải offer_id nhỏ nhất có last_seen 08/11–15/11, không tin nào rời cửa sổ trước 03:00:30.

## Soát mã phần đổi 168 (tác tử ngữ cảnh mới, chỉ đọc, `git diff 10a635745 4db5aec32`)

Không phát hiện lỗi trong hợp đồng: chỉ mục khớp vị từ `s.post_id = q.post_id` (text, không bọc hàm); `CREATE INDEX IF NOT EXISTS`
+ ANALYZE chạy lại an toàn; `lui-168.sql` bỏ đúng tên; 154, 158 không bị sửa; số 168 không trùng; 168 không cần lên cloud
(`silver_labels` không đồng bộ). Ba ghi chú thấp ngoài hợp đồng ở `review-findings.md`.

## Ghi cho vòng sau

- Vòng 4 cần chạy lại ít nhất app_ui trên DB lượt ĐÃ áp 158 (như `oneinvest_suite_gc3ui_r3`), không trên DB lượt mặc định: DB
  mặc định thiếu 158 nên không chứng được đường đọc có tin dải. Delta theo diff sửa với `paths` của E1–E11.
- Chừng nào DB gốc M5 chưa được chép lại (hàng db-thu-nguon #663), app_ui chạy mặc định trên M5 đỏ ON12-AC-5 vì dữ liệu.
