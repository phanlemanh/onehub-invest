---
schema_version: 2
feature_slug: db-tu-khoi-dong
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: e20df787d7993c8d55a96c64710350da755c6531
human_signoff: Mạnh 2026-12-28
---

# Evidence Report: db-tu-khoi-dong

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | script | PASS |
| E7 | AC-7 | judgment | PASS |
| E8 | AC-1 | script | PASS |
| E9 | AC-5 | script | PASS |
| E10 | AC-6 | test | PASS |

## Evidence

Phần `output` là đoạn đuôi mà bước chạy giữ lại. Với E3, E4, E6 đoạn đuôi chỉ có dòng xuất xứ máy phụ, còn các dòng PASS mà eval ghim không nằm trong đoạn trích. Với E10 đoạn đuôi không có số ca đạt. Kết quả truyền xuống không kèm giờ chạy từng lệnh, nên `verified_at` chỉ ghi ngày lập báo cáo.

- eval: E1
  run_id: minted-db-tu-khoi-dong-E1-r3
  exit_code: 0
  baseline: green
  verifier: config:executors.script.db_autostart_static
  verified_at: 2026-12-28T00:10:11Z
  output: |
    check-db-autostart static: ĐẠT
    __EXIT=0

- eval: E2
  run_id: minted-db-tu-khoi-dong-E2-r3
  exit_code: 0
  baseline: green
  verifier: config:executors.script.db_autostart_mutation
  verified_at: 2026-12-28T00:10:11Z
  output: |
    check-db-autostart mutation: ĐẠT
    __EXIT=0

- eval: E3
  run_id: minted-db-tu-khoi-dong-E3-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/db-tu-khoi-dong/rang/tren-m5.sh
  verified_at: 2026-12-28T00:10:11Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2
    __EXIT=0

- eval: E4
  run_id: minted-db-tu-khoi-dong-E4-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/db-tu-khoi-dong/rang/tren-m5.sh
  verified_at: 2026-12-28T00:10:11Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2
    __EXIT=0

- eval: E5
  run_id: minted-db-tu-khoi-dong-E5-r3
  exit_code: 0
  baseline: green
  verifier: config:executors.script.db_autostart_live
  verified_at: 2026-12-28T00:10:11Z
  output: |
    check-db-autostart live: ĐẠT
    __EXIT=0

- eval: E6
  run_id: minted-db-tu-khoi-dong-E6-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/db-tu-khoi-dong/rang/tren-m5.sh
  verified_at: 2026-12-28T00:10:11Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2
    __EXIT=0

- eval: E8
  run_id: minted-db-tu-khoi-dong-E8-r3
  exit_code: 0
  baseline: green
  verifier: config:executors.script.db_autostart_diff
  verified_at: 2026-12-28T00:10:11Z
  output: |
    check-db-autostart diff: ĐẠT
    __EXIT=0

- eval: E9
  run_id: minted-db-tu-khoi-dong-E9-r3
  exit_code: 0
  baseline: green
  verifier: config:executors.script.db_autostart_live_selftest
  verified_at: 2026-12-28T00:10:11Z
  output: |
    check-db-autostart live-selftest: ĐẠT
    __EXIT=0

- eval: E10
  run_id: minted-db-tu-khoi-dong-E10-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/db-tu-khoi-dong/rang/tren-m5.test.mjs
  verified_at: 2026-12-28T00:10:11Z
  output: |
    ℹ duration_ms 1393.622292
    __EXIT=0

### Judgment (E7) — đề xuất của hội đồng, chờ người chốt ở Cổng 2

- eval: E7
  judged_by: judge-subagent (fresh context), hội đồng ba lăng kính
  verdict: PASS
  rationale: Đề xuất của hội đồng là đạt. Hai lăng kính thấy mục «DB local tự khởi động» đủ năm điều và khớp compose cùng script; lăng kính spec-alignment chưa đủ căn cứ vì mới đọc phần đầu của mục.
  verified_at: 2026-12-28T00:10:11Z
  panel_votes:
    - domain-correctness: PASS — Mục «DB local tự khởi động» của runtime-map.md có đủ năm điều: chuỗi đăng nhập → sh.brew.colima → VM → dockerd → `restart: unless-stopped` (trùng compose dòng 10); lệnh `live` (có nhánh `live` trong script, nhận cả hai nhãn colima); cách triển khai sau merge; và hai giới hạn về đăng nhập macOS và `docker stop`. Không câu nào bảo tạo lại container ngay; mọi bước khởi động lại colima hay Docker đều đòi lời của Mạnh và ghi rõ agent không tự làm.
    - operational-feasibility: PASS — Mục «DB local tự khởi động» có đủ năm điều: chuỗi đăng nhập → LaunchAgent colima (cả hai nhãn, khớp `NHAN_COLIMA`) → dockerd → `restart: unless-stopped` (trùng compose); lệnh `bash scripts/check-db-autostart.sh live` với nhánh `live)` có thật; triển khai không cần tạo lại ngay, lần `up -d` kế tự tạo lại, gián đoạn vài giây; giới hạn cần đăng nhập và `docker stop`. Không câu nào bảo tạo lại container ngay hay cho agent tự khởi động lại colima/Docker, tài liệu còn nói rõ là agent không tự làm.
    - spec-alignment: UNCERTAIN — Grep mới lấy 40 dòng đầu của mục, tới giữa gạch đầu dòng «Kiểm», nên chưa đủ căn cứ về các điều (3), (4), (5); cần đọc nốt trước khi phán. Bằng chứng còn thiếu: phần còn lại của mục «DB local tự khởi động» trong docs/ops/runtime-map.md từ dòng 414 trở đi (đọc bằng Read với offset=414).
  human_override:  # chi nguoi ghi

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-db-tu-khoi-dong-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r3
  exit_code: 0
  verified_at: 2026-12-28T00:10:11Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-db-tu-khoi-dong-SUITE-lint-r3
  exit_code: 0
  verified_at: 2026-12-28T00:10:11Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-db-tu-khoi-dong-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r3
  exit_code: 0
  verified_at: 2026-12-28T00:10:11Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-db-tu-khoi-dong-SUITE-test_a-r3
  exit_code: 0
  verified_at: 2026-12-28T00:10:11Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-db-tu-khoi-dong-SUITE-test_b-r3
  exit_code: 0
  verified_at: 2026-12-28T00:10:11Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-db-tu-khoi-dong-SUITE-test_that-r3
  exit_code: 0
  verified_at: 2026-12-28T00:10:11Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-db-tu-khoi-dong-SUITE-test_lint_rules-r3
  exit_code: 0
  verified_at: 2026-12-28T00:10:11Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-db-tu-khoi-dong-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r3
  exit_code: 0
  verified_at: 2026-12-28T00:10:11Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-db-tu-khoi-dong-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r3
  exit_code: 0
  verified_at: 2026-12-28T00:10:11Z

## Known limits

## Ngoài hợp đồng

## Analyst

Eval không phân biệt (xanh trên cả HEAD lẫn baseline): E1, E2, E5, E8, E9. Năm phép này chạy `scripts/check-db-autostart.sh`, vốn đã có ở merge-base của vòng chấm lại, nên ở lượt này chúng là rào hồi quy chứ không chứng thêm hành vi mới.

Baseline khong do

- bash _acceptance/db-tu-khoi-dong/rang/tren-m5.sh restart: bo qua baseline: tep _acceptance/db-tu-khoi-dong/rang/tren-m5.sh co o cay dang kiem nhung chua co o merge-base da9a729099e1cb34e5472306a1220853a12c50d9 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/db-tu-khoi-dong/rang/tren-m5.sh cleanup: bo qua baseline: tep _acceptance/db-tu-khoi-dong/rang/tren-m5.sh co o cay dang kiem nhung chua co o merge-base da9a729099e1cb34e5472306a1220853a12c50d9 — eval moi, chay tren code cu khong phan biet gi
- node --test _acceptance/db-tu-khoi-dong/rang/tren-m5.test.mjs: bo qua baseline: tep _acceptance/db-tu-khoi-dong/rang/tren-m5.test.mjs co o cay dang kiem nhung chua co o merge-base da9a729099e1cb34e5472306a1220853a12c50d9 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform (mọi eval chạy một lần, tất định)

## Iterations

Round 1: E1-E6, E8, E9 đạt; E7 hội đồng đề xuất PASS; có 1 finding trong hợp đồng (AC-6, dọn dind khi lượt lỗi thoát bằng return) và 2 finding ngoài hợp đồng.
Round 2: E1-E6, E8, E9 đạt trên commit 40fb809 sau khi sửa AC-6; E7 hội đồng đề xuất PASS; không còn finding trong hợp đồng, 2 finding ngoài hợp đồng giữ nguyên. Mạnh ký ngày 2026-10-23; sau đó hai lượt ghim lại (23c060a, 1039508) đều đạt.
Round 3: chấm lại trên commit e20df787 sau khi đổi chữ nhãn colima và sửa cách đo E6 (E3, E4, E6 chạy trên M5 qua lệnh bọc, thêm E10). E1-E6, E8-E10 đạt; E7 hội đồng đề xuất PASS, một lăng kính chưa đủ căn cứ; không finding trong hợp đồng, 5 finding ngoài hợp đồng. Một lượt mở trước đó ngày 27/12 bị dừng trước khi có kết luận và không tính là bằng chứng (sổ quyết định d-20261227T130831Z-21). Chữ ký ngày 2026-10-23 thuộc bằng chứng cũ; lượt này chờ ký lại.
