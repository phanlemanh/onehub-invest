---
schema_version: 2
feature_slug: kiem-luat-cau-truc-hang-dem
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: e1b0716b0a2de07dcb4afedc2f498d4e7acdf50d
human_signoff: Mạnh 2027-01-02
---

# Evidence Report: kiem-luat-cau-truc-hang-dem

Vòng 2: mọi eval được chấm đều đạt và chín lệnh suite hồi quy đều đạt. E9b mang từ vòng 1 sang, không chạy lại. E10b không chạy theo hồ sơ.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | script | PASS |
| E7 | AC-7 | test | PASS |
| E7b | AC-7 | ui-check | PASS |
| E8 | AC-8 | script | PASS |
| E9 | AC-9 | script | PASS |
| E9b | AC-9 | script | PASS (mang từ vòng 1) |
| E10 | AC-10 | script | PASS |

không chạy theo hồ sơ: E10b

## Evidence

- eval: E1
  run_id: minted-kiem-luat-cau-truc-hang-dem-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/kiem-luat-cau-truc-hang-dem/probes/that.sh
  verified_at: 2027-01-02T05:40:26Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4

    __EXIT=0

- eval: E2
  run_id: minted-kiem-luat-cau-truc-hang-dem-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/kiem-luat-cau-truc-hang-dem/probes/db.sh
  verified_at: 2027-01-02T05:40:26Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4

    __EXIT=0

- eval: E3
  run_id: minted-kiem-luat-cau-truc-hang-dem-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/kiem-luat-cau-truc-hang-dem/probes/db.sh
  verified_at: 2027-01-02T05:40:26Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4

    __EXIT=0

- eval: E4
  run_id: minted-kiem-luat-cau-truc-hang-dem-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/kiem-luat-cau-truc-hang-dem/probes/thuan.sh
  verified_at: 2027-01-02T05:40:26Z
  output: |
    thuan.sh: 14 ca đạt

    __EXIT=0

- eval: E5
  run_id: minted-kiem-luat-cau-truc-hang-dem-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/kiem-luat-cau-truc-hang-dem/probes/db.sh
  verified_at: 2027-01-02T05:40:26Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4

    __EXIT=0

- eval: E6
  run_id: minted-kiem-luat-cau-truc-hang-dem-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/kiem-luat-cau-truc-hang-dem/probes/db.sh
  verified_at: 2027-01-02T05:40:26Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4

    __EXIT=0

- eval: E7
  run_id: minted-kiem-luat-cau-truc-hang-dem-E7-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/kiem-luat-cau-truc-hang-dem/probes/app.sh
  verified_at: 2027-01-02T05:40:26Z
  output: |
    app.sh: 15 ca đạt

    __EXIT=0

- eval: E7b
  run_id: 20270102054026
  exit_code: 0
  baseline: n-a
  verifier: config:executors.design.ui_check
  verified_at: 2027-01-02T05:40:26Z
  screenshot: evidence/E7b-step1.png
  observed: |
    Đã mở từng ảnh bằng Read.
    E7b-step1 (1280, sáng): khối «Luật cấu trúc danh bạ», dòng «8 luật: 1 không đạt, 5 còn vi phạm cũ, 1 không đo được, 1 đạt · đo ngày 02/01», câu giải thích vạch đứt. Tám ô xếp 4x2. L6 «Không đạt» (đỏ, 20 toà, 1 mới, 19 cũ) đứng đầu; tiếp là L1 (3), L2 (26), L3 (4), L4 (41), L5 (5) «Còn vi phạm cũ», L7 «Không đo được» (dấu —, «Vì: hết giờ»), L8 «Đạt» (0). Mỗi nhãn đọc được bằng chữ. Đường có chỗ hở ở 24/12 trên cả tám hình; L4 hở thêm ở 27/12; L7 không có điểm ở 02/01. Không thấy chữ đè nhau.
    E7b-step2 (1280, tối): cùng nội dung, số, thứ tự và chỗ hở như step1 trên nền tối; nhãn và chữ đọc được.
    E7b-step3 (375, sáng): cùng tám ô xếp một cột, cùng số, nhãn và thứ tự; chữ xuống dòng gọn, không đè, không tràn; chỗ hở giữ nguyên.
    E7b-step4 (375, tối): giống step3 trên nền tối.
    E7b-step5 (1280, bàn phím): tiêu điểm ở hình của L6, tooltip hiện «02/01» và «20 toà», điểm cuối được tô đậm.
    E7b-step5-cho-ho: con trỏ dọc đứng đúng chỗ hở 24/12 trên hình L6, đường đứt quãng ở đó và không có tooltip.
  network_observed: clean
  output: |
    PASS man.sh xoa: «man: đã dọn», cổng 3465 không còn người nghe. Không động tới dev server :3456 có sẵn.
    Ghi chú, không tính là trượt: (1) ở ngày không đo, tooltip ẩn hẳn nên người dùng bàn phím chỉ thấy con trỏ dọc, không đọc được ngày đó; (2) svg khi có tiêu điểm có outline-style none, dấu hiệu tiêu điểm nhìn thấy là con trỏ và tooltip; (3) ngay lúc load có một lượt trang còn hai phần tử #luat-danh-ba (kịch bản đầu dính strict mode), sau khi ổn định chỉ còn một; có vẻ là streaming của Next, chưa kiểm sâu; script đã chờ còn đúng một.
    Frame đã lưu trong /Users/manhphan/dev/onehub-invest/.claude/worktrees/lc3-kiem-luat/_acceptance/kiem-luat-cau-truc-hang-dem/evidence/: E7b-step1.png, E7b-step2.png, E7b-step3.png, E7b-step4.png, E7b-step5.png, E7b-step5-cho-ho.png; mạng: E7b-network.txt. Chụp bằng playwright-cli (cùng công cụ với capture.ui), đăng nhập bằng hàm loginState của scripts/ui-capture-login.mjs.

- eval: E8
  run_id: minted-kiem-luat-cau-truc-hang-dem-E8-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/kiem-luat-cau-truc-hang-dem/probes/db.sh
  verified_at: 2027-01-02T05:40:26Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4

    __EXIT=0

- eval: E9
  run_id: minted-kiem-luat-cau-truc-hang-dem-E9-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/kiem-luat-cau-truc-hang-dem/probes/db.sh
  verified_at: 2027-01-02T05:40:26Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4

    __EXIT=0

- eval: E9b
  run_id: minted-kiem-luat-cau-truc-hang-dem-E9b-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/kiem-luat-cau-truc-hang-dem/probes/pham-vi.sh
  verified_at: 2027-01-02T01:44:11Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval
    pham-vi: từ c6bdddee2673be0f6801fd19abfc3496f0bee43e tới fea90a7dc91469f30a06bb47d71e48327186878a không chạm sáu đường

- eval: E10
  run_id: minted-kiem-luat-cau-truc-hang-dem-E10-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/kiem-luat-cau-truc-hang-dem/probes/ap.sh
  verified_at: 2027-01-02T05:40:26Z
  output: |
    ap: đủ năm mục, tám số trùng lượt chạy thử; bỏ từng mục hay sửa một số đều bị gọi tên

    __EXIT=0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-kiem-luat-cau-truc-hang-dem-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2027-01-02T05:40:26Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-kiem-luat-cau-truc-hang-dem-SUITE-lint-r2
  exit_code: 0
  verified_at: 2027-01-02T05:40:26Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-kiem-luat-cau-truc-hang-dem-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2027-01-02T05:40:26Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-kiem-luat-cau-truc-hang-dem-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2027-01-02T05:40:26Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-kiem-luat-cau-truc-hang-dem-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2027-01-02T05:40:26Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-kiem-luat-cau-truc-hang-dem-SUITE-test_that-r2
  exit_code: 0
  verified_at: 2027-01-02T05:40:26Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-kiem-luat-cau-truc-hang-dem-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2027-01-02T05:40:26Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-kiem-luat-cau-truc-hang-dem-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2027-01-02T05:40:26Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-kiem-luat-cau-truc-hang-dem-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r2
  exit_code: 0
  verified_at: 2027-01-02T05:40:26Z

## Known limits

## Ngoài hợp đồng

Bảy phát hiện ngoài hợp đồng (hai mới ở vòng 2, năm mang từ vòng 1) chờ người quyết ở Cổng Bằng chứng, xem `review-findings.md`.

## Analyst

carried tu round 1 — baseline khong do lai round nay

none — không eval nào được ghi nhận xanh trên cả nhánh lẫn baseline. Baseline của mọi eval là n-a, nên chưa đo được eval nào có phân biệt với code cũ hay không.

Baseline khong do: ở round 1 các tệp lệnh của eval chưa có ở merge-base (eval mới, chạy trên code cũ không phân biệt gì); round này không đo lại vì `evals.yaml` không đổi. E7b không có số đo baseline.

## Variance

none — không eval nào chạy nhiều lượt.

## Iterations

Round 1: không eval nào hỏng; lệnh suite `pipeline_b` không đạt ở ca `VL-AC-5` (chỗ viết tay `assertion_field` tại `pipeline/lib/luat-danh-ba.mjs:201` ngoài sổ ngoại lệ). Trả về bước làm mã.

Round 2: mọi eval được chấm đạt, mọi lệnh suite đạt (gồm `pipeline_b`); E9b mang từ round 1.

Ghi chú giờ: `verified_at` là giờ khởi vòng chấm (`invokedAt` trong `s4-args.json`), riêng E9b giữ giờ của round 1; giờ riêng của từng lệnh không ghi được.
