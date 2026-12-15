---
schema_version: 2
feature_slug: chi-so-muc-gan
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: f606afa5bc43ffd4726e76f94da7869ffd794f82
human_signoff: Mạnh 2026-12-04
---

# Evidence Report: chi-so-muc-gan

Round 5 (chỉ E13, theo lời Mạnh «DA14: vòng 5 chỉ E13»). E13 chạy lại xanh; mười bốn eval còn lại và lệnh suite lấy từ vòng 4 (run_id hậu tố -r4, cùng cây mã d2d75b747).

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
  verifier: config:executors.design.ui_check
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
  run_id: minted-chi-so-muc-gan-E13-r5
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chi-so-muc-gan/probes/db.sh
  verified_at: 2026-12-04T12:38:56Z
  output: |
    Lệnh: bash _acceptance/chi-so-muc-gan/probes/db.sh DA14-AC-2 (trần 20′), 12:38:39Z → 12:38:56Z, tải 4,2
    db-thu: cụm dùng một lần one-invest-db-thu-6202 — dựng cụm + migration 8 s
    ✔ 46% (4 điểm) qua lượt thật: không cảnh báo, status pass
    ✔ đột biến luon-warn đỏ ở chiều pass · ✔ đột biến luon-pass đỏ ở chiều warn
    ✔ lượt do-hang-ngay thật với bảy ngày lịch sử 50% và D−8 100%: dòng D warn, tb7 50, so_ngay 7
    ✔ đột biến lich-su-theo-checked-at đỏ, thông điệp nêu tb7
    ✔ lượt 17:30Z ngày D−1 ghi vào ngày VN D; dòng D−1 giữ nguyên id
    ✔ lệnh thật do-hang-ngay.mjs --write lúc 17:30Z ghi vào ngày VN kế tiếp
    tests 7 · pass 7 · fail 0 · exit 0 — nhật ký trọn: nhat-ky-m5/r5-e13.txt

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
Round 5: chỉ E13 (lời Mạnh). E13 xanh 7/7; E1–E12, E14, E15 và suite lấy từ round 4 → PASS.

## Ghi chú người chạy lượt (vòng 4, M5)

- **Lời cho vòng 4:** Mạnh «DA14: vòng 4» (qua phiên GS khoảng 05:00Z 04/12). Chấm ở d2d75b747, là 38551d2e9 cộng hồ sơ vòng 3; hai commit chỉ khác `_acceptance/chi-so-muc-gan/*`, cây mã như nhau. Không gộp main vào nhánh.
- **Verdict gốc giữ nguyên REJECT.** Workflow chạy 04:57:27Z → khoảng 06:08Z. 14/15 eval PASS, 8/8 lệnh suite xanh (gồm `pipeline_that` qua E15 long_running, 37/37, 04:58:44Z → 05:44Z, `nhat-ky-m5/r4-pipeline-that.txt`). Eval đỏ duy nhất: E13 (AC-2).
- **E13 đỏ trước khi chạm assert:** `db-thu: đã có 2 cụm dùng một lần đang chạy — chờ chỗ`, rồi `Connection terminated unexpectedly`, rồi `dựng DB trống từ migration lỗi (mã 1)`. Lúc ấy M5 có lượt chấm khác chạy chồng, tải một phút lên tới 20,8 lúc 05:52Z (`nhat-ky-m5/r4-tai-may.txt`). Lượt chấm xếp lỗi này là REJECT vì lệnh thoát 1.
- **Chạy lại riêng E13, ngoài Workflow:** cùng lệnh `bash _acceptance/chi-so-muc-gan/probes/db.sh DA14-AC-2`, cùng sha, 06:10:04Z → 06:10:20Z, tải 3,5. Kết quả 7/7 ca qua, exit 0, gồm cả hai đột biến (`luon-warn`, `lich-su-theo-checked-at`). Nhật ký: `nhat-ky-m5/r4-e13-chay-lai.txt`. Lượt chạy lại KHÔNG đổi verdict; quyết dùng nó thế nào là việc của giám sát và Mạnh.
- **Chỗ chấm đủ gói (bài học vòng 3):** trước khi gọi, `pg` nạp được ở app, pipeline, agent, data-api; collector có node_modules; package-lock khớp checkout chính.
- **E11** dùng `oneinvest_dg14`, bản sao TEMPLATE của bản chép máy thu, dựng lại và chạy `do-hang-ngay --write` lúc 04:56Z (`nhat-ky-m5/r4-dung-dg14.txt`), dev server :3462 từ thư mục chấm. Không ghi vào bản chép máy thu.
- **Đầu vào lượt chấm** như vòng 3 (mục (a)–(e) ở trên), chỉ đổi số vòng, sha và thời điểm gọi.

## Ghi chú người chạy lượt (vòng 5, M5)

- **Lời cho vòng 5:** Mạnh «DA14: vòng 5 chỉ E13» (gõ ở phiên GS, GS chuyển nguyên văn 04/12). Chỉ chạy lại E13; không gọi Workflow.
- **Cây mã:** chấm trên bc248981e, chỉ khác d2d75b747 ở `_acceptance/chi-so-muc-gan/*` (`git diff --name-only d2d75b747 HEAD` ngoài `_acceptance/` rỗng). Giữ `verified_commit: d2d75b747…` để mười bốn eval lấy từ vòng 4 cùng một mốc.
- **Lấy từ vòng 4 (không chạy lại):** E1–E12, E14, E15 với run_id `minted-chi-so-muc-gan-E<n>-r4` (E11: `E11-dg14-20261204`), và tám lệnh suite run_id hậu tố `-r4`, gồm `pipeline_that` 37/37 (`nhat-ky-m5/r4-pipeline-that.txt`).
- **E13 chạy trong khe M5 yên:** chờ lượt HT10 của chấm-2 xong và GS chép bản `oneinvest_may_thu` mới (12:35Z) rồi báo «M5 rảnh». E13 không đọc bản chép máy thu (cụm dùng một lần dựng từ migration). 12:38:39Z → 12:38:56Z, tải 4,2, 7/7, exit 0. Nhật ký: `nhat-ky-m5/r5-e13.txt`.
- **Verdict PASS** ghép từ E13 vòng 5 và 14 eval vòng 4. Năm phát hiện của vòng 4 trong `review-findings.md` giữ nguyên, chờ Cổng Bằng chứng định đoạt.


### Re-pin lần 1 — 2026-12-05, do gộp main ff06605ac (CG11) vào nhánh DA14, gỡ xung đột 600_data_flow.sql, ghim lại trên M5
run_id: repin-20261205T040203Z-57488
sha: 655cd1bdbbbdea881220fcca7314f716366bad6a · suites: 8 lệnh exit 0 · evals: 14/14 eval máy đạt kỳ vọng · ngoài làn máy: E11

### Re-pin lần 2 — 2026-12-05, do N1 gộp main 1d0c61b07 (HT10 sync-cloud, E14) vào nhánh DA14, ghim lại trên M5
run_id: repin-20261205T082236Z-40259
sha: f606afa5bc43ffd4726e76f94da7869ffd794f82 · suites: 8 lệnh exit 0 · evals: 14/14 eval máy đạt kỳ vọng · ngoài làn máy: E11
