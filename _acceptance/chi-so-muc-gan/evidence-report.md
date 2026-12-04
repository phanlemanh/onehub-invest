---
schema_version: 2
feature_slug: chi-so-muc-gan
verdict: REJECT
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 38551d2e90b3bf850dc12e48bfb902d43a483de6
human_signoff:
---

# Evidence Report: chi-so-muc-gan

Round 3. REJECT: mọi eval máy và eval ui đều xanh, nhưng một lệnh suite hồi quy không gắn eval nào (`app_ui`, `cd app && npm test`) thoát khác 0. Nguyên nhân quan sát được trong đuôi log: worktree chấm thiếu gói `pg` cho `data-api` (lỗi nạp module, không tìm thấy gói), nên các ca CG9-AC-7 và hang-gia-doc không nạp được. Đây là lỗi môi trường chấm hoặc hồi quy ngoài hợp đồng; người quyết ở Cổng 2 sau khi dựng lại node_modules của `data-api` trong worktree và chạy lại.

Lệnh fail không gắn eval: `node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'` (eval gắn: không).

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-5 | script | PASS |
| E7 | AC-6 | test | PASS |
| E8 | AC-7 | script | PASS |
| E9 | AC-7 | test | PASS |
| E10 | AC-8 | script | PASS |
| E11 | AC-8 | ui-check | PASS |
| E12 | AC-6 | script | PASS |
| E13 | AC-2 | script | PASS |
| E14 | AC-5 | script | PASS |
| E15 | AC-8 | test | PASS |

## Evidence

- eval: E1
  run_id: minted-chi-so-muc-gan-E1-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chi-so-muc-gan/probes/db.sh
  verified_at: 2026-12-03T23:08:30Z
  output: |
    bash _acceptance/chi-so-muc-gan/probes/db.sh DA14-AC-1
    ℹ duration_ms 2460.746625

- eval: E2
  run_id: minted-chi-so-muc-gan-E2-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chi-so-muc-gan/probes/unit.sh
  verified_at: 2026-12-03T23:08:30Z
  output: |
    bash _acceptance/chi-so-muc-gan/probes/unit.sh DA14-AC-2
    ℹ duration_ms 78.518667

- eval: E3
  run_id: minted-chi-so-muc-gan-E3-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chi-so-muc-gan/probes/unit.sh
  verified_at: 2026-12-03T23:08:30Z
  output: |
    bash _acceptance/chi-so-muc-gan/probes/unit.sh DA14-AC-3
    ℹ duration_ms 78.386709

- eval: E4
  run_id: minted-chi-so-muc-gan-E4-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chi-so-muc-gan/probes/unit.sh
  verified_at: 2026-12-03T23:08:30Z
  output: |
    bash _acceptance/chi-so-muc-gan/probes/unit.sh DA14-AC-4
    ℹ duration_ms 130.84775

- eval: E5
  run_id: minted-chi-so-muc-gan-E5-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chi-so-muc-gan/probes/db.sh
  verified_at: 2026-12-03T23:08:30Z
  output: |
    bash _acceptance/chi-so-muc-gan/probes/db.sh DA14-AC-5
    ℹ duration_ms 2306.791375

- eval: E6
  run_id: minted-chi-so-muc-gan-E6-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chi-so-muc-gan/probes/pham-vi.sh
  verified_at: 2026-12-03T23:08:30Z
  output: |
    pham-vi: sạch — 70 tệp đổi từ fb0f05c73, không tệp nào thuộc đường cloud hay migration

- eval: E7
  run_id: minted-chi-so-muc-gan-E7-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chi-so-muc-gan/probes/app.sh
  verified_at: 2026-12-03T23:08:30Z
  output: |
    bash _acceptance/chi-so-muc-gan/probes/app.sh DA14-AC-6
    ℹ duration_ms 6832.149125

- eval: E8
  run_id: minted-chi-so-muc-gan-E8-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chi-so-muc-gan/probes/db.sh
  verified_at: 2026-12-03T23:08:30Z
  output: |
    bash _acceptance/chi-so-muc-gan/probes/db.sh DA14-AC-7
    ℹ duration_ms 1000.64875

- eval: E9
  run_id: minted-chi-so-muc-gan-E9-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chi-so-muc-gan/probes/app.sh
  verified_at: 2026-12-03T23:08:30Z
  output: |
    bash _acceptance/chi-so-muc-gan/probes/app.sh DA14-AC-7
    ℹ duration_ms 965.858208

- eval: E10
  run_id: minted-chi-so-muc-gan-E10-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chi-so-muc-gan/probes/may-thu.sh
  verified_at: 2026-12-03T23:08:30Z
  output: |
    KẾT: KHỚP

- eval: E11
  run_id: e11-20261204-dg14
  exit_code: 0
  baseline: n-a
  verifier: config:design.ui_check
  verified_at: 2026-12-03T23:08:30Z
  screenshot: evidence/E11-step1.png
  observed: |
    step1 (1440 sáng, S03): khung «Mức gắn», tab S03/S05/S06, Tabs loại Tất cả loại/Căn hộ/Chưa rõ/Nhà riêng, Alert tím «Chưa đủ ngày để cảnh báo», bảng 9 cột; dòng đậm Mọi vùng 11.220 | 0,6% 66 | 5,4% 604 | 27,0% 3.028 | 15,3% 1.716 | 46,1% 5.174 | 0,1% 15 | 0,8% 95 | 4,7% 522, rồi Hồ Chí Minh, Hà Nội, Chưa rõ vùng, Hưng Yên, Đà Nẵng; chữ rõ. step2 (tối): cùng bố cục và số, nền tối, chữ sáng đọc tốt, Alert viền tím tối. step3 (S06 sáng): tab S06 gạch chân, Tabs loại Tất cả/Nhà riêng/Căn hộ/Phòng/Mặt bằng/Đất; Mọi vùng 160.801, Dự án 9,6% 15.488, Phường 88,5% 142.363, Chưa có khu vực 1,8% 2.950, các ô còn lại «—»; khớp probe. step4 (375): khung hẹp, tiêu đề/mô tả xuống dòng, bảng bị cắt ở cột Toà và cuộn ngang trong khung, trang không tràn; chip dev «1 Insight» che góc dưới. step5 (S06 + Căn hộ): Alert vàng «1 ô tụt», dòng «S06 · Hồ Chí Minh · Căn hộ — Dự án trở xuống 39,6% (trung bình 7 ngày 50,0%, −10,4 điểm)»; Badge vàng «1 ô tụt» ở Mọi vùng và Hồ Chí Minh; Căn hộ được chọn; sau reload vẫn S06 + Căn hộ.
  network_observed: n-a (driver)

- eval: E12
  run_id: minted-chi-so-muc-gan-E12-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chi-so-muc-gan/probes/design-gate.sh
  verified_at: 2026-12-03T23:08:30Z
  output: |
    design-gate-0ee5db8746, design-gate-bf3d0cf699 — design-gate của kit trên từng tệp giao diện của khung «Mức gắn» xanh

- eval: E13
  run_id: minted-chi-so-muc-gan-E13-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chi-so-muc-gan/probes/db.sh
  verified_at: 2026-12-03T23:08:30Z
  output: |
    bash _acceptance/chi-so-muc-gan/probes/db.sh DA14-AC-2
    ℹ duration_ms 14294.716417

- eval: E14
  run_id: minted-chi-so-muc-gan-E14-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chi-so-muc-gan/probes/db.sh
  verified_at: 2026-12-03T23:08:30Z
  output: |
    bash _acceptance/chi-so-muc-gan/probes/db.sh DA14-AC-5-CLOUD
    ℹ duration_ms 273.285459

- eval: E15
  run_id: r3-l14-1-20261203230830
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-03T23:08:30Z
  output: |
    node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
    ℹ duration_ms 2886250.072708

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-chi-so-muc-gan-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r3
  exit_code: 0
  verified_at: 2026-12-03T23:08:30Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-chi-so-muc-gan-SUITE-lint-r3
  exit_code: 0
  verified_at: 2026-12-03T23:08:30Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-chi-so-muc-gan-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r3
  exit_code: 1
  verified_at: 2026-12-03T23:08:30Z
  note: lệnh đỏ, không gắn eval nào. Đuôi log chỉ ra lỗi nạp module (không tìm thấy gói `pg` khi nạp `data-api/src/db/client.ts` trong worktree chấm), kéo đỏ các ca CG9-AC-7 `/v1/deals` và `/api/v1/deals` trong `tests/hang-gia-doc.test.tsx`.

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-chi-so-muc-gan-SUITE-test_a-r3
  exit_code: 0
  verified_at: 2026-12-03T23:08:30Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-chi-so-muc-gan-SUITE-test_b-r3
  exit_code: 0
  verified_at: 2026-12-03T23:08:30Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-chi-so-muc-gan-SUITE-test_lint_rules-r3
  exit_code: 0
  verified_at: 2026-12-03T23:08:30Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-chi-so-muc-gan-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r3
  exit_code: 0
  verified_at: 2026-12-03T23:08:30Z

## Known limits

## Ngoài hợp đồng

## Analyst

carried tu round 2 — baseline khong do lai round nay.

Eval không-phân-biệt: không có. Baseline của mọi eval ghi n-a (round này không đo). Lệnh suite xanh được coi là regression-guard bình thường.

## Variance

none — mọi eval chạy một lần, không có eval nhiều lần chạy hay chập chờn.

## Iterations

Round 2: không eval máy nào đỏ; REJECT do bốn finding trong hợp đồng (AC-1 fixture xung đột có dạng bên ghi không sinh ra, AC-2 không ca nào kiểm status pass, AC-5 chỉ kiểm một dòng do1-* khác, AC-6 phần trăm không buộc đúng ô). Trả về bước triển khai để siết phép kiểm.
Round 3: mọi eval máy và eval ui xanh, không có finding trong hợp đồng; REJECT vì lệnh suite `app_ui` đỏ (thiếu gói `pg` trong worktree chấm, không gắn eval nào). Cần dựng lại môi trường chấm hoặc xác nhận hồi quy, rồi chạy lại.

## Ghi chú người chạy lượt (vòng 3, M5)

- **Verdict gốc giữ nguyên REJECT.** Workflow chạy 23:08:30Z 03/12 tới 00:26Z 04/12 ở 38551d2e9. 15/15 eval PASS, 0 finding trong hợp đồng, 7/8 lệnh suite xanh. Lệnh đỏ duy nhất: `app_ui`.
- **Nguyên nhân đỏ: lỗi của người dựng chỗ chấm (phiên M5.CG7), không phải mã.** Thư mục chấm có node_modules của app, pipeline, agent nhưng thiếu của `data-api`, nên `data-api/src/db/client.ts` không nạp được gói `pg` (hai ca CG9-AC-7). Dãy chấm không đọc được môi trường này nên xếp là REJECT, không phải BLOCKED.
- **Chạy lại riêng, ngoài Workflow:** nối `data-api/node_modules` (cùng package-lock với checkout chính, git bỏ qua), chạy trọn `app_ui` cùng lệnh, cùng sha, 00:27:02Z tới 00:36:22Z 04/12: 1415 ca, 1401 đạt, 0 hỏng, 14 bỏ qua (chín ca có executor riêng, năm ca TCT cần DATABASE_URL; liệt đủ trong nhật ký), exit 0. Nhật ký rút: `nhat-ky-m5/r3-app-ui-chay-lai.txt`; bản trọn ở máy M5, `.acceptance-runs/da14-r3/`. Lượt chạy lại KHÔNG đổi verdict; ai quyết dùng nó thế nào là giám sát và Mạnh.
- **Chỗ đổi trong đầu vào của lượt chấm:** (a) E11 dùng DB `oneinvest_dg14` dựng sẵn từ bản chép máy thu thay cho `db-thu.sh` (trên M5 nó chép nhầm `oneinvest`), dev server chạy từ thư mục chấm; có lời nhắc về lời báo nâng cấp Next và chờ E10 ghi `may-thu.md`; (b) `devServerUrl` đổi cổng 3456 thành 3462; (c) bỏ dấu nháy trong `expected`; (d) `runBaseline` false, phần Analyst lấy lại từ vòng 2; (e) bỏ các trường chụp vật để thu gọn đầu vào.
- **E11 cấy lịch sử** chạy trên `oneinvest_dg14` (bản sao của riêng phiên). Không ghi vào bản chép máy thu.
- **Lượt lẻ trước vòng:** cấy lỗi 25/25 bị bắt, AC-6 14/0/0, AC-7 1/0/0.
