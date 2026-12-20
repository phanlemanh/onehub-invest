---
schema_version: 2
feature_slug: thuoc-van-hanh-nguon-kho
verdict: BLOCKED
failed_evals: []
reason: |
  (1) Lệnh `node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'` chạy quá 30 phút chưa xong, chưa có dòng __EXIT. Chưa khai long_running cho eval trong evals.yaml (không kiểm được file này trong phiên), nên áp mức mặc định 30 phút. Không kết luận PASS hay FAIL. Không khởi động lại lệnh vì quy định chỉ cho một bản chạy. Tiến trình vẫn đang chạy và chưa bị dừng.
  (2) ui-check E13: không dựng được bản chạy có CSS. Dev server Turbopack của worktree không biên dịch được vì node_modules của app là symlink ra ngoài gốc worktree (Turbopack báo "webpack loader path ... is outside configured roots"). Đã thử clone node_modules thành thư mục thật, vẫn lỗi vì next.config trỏ loader tới checkout chính. Phải dùng `next dev --webpack` làm đường dự phòng, và bản này không nạp Tailwind. Ba ảnh chụp ra HTML trần, chưa có kiểu dáng. Ý «đọc được ở sáng/tối» và «không tràn ngang» của Expected vì thế chưa kiểm chứng được. Không sửa code để vượt (ngoài phạm vi verifier). Phần dữ liệu trên thẻ đã kiểm xong.
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 25d543d1e3da0e16d0446afc9ed4750b30a09277
human_signoff:
---

# Evidence Report: thuoc-van-hanh-nguon-kho

lệnh eval chạy với môi trường của phiên chấm — kho chưa khai feature_loop.eval_blank_env

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-3 | script | PASS |
| E5 | AC-4 | test | PASS |
| E6 | AC-4 | script | PASS |
| E7 | AC-5 | script | PASS |
| E8 | AC-5 | script | PASS |
| E9 | AC-6 | script | PASS |
| E10 | AC-7 | test | PASS |
| E11 | AC-8 | test | PASS |
| E12 | AC-9 | script | PASS |
| E13 | AC-7 | ui-check | BLOCKED |

## Evidence

- eval: E1
  run_id: minted-thuoc-van-hanh-nguon-kho-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh
  verified_at: 2026-12-20T16:34:35Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4
    __EXIT=0

- eval: E2
  run_id: minted-thuoc-van-hanh-nguon-kho-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh
  verified_at: 2026-12-20T16:34:35Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4
    __EXIT=0

- eval: E3
  run_id: minted-thuoc-van-hanh-nguon-kho-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-van-hanh-nguon-kho/probes/unit.sh
  verified_at: 2026-12-20T16:34:35Z
  output: |
    ℹ duration_ms 57.112042
    __EXIT=0

- eval: E4
  run_id: minted-thuoc-van-hanh-nguon-kho-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh
  verified_at: 2026-12-20T16:34:35Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4
    __EXIT=0

- eval: E5
  run_id: minted-thuoc-van-hanh-nguon-kho-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-van-hanh-nguon-kho/probes/unit.sh
  verified_at: 2026-12-20T16:34:35Z
  output: |
    ℹ duration_ms 53.101417
    __EXIT=0

- eval: E6
  run_id: minted-thuoc-van-hanh-nguon-kho-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh
  verified_at: 2026-12-20T16:34:35Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4
    __EXIT=0

- eval: E7
  run_id: minted-thuoc-van-hanh-nguon-kho-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh
  verified_at: 2026-12-20T16:34:35Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4
    __EXIT=0

- eval: E8
  run_id: minted-thuoc-van-hanh-nguon-kho-E8-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-van-hanh-nguon-kho/probes/pham-vi.sh
  verified_at: 2026-12-20T16:34:35Z
  output: |
    pham-vi: sạch — 33 tệp đổi từ 94f294878, không tệp nào thuộc đường cloud hay migration
    __EXIT=0

- eval: E9
  run_id: minted-thuoc-van-hanh-nguon-kho-E9-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh
  verified_at: 2026-12-20T16:34:35Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4
    __EXIT=0

- eval: E10
  run_id: minted-thuoc-van-hanh-nguon-kho-E10-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-van-hanh-nguon-kho/probes/app.sh
  verified_at: 2026-12-20T16:34:35Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4
    __EXIT=0

- eval: E11
  run_id: minted-thuoc-van-hanh-nguon-kho-E11-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-van-hanh-nguon-kho/probes/app.sh
  verified_at: 2026-12-20T16:34:35Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4
    __EXIT=0

- eval: E12
  run_id: minted-thuoc-van-hanh-nguon-kho-E12-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-van-hanh-nguon-kho/probes/may-thu.sh
  verified_at: 2026-12-20T16:34:35Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4
    __EXIT=0

- eval: E13
  run_id: minted-thuoc-van-hanh-nguon-kho-E13-r1
  exit_code: 1
  baseline: n-a
  verifier: config:executors.ui-check
  verified_at: 2026-12-20T16:34:35Z
  screenshot: evidence/E13-step1.png
  observed: |
    E13-step1.png (1440 px sáng): ảnh chụp riêng vùng [data-nguon-kho] nhưng không có CSS. Chỉ có chữ đen trên nền trắng, xếp dọc, không có khung thẻ, màu hay badge. Chữ có «Nguồn kho», 12 mục S10, S08, S07, S09, S16, S04, S11, S12, S13, S14, S15, S17. Số khớp e13-doi-chieu.md: S10 55.597 / 370.865 và dòng «Đỏ lần gần nhất ít hơn lần trước 38683 dòng (−41,0%)», S08 «Vàng chưa khai bảng nạp trong sổ nguồn», S07 9 / 13.073, S09 42 / 34.707, S16 5.369 / 294.120. Nút Next dev «N» đè lên chữ ở thẻ S12. E13-step2.png (1440 px tối): cùng nội dung chữ trắng trên nền đen xám, vẫn không có kiểu dáng, khung hay màu trạng thái. E13-step3.png (375 px sáng): cùng nội dung xếp một cột, chữ xuống dòng gọn, không có kiểu dáng. Cả ba ảnh mâu thuẫn Expected ở phần «đọc được» và «không tràn ngang» vì chưa có CSS, nên không xác nhận được.
  network_observed: n-a (driver)
  output: |
    Phần dữ liệu đạt: db-thu.sh oneinvest_nk2 dựng xong; do-lam-giau --write ghi nguon-kho S10=fail(co-rut) S08=warn S07=pass S09=pass S16=pass, 7 nguồn còn lại skip.
    Số thẻ [data-nguon-kho] = 12, bằng 12 nguồn trong e13-doi-chieu.md, cả ba chế độ. Số trên thẻ khớp bảng đối chiếu; thẻ đỏ S10 có câu lý do; thẻ vàng S08 có «chưa khai bảng nạp trong sổ nguồn».
    Phần hình: ba ảnh là HTML trần không có CSS, chưa kiểm được tương phản sáng/tối và bố cục 375 px. Bản chạy dùng next dev --webpack, sha 25d543d1e3da0e16d0446afc9ed4750b30a09277.
    Dọn: dev server tắt, DB oneinvest_nk2 đã DROP, symlink app/node_modules đã khôi phục.

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-thuoc-van-hanh-nguon-kho-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-20T16:34:35Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-thuoc-van-hanh-nguon-kho-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-20T16:34:35Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-thuoc-van-hanh-nguon-kho-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 1
  verified_at: 2026-12-20T16:34:35Z
  output: |
    Ca đỏ trong tests/ops-nhan-theo-context.test.tsx: danh sách tệp thực tế gồm src/components/ops/collections/nguon-kho.tsx và src/components/ops/review-content.tsx, kỳ vọng chỉ review-content.tsx.
    Ca ON12-AC-5 đỏ: DB local cần ≥ 2 loại kiểm trong 7 ngày để phép đo có nghĩa.
    Lệnh này không gắn eval nào; ghi nhận, không phán quyết.

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-thuoc-van-hanh-nguon-kho-SUITE-test_a-r1
  exit_code: 1
  verified_at: 2026-12-20T16:34:35Z
  output: |
    tests 906, pass 884, fail 1, skipped 21.
    Ca đỏ: scripts/chia-nua.test.mjs CN-1: tệp npm test chạy mà chưa xếp vào nửa nào (thêm vào test-nua.json): scripts/nguon-kho.test.mjs

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-thuoc-van-hanh-nguon-kho-SUITE-test_b-r1
  exit_code: 1
  verified_at: 2026-12-20T16:34:35Z
  output: |
    tests 1092, pass 1089, fail 1, skipped 2.
    Ca đỏ: scripts/vocab-lint.test.mjs VL-AC-5: cây thật còn chỗ viết tay ngoài sổ: pipeline/lib/nguon-kho.mjs:75 · registry_status · retired,active

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: b92syhp13
  exit_code: 1
  verified_at: 2026-12-20T16:34:35Z
  output: |
    Chưa kết luận: lệnh chạy nền quá 30 phút, chưa có dòng __EXIT, tiến trình vẫn chạy (BLOCKED, không phải kết quả đỏ hay xanh).

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-thuoc-van-hanh-nguon-kho-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-20T16:34:35Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-thuoc-van-hanh-nguon-kho-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-20T16:34:35Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-thuoc-van-hanh-nguon-kho-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2026-12-20T16:34:35Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — không eval feature nào được đo baseline (cả 12 eval máy có baseline n-a), nên chưa xác định được eval nào không phân biệt. Các lệnh suite không liệt kê.

Baseline khong do
- bash _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh NK2-AC-1: bo qua baseline: tep _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh co o cay dang kiem nhung chua co o merge-base 94f2948783a0ba747c49ccac12808437ea566b38 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh NK2-AC-2: bo qua baseline: tep _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh co o cay dang kiem nhung chua co o merge-base 94f2948783a0ba747c49ccac12808437ea566b38 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/thuoc-van-hanh-nguon-kho/probes/unit.sh NK2-AC-3: bo qua baseline: tep _acceptance/thuoc-van-hanh-nguon-kho/probes/unit.sh co o cay dang kiem nhung chua co o merge-base 94f2948783a0ba747c49ccac12808437ea566b38 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh NK2-AC-3: bo qua baseline: tep _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh co o cay dang kiem nhung chua co o merge-base 94f2948783a0ba747c49ccac12808437ea566b38 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/thuoc-van-hanh-nguon-kho/probes/unit.sh NK2-AC-4: bo qua baseline: tep _acceptance/thuoc-van-hanh-nguon-kho/probes/unit.sh co o cay dang kiem nhung chua co o merge-base 94f2948783a0ba747c49ccac12808437ea566b38 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh NK2-AC-4: bo qua baseline: tep _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh co o cay dang kiem nhung chua co o merge-base 94f2948783a0ba747c49ccac12808437ea566b38 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh NK2-AC-5: bo qua baseline: tep _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh co o cay dang kiem nhung chua co o merge-base 94f2948783a0ba747c49ccac12808437ea566b38 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/thuoc-van-hanh-nguon-kho/probes/pham-vi.sh: bo qua baseline: tep _acceptance/thuoc-van-hanh-nguon-kho/probes/pham-vi.sh co o cay dang kiem nhung chua co o merge-base 94f2948783a0ba747c49ccac12808437ea566b38 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh NK2-AC-6: bo qua baseline: tep _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh co o cay dang kiem nhung chua co o merge-base 94f2948783a0ba747c49ccac12808437ea566b38 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/thuoc-van-hanh-nguon-kho/probes/app.sh NK2-AC-7: bo qua baseline: tep _acceptance/thuoc-van-hanh-nguon-kho/probes/app.sh co o cay dang kiem nhung chua co o merge-base 94f2948783a0ba747c49ccac12808437ea566b38 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/thuoc-van-hanh-nguon-kho/probes/app.sh NK2-AC-8: bo qua baseline: tep _acceptance/thuoc-van-hanh-nguon-kho/probes/app.sh co o cay dang kiem nhung chua co o merge-base 94f2948783a0ba747c49ccac12808437ea566b38 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/thuoc-van-hanh-nguon-kho/probes/may-thu.sh: bo qua baseline: tep _acceptance/thuoc-van-hanh-nguon-kho/probes/may-thu.sh co o cay dang kiem nhung chua co o merge-base 94f2948783a0ba747c49ccac12808437ea566b38 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — mọi eval chạy một lần, không eval nào có pass_rate lẫn.

## Iterations

Round 1: BLOCKED — lệnh pipeline_that quá 30 phút chưa có kết quả; ui-check E13 không dựng được bản chạy có CSS nên chưa kiểm được phần hình. Ba lệnh suite (app_ui, pipeline_a, pipeline_b) không gắn eval đã có ca đỏ, ghi ở trên. Chờ chạy lại với thời hạn dài hơn và bản chạy có CSS.

