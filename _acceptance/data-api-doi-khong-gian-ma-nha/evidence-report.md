---
schema_version: 2
feature_slug: data-api-doi-khong-gian-ma-nha
verdict: REJECT
failed_evals: [E7]
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 4cd100cf88ef1d03044581856e28417a07118a24
human_signoff:
---

# Evidence Report: data-api-doi-khong-gian-ma-nha

Round 2. Kết luận REJECT vì E7 không chạy ra kết quả: lệnh chép bản chép M5 từ chối chạy ngay ở bước kiểm đích (DATABASE_URL trỏ DB máy thu). Lịch sử các round nằm ở mục Iterations.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS (carry-forward từ round 1) |
| E2 | AC-2 | test | PASS (carry-forward từ round 1) |
| E3 | AC-3 | test | PASS (carry-forward từ round 1) |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | script | FAIL |
| E8 | AC-8 | judgment | đề xuất PASS của hội đồng, chờ người điền human_override ở Cổng 2 |
| E9 | AC-1 | test | PASS |

## Evidence

- eval: E1
  run_id: minted-data-api-doi-khong-gian-ma-nha-E1-r1
  exit_code: 0
  carried_from_round: 1
  verifier: config:executors.test.pb37_duc
  verified_at: 2026-12-14T05:52:41Z
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval

- eval: E2
  run_id: minted-data-api-doi-khong-gian-ma-nha-E2-r1
  exit_code: 0
  carried_from_round: 1
  verifier: config:executors.test.pb37_db
  verified_at: 2026-12-14T05:52:41Z
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval

- eval: E3
  run_id: minted-data-api-doi-khong-gian-ma-nha-E3-r1
  exit_code: 0
  carried_from_round: 1
  verifier: config:executors.test.pb37_db
  verified_at: 2026-12-14T05:52:41Z
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval

- eval: E4
  run_id: minted-data-api-doi-khong-gian-ma-nha-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb37_api
  verified_at: 2026-12-14T07:06:01Z
  output: |
    lệnh: bash db/db-thu.sh oneinvest_suite_pb37api --chay-trong sh -c 'cd data-api && node --import tsx --test ... test/properties.test.ts test/khong-gian-upi.test.ts'
    ℹ duration_ms 1765.627417

- eval: E5
  run_id: minted-data-api-doi-khong-gian-ma-nha-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb36_ten
  verified_at: 2026-12-14T07:06:01Z
  output: |
    lệnh: cd data-api && node --import tsx --test ... test/ten-vnre.test.ts
    ℹ duration_ms 153.413333

- eval: E6
  run_id: minted-data-api-doi-khong-gian-ma-nha-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb37_rao
  verified_at: 2026-12-14T07:06:01Z
  output: |
    lệnh: node --test --test-concurrency=1 pipeline/tests/khong-gian-upi-rao.test.mjs
    ℹ duration_ms 2951.896708

- eval: E7
  run_id: r2-l4-1-20261214070601
  exit_code: 2
  baseline: n-a
  verifier: config:executors.test.pb37_thu
  verified_at: 2026-12-14T07:06:01Z
  output: |
    lệnh: node pipeline/scripts/doi-khong-gian-upi-thu.mjs --ban-chep-m5
    PB37 chạy thử: DATABASE_URL trỏ DB máy thu
    Script thoát ở bước từ chối đích; chưa in bảng trước/sau/sau-lùi, chưa ghi probes/chay-thu.json từ lượt này.

- eval: E9
  run_id: minted-data-api-doi-khong-gian-ma-nha-E9-r2
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-14T07:06:01Z
  output: |
    lệnh: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
    ℹ duration_ms 5378155.463042

- eval: E8
  judged_by: hội đồng ba judge (fresh context), đề xuất panel
  verdict: PASS (đề xuất, chưa có chữ người)
  rationale: Ba judge cùng thấy hồ sơ ap-may-thu.md có đủ năm thứ (lệnh áp, số chạy thử, sao lưu trước, cách lùi, lệnh kiểm sau). Bảng số khớp probes/chay-thu.json (bản cũ, trước round này).
  votes:
    - domain-correctness: PASS — hồ sơ có đủ năm thứ; khung áp 22:15–23:55 ngoài chạy đêm; lui.sql đảo đúng ba UPDATE của 172 và dựng lại hai CHECK cũ. Hai điểm nhỏ: nhãn «số ô» = 4 thực ra đếm bốn cột; không đối chiếu được chữ hai CHECK cũ với 082/088 vì hai tệp ngoài danh sách input.
    - operational-feasibility: PASS — lệnh áp, sao lưu kèm SHA256SUMS, lui.sql, lệnh kiểm sau (đếm tiền tố cũ bằng 0, CLOUD_DEM hai bảng cloud); ghi rõ bước ghi cloud cần lời riêng của Mạnh.
    - spec-alignment: PASS — đủ năm thứ; chỉ kiểm được chữ hai CHECK cũ khớp khuôn hai CHECK mới trong 172, không có 088 và 082 trong input.
  required_evidence:
    - Lưu ý: bảng số của hồ sơ khớp tệp chạy thử cũ; sau khi E7 chạy lại thành công, bảng số phải được viết lại từ probes/chay-thu.json mới và panel nên chấm lại.
  human_override:  # chi nguoi ghi

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-data-api-doi-khong-gian-ma-nha-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-12-14T07:06:01Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-data-api-doi-khong-gian-ma-nha-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-14T07:06:01Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-data-api-doi-khong-gian-ma-nha-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2026-12-14T07:06:01Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-data-api-doi-khong-gian-ma-nha-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-12-14T07:06:01Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-data-api-doi-khong-gian-ma-nha-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-12-14T07:06:01Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-data-api-doi-khong-gian-ma-nha-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-14T07:06:01Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-data-api-doi-khong-gian-ma-nha-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-14T07:06:01Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-data-api-doi-khong-gian-ma-nha-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r2
  exit_code: 0
  verified_at: 2026-12-14T07:06:01Z

### Lệnh fail không gắn eval

Không có. Lệnh fail duy nhất, `node pipeline/scripts/doi-khong-gian-upi-thu.mjs --ban-chep-m5`, đã gắn E7.

## Known limits

- **sync-public.sh dựng ảnh chụp data-api từ `HEAD:data-api` thay vì `main`** (ngoài hợp đồng, mang từ round 1): mã của PB36, không phải
  của vòng này. Giám sát chuyển finding sang PB36 (tin liên phiên 14/12 khoảng 07:05Z); vòng PB37 ghi ở đây, không sửa `tools/sync-public.sh`.

## Ngoài hợp đồng

## Analyst

none — mọi eval feature đều red trên baseline hoặc không đo được (xem dưới); không có eval nào xanh cả hai phía.

Baseline khong do
- bash db/db-thu.sh oneinvest_suite_pb37api --chay-trong sh -c 'cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/properties.test.ts test/khong-gian-upi.test.ts': bo qua baseline: tep data-api/test/khong-gian-upi.test.ts co o cay dang kiem nhung chua co o merge-base ca870d716cf60bbbbdfc4554fc06033f65648e27 — eval moi, chay tren code cu khong phan biet gi
- cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/ten-vnre.test.ts: bo qua baseline: tep data-api/test/ten-vnre.test.ts co o cay dang kiem nhung chua co o merge-base ca870d716cf60bbbbdfc4554fc06033f65648e27 — eval moi, chay tren code cu khong phan biet gi
- node --test --test-concurrency=1 pipeline/tests/khong-gian-upi-rao.test.mjs: bo qua baseline: tep pipeline/tests/khong-gian-upi-rao.test.mjs co o cay dang kiem nhung chua co o merge-base ca870d716cf60bbbbdfc4554fc06033f65648e27 — eval moi, chay tren code cu khong phan biet gi
- node pipeline/scripts/doi-khong-gian-upi-thu.mjs --ban-chep-m5: bo qua baseline: tep pipeline/scripts/doi-khong-gian-upi-thu.mjs co o cay dang kiem nhung chua co o merge-base ca870d716cf60bbbbdfc4554fc06033f65648e27 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — mọi eval nhiều lần chạy đều đồng đều (mọi eval round này chạy một lần, tất định).

## Iterations

### Ghi chú của vòng chính cho Cổng Bằng chứng (không đổi verdict)

**E7 FAIL chỉ vì kit không nhận bằng chứng máy khác.** Lệnh E7 (`--ban-chep-m5`) theo thiết kế chỉ chạy trên M5: trên Mac mini nó thoát 2
ngay ở rào vai máy, trước khi chạm DB nào («PB37 chạy thử: DATABASE_URL trỏ DB máy thu»). Tác tử chấm chạy trên Mac mini nên chỉ thấy mã 2;
kit không có đường nhận kết quả của một lượt chạy trên máy khác. Hai lượt thật trên M5 đều đạt kỳ vọng `0 · 1 · 0`:
- r1 tại 5037223a, r2 tại 90f41875: `_acceptance/data-api-doi-khong-gian-ma-nha/probes/e7-m5/` (README.md có bảng r1/r2, nhật ký `chay.log`,
  `1-*.log`, `2-*.log`, `3-*.log` và thư mục `r2/`); số chạy thử nằm ở `probes/chay-thu.json` và bảng giữa hai mốc `PB37-SO-CHAY-THU` của
  `ap-may-thu.md`.
- Từ 90f41875 tới cây round 2 (4cd100cf), `git diff --name-only 90f41875eb64c960219f8e0357074883e41db729 4cd100cf88ef1d03044581856e28417a07118a24 -- db/migrations pipeline/scripts/doi-khong-gian-upi-thu.mjs _acceptance/data-api-doi-khong-gian-ma-nha/lui`
  in rỗng: nhật ký M5 là bằng chứng của đúng cây round 2 đo.
- Lời «trả về cho khâu thực thi: cho E7 một đích DB tạm» ở trên là đọc sai của tác tử chấm: đích của E7 đã là DB tạm `oneinvest_suite_pb37thu_*`
  trên M5; rào từ chối là đúng ý trên Mac mini. Theo phán của giám sát, vòng không mở round 3 chỉ vì E7: Mạnh phán E7 ở cổng này.
- Lỗi kit gửi về kit: «không có đường nhận kết quả máy khác» — eval `script` buộc chạy ở một máy khác máy chấm không có cách khai máy chạy
  hay nộp nhật ký kèm sha cây; mỗi round sẽ ra FAIL y vậy.

**E9 thêm sau Cổng Phạm vi**: dòng sổ `d-20261214T070317Z-23` (revisit) chờ Mạnh duyệt ở cổng này. E9 không đổi lệnh hay kỳ vọng của E1–E8;
nó chỉ khai `long_running 90` cho suite pipeline_that, round 2 chạy xanh.

Round 1: bị BLOCKED hạ tầng vì suite pipeline_that chạy quá trần mặc định của tác tử chấm; round 2 thêm E9 với long_running 90 và sửa ca E4 chạy route thật trong tiến trình con.
Round 2: E7 không chạy ra kết quả — script từ chối đích («PB37 chạy thử: DATABASE_URL trỏ DB máy thu»), E7 không đạt. E1, E2, E3 mang từ round 1; E4, E5, E6, E9 xanh. Trả về cho khâu thực thi: cho lượt E7 một đích DB tạm trên M5 (không phải DB máy thu hay cổng 5433 của Mac mini), chạy lại và viết lại bảng số của ap-may-thu.md từ probes/chay-thu.json mới.

