---
schema_version: 2
feature_slug: mot-can-nha-bao-so-lech
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 0f37361199d24c0c1a529f9225fc0fea27ebe94b
human_signoff: Mạnh 2026-12-23
---

# Evidence Report: mot-can-nha-bao-so-lech

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | ui-check | PASS |
| E6 | AC-2 | test | PASS |

## Evidence

- eval: E1
  run_id: minted-mot-can-nha-bao-so-lech-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/mot-can-nha-bao-so-lech/rang/chay.sh
  verified_at: 2026-12-22T12:20:48Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4

    __EXIT=0

- eval: E2
  run_id: minted-mot-can-nha-bao-so-lech-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/mot-can-nha-bao-so-lech/rang/chay.sh
  verified_at: 2026-12-22T12:20:48Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4

    __EXIT=0

- eval: E3
  run_id: minted-mot-can-nha-bao-so-lech-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/mot-can-nha-bao-so-lech/rang/chay.sh
  verified_at: 2026-12-22T12:20:48Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4

    __EXIT=0

- eval: E4
  run_id: minted-mot-can-nha-bao-so-lech-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/mot-can-nha-bao-so-lech/rang/chay.sh
  verified_at: 2026-12-22T12:20:48Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4

    __EXIT=0

- eval: E5
  run_id: 20261222122048
  exit_code: 0
  baseline: n-a
  verifier: config:executors.design.ui_check
  verified_at: 2026-12-22T12:20:48Z
  screenshot: evidence/E5-step1.png
  observed: |
    Đã mở cả 15 ảnh bằng Read.
    step1 (Tổng, lệch, 1280 sáng): khối Một Căn Nhà ngày đo 2026-12-22. Nhãn vàng 'Lệch tự soát' kèm 'Tổng các ô theo khu vực khác số chung' đứng ngay dưới Toà 75,0% (3/4), dưới dòng '1 cặp nghi...' của Tách nhầm, dưới S03 '6 ngày (2 tin)', S05 và S06 'không có tin rời chào'. Bảng theo nguồn: S03, S05, S06 đều có nhãn ở ô Nguồn; số (2/0/0, tồn đọng 0/0/3, 33 ngày · 45 ngày) đọc đủ. Căn, Trục, Gộp nhầm, Tuần trước không nhãn. Không chữ đè.
    step2 (cùng trạng thái, tối): cùng 8 nhãn, nền đen, nhãn vàng và chữ xám đọc rõ.
    step3 (Tổng, 390): trang không tràn. Nhãn Tách nhầm và ba nguồn hiện đủ. Nhãn ở cột Tuần này bị khung bảng cắt một phần ('Lệ', 'Tổn') vì bảng cuộn ngang.
    step3-cuon-phai: cuộn hết thấy Tuần trước, Chênh, Trễ, Tồn đọng, Tuổi; không nhãn lệch ở các cột này. Chỉ còn đuôi 'ung' của dòng tên phép soát ở mép trái do cuộn.
    step4 (Phường/xã, 1280 sáng): nhãn ở đầu cột Mẫu soát ('Toà: ...'), Cặp nghi tách, Rời chào và Tồn đọng ('S03, S05, S06: ...'). Gắn đúng và Cặp cùng căn không nhãn. Số 2/1/1/4/3 đọc được. Cột Tồn đọng bị cắt ở mép phải khung.
    step5 (Phường/xã, tối): giống step4, đọc rõ.
    step6 (Phường/xã, 390): thấy cột Mẫu soát có nhãn và 'Toà: ...', số 2/2/0 ngay dưới, không đè.
    step6-cuon-phai: cột Tồn đọng có nhãn 'S03, S05, S06: ...', số 3/—/0.
    step7 (Toà, 1280 sáng): nhãn ở Mẫu soát, Cặp nghi tách, Rời chào, Tồn đọng (bị cắt mép phải); bảng Theo trục có nhãn ở Mẫu soát, Gắn đúng không nhãn. Số theo toà đọc đủ.
    step8 (khớp, 1280 sáng): cả hai bảng không có nhãn lệch nào, số như cũ, 'chưa soát' vẫn hiện.
    step9 (khớp, tối): không nhãn, đọc rõ.
    step10 và step10-cuon-phai (khớp, 390): không nhãn nào ở cả hai vị trí cuộn, trang không tràn.
    step11 (lệch, 390, cuộn tới cột Tuần này): thấy trọn nhãn và tên phép soát sát đúng Toà, S03, S05, S06; số 75,0% và 6 ngày đọc được.
    step12 (Phường/xã, 1280, cuộn hết phải): cột Tồn đọng hiện đủ nhãn, tên phần lệch và số 3/—/0.
  network_observed: no-app-traffic
  output: |
    Console: 0 error, mỗi lượt 1 warning preload font CSS. Requests: chỉ tài nguyên tĩnh, không có fetch/XHR.
    Ghi chú (không tính fail): ở 1280 px, bảng Phường/xã (1105/958) và Toà (1096/958) phải cuộn ngang trong khung, nên đầu cột Tồn đọng bị cắt ở vị trí mặc định. Cuộn hết thì thấy đủ nhãn và số (step12). Ở 390 px, nhãn của cột Tuần này chỉ thấy trọn sau khi cuộn bảng (step11).
    Frame (thư mục .acceptance-runs/mot-can-nha-bao-so-lech/s4-ui/20261222122048/): E5-step1.png, E5-step2.png, E5-step3.png, E5-step3-cuon-phai.png, E5-step4.png, E5-step5.png, E5-step6.png, E5-step6-cuon-phai.png, E5-step7.png, E5-step8.png, E5-step9.png, E5-step10.png, E5-step10-cuon-phai.png, E5-step11.png, E5-step12.png; E5-network.txt.

- eval: E6
  run_id: minted-mot-can-nha-bao-so-lech-E6-r1
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-22T12:20:48Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4

    __EXIT=0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-mot-can-nha-bao-so-lech-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-22T12:20:48Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-mot-can-nha-bao-so-lech-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-22T12:20:48Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-mot-can-nha-bao-so-lech-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-12-22T12:20:48Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-mot-can-nha-bao-so-lech-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-22T12:20:48Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-mot-can-nha-bao-so-lech-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-22T12:20:48Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-mot-can-nha-bao-so-lech-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-22T12:20:48Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-mot-can-nha-bao-so-lech-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-22T12:20:48Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-mot-can-nha-bao-so-lech-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2026-12-22T12:20:48Z

## Known limits

## Ngoài hợp đồng

Năm mục ngoài hợp đồng chờ người quyết ở Cổng Bằng chứng; chi tiết và đề xuất ở review-findings.md.

## Analyst

none — moi eval feature deu red tren baseline (co phan biet)

Phạm vi của câu trên: danh sách eval xanh cả hai phía rỗng. Chỉ E6 (eval hạ tầng) đo được baseline và ra red; E1–E4 và E5 là n-a, nên chưa có số đo A/B nào cho chúng.

Đuôi đầu ra lưu cho E1–E4 và E6 chỉ có dòng xuất xứ máy phụ và mã thoát. Số ca và các dòng đếm mà evals.yaml mô tả không hiện trong báo cáo này.

### Baseline khong do

- bash _acceptance/mot-can-nha-bao-so-lech/rang/chay.sh AC-1: bo qua baseline: tep _acceptance/mot-can-nha-bao-so-lech/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 619e2029c0702043d16e689b6f46f8332a2d6d20 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/mot-can-nha-bao-so-lech/rang/chay.sh AC-2: bo qua baseline: tep _acceptance/mot-can-nha-bao-so-lech/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 619e2029c0702043d16e689b6f46f8332a2d6d20 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/mot-can-nha-bao-so-lech/rang/chay.sh AC-3: bo qua baseline: tep _acceptance/mot-can-nha-bao-so-lech/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 619e2029c0702043d16e689b6f46f8332a2d6d20 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/mot-can-nha-bao-so-lech/rang/chay.sh AC-4: bo qua baseline: tep _acceptance/mot-can-nha-bao-so-lech/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 619e2029c0702043d16e689b6f46f8332a2d6d20 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — moi multi-run eval deu dong nhat (khong eval nao chay nhieu lan).

## Iterations

Round 1: E1–E6 và tám lệnh suite đều đạt; không eval nào phải trả về bước viết mã.

Giờ ở các dòng verified_at là mốc khởi lượt chấm (invokedAt trong s4-args.json); giờ riêng của từng lệnh không ghi được.

### Re-pin lần 1 — 2026-12-23, do lấy main 10fe98185 có HT80 và VH3; DO4 đổi bốn tệp trong vùng DO2; chạy trên M5
run_id: repin-20261223T014241Z-50469
sha: 0f37361199d24c0c1a529f9225fc0fea27ebe94b · suites: 9 lệnh exit 0 · evals: 5/5 eval máy đạt kỳ vọng · ngoài làn máy: E5 · AC không có chốt máy: AC-5 · giữ theo phần đổi từ 0be377d (paths không giao phần đổi, không chạy lại): E1←minted-mot-can-nha-bao-so-lech-E1-r1, E2←minted-mot-can-nha-bao-so-lech-E2-r1, E3←minted-mot-can-nha-bao-so-lech-E3-r1, E4←minted-mot-can-nha-bao-so-lech-E4-r1 · chạy lại theo phần đổi: E6 (lệnh trùng một suite chung — suite luôn chạy)
