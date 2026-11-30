---
schema_version: 2
feature_slug: khoang-gia-m2-suy-ra
verdict: BLOCKED
failed_evals: ["E2"]
reason: |
  Ba lệnh chưa có kết quả thật, không phải do code sai mà do thời gian chạy và dựng bản chạy:
  (1) `cd pipeline && npm test` (E13) chạy quá 30 phút chưa xong, chưa có dòng __EXIT. Lệnh được chuyển sang nền và vẫn đang chạy (tiến trình node --test, PID 28107). Khai long_running: 30 phút (mặc định vì không đọc được giá trị trong evals.yaml). Chưa có kết quả pass hay fail thật.
  (2) `node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'` chạy quá 30 phút chưa xong (bắt đầu khoảng 12:30, kiểm lúc 13:00 +07 vẫn chưa có dòng __EXIT=). Lệnh đã chuyển sang nền (task br2t35ro2), tiến trình scripts/suite-neu-doi.mjs pipeline_that vẫn chạy (PID 11507). Khai long_running: 30 phút. Không sửa code, không đổi branch, không chạy lại.
  (3) ui-check E8: bản chạy 3461 không cho khung hợp lệ. CSS Tailwind của dev server 3461 rỗng (/_next/static/css/app/layout.css trả 200, 79 KB, nhưng không có lớp tiện ích nào: .flex, .hidden, .grid đều 0 khớp), nên trang hiện chữ trần không bố cục (ảnh 1280x3648); không đo được khổ 390 px, chế độ tối hay badge. Server chạy `next dev -p 3461 --webpack` từ app/ của worktree (pid 43332), không phải server do verifier dựng nên không sửa và không tắt. Bộ che của capture.ui báo "đã che 0", khung thô để lộ SĐT, tên người bán, ảnh tin và email ops-test@local.test, trái yêu cầu che; khung đã xoá khỏi evidence/. Trang 1 của tab=thieu chỉ có «Giá tốt», không có dòng «suy ra» nên bước 2 còn phải tìm đúng trang. Cần giám sát dựng lại server với CSS đúng (chạy không --webpack hoặc build Tailwind) và cho che SĐT, tên, ảnh.
  Cách xử: chạy lại với timeout dài hơn cho E13 và pipeline_that, dựng lại server cho E8. Riêng E2 đỏ thật (xem Evidence).
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 74c713fc4a5c459cd1963d1eb39b3318e82fc348
human_signoff:
---

# Evidence Report: khoang-gia-m2-suy-ra

Round 1. Verdict tổng BLOCKED: E2 đỏ thật, E8 và E13 chưa đo được, suite pipeline_that chưa xong.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | FAIL |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | script | PASS |
| E7 | AC-7 | script | PASS |
| E8 | AC-8 | ui-check | BLOCKED |
| E9 | AC-8 | script | PASS |
| E10 | AC-8 | script | PASS |
| E11 | AC-8 | script | PASS |
| E12 | AC-9 | judgment | đề xuất PASS, chờ người |
| E13 | AC-2 | script | BLOCKED |

Lệnh đỏ không gắn eval nào: không có. Lệnh đỏ gắn E2: `bash _acceptance/khoang-gia-m2-suy-ra/probes/doc.sh AC-2`.

## Evidence

- eval: E1
  run_id: minted-khoang-gia-m2-suy-ra-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/khoang-gia-m2-suy-ra/probes/doc.sh
  verified_at: 2026-11-30T05:02:01Z
  output: |
    ℹ duration_ms 45126.182333
    __EXIT=0

- eval: E2
  run_id: minted-khoang-gia-m2-suy-ra-E2-r1
  exit_code: 1
  baseline: n-a
  verifier: _acceptance/khoang-gia-m2-suy-ra/probes/doc.sh
  verified_at: 2026-11-30T05:02:01Z
  output: |
    Hai ca đỏ: «CG16-AC-2 hạng không đổi» (khoảng 6148 ms) và «CG16-AC-2 đột biến: 425 ghi area_m2, 422 đọc dải chia giá — đỏ» (khoảng 0,9 ms).
    Cả hai đỏ cùng một chỗ, trước khi vào assert: dungMau (pipeline/scripts/gia-tot-du-an-fixture.itest.mjs:34) gọi taoDbThu (pipeline/scripts/db-thu-dbv.mjs:43), mà scripts/ci-db-init.mjs --migrations <thư mục tạm> kết thúc lỗi. Đầu ra lệnh con bắt đầu «ci-db-init: bootstrap area_sources.sql».
    Tức là DB của riêng lượt không dựng được; chưa đo đến hạng, md5 hay đột biến.
    __EXIT=1

- eval: E3
  run_id: minted-khoang-gia-m2-suy-ra-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/khoang-gia-m2-suy-ra/probes/doc.sh
  verified_at: 2026-11-30T05:02:01Z
  output: |
    ℹ duration_ms 45040.011708
    __EXIT=0

- eval: E4
  run_id: minted-khoang-gia-m2-suy-ra-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/khoang-gia-m2-suy-ra/probes/do-may-thu.sh
  verified_at: 2026-11-30T05:02:01Z
  output: |
    khoang-gia-suy-ra-do: đạt
    __EXIT=0

- eval: E5
  run_id: minted-khoang-gia-m2-suy-ra-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/khoang-gia-m2-suy-ra/probes/doc.sh
  verified_at: 2026-11-30T05:02:01Z
  output: |
    ℹ duration_ms 24740.7085
    __EXIT=0

- eval: E6
  run_id: minted-khoang-gia-m2-suy-ra-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/khoang-gia-m2-suy-ra/probes/doc.sh
  verified_at: 2026-11-30T05:02:01Z
  output: |
    ℹ duration_ms 23934.687417
    __EXIT=0

- eval: E7
  run_id: minted-khoang-gia-m2-suy-ra-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/khoang-gia-m2-suy-ra/probes/doc.sh
  verified_at: 2026-11-30T05:02:01Z
  output: |
    ℹ duration_ms 22636.969708
    __EXIT=0

- eval: E8
  run_id: minted-khoang-gia-m2-suy-ra-E8-r1
  exit_code: 1
  baseline: n-a
  verifier: ui-check (capture.ui)
  verified_at: 2026-11-30T05:02:01Z
  output: |
    Không chạy được: CSS của server 3461 rỗng, bộ che báo đã che 0 nên khung thô lộ dữ liệu cá nhân; khung đã xoá, không có khung nào lưu trong evidence/.
    Chi tiết ở reason trong frontmatter.
  network_observed: n-a (driver)

- eval: E9
  run_id: minted-khoang-gia-m2-suy-ra-E9-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/khoang-gia-m2-suy-ra/probes/doc.sh
  verified_at: 2026-11-30T05:02:01Z
  output: |
    ℹ duration_ms 2802.705791
    __EXIT=0

- eval: E10
  run_id: minted-khoang-gia-m2-suy-ra-E10-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.app
  verified_at: 2026-11-30T05:02:01Z
  output: |
    __EXIT=0

- eval: E11
  run_id: minted-khoang-gia-m2-suy-ra-E11-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.design.floor
  verified_at: 2026-11-30T05:02:01Z
  output: |
    __EXIT=0

- eval: E13
  run_id: minted-khoang-gia-m2-suy-ra-E13-r1
  exit_code: 1
  baseline: n-a
  verifier: config:executors.test.pipeline
  verified_at: 2026-11-30T05:02:01Z
  output: |
    Chưa có kết quả: lệnh chuyển sang nền, chạy hơn 30 phút (khoảng 60 lượt kiểm), tệp đầu ra rỗng, chưa có dòng __EXIT. Tiến trình node --test (PID 28107) còn chạy ở mốc 28:30.
    Không phải công cụ giết lệnh.

### Judgment (E12, đề xuất của hội đồng, chưa người chốt)

- eval: E12
  judged_by: judge panel (fresh context), đề xuất PASS
  human_override:  # chi nguoi ghi
  - domain-correctness: PASS — CONTEXT.md dòng 413–426 có hai mục đủ nhãn, Code, «Slug URL: không có» và _Avoid_; ROADMAP §3 mục 50 «Sửa 19/11» ghi nhãn là ngoại lệ có tên và dải vẫn không vào thước, hạng, offer_price_rank, area_m2; GC3 và CG16 ghi «nay có khoảng giá/m²»; deals-chi-tiet.ts khớp CONTEXT.md. Chỉ xác nhận phần thay bằng chữ mới, không thấy câu cũ «không có giá/m²».
  - operational-feasibility: PASS — cả bốn ý có: hai mục CONTEXT.md đủ trường, dải dự án × PN, giá ÷ p10 ở đầu đắt, luật kiểm ngược dưới 90% thì tắt; ROADMAP mục 50 «ngoại lệ có tên»; hàng GC3 trong lo-trinh.json; deals-chi-tiet.ts khớp.
  - spec-alignment: PASS — hai mục CONTEXT.md đủ nhãn, code, slug; ROADMAP §3 mục 50 dòng 877-882 ghi ngoại lệ và các thứ dải không vào; GC3 và ghi_chu CG16 nhắc khoảng giá/m² có nhãn suy ra; ngưỡng 90% và 30 tin khớp.

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-khoang-gia-m2-suy-ra-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-11-30T05:02:01Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-khoang-gia-m2-suy-ra-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-11-30T05:02:01Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-khoang-gia-m2-suy-ra-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-11-30T05:02:01Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-khoang-gia-m2-suy-ra-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-11-30T05:02:01Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-khoang-gia-m2-suy-ra-SUITE-test_that-r1
  exit_code: 1
  verified_at: 2026-11-30T05:02:01Z
  ghi_chu: chưa có kết quả thật, chạy quá 30 phút ở nền (task br2t35ro2, PID 11507), không có dòng __EXIT.

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-khoang-gia-m2-suy-ra-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-11-30T05:02:01Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-khoang-gia-m2-suy-ra-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-11-30T05:02:01Z

## Known limits

## Ngoài hợp đồng

## Analyst

baseline: BLOCKED ha tang — lenh baseline khong chay dong nao (cong cu tu choi loi goi, hoac khong ghi duoc tep kich ban) — cong cu tra: «This session is isolated in the worktree /Users/manhphan/dev/onehub-invest/.claude/worktrees/khoang-gia-m2-suy-ra, but this command is too complex to verify that it stays inside the worktree. Refusing to run it — a worktree-isolated session»

Mọi field baseline ghi n-a; danh sách eval không-phân-biệt không đo được ở round này.

Eval không-phân-biệt: không đo được (baseline BLOCKED hạ tầng).

Baseline khong do:
- bash _acceptance/khoang-gia-m2-suy-ra/probes/doc.sh AC-1: BLOCKED ha tang baseline: lenh baseline khong chay dong nao (cong cu tu choi loi goi, hoac khong ghi duoc tep kich ban) — cong cu tra: «This session is isolated in the worktree /Users/manhphan/dev/onehub-invest/.claude/worktrees/khoang-gia-m2-suy-ra, but this command is too complex to verify that it stays inside the worktree. Refusing to run it — a worktree-isolated session»
- bash _acceptance/khoang-gia-m2-suy-ra/probes/doc.sh AC-2: BLOCKED ha tang baseline: lenh baseline khong chay dong nao (cong cu tu choi loi goi, hoac khong ghi duoc tep kich ban) — cong cu tra: «This session is isolated in the worktree /Users/manhphan/dev/onehub-invest/.claude/worktrees/khoang-gia-m2-suy-ra, but this command is too complex to verify that it stays inside the worktree. Refusing to run it — a worktree-isolated session»
- bash _acceptance/khoang-gia-m2-suy-ra/probes/doc.sh AC-3: BLOCKED ha tang baseline: lenh baseline khong chay dong nao (cong cu tu choi loi goi, hoac khong ghi duoc tep kich ban) — cong cu tra: «This session is isolated in the worktree /Users/manhphan/dev/onehub-invest/.claude/worktrees/khoang-gia-m2-suy-ra, but this command is too complex to verify that it stays inside the worktree. Refusing to run it — a worktree-isolated session»
- bash _acceptance/khoang-gia-m2-suy-ra/probes/do-may-thu.sh: BLOCKED ha tang baseline: lenh baseline khong chay dong nao (cong cu tu choi loi goi, hoac khong ghi duoc tep kich ban) — cong cu tra: «This session is isolated in the worktree /Users/manhphan/dev/onehub-invest/.claude/worktrees/khoang-gia-m2-suy-ra, but this command is too complex to verify that it stays inside the worktree. Refusing to run it — a worktree-isolated session»
- bash _acceptance/khoang-gia-m2-suy-ra/probes/doc.sh AC-5: BLOCKED ha tang baseline: lenh baseline khong chay dong nao (cong cu tu choi loi goi, hoac khong ghi duoc tep kich ban) — cong cu tra: «This session is isolated in the worktree /Users/manhphan/dev/onehub-invest/.claude/worktrees/khoang-gia-m2-suy-ra, but this command is too complex to verify that it stays inside the worktree. Refusing to run it — a worktree-isolated session»
- bash _acceptance/khoang-gia-m2-suy-ra/probes/doc.sh AC-6: BLOCKED ha tang baseline: lenh baseline khong chay dong nao (cong cu tu choi loi goi, hoac khong ghi duoc tep kich ban) — cong cu tra: «This session is isolated in the worktree /Users/manhphan/dev/onehub-invest/.claude/worktrees/khoang-gia-m2-suy-ra, but this command is too complex to verify that it stays inside the worktree. Refusing to run it — a worktree-isolated session»
- bash _acceptance/khoang-gia-m2-suy-ra/probes/doc.sh AC-7: BLOCKED ha tang baseline: lenh baseline khong chay dong nao (cong cu tu choi loi goi, hoac khong ghi duoc tep kich ban) — cong cu tra: «This session is isolated in the worktree /Users/manhphan/dev/onehub-invest/.claude/worktrees/khoang-gia-m2-suy-ra, but this command is too complex to verify that it stays inside the worktree. Refusing to run it — a worktree-isolated session»
- bash _acceptance/khoang-gia-m2-suy-ra/probes/doc.sh AC-8: BLOCKED ha tang baseline: lenh baseline khong chay dong nao (cong cu tu choi loi goi, hoac khong ghi duoc tep kich ban) — cong cu tra: «This session is isolated in the worktree /Users/manhphan/dev/onehub-invest/.claude/worktrees/khoang-gia-m2-suy-ra, but this command is too complex to verify that it stays inside the worktree. Refusing to run it — a worktree-isolated session»
- node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint': BLOCKED ha tang baseline: lenh baseline khong chay dong nao (cong cu tu choi loi goi, hoac khong ghi duoc tep kich ban) — cong cu tra: «This session is isolated in the worktree /Users/manhphan/dev/onehub-invest/.claude/worktrees/khoang-gia-m2-suy-ra, but this command is too complex to verify that it stays inside the worktree. Refusing to run it — a worktree-isolated session»
- node "${CLAUDE_PLUGIN_ROOT:-$(node $HOME/.claude/plugins/marketplaces/acceptance-gate-kit/feature-loop/scripts/resolve-plugin.mjs --plugin acceptance-gate --require scripts/design-floor-s4.mjs)}/scripts/design-floor-s4.mjs" --root .: BLOCKED ha tang baseline: lenh baseline khong chay dong nao (cong cu tu choi loi goi, hoac khong ghi duoc tep kich ban) — cong cu tra: «This session is isolated in the worktree /Users/manhphan/dev/onehub-invest/.claude/worktrees/khoang-gia-m2-suy-ra, but this command is too complex to verify that it stays inside the worktree. Refusing to run it — a worktree-isolated session»
- cd pipeline && npm test: BLOCKED ha tang baseline: lenh baseline khong chay dong nao (cong cu tu choi loi goi, hoac khong ghi duoc tep kich ban) — cong cu tra: «This session is isolated in the worktree /Users/manhphan/dev/onehub-invest/.claude/worktrees/khoang-gia-m2-suy-ra, but this command is too complex to verify that it stays inside the worktree. Refusing to run it — a worktree-isolated session»

## Variance

none — mọi eval chạy một lần, không có eval nhiều lần.

## Iterations

Round 1: E2 đỏ (DB của riêng lượt không dựng được, ci-db-init kết thúc lỗi trước khi vào assert); E8 chưa đo được (CSS server 3461 rỗng, bộ che đã che 0); E13 và suite pipeline_that chạy quá 30 phút chưa xong. Trả về triển khai và giám sát: xem lại dựng DB thử cho E2, dựng lại server cho E8, chạy lại E13 và pipeline_that với timeout dài hơn.
