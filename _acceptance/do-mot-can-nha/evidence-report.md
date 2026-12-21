---
schema_version: 2
feature_slug: do-mot-can-nha
verdict: BLOCKED
failed_evals: ["E3","E11"]
reason: "Lệnh suite `node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'` chạy quá 30 phút chưa xong (chưa thấy dòng kết thúc sau khoảng 31 phút kể từ lúc chạy). Eval không khai long_running nên áp trần mặc định 30 phút. Tiến trình vẫn sống: pid 44608, tác vụ nền b30pij6k2, tệp đầu ra /private/tmp/claude-503/-Users-manhphan-dev-onehub-invest--claude-worktrees-do-mot-can-nha-5c1129/b6a88ede-3943-4363-84a1-44f4af55a8d0/tasks/b30pij6k2.output (0 byte). Không có dấu hiệu công cụ giết; đây không phải kết quả đạt hay hỏng. Chưa kill tiến trình. Cần khai long_running cho pipeline_that trong evals.yaml nếu suite cần hơn 30 phút."
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: a0cfc5051de954026f324a2a16b278f2add534f1
human_signoff:
---

# Evidence Report: do-mot-can-nha

lệnh eval chạy với môi trường của phiên chấm — kho chưa khai feature_loop.eval_blank_env

Vòng 1. Hồ sơ BLOCKED: một lệnh suite chạy quá trần thời gian, kèm hai eval giao diện hỏng (E3, E11) và một lệnh suite hỏng không gắn eval (pipeline_a). Giờ `verified_at` dưới đây suy từ mã lượt chạy 20261221001417 (2026-12-21 00:14:17 UTC), máy không ghi giờ riêng.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-2 | ui-check | FAIL |
| E4 | AC-3 | test | PASS |
| E5 | AC-4 | test | PASS |
| E6 | AC-4 | test | PASS |
| E7 | AC-5 | test | PASS |
| E8 | AC-6 | test | PASS |
| E9 | AC-7 | test | PASS |
| E10 | AC-8 | test | PASS |
| E11 | AC-8 | ui-check | FAIL |
| E12 | AC-9 | test | PASS |
| E13 | AC-10 | test | PASS |
| E14 | AC-11 | script | PASS |
| E15 | AC-12 | script | PASS |
| E16 | AC-4 | ui-check | PASS |

## Evidence

- eval: E1
  run_id: minted-do-mot-can-nha-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/do-mot-can-nha/rang/chay.sh
  verified_at: 2026-12-21T00:14:17Z
  output: |
    Chạy `bash _acceptance/do-mot-can-nha/rang/chay.sh pipeline` (phủ E1, E4, E5, E7, E8, E9, E12, E13), một lượt, đạt.
    may-phu-xuat-xu: M5-3 phu-3

- eval: E4
  run_id: minted-do-mot-can-nha-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/do-mot-can-nha/rang/chay.sh
  verified_at: 2026-12-21T00:14:17Z
  output: |
    Cùng lệnh `chay.sh pipeline`, một lượt, đạt.

- eval: E5
  run_id: minted-do-mot-can-nha-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/do-mot-can-nha/rang/chay.sh
  verified_at: 2026-12-21T00:14:17Z
  output: |
    Cùng lệnh `chay.sh pipeline`, một lượt, đạt.

- eval: E7
  run_id: minted-do-mot-can-nha-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/do-mot-can-nha/rang/chay.sh
  verified_at: 2026-12-21T00:14:17Z
  output: |
    Cùng lệnh `chay.sh pipeline`, một lượt, đạt.

- eval: E8
  run_id: minted-do-mot-can-nha-E8-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/do-mot-can-nha/rang/chay.sh
  verified_at: 2026-12-21T00:14:17Z
  output: |
    Cùng lệnh `chay.sh pipeline`, một lượt, đạt.

- eval: E9
  run_id: minted-do-mot-can-nha-E9-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/do-mot-can-nha/rang/chay.sh
  verified_at: 2026-12-21T00:14:17Z
  output: |
    Cùng lệnh `chay.sh pipeline`, một lượt, đạt.

- eval: E12
  run_id: minted-do-mot-can-nha-E12-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/do-mot-can-nha/rang/chay.sh
  verified_at: 2026-12-21T00:14:17Z
  output: |
    Cùng lệnh `chay.sh pipeline`, một lượt, đạt.

- eval: E13
  run_id: minted-do-mot-can-nha-E13-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/do-mot-can-nha/rang/chay.sh
  verified_at: 2026-12-21T00:14:17Z
  output: |
    Cùng lệnh `chay.sh pipeline`, một lượt, đạt.

- eval: E2
  run_id: minted-do-mot-can-nha-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/do-mot-can-nha/rang/chay.sh
  verified_at: 2026-12-21T00:14:17Z
  output: |
    Chạy `bash _acceptance/do-mot-can-nha/rang/chay.sh app` (phủ E2, E6, E10), một lượt, đạt.

- eval: E6
  run_id: minted-do-mot-can-nha-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/do-mot-can-nha/rang/chay.sh
  verified_at: 2026-12-21T00:14:17Z
  output: |
    Cùng lệnh `chay.sh app`, một lượt, đạt.

- eval: E10
  run_id: minted-do-mot-can-nha-E10-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/do-mot-can-nha/rang/chay.sh
  verified_at: 2026-12-21T00:14:17Z
  output: |
    Cùng lệnh `chay.sh app`, một lượt, đạt.

- eval: E14
  run_id: r1-l3-1-20261221001417
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/do-mot-can-nha/rang/chay.sh
  verified_at: 2026-12-21T00:14:17Z
  output: |
    Chạy `bash _acceptance/do-mot-can-nha/rang/chay.sh that` trên bản chép DB máy thu, một lượt, đạt.

- eval: E15
  run_id: minted-do-mot-can-nha-E15-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/do-mot-can-nha/rang/chay.sh
  verified_at: 2026-12-21T00:14:17Z
  output: |
    Chạy `bash _acceptance/do-mot-can-nha/rang/chay.sh khu-hoi` (khứ hồi thẻ, nhãn, dòng đo, loader), một lượt, đạt.

- eval: E3
  run_id: 20261221001417
  exit_code: 1
  baseline: n-a
  verifier: config:executors.ui-check
  verified_at: 2026-12-21T00:14:17Z
  screenshot: evidence/E3-step1.png
  observed: |
    E3-step1.png (đã Read): trang không có kiểu, chữ thô trên nền trắng. Thấy «0/8», «#1 · S03 · nhóm không rõ», «Nháp máy · gan-can», «Bán căn offer_do2_018 giá tốt», «3/3», ba hàng Toà R2, Trục 07, Tầng 3, «Đã điền 3/3.», nút «Lưu và sang bài kế». Không có ô loại tin, giá, diện tích. Khớp Expected về ba ô điền sẵn và nhãn nháp, nhưng không xác nhận được huy hiệu vì không có kiểu.
    E3-step2.png (đã Read): sau lần lưu thứ hai, «Tôi đã gắn 2/8 tin của nhóm», thẻ #3 «Bán căn offer_do2_007 giá tốt», Toà R1, Trục 01A, Tầng «Không suy ra được». Đã chuyển bài kế, bộ đếm tăng, nhưng không thấy toast thành công trong khung hình lẫn trong DOM (lấy mẫu 2,5 s rồi MutationObserver 3 s: không có [data-sonner-toast] hay [role=status]). Mâu thuẫn với vế «lưu xong có thông báo thành công» của Expected.
  network_observed: n-a (driver)
  output: |
    Dùng chung dev server :3456 (next dev --webpack của worktree). Phiên Ops đã đăng nhập sẵn trong ego-browser.
    Đạt: vào /ops/labels?lat=do2-tin-can có phiên; thẻ #1 có đúng ba ô Toà, Trục, Tầng điền sẵn kèm nhãn nháp; sửa Trục rồi lưu thì bộ đếm 0/8 lên 1/8 và sang bài #2; lần hai lên 2/8.
    Hỏng: không có thông báo thành công sau khi lưu. Mã nguồn label-form-nhom.tsx nhánh kind === "da-luu" chỉ gọi diToi(...), không có toast.
    Ghi chú môi trường: CSS Tailwind không áp dụng trong dev server webpack này (layout.css chỉ 57 luật), nên chỉ đánh giá được nội dung, không đánh giá được ngoại hình.

- eval: E11
  run_id: 20261221001417
  exit_code: 1
  baseline: n-a
  verifier: config:executors.ui-check
  verified_at: 2026-12-21T00:14:17Z
  screenshot: evidence/E11-step1.png
  observed: |
    Cả bốn frame là HTML thô, không CSS: nền trong suốt, chữ Times đen, không viền, không thẻ, không màu (dev server 3456 chạy next dev --webpack, layout.css không có tiện ích Tailwind).
    step1 (1280 sáng): khối «Một Căn Nhà» dưới «Làm giàu», đủ năm dòng chữ; «chưa soát» kèm «Soát mẫu» ở ba hàng Gắn đúng; hai hàng Tách nhầm, Gộp nhầm có số cặp; cột tuần trước «chưa soát», cột Chênh «—"; không thấy cột n hay cận Wilson, không thấy Alert vàng.
    step2 (tab «Toà», ?lat-do=toa): có bảng «Theo toà» (bld_OP1, bld_R2, Chưa gắn) và bảng «Theo trục» có hàng «Chưa gắn». step3 (tối): class dark đã gắn nhưng giao diện không đổi, không kiểm được tương phản. step4 (375 sáng): bảng tràn khung, scrollWidth 395 lớn hơn clientWidth 375.
  network_observed: n-a (driver)
  output: |
    Đạt: /ops/quality trả trang sau đăng nhập, khối «Một Căn Nhà» nằm sau «Làm giàu»; ô chưa soát hiện «chưa soát» kèm «Soát mẫu», không 0 %; lát Toà đổi URL, có bảng phụ theo trục và ô «Chưa gắn».
    Hỏng: không thấy cột n hay cận Wilson; không có Alert vàng «Luật ngừng rao chưa chạy»; chế độ tối không kiểm được; 375 px có cuộn ngang.
    Nguyên nhân gốc nhiều khả năng ở môi trường (server webpack không sinh CSS Tailwind). Cần chạy lại E11 trên server next dev mặc định (Turbopack) để kết luận phần giao diện.

- eval: E16
  run_id: 20261221001417
  exit_code: 0
  baseline: n-a
  verifier: config:executors.ui-check
  verified_at: 2026-12-21T00:14:17Z
  screenshot: evidence/E16-step1.png
  observed: |
    E16-step1.png (đã Read): ngăn thẻ «1/3 · Tất cả» mở thẻ #1 «Cùng căn? (nghi tách)», nhãn «Nghi tách — có thể cùng căn», Tuần 2026-W52. Bản A và bản B là hai bản chữ bài OP1 64,6 m² 3,57 tỷ, cả hai SĐT đã che. Ô «Lý do». Ba nút «Cùng căn 1», «Khác căn 2», «Không biết 3».
    E16-step2.png (đã Read): sau khi bấm «Cùng căn», toast «Đã ghi #1 · Cùng căn» kèm «Hoàn tác»; ngăn chuyển sang «1/2», thẻ #2 «Cùng căn? (nghi gộp)» nhãn «Nghi gộp — có thể khác căn». Tải lại trang còn 2 thẻ, mục «Quyết định gần đây» có #1 «Cùng căn». Hạn chế: cả hai ảnh không có kiểu (lỗi môi trường dựng bản chạy), nên bố cục GomCard chưa được nhìn dưới kiểu thật.
  network_observed: n-a (driver)

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-do-mot-can-nha-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-21T00:14:17Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-do-mot-can-nha-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-21T00:14:17Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-do-mot-can-nha-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-12-21T00:14:17Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-do-mot-can-nha-SUITE-test_a-r1
  exit_code: 1
  verified_at: 2026-12-21T00:14:17Z
  note: Hỏng, không gắn eval nào. Ca TRG-AC-7 và một ca kế trong scripts/tin-rao-gan-khu-vuc.test.mjs đỏ vì tệp mới do-mot-can-nha.mjs khớp mẫu gán khu vực nhưng chưa có trong ma trận của bài đó (báo «khớp mẫu gán khu vực nhưng không có trong ma trận»).

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-do-mot-can-nha-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-21T00:14:17Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: b30pij6k2
  status: BLOCKED, chạy quá trần 30 phút chưa có kết quả đạt hay hỏng; tiến trình pid 44608 vẫn sống, chưa kill
  verified_at: 2026-12-21T00:14:17Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-do-mot-can-nha-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-21T00:14:17Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-do-mot-can-nha-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-21T00:14:17Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-do-mot-can-nha-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2026-12-21T00:14:17Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — mọi eval feature đều chưa có baseline so sánh được (xem dưới), nên không có eval nào bị xác định là không phân biệt.

Baseline khong do
- bash _acceptance/do-mot-can-nha/rang/chay.sh pipeline: bo qua baseline: tep _acceptance/do-mot-can-nha/rang/chay.sh co o cay dang kiem nhung chua co o merge-base af3d7627cf0f0e004d57543c7310d3676a59756d — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/do-mot-can-nha/rang/chay.sh app: bo qua baseline: tep _acceptance/do-mot-can-nha/rang/chay.sh co o cay dang kiem nhung chua co o merge-base af3d7627cf0f0e004d57543c7310d3676a59756d — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/do-mot-can-nha/rang/chay.sh that: bo qua baseline: tep _acceptance/do-mot-can-nha/rang/chay.sh co o cay dang kiem nhung chua co o merge-base af3d7627cf0f0e004d57543c7310d3676a59756d — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/do-mot-can-nha/rang/chay.sh khu-hoi: bo qua baseline: tep _acceptance/do-mot-can-nha/rang/chay.sh co o cay dang kiem nhung chua co o merge-base af3d7627cf0f0e004d57543c7310d3676a59756d — eval moi, chay tren code cu khong phan biet gi

Judge: không có eval dạng judgment trong vòng này, nên không có hội đồng chấm và không có mục chờ human_override.

## Variance

none — mọi eval chạy một lần (runs: 1), kết quả đồng nhất.

## Iterations

Round 1: E3, E11 hỏng (E3 thiếu thông báo thành công sau khi lưu; E11 thiếu cột n và cận Wilson, thiếu Alert vàng, 375 px còn cuộn ngang, đo trên server webpack không có CSS). Lệnh suite pipeline_a hỏng không gắn eval (ma trận tin-rao-gan-khu-vuc chưa khai do-mot-can-nha.mjs). Lệnh suite pipeline_that chạy quá trần 30 phút, BLOCKED. Trả về triển khai.
