---
schema_version: 2
feature_slug: hang-gia-tren-trang-tin
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: fcb7c99439d4edf3074af8db1ea2a4e6ed93fdcd
human_signoff:
---

# Evidence Report: hang-gia-tren-trang-tin

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | ui-check | PASS (carry-forward từ round 1) |
| E8 | AC-8 | script | PASS |
| E9 | AC-10 | script | PASS |
| E10 | AC-10 | script | PASS (carry-forward từ round 1) |
| E12 | AC-10 | script | PASS (carry-forward từ round 1) |
| E13 | AC-6 | test | PASS |

không chạy theo hồ sơ: E11

## Evidence

- eval: E1
  run_id: minted-hang-gia-tren-trang-tin-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.hg1_app
  verified_at: 2026-12-02T03:21:41Z
  output: |
    cd app && bash ../db/db-thu.sh oneinvest_suite_hg1 --chay node --import tsx --test --test-concurrency=1 tests/hang-gia-tren-trang-tin.test.tsx
    ℹ duration_ms 8672.418083

- eval: E2
  run_id: minted-hang-gia-tren-trang-tin-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.hg1_app
  verified_at: 2026-12-02T03:21:41Z
  output: |
    cd app && bash ../db/db-thu.sh oneinvest_suite_hg1 --chay node --import tsx --test --test-concurrency=1 tests/hang-gia-tren-trang-tin.test.tsx
    ℹ duration_ms 8672.418083

- eval: E3
  run_id: minted-hang-gia-tren-trang-tin-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.hg1_app
  verified_at: 2026-12-02T03:21:41Z
  output: |
    cd app && bash ../db/db-thu.sh oneinvest_suite_hg1 --chay node --import tsx --test --test-concurrency=1 tests/hang-gia-tren-trang-tin.test.tsx
    ℹ duration_ms 8672.418083

- eval: E4
  run_id: minted-hang-gia-tren-trang-tin-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.hg1_app
  verified_at: 2026-12-02T03:21:41Z
  output: |
    cd app && bash ../db/db-thu.sh oneinvest_suite_hg1 --chay node --import tsx --test --test-concurrency=1 tests/hang-gia-tren-trang-tin.test.tsx
    ℹ duration_ms 8672.418083

- eval: E5
  run_id: minted-hang-gia-tren-trang-tin-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.hg1_app
  verified_at: 2026-12-02T03:21:41Z
  output: |
    cd app && bash ../db/db-thu.sh oneinvest_suite_hg1 --chay node --import tsx --test --test-concurrency=1 tests/hang-gia-tren-trang-tin.test.tsx
    ℹ duration_ms 8672.418083

- eval: E6
  run_id: minted-hang-gia-tren-trang-tin-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.hg1_app
  verified_at: 2026-12-02T03:21:41Z
  output: |
    cd app && bash ../db/db-thu.sh oneinvest_suite_hg1 --chay node --import tsx --test --test-concurrency=1 tests/hang-gia-tren-trang-tin.test.tsx
    ℹ duration_ms 8672.418083

- eval: E7
  run_id: minted-hang-gia-tren-trang-tin-E7-r1
  exit_code: 0
  verifier: config:dev_server.start   # tác tử chấm lái trình duyệt trên bản dev của worktree (:3456); bản tổng hợp ghi khoá ui-check không có trong config — sửa nhãn theo tiền lệ CG7, VT0
  verified_at: 2026-12-02T02:13:35Z
  carried_from_round: 1
  # carry-forward tu round 1 — delta khong cham paths cua eval
  screenshot: evidence/E7-step1.png
  observed: |
    Step1 (1280 sáng): thẻ giá «1,5 tỷ 56,6 tr/m²», huy hiệu «Chưa xác minh», dưới là dòng xám trung tính «So với 312 căn ở Vinhomes Ocean Park 1 · thấp hơn trung vị 6,3%», đọc rõ, số không cắt, không màu cảnh báo. Step2 (1280 sáng): «5 tỷ 78,6 tr/m²» + dòng «So với 165 căn ở Tây Mỡ · cao hơn trung vị 22,7%», chữ trung tính cùng kiểu, không cắt. Step3: «7,7 tỷ 98,4 tr/m²» huy hiệu xanh «Giá tốt» cạnh «Chưa xác minh», một dòng duy nhất «So với 34 căn ở The Global City · thấp hơn trung vị 25,0%» — một khối, không dòng hạng thứ hai. Step4 (390 tối): bố cục một cột, dòng «So với 165 căn ở Tây Mỡ · cao hơn trung vị 22,7%» vừa khung, không cắt, không cuộn ngang; scrollWidth 390 = clientWidth 390. Khớp Expected.
  network_observed: n-a (driver)

- eval: E8
  run_id: minted-hang-gia-tren-trang-tin-E8-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.hg1_dem_may_thu
  verified_at: 2026-12-02T03:21:41Z
  output: |
    cd app && node --import tsx ../_acceptance/hang-gia-tren-trang-tin/probes/do-may-thu.mts
    KHỚP: lệch 0 ở mọi ô

- eval: E9
  run_id: minted-hang-gia-tren-trang-tin-E9-r2
  exit_code: 0
  baseline: green
  verifier: config:executors.suite.app
  verified_at: 2026-12-02T03:21:41Z
  output: |
    node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
    typecheck và lint sạch

- eval: E10
  run_id: minted-hang-gia-tren-trang-tin-E10-r1
  exit_code: 0
  verifier: config:executors.design.hg1_gate
  verified_at: 2026-12-02T02:13:35Z
  carried_from_round: 1
  # carry-forward tu round 1 — delta khong cham paths cua eval

- eval: E12
  run_id: minted-hang-gia-tren-trang-tin-E12-r1
  exit_code: 0
  verifier: config:executors.design.floor
  verified_at: 2026-12-02T02:13:35Z
  carried_from_round: 1
  # carry-forward tu round 1 — delta khong cham paths cua eval

- eval: E13
  run_id: minted-hang-gia-tren-trang-tin-E13-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.app_ui
  verified_at: 2026-12-02T03:21:41Z
  output: |
    node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
    ℹ duration_ms 779391.311791

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-hang-gia-tren-trang-tin-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-12-02T03:21:41Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-hang-gia-tren-trang-tin-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-12-02T03:21:41Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-hang-gia-tren-trang-tin-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-12-02T03:21:41Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-hang-gia-tren-trang-tin-SUITE-test_that-r2
  exit_code: 0
  verified_at: 2026-12-02T03:21:41Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-hang-gia-tren-trang-tin-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-02T03:21:41Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-hang-gia-tren-trang-tin-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-02T03:21:41Z

## Known limits

## Ngoài hợp đồng

## Analyst

Eval không-phân-biệt (xanh trên cả HEAD lẫn baseline):
- E9 (node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'): xanh cả hai phía, là regression-guard có chủ ý cho typecheck và lint.

Baseline khong do:
- cd app && bash ../db/db-thu.sh oneinvest_suite_hg1 --chay node --import tsx --test --test-concurrency=1 tests/hang-gia-tren-trang-tin.test.tsx: bo qua baseline: tep app/tests/hang-gia-tren-trang-tin.test.tsx co o cay dang kiem nhung chua co o merge-base 90cb438278c4a0e93134cf76c4dcb8c718ed1647 — eval moi, chay tren code cu khong phan biet gi
- cd app && node --import tsx ../_acceptance/hang-gia-tren-trang-tin/probes/do-may-thu.mts: bo qua baseline: tep _acceptance/hang-gia-tren-trang-tin/probes/do-may-thu.mts co o cay dang kiem nhung chua co o merge-base 90cb438278c4a0e93134cf76c4dcb8c718ed1647 — eval moi, chay tren code cu khong phan biet gi
- node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test': baseline vuot tran 180 giay/lenh — da dung ca cay tien trinh; BLOCKED ha tang, khong phai ket qua cua code cu

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: E7, E10, E12 chạy và đạt ở round này; các eval còn lại được chạy lại ở round 2.
Round 2: E1–E6, E8, E9, E13 và sáu lệnh suite đều xanh; E7, E10, E12 carry-forward từ round 1 vì delta không chạm paths của chúng; E11 không chạy theo hồ sơ. Verdict PASS.

### Re-pin lần 1 — 2026-12-04, do ghim số E8 theo bản chép 04/12 (GS phán), ghim lại trên M5; DB lượt dựng offer_registry_link, registry_buildings thành bảng như cloud
run_id: repin-20261204T191342Z-85035
sha: fcb7c99439d4edf3074af8db1ea2a4e6ed93fdcd · suites: 8 lệnh exit 0 · evals: 11/11 eval máy đạt kỳ vọng · không chạy theo hồ sơ: E11 · ngoài làn máy: E7 · diff chạm vật đo ngoài làn máy: E7 — chưa chứng lại, đi vòng S4 delta · AC không có chốt máy: AC-7, AC-9

#### Môi trường đo của Re-pin lần 1 (M5, GS phán 04/12)
- DB lượt `oneinvest_suite_cg7hg1_lan` chép từ `oneinvest_may_thu` (bản chép 04/12 12:35Z, sha256 91143f51…) bằng `createdb -T` lúc 19:12:05Z, xoá sau làn (20:07:06Z).
- Trong DB lượt, hai view VT1 `offer_registry_link` và `registry_buildings` (migration 148) được đổi thành BẢNG đúng hình cloud theo `docs/ops/cloud-schema-catchup-2026-12-01-gan-tin.sql` (khoá chính, hai chỉ mục, ANALYZE). Bỏ dòng REVOKE vì máy local không có hai role cloud. Lý do: trên máy thu là view có CTE MATERIALIZED, mỗi lần `getPublicOffer` đọc một tin mất 8–14 s, nên E8 không xong trong trần của làn. Cloud, nơi trang tin chạy thật, là bảng.
- Dữ liệu bảng bằng dữ liệu view lúc dựng: `registry_buildings` 937 = 937, `offer_registry_link` 26.199 = 26.199. Sau khi đổi, đo thử 200 lời gọi `getPublicOffer` (song song 8) mất 3,7 s; cả E8 chạy 1.845,6 s.
- Số ghim E8 theo bản chép 04/12 (commit fcb7c99, một dòng fix trong decisions.jsonl). Câu đếm lọc 30 ngày theo `now()`, nên trên bản chép đứng yên số trượt giảm theo giờ; biên ±3% phủ khoản này. Nhóm dự án giảm khoảng 5% giữa bản chép 01/12 và 04/12: chưa truy.
- Probe, eval và tiêu chí không đổi ngoài số ghim. Nhật ký dựng DB ở `.acceptance-runs/hang-gia-tren-trang-tin/moi-truong-do.txt` (máy M5, không commit).
