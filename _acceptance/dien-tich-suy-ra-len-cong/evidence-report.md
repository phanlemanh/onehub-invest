---
schema_version: 2
feature_slug: dien-tich-suy-ra-len-cong
verdict: REJECT
failed_evals: [SUITE-pipeline_a, SUITE-app_ui]
reason: mọi eval của hồ sơ đạt (E1–E11), nhưng hai suite hồi quy đỏ vì chính thay đổi của GC3 — pipeline_a CN-1 (tệp test mới gc3-ui-db.test.mjs chưa vào test-nua.json) và app_ui 4 ca (đột biến DEAL_GROUP không áp được; ba ca so tập khoá dòng danh sách chưa có areaBand)
verified_by: phiên M5.MSA (chấm độc lập, chạy lệnh máy và bộ chụp trên M5) + hội đồng E7 (tác tử riêng, chỉ đọc; vòng 1, đầu vào không đổi) + soát mã ngữ cảnh mới (tác tử riêng, chỉ đọc; vòng 1)
enforcement_mode: strict
bypass_used: false
verified_commit: 075d8f9d15eff4fb3ff68a248d620e6677a1a5fa
human_signoff:
---

# Evidence Report: dien-tich-suy-ra-len-cong

Vòng 2, trên M5, sha 075d8f9d1 (vòng 1 ở 075d21d43 REJECT vì cửa sổ 30 ngày trôi trên bản chép đứng yên; bản sửa của P2 dời
`last_seen` của tin sát mép trên bản chép của lượt). Lượt bắt đầu 2026-12-05T03:30:47Z (tên thư mục lượt), lệnh máy xong
05:26:58Z, bộ chụp E6 xong 05:47Z. Giờ từng lệnh lấy từ dòng `# sha … bắt đầu …` / `# xong …` trong nhật ký
(`evidence/s4-m5-r2/`). Tải M5 (1′/5′) ghi cạnh từng lệnh.

Ca đỏ không phải ca đo thời gian: cả năm ca là so chuỗi / so tập khoá, đỏ như nhau ở mọi mức tải, nên luật bỏ qua lần đỏ khi
quá tải không áp.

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
| pipeline_a | **1** | 505 ca, 1 đỏ (CN-1) |
| pipeline_b | 0 | 966 ca, 964 đạt, 2 bỏ qua |
| pipeline_that | 0 | 37/37 (cũng là E11) |
| app_ui | **1** | 1440 ca, 4 đỏ |

## Năm ca đỏ (đều do GC3, sửa ở vòng 3)

- **pipeline_a · CN-1** «hợp hai nửa bằng đúng tập tệp npm test chạy»: «tệp npm test chạy mà chưa xếp vào nửa nào (thêm vào
  test-nua.json): scripts/gc3-ui-db.test.mjs». Tệp ấy do GC3 thêm (`git diff ff06605ac 075d8f9d1` = A).
- **app_ui · CG7-AC-5** (tests/can-gia-tot-invest.test.tsx): «đột biến không áp được» — chuỗi đột biến tìm vế m² cũ của
  `DEAL_GROUP`, GC3 đổi vế đó thành `coalesce(round(o.area_m2)::text, 'dai:' || o.offer_id)`.
- **app_ui · SG-AC-7** (tests/so-ghep-nhan.test.tsx) «ô ghep đổi khoá danh sách», **VT0-AC-6** (tests/ten-du-an-tren-tin.test.tsx)
  «khoá dòng», **E4** (tests/tin-rao-cong-khai.test.tsx) «đúng mười bảy trường»: tập khoá thực có thêm `areaBand` — đúng AC-7 của
  hồ sơ này, ba ca cũ chưa cập nhật.

Chi tiết và cách sửa: `review-findings.md` mục «Trong hợp đồng».

## Evidence

- eval: E1
  run_id: m5-gc3-r2-20261205T033047Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.gc3_test
  verified_at: 2026-12-05T03:31:57Z
  output: |
    ✔ GC3-AC-0, GC3-AC-1/view — ℹ tests 2 · pass 2 · fail 0 — 7 s, tải 8.60/11.20 (evidence/s4-m5-r2/E1.log)

- eval: E2
  run_id: m5-gc3-r2-20261205T033047Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.gc3_sync
  verified_at: 2026-12-05T03:31:50Z
  output: |
    ✔ GC3-AC-2/cau-hinh, GC3-AC-2/ddl — ℹ tests 31 · pass 31 · fail 0 — dưới 1 s, tải 8.60/11.20 (evidence/s4-m5-r2/E2.log)

- eval: E2b
  run_id: m5-gc3-r2-20261205T033047Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.gc3_sync_pg
  verified_at: 2026-12-05T03:32:06Z
  output: |
    ✔ GC3-AC-2/sync: cloud bằng view; tin nghỉ rời; bảng vắng bỏ qua có cảnh báo; anon không đọc được
    ℹ tests 2 · pass 2 · fail 0 — 8 s, tải 8.07/11.05 (evidence/s4-m5-r2/E2b.log)

- eval: E3
  run_id: m5-gc3-r2-20261205T033047Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.gc3_app
  verified_at: 2026-12-05T03:44:23Z
  output: |
    GC3-AC-3 sale: trước 26882 · sau 27125 · thêm 243 · đếm độc lập 243
    GC3-AC-3 rent_lt: trước 52396 · sau 53699 · thêm 1303 · đếm độc lập 1303
    ✔ GC3-AC-3 tin thêm = đếm độc lập; bảng vắng → bằng trước từng offer_id; chiều đỏ bỏ điều kiện m²
    gc3_app: ℹ tests 5 · pass 5 · fail 0 — 736 s, tải lúc bắt đầu 7.46/10.82 (evidence/s4-m5-r2/gc3_app.log)

- eval: E4
  run_id: m5-gc3-r2-20261205T033047Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.gc3_app
  verified_at: 2026-12-05T03:44:23Z
  output: |
    GC3-AC-4 inquiry: giao 0 · not_listing: giao 0 · unknown: giao 0
    ✔ GC3-AC-4 tin thêm không có nhãn inquiry/not_listing/unknown; chỉ S03 bán/thuê; đối chứng dương từng nhãn

- eval: E5
  run_id: m5-gc3-r2-20261205T033047Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.gc3_app
  verified_at: 2026-12-05T03:44:23Z
  output: |
    ✔ GC3-AC-5 lọc m² và sắp giá/m²: tin có m² bằng trước; tin dải ngoài lọc, đứng cuối khi sắp

- eval: E6
  run_id: m5-gc3-r2-20261205T033047Z
  baseline: n-a
  verifier: ui-check trên M5 — pipeline/scripts/gc3-ui-db.sh (DB lượt oneinvest_suite_gc3ui_e6, 2457 tin dải) + dev :3456 của cây sha 075d8f9d1 + playwright-cli
  verified_at: 2026-12-05T05:40:43Z
  screenshot: [evidence/E6-step1.png, evidence/E6-step2.png, evidence/E6-step3.png, evidence/E6-step4.png]
  observed: |
    step1 (/vn/hanoi/listings/sale?ward=vn-hanoi-gia-lam, 1280 sáng): 15 thẻ trong khung, 1 thẻ dải «Căn hộ · ≈ 54–64 m² · suy ra · 2 PN»,
    giá «57–67 tr/m² · suy ra», đứng cạnh 14 thẻ m² thật («Căn hộ · 39 m² · 1 PN») không đổi. step2 (trang tin bán dải): tiêu đề
    «≈ 54–64 m² · suy ra», Diện tích «≈ 54–64 m² · suy ra theo phân khu», «Khoảng giá/m² 57–67 tr/m² · suy ra». step3 (trang tin thuê dải):
    Diện tích «≈ 70–75 m² · suy ra theo phân khu», không có giá/m². step4 (375 tối): thẻ dải đủ chữ, không tràn.
  network_observed: n-a (driver)
  note: |
    Tên người đăng được che: trên thẻ danh sách bộ chụp tự che (24 chỗ mỗi ảnh); trên trang tin bộ chụp không khớp ô tên (che 0) nên
    phiên chấm che tay sau khi chụp bằng một hình chữ nhật «*** (che)» đúng ô tên (step2, step3). Nút «1 Insight» góc dưới là chỉ báo
    của bản dev, không phải giao diện thật. Nhật ký: evidence/s4-m5-r2/e6/.

- eval: E7
  run_id: m5-gc3-r1-e7-20261205T025437Z
  baseline: n-a
  verifier: hội đồng một tác tử ngữ cảnh mới, chỉ đọc năm tệp inputs của E7 (vòng 1)
  verified_at: 2026-12-05T02:54:37Z
  output: |
    PASS, giữ từ vòng 1: `git diff --stat 075d21d43 075d8f9d1 -- app/src CONTEXT.md` rỗng, năm tệp inputs không đổi.
    Thẻ in «≈ a–b m² · suy ra»; trang tin thêm mức; tin bán ở trang tin in «Khoảng giá/m² … · suy ra»; tin thuê không giá/m².
    Hai điểm nhẹ: tiêu đề và aria-label nối «suy ra» như một mục riêng; thẻ không có tiền tố «Khoảng giá/m²» (CONTEXT.md chỉ đòi ở
    trang tin). Ảnh E6 khớp cả hai điểm.

- eval: E8
  run_id: m5-gc3-r2-20261205T033047Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.gc3_app
  verified_at: 2026-12-05T03:44:23Z
  output: |
    ✔ GC3-AC-7 toPublicOffer tin dải: areaM2 null, areaBand; DEAL_GROUP tách tin dải; comps rỗng; tin có m² không đổi

- eval: E9
  run_id: m5-gc3-r2-20261205T033047Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.gc3_app
  verified_at: 2026-12-05T03:44:23Z
  output: |
    GC3-AC-8: S03 9870 · complete SQL 3486 · levelOf ≥ B1 3486 · tin dải 1546
    ✔ GC3-AC-8 tin dải là B0; câu complete của Dòng chảy dữ liệu khớp levelOf trên S03

- eval: E10
  run_id: m5-gc3-r2-20261205T033047Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.gc3_tu_vung
  verified_at: 2026-12-05T03:31:50Z
  output: |
    grep «Diện tích · suy ra» trong CONTEXT.md khớp; route-slugs: ℹ tests 11 · pass 11 · fail 0 (evidence/s4-m5-r2/E10.log)

- eval: E11
  run_id: m5-gc3-r2-20261205T033047Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-05T04:34:06Z
  output: |
    ℹ tests 37 · pass 37 · fail 0 — 2983 s, tải lúc bắt đầu 7.61/11.29 (evidence/s4-m5-r2/pipeline_that.log)

### Lệnh suite (hồi quy)

- cmd: config:executors.suite.agent
  run_id: m5-gc3-r2-20261205T033047Z
  exit_code: 0
  verified_at: 2026-12-05T04:54:20Z

- cmd: config:executors.suite.app
  run_id: m5-gc3-r2-20261205T033047Z
  exit_code: 0
  verified_at: 2026-12-05T04:55:42Z

- cmd: config:executors.suite.ui_lint_rules
  run_id: m5-gc3-r2-20261205T033047Z
  exit_code: 0
  verified_at: 2026-12-05T04:55:42Z

- cmd: config:executors.suite.portal_static
  run_id: m5-gc3-r2-20261205T033047Z
  exit_code: 0
  verified_at: 2026-12-05T04:55:43Z

- cmd: config:executors.suite.pipeline_a
  run_id: m5-gc3-r2-20261205T033047Z
  exit_code: 1
  verified_at: 2026-12-05T05:09:42Z

- cmd: config:executors.suite.pipeline_b
  run_id: m5-gc3-r2-20261205T033047Z
  exit_code: 0
  verified_at: 2026-12-05T05:15:57Z

- cmd: config:executors.suite.app_ui
  run_id: m5-gc3-r2-20261205T033047Z
  exit_code: 1
  verified_at: 2026-12-05T05:26:57Z

## Số đo soát mã (chỉ đọc, DB lượt của E6)

- Dòng view `offer_area_band`: 2457. Tin bị loại CHỈ vì nhãn lỗi model: 0. Nhãn «unknown» là dòng lỗi: 6/106. Tin dải có
  `area_m2 = 0`: 0.
- `EXPLAIN (ANALYZE, BUFFERS)` view: 86 140 ms, 37,97 triệu buffer hit; gần trọn thời gian ở vế NOT EXISTS trên `silver_labels`
  (6472 vòng × 10 lần dò chỉ mục). Tải M5 lúc đo nằm trong khoảng 7–14.
- AC-4 vòng 1: ba tin dải offer_id nhỏ nhất trên DB lượt này có last_seen 08/11–15/11, xa mép cửa sổ — mẫu của DB vòng 1 khác, nên
  nguyên nhân riêng của E4 vòng 1 vẫn chưa chứng; vòng 2 E4 xanh sau bản sửa.

## Ghi cho vòng sau

- HT10 (#683, cb98082aa) đã vào main và chạm `pipeline/sync-cloud.mjs`: khi nhánh gộp main, chạy lại E2, E2b, E11 (delta).
- Vòng 3 chỉ cần chạy lại pipeline_a, app_ui (và delta theo diff sửa); E1–E11 giữ nếu diff sửa không chạm `paths` của chúng.
