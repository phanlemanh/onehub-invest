---
schema_version: 2
feature_slug: chi-so-muc-gan
verdict: REJECT
failed_evals: ["E13"]
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: d2d75b747f3117b2be7834c356ef21182d4b5e96
human_signoff:
---

# Evidence Report: chi-so-muc-gan

Round 4. Một eval hỏng: E13 (AC-2). Mười bốn eval còn lại và bảy lệnh suite xanh.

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
| E13 | AC-2 | script | FAIL |
| E14 | AC-5 | script | PASS |
| E15 | AC-8 | test | PASS |

## Evidence

- eval: E1
  run_id: minted-chi-so-muc-gan-E1-r4
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chi-so-muc-gan/probes/db.sh
  verified_at: 2026-12-04T04:57:27.819Z
  output: |
    Ma trận mười một tin qua do-hang-ngay --write trên DB của riêng lượt: xanh.

- eval: E2
  run_id: minted-chi-so-muc-gan-E2-r4
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chi-so-muc-gan/probes/unit.sh
  verified_at: 2026-12-04T04:57:27.819Z
  output: |
    Hàm cảnh báo thuần (ca 44%, 46%, mép 45.0%, đột biến ngưỡng): xanh.

- eval: E3
  run_id: minted-chi-so-muc-gan-E3-r4
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chi-so-muc-gan/probes/unit.sh
  verified_at: 2026-12-04T04:57:27.819Z
  output: |
    Tin chuyển mức và dòng gộp không sinh cảnh báo oan; đối chứng dương có cảnh báo: xanh.

- eval: E4
  run_id: minted-chi-so-muc-gan-E4-r4
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chi-so-muc-gan/probes/unit.sh
  verified_at: 2026-12-04T04:57:27.819Z
  output: |
    Ô nhỏ, chưa đủ ngày, cửa sổ 7 ngày: xanh.

- eval: E5
  run_id: minted-chi-so-muc-gan-E5-r4
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chi-so-muc-gan/probes/db.sh
  verified_at: 2026-12-04T04:57:27.819Z
  output: |
    Chạy lại cùng ngày thay đúng một dòng do1-muc-gan; bốn dòng do1-* khác giữ nguyên; tên nguồn thật bị chặn: xanh.

- eval: E6
  run_id: minted-chi-so-muc-gan-E6-r4
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chi-so-muc-gan/probes/pham-vi.sh
  verified_at: 2026-12-04T04:57:27.819Z
  output: |
    pham-vi: sạch — 73 tệp đổi từ fb0f05c73, không tệp nào thuộc đường cloud hay migration

- eval: E7
  run_id: minted-chi-so-muc-gan-E7-r4
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chi-so-muc-gan/probes/app.sh
  verified_at: 2026-12-04T04:57:27.819Z
  output: |
    Khung «Mức gắn» bảy trạng thái, phần trăm, huy hiệu, liên kết Tabs: xanh.

- eval: E8
  run_id: minted-chi-so-muc-gan-E8-r4
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chi-so-muc-gan/probes/db.sh
  verified_at: 2026-12-04T04:57:27.819Z
  output: |
    with_ward và complete không đếm tin chỉ tới tỉnh; các cột khác giữ nguyên: xanh.

- eval: E9
  run_id: minted-chi-so-muc-gan-E9-r4
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chi-so-muc-gan/probes/app.sh
  verified_at: 2026-12-04T04:57:27.819Z
  output: |
    recordsSql thật: ward null cho tin chỉ tới tỉnh, levelOf xếp B0 và B1 đúng: xanh.

- eval: E10
  run_id: minted-chi-so-muc-gan-E10-r4
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chi-so-muc-gan/probes/may-thu.sh
  verified_at: 2026-12-04T04:57:27.819Z
  output: |
    Bản chép DB máy thu, đối chiếu từng ô với câu SQL đếm độc lập.
    KẾT: KHỚP

- eval: E11
  run_id: E11-dg14-20261204
  exit_code: 0
  baseline: n-a
  verifier: config:design.ui_check
  verified_at: 2026-12-04T04:57:27.819Z
  screenshot: evidence/E11-step1.png
  observed: |
    step1 (1440 sáng, S03): khung «Mức gắn», Tabs S03/S05/S06 chọn S03, Alert «Chưa đủ ngày để cảnh báo (đang có 0)», bảng 10 cột; dòng «Mọi vùng» 10.634 tin, Căn 0,6% 64, Trục 5,9% 627, Toà 28,5% 3.028, Phân khu 16,0% 1.697, Dự án 44,2% 4.696, Phường 0,1% 10, Chỉ tới tỉnh 0,9% 93, Chưa có KV 3,9% 419; chữ rõ, không cắt. step2 (1440 tối, S03): cùng nội dung trên nền tối, chữ sáng đọc rõ, Alert tím tối không mất tương phản. step3 (tối, S06): tab S06 chọn, tab loại gồm Tất cả/Nhà riêng/Căn hộ/Phòng/Mặt bằng/Đất; «Mọi vùng» 166.210, Dự án 9,5% 15.839, Phường 88,7% 147.347, Chưa có KV 1,8% 3.024, các cột Căn-Toà-Phân khu-Tỉnh là «—»; khớp probe. step4 (375 sáng): khung vừa màn hình, tab/Alert xuống dòng, bảng cắt ngang ở cột Toà bên trong khung (cuộn ngang trong khung), dòng Mọi vùng đọc rõ; trang không tràn. step5 (1440 sáng, S06 + Căn hộ): Alert vàng «1 ô tụt … S06 · Hồ Chí Minh · Căn hộ — Dự án trở xuống 39,3% (trung bình 7 ngày 49,0%, −9,7 điểm)»; Tabs S06 và «Căn hộ» được chọn; dòng «Mọi vùng» và «Hồ Chí Minh» có Badge «1 ô tụt»; HCM 36.940 tin, Dự án 39,3% 14.532, Phường 60,7% 22.408.
  network_observed: clean

- eval: E12
  run_id: minted-chi-so-muc-gan-E12-r4
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chi-so-muc-gan/probes/design-gate.sh
  verified_at: 2026-12-04T04:57:27.819Z
  output: |
    design-gate (jsdom) trên từng tệp giao diện của khung «Mức gắn»: không hex thô, không lỗi a11y P0.
    Mã chạy gốc: design-gate-7120aaebb9, design-gate-9596f69e13.

- eval: E13
  run_id: minted-chi-so-muc-gan-E13-r4
  exit_code: 1
  baseline: n-a
  verifier: _acceptance/chi-so-muc-gan/probes/db.sh
  verified_at: 2026-12-04T04:57:27.819Z
  output: |
    db-thu: đã có 2 cụm dùng một lần đang chạy — chờ chỗ (tối đa 900s)
    Error: Connection terminated unexpectedly (app/node_modules/pg/lib/client.js)
    db-thu: dựng DB trống từ migration lỗi
    Lệnh dừng trước khi chạm vào assert của AC-2: lỗi dựng DB riêng lượt, chưa có kết luận về hành vi cảnh báo. Cần chạy lại khi chỗ trống.

- eval: E14
  run_id: minted-chi-so-muc-gan-E14-r4
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chi-so-muc-gan/probes/db.sh
  verified_at: 2026-12-04T04:57:27.819Z
  output: |
    localReadSql của sync-cloud có dòng do1-muc-gan, băm detail trước và sau bằng nhau; dòng s03-moc-ngay không có trong tập (đối chứng): xanh.

- eval: E15
  run_id: minted-chi-so-muc-gan-E15-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-04T04:57:27.819Z
  output: |
    Bộ pipeline trên dữ liệu thật xanh trên bản chép của riêng lượt.

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-chi-so-muc-gan-E15-r4
  exit_code: 0
  verified_at: 2026-12-04T04:57:27.819Z

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-chi-so-muc-gan-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r4
  exit_code: 0
  verified_at: 2026-12-04T04:57:27.819Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-chi-so-muc-gan-SUITE-lint-r4
  exit_code: 0
  verified_at: 2026-12-04T04:57:27.819Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-chi-so-muc-gan-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r4
  exit_code: 0
  verified_at: 2026-12-04T04:57:27.819Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-chi-so-muc-gan-SUITE-test_a-r4
  exit_code: 0
  verified_at: 2026-12-04T04:57:27.819Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-chi-so-muc-gan-SUITE-test_b-r4
  exit_code: 0
  verified_at: 2026-12-04T04:57:27.819Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-chi-so-muc-gan-SUITE-test_lint_rules-r4
  exit_code: 0
  verified_at: 2026-12-04T04:57:27.819Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-chi-so-muc-gan-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r4
  exit_code: 0
  verified_at: 2026-12-04T04:57:27.819Z

Lệnh hỏng không gắn eval: không có. Lệnh hỏng duy nhất (probes/db.sh DA14-AC-2) thuộc E13.

## Known limits

## Ngoài hợp đồng

## Analyst

carried từ round 2 — baseline không đo lại round này. Trường baseline của từng eval ghi n-a vì round này không đo.

Eval không phân biệt (xanh cả hai phía): không có.

## Variance

none — mọi eval chạy một lần, kết quả xác định; không có eval phương sai.

## Iterations

Round 3: REJECT vì chỗ chấm trên M5 thiếu gói data-api (commit d2d75b747); app_ui chạy lại xanh.
Round 4: E13 hỏng — probe db.sh DA14-AC-2 không dựng được DB riêng lượt (hai cụm dùng một lần đang chiếm chỗ, kết nối bị cắt); chưa chạm assert AC-2. Trả về chạy lại khi chỗ trống. Các eval và suite còn lại xanh.

## Ghi chú người chạy lượt (vòng 4, M5)

- **Lời cho vòng 4:** Mạnh «DA14: vòng 4» (qua phiên GS khoảng 05:00Z 04/12). Chấm ở d2d75b747, là 38551d2e9 cộng hồ sơ vòng 3; hai commit chỉ khác `_acceptance/chi-so-muc-gan/*`, cây mã như nhau. Không gộp main vào nhánh.
- **Verdict gốc giữ nguyên REJECT.** Workflow chạy 04:57:27Z → khoảng 06:08Z. 14/15 eval PASS, 8/8 lệnh suite xanh (gồm `pipeline_that` qua E15 long_running, 37/37, 04:58:44Z → 05:44Z, `nhat-ky-m5/r4-pipeline-that.txt`). Eval đỏ duy nhất: E13 (AC-2).
- **E13 đỏ trước khi chạm assert:** `db-thu: đã có 2 cụm dùng một lần đang chạy — chờ chỗ`, rồi `Connection terminated unexpectedly`, rồi `dựng DB trống từ migration lỗi (mã 1)`. Lúc ấy M5 có lượt chấm khác chạy chồng, tải một phút lên tới 20,8 lúc 05:52Z (`nhat-ky-m5/r4-tai-may.txt`). Lượt chấm xếp lỗi này là REJECT vì lệnh thoát 1.
- **Chạy lại riêng E13, ngoài Workflow:** cùng lệnh `bash _acceptance/chi-so-muc-gan/probes/db.sh DA14-AC-2`, cùng sha, 06:10:04Z → 06:10:20Z, tải 3,5. Kết quả 7/7 ca qua, exit 0, gồm cả hai đột biến (`luon-warn`, `lich-su-theo-checked-at`). Nhật ký: `nhat-ky-m5/r4-e13-chay-lai.txt`. Lượt chạy lại KHÔNG đổi verdict; quyết dùng nó thế nào là việc của giám sát và Mạnh.
- **Chỗ chấm đủ gói (bài học vòng 3):** trước khi gọi, `pg` nạp được ở app, pipeline, agent, data-api; collector có node_modules; package-lock khớp checkout chính.
- **E11** dùng `oneinvest_dg14`, bản sao TEMPLATE của bản chép máy thu, dựng lại và chạy `do-hang-ngay --write` lúc 04:56Z (`nhat-ky-m5/r4-dung-dg14.txt`), dev server :3462 từ thư mục chấm. Không ghi vào bản chép máy thu.
- **Đầu vào lượt chấm** như vòng 3 (mục (a)–(e) ở trên), chỉ đổi số vòng, sha và thời điểm gọi.
