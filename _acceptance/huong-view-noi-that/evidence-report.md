---
schema_version: 2
feature_slug: huong-view-noi-that
verdict: PASS
failed_evals: []
reason: "mọi phép chấm đạt; E10 (judgment) người chấm Đạt ở Cổng Bằng chứng 2026-12-04"
verified_by: phiên chấm M5 (M5.MS5c), chạy tuần tự trên M5 theo lời GS 02/12 (không qua s4-args/Workflow); E8, E10 do tác tử chấm mở mới
enforcement_mode: strict
bypass_used: false
verified_commit: 3e8ef09c7941142d80028223304f4a9a733e64d6
human_signoff: Mạnh 2026-12-04
---

# Evidence Report: huong-view-noi-that

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | test | PASS |
| E6b | AC-6 | test | PASS |
| E7 | AC-7 | test | PASS |
| E7b | AC-7 | test | PASS |
| E8 | AC-8 | ui-check | PASS |
| E9 | AC-9 | test | PASS |
| E10 | AC-10 | judgment | PASS |
| E10b | AC-10 | script | PASS |
| E10c | AC-10 | test | PASS |

## Evidence

- eval: E1
  run_id: m5-huong-view-noi-that-E1-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.hvn_db
  verified_at: 2026-12-04T02:56:10Z
  output: |
    ℹ tests 9
    ℹ suites 0
    ℹ pass 9
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0
    ℹ todo 0
    ℹ duration_ms 364948.916375

- eval: E2
  run_id: m5-huong-view-noi-that-E2-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.hvn_thuan
  verified_at: 2026-12-04T03:02:26Z
  output: |
    ℹ tests 9
    ℹ suites 0
    ℹ pass 9
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0
    ℹ todo 0
    ℹ duration_ms 60.131583

- eval: E3
  run_id: m5-huong-view-noi-that-E3-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.hvn_thuan
  verified_at: 2026-12-04T03:02:26Z
  output: |
    ℹ tests 9
    ℹ suites 0
    ℹ pass 9
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0
    ℹ todo 0
    ℹ duration_ms 60.131583

- eval: E4
  run_id: m5-huong-view-noi-that-E4-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.hvn_db
  verified_at: 2026-12-04T02:56:10Z
  output: |
    ℹ tests 9
    ℹ suites 0
    ℹ pass 9
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0
    ℹ todo 0
    ℹ duration_ms 364948.916375

- eval: E5
  run_id: m5-huong-view-noi-that-E5-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.hvn_app
  verified_at: 2026-12-04T03:02:26Z
  output: |
    ℹ tests 9
    ℹ suites 0
    ℹ pass 9
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0
    ℹ todo 0
    ℹ duration_ms 6674.137208

- eval: E6
  run_id: m5-huong-view-noi-that-E6-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.hvn_app
  verified_at: 2026-12-04T03:02:26Z
  output: |
    ℹ tests 9
    ℹ suites 0
    ℹ pass 9
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0
    ℹ todo 0
    ℹ duration_ms 6674.137208

- eval: E6b
  run_id: m5-huong-view-noi-that-E6b-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.hvn_so_can
  verified_at: 2026-12-04T03:02:41Z
  output: |
    ℹ tests 5
    ℹ suites 0
    ℹ pass 5
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0
    ℹ todo 0
    ℹ duration_ms 84768.504834

- eval: E7
  run_id: m5-huong-view-noi-that-E7-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.hvn_app
  verified_at: 2026-12-04T03:02:26Z
  output: |
    ℹ tests 9
    ℹ suites 0
    ℹ pass 9
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0
    ℹ todo 0
    ℹ duration_ms 6674.137208

- eval: E7b
  run_id: m5-huong-view-noi-that-E7b-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.hvn_sync
  verified_at: 2026-12-04T03:04:13Z
  output: |
    ℹ tests 32
    ℹ suites 0
    ℹ pass 32
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0
    ℹ todo 0
    ℹ duration_ms 71.159833

- eval: E8
  run_id: m5-huong-view-noi-that-E8-r4
  exit_code: 0
  baseline: n-a
  verifier: config:dev_server.start   # cham-ui mở mới, ego lite qua e8.localhost (đường hầm tới dev server chỉ nghe ở địa chỉ cầu M5), DB oneinvest_suite_hvndo do E9 của vòng này dựng, sha a333bd31d
  verified_at: 2026-12-04T03:18:45Z
  network_observed: unscoped-partial
  screenshot: evidence/E8-step1.png
  observed: |
    exit_code 0 đọc từ bản ghi lệnh của tác tử chấm: mọi lệnh trả về không lỗi. Bảy ảnh: E8-step1..6.png và E8-step5b.png.
    Cả bảy khung PASS, chấm 03:15:22Z–03:18:45Z 04/12 (giờ từ date -u của tác tử). Sha, tên DB và bốn cột do phiên giao kiểm trên M5, tác tử không tự kiểm được. Phiên giao đã mở lại từng ảnh: ảnh tin, tiêu đề, chữ bài, tên, SĐT, email che đủ.
    Bước 1 (1280 px sáng, Căn hộ): 1.996 căn; phủ Hướng 464, View 407, Nội thất 1.360, Pháp lý 1.151, số nằm dưới từng ô.
    Bước 2 Đủ nội thất: URL có furnished=furnished; 1.996 → 1.065; «Đang ẩn 636 tin chưa có nội thất».
    Bước 3 thêm View Hồ: URL có view=lake; còn 10 căn, mở cả 10 sheet đều có Hồ và đủ bốn dòng; chỗ trống hiện «chưa có».
    Số cạnh lựa chọn = số căn lọc ra: Tất cả 1.065 = 1.065 và 10 = 10; Đủ để gọi 125 = 125 và 1 = 1.
    Bước 4 tối: đọc được, vẫn 10 căn. Bước 5 (390 px): scrollWidth/clientWidth 390/390, ba dòng ô chọn, không chữ nào cắt.
    Bước 5b: tên vị trí 37 ký tự, ô cắt bằng «…», mở ô thấy «Đang chọn:» kèm đủ tên, vẫn ba dòng. Bước 6: URL hết bốn tham số, về 8.164 căn.
    Lệch E9 và E8: E9 đếm 1.997 căn hộ (view 408, pháp lý 1.152), màn đếm 1.996 (407, 1.151). Truy vấn chỉ đọc trên oneinvest_suite_hvndo: đúng một căn hộ bán có hạng giá hết hạn 45 ngày lúc 03:15:05Z, có view và pháp lý, không có hướng và nội thất — khớp phần lệch.
    Console: không ghi được lỗi nào (không thấy lỗi trước khi bộ ghi gắn). Mạng: 279 yêu cầu, 55 lỗi đều là ảnh /api/zalo-media (45 lỗi 404, 10 lỗi 502): M5 không có kho ảnh; riêng 502 chưa chứng.

- eval: E9
  run_id: m5-huong-view-noi-that-E9-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.hvn_do
  verified_at: 2026-12-04T03:04:14Z
  output: |
    HVN-AC-9 tin bán S03: hướng 4,0% — giới hạn đã biết, không xét ngưỡng
    HVN-AC-9 tin bán S03: pháp lý 13,1% — giới hạn đã biết, không xét ngưỡng
    HVN-AC-9 căn hộ bán S06: nội thất 75,6% ≥ 50
    HVN-AC-9 căn hộ bán S06: pháp lý 66,7% ≥ 40
    HVN-AC-9 căn hộ bán S06: hướng 29,3% ≥ 20
    HVN-AC-9 căn hộ bán S06: view 25,7% ≥ 20
    HVN-AC-9 căn hộ bán S06: nội thất 75,6% ≥ 20
    HVN-AC-9 căn hộ bán S06: pháp lý 66,7% ≥ 20
    HVN-AC-9 tin bán S03: view 34,9% ≥ 20
    HVN-AC-9 tin bán S03: nội thất 26,0% ≥ 20
    DB chung không đổi
    ℹ tests 1
    ℹ suites 0
    ℹ pass 1
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0
    ℹ todo 0
    ℹ duration_ms 2579.819375

- eval: E10
  run_id: m5-huong-view-noi-that-E10-r4
  verdict: PASS
  baseline: n-a
  judged_by: cham-doc mở mới, chỉ đọc ba tệp đầu vào ở a333bd31d
  verified_at: 2026-12-04T01:51:02Z
  human_override: Mạnh 2026-12-04 — Đạt
  output: |
    Sáu điều kiện ADR-0011 đủ; năm mã khớp mục 4 của design §3; «Pháp lý» ở CONTEXT.md đủ năm phần.
    Ghi chú không đổi verdict: mappings dòng 834 còn ghi mã S06 «chưa có nhãn» trong khi dòng 231 đã có nhãn 6 → so_rieng; design dòng 53 còn ghi «Migration 156».
    Băm đầu vào sha256: 50ef086ebe9d209c4aabbf9dc5bfe5b9b4dd7231c0ab1092e90439bfd671a9d9 pipeline/mappings.yaml; 40c33caf569a3c5af3c6d3882664fdc8904e2938faa0a9a64c11661acbcd0755 CONTEXT.md; be14504cd0db69ec98843f7131691dc20d512b87c943137c21611fa7911464df docs/superpowers/specs/2026-12-02-huong-view-noi-that-design.md

- eval: E10b
  run_id: m5-huong-view-noi-that-E10b-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.vocab_check
  verified_at: 2026-12-04T03:14:00Z
  output: |
    vocab --check: 5/5 đích khớp sổ

- eval: E10c
  run_id: m5-huong-view-noi-that-E10c-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.hvn_db
  verified_at: 2026-12-04T02:56:10Z
  output: |
    ℹ tests 9
    ℹ suites 0
    ℹ pass 9
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0
    ℹ todo 0
    ℹ duration_ms 364948.916375

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: m5-huong-view-noi-that-SUITE-agent-r4
  exit_code: 0
  verified_at: 2026-12-04T01:50:12Z
  so_ca: 432 ca, qua 431, đỏ 0, bỏ qua 1 · 5.2′ · tải lúc bắt đầu 7.35
  chon: chạy agent — đổi agent/src/vocab.generated.ts (+21 tệp trong vùng)

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: m5-huong-view-noi-that-SUITE-app-r4
  exit_code: 0
  verified_at: 2026-12-04T01:58:26Z
  so_ca: không in số ca node:test (xem log) · 0.2′ · tải lúc bắt đầu 5.94
  chon: chạy app — đổi CONTEXT.md (+32 tệp trong vùng)

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: m5-huong-view-noi-that-SUITE-app_ui-r4
  exit_code: 0
  verified_at: 2026-12-04T01:58:38Z
  so_ca: 1426 ca, qua 1409, đỏ 0, bỏ qua 17 · 9.1′ · tải lúc bắt đầu 6.33
  chon: chạy app_ui — đổi CONTEXT.md (+32 tệp trong vùng)

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: m5-huong-view-noi-that-SUITE-pipeline_a-r4
  exit_code: 0
  verified_at: 2026-12-04T02:08:46Z
  so_ca: 495 ca, qua 474, đỏ 0, bỏ qua 21 · 4.6′ · tải lúc bắt đầu 6.13
  chon: chạy pipeline_a — đổi CONTEXT.md (+33 tệp trong vùng)

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: m5-huong-view-noi-that-SUITE-pipeline_b-r4
  exit_code: 0
  verified_at: 2026-12-04T02:13:24Z
  so_ca: 965 ca, qua 963, đỏ 0, bỏ qua 2 · 2.1′ · tải lúc bắt đầu 4.05
  chon: chạy pipeline_b — đổi CONTEXT.md (+33 tệp trong vùng)

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: m5-huong-view-noi-that-SUITE-pipeline_that-r4
  exit_code: 0
  verified_at: 2026-12-04T02:15:33Z
  so_ca: 37 ca, qua 37, đỏ 0, bỏ qua 0 · 40.6′ · tải lúc bắt đầu 3.57
  chon: chạy pipeline_that — đổi db/migrations/161_huong_view_noi_that.sql (+11 tệp trong vùng)

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: m5-huong-view-noi-that-SUITE-ui_lint_rules-r4
  exit_code: 0
  verified_at: 2026-12-04T02:56:09Z
  so_ca: 165 ca, qua 165, đỏ 0, bỏ qua 0 · 0.0′ · tải lúc bắt đầu 3.52
  chon: chạy ui_lint_rules — đổi CONTEXT.md (+13 tệp trong vùng)

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: m5-huong-view-noi-that-SUITE-portal_static-r4
  exit_code: 0
  verified_at: 2026-12-04T02:56:09Z
  so_ca: không in số ca node:test (xem log) · 0.0′ · tải lúc bắt đầu 3.52
  chon: chạy portal_static — đổi app/src/components/ops/deal-body.tsx (+12 tệp trong vùng)

## Known limits

- Hướng và pháp lý của tin bán S03 (4,0% và 13,1%) dưới 20%: Mạnh chọn lối (a) 02/12; đọc bằng model là hàng riêng.
- Pháp lý căn hộ bán S06: 45,3% khi chỉ đọc chữ, 66,7% khi cộng mã 6. Mã 6 đọc tay 30 tin: 27 xác nhận, 1 ngờ, 0 ngược, 2 không nhắc. Cỡ
  mẫu đọc nhãn là 3 tin mỗi mã. Mã 2 và 5 trả `chua-nhan` (khớp chữ 26% và 62,8%); mã 4 trả `ma-la` (7.936 tin thô); mã 1 chưa nhãn
  (48.644 tin thô). Nhà và đất chưa nhãn: ngoài phạm vi.
- Lỗi đọc chữ nhỏ khi bài có nhiều căn: 26 trên 5.158 tin (0,5%), đo 03/12, vòng này không đo lại.
- Tên vị trí dài hơn ô: 1.807 trên 3.018 tổ hợp (tính); trong các tổ hợp có căn là 1.153 trên 2.215 (52%), tức 63.428 trên 90.356 căn
  (70%). Ô cắt bằng «…», mở ô thấy đủ tên.
- Ở ô Vị trí, khi phạm vi đủ giá trị, màn vẫn hiện dòng «Đang ẩn 0 tin chưa có …» (thấy ở 5b).
- 404 ảnh do M5 không có kho ảnh; 10 lỗi 502 của ảnh chưa chứng nguyên nhân. «area:…» ở ô Vị trí khi 0 căn (Cầu Giấy + Đất): hàng riêng.
- Lượt chấm chạy tuần tự trên M5 bằng script node (lời GS 02/12: không gọi s4-args hay Workflow). Hội đồng (E10) và soát màn (E8) là
  tác tử mở mới, dựng tay; vòng soi lỗi của Workflow `acceptance-verify.js` không chạy. Baseline không đo: mọi eval ghi n-a.
- Chưa chứng trên M5: ba ca AC-2 của `nhan-bai-s03` (thiếu tập audit ở research-local); các ca PX1 của `pipeline_a` bỏ qua vì DB của
  lượt không có 34 thị trường thật.
- Vòng này dùng dữ liệu bản chép chưa có 159: test tự áp 159 trước 161. Sổ `pipeline/mappings.yaml` dòng 834 và design dòng 53 còn chữ
  cũ, chưa sửa vì không được đổi tệp giữa lượt.

## Ngoài hợp đồng

## Analyst

Baseline khong do: các eval của hồ sơ này đều mới; chạy chúng trên mã cũ không chứng được gì, nên ghi n-a.
Kết quả lấy từ mã từng lệnh trong `ket-qua.json`, đã đối chiếu `__EXIT` và số fail trong log của cả 15 lệnh (script thoát 0 kể cả khi có
lệnh đỏ). «DB chung không đổi»: băm `field_assertions` và `sale_offer_records` trước/sau bằng nhau.
Vòng 3: bốn ca CG19 trong `app_ui` đỏ vì DB mẫu M5 thiếu bảng, tách riêng khỏi lỗi của hàng này. Vòng này: `app_ui` 1.426 ca, 1.409 qua, 0 đỏ, 17 bỏ qua.
Log đỏ của vòng 3 giữ trên M5. Lượt 17:20:55Z–17:21:31Z 02/12 không tính vòng.

## Variance

none — mỗi lệnh chạy một lần trong vòng.

## Iterations

Round 1 (M5, `2ff248c961e98754388a7869f3699856992d68d1`): dừng sau năm suite; app_ui, pipeline_a, pipeline_b đỏ; eval chưa chạy. REJECT.

Round 2 (M5, `2610ac09d05c55a71ca9ff5b972e05a2533c22a7`): app_ui, pipeline_a, hvn_db, hvn_app thoát khác 0, hvn_do thoát khác 0. REJECT.

Lượt bị dừng (`6a56b4383`, 17:20:55Z–17:21:31Z 02/12): chưa lệnh chấm nào chạy; GS phán không tính là một lượt chấm.

Round 3 (M5, `8c138374aca0a2a5cd34408cb783c748d8da093e`): E8 FAIL; app_ui đỏ bốn ca thiếu bảng. REJECT, failed_evals [E8].

Round 4 (M5, `a333bd31d3e55b4f89e5096d2cbde8dde7bcaa15`, 161 thay 156, có main 98ffa91bb): 15/15 lệnh máy thoát 0, E8 và E10 PASS.
Tiêu chí do Mạnh duyệt lại 03/12 và 04/12 (đổi số migration); vòng được GS gật sẵn sau khi PL37 trên bản chép có 161 và lượt thử màn đều đạt.

### Re-pin lần 1 — 2026-12-05, do lấy main có HT10 (cb98082aa), gỡ xung đột sync-cloud.test.mjs; lượt trước vượt trần 80′
run_id: repin-20261205T054243Z-98488
sha: 3e8ef09c7941142d80028223304f4a9a733e64d6 · suites: 8 lệnh exit 0 · evals: 12/12 eval máy đạt kỳ vọng · ngoài làn máy: E8, E10 (E10 không khai paths) · diff chạm vật đo ngoài làn máy: E8 — chưa chứng lại, đi vòng S4 delta · AC không có chốt máy: AC-8
