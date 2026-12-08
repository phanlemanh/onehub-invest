---
schema_version: 2
feature_slug: lop-bai-dang-chung
verdict: REJECT
failed_evals: ["E13c"]
reason: "REJECT theo phán GS 08/12, lý do trong hợp đồng. AC-5: napTapDoc (pipeline/lib/vlm-anh.mjs:166) nạp bài bằng loadStgPosts không có album_meta và không gọi kemAlbum(docAlbum), nên đường đọc ảnh bằng model chạy mù album (không ảnh nào mang cach album; ảnh album xa bài chữ rơi thành chi-anh-khong-gan). AC-10 (E13c): pipeline_b đỏ hai ca cũ GHEP-AC-3 và PL46-AC-6 mà nhánh đổi vlm-anh.mjs và luật ghép phải cập nhật cùng. Ca đỏ của E13b (thuoc-tinh-s06-nguon-khac, chặn phạm vi nhánh của TS1) là lỗi ngoài hợp đồng, do nền nhánh b53155a3 chưa có #725; không tính vào lý do REJECT."
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 57a27d27f3af361086d3e7d78b5dae27928690ca
human_signoff:
---

# Evidence Report: lop-bai-dang-chung

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E3 | AC-2 | test | PASS |
| E4 | AC-3 | test | PASS |
| E7 | AC-6 | test | PASS |
| E8 | AC-7 | test | PASS |
| E12 | AC-10 | test | PASS |
| E13b | AC-10 | test | đỏ một ca ngoài hợp đồng (TS1, nền chưa có #725) |
| E13c | AC-10 | test | FAIL |

## Evidence

- eval: E1
  run_id: minted-lop-bai-dang-chung-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/lop-bai-dang-chung/probes/lan-dang-don-vi.sh
  verified_at: 2026-12-08T06:03:39Z
  output: |
    E1/E4 xanh · chiều đỏ đúng (ô hoà hai phía đỏ trên bản đột biến)

- eval: E4
  run_id: minted-lop-bai-dang-chung-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/lop-bai-dang-chung/probes/lan-dang-don-vi.sh
  verified_at: 2026-12-08T06:03:39Z
  output: |
    E1/E4 xanh · chiều đỏ đúng (ô hoà hai phía đỏ trên bản đột biến)

- eval: E3
  run_id: minted-lop-bai-dang-chung-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/lop-bai-dang-chung/probes/lan-dang-album.sh
  verified_at: 2026-12-08T06:03:39Z
  output: |
    E3 xanh · chiều đỏ đúng (ô album vắt hai bài chữ đỏ trên bản đột biến)

- eval: E7
  run_id: minted-lop-bai-dang-chung-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/lop-bai-dang-chung/probes/gan-nhan.sh
  verified_at: 2026-12-08T06:03:39Z
  output: |
    E7 xanh · chiều đỏ đúng

- eval: E8
  run_id: minted-lop-bai-dang-chung-E8-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/lop-bai-dang-chung/probes/the-app.sh
  verified_at: 2026-12-08T06:03:39Z
  output: |
    E8 xanh · chiều đỏ đúng (lát cũ hiện album → đỏ; mã bài vào data-* → đỏ, ghim post_id)

- eval: E12
  run_id: minted-lop-bai-dang-chung-E12-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/lop-bai-dang-chung/probes/khong-cot-album.sh
  verified_at: 2026-12-08T06:03:39Z
  output: |
    E12 xanh · chiều đỏ đúng

- eval: E13b
  run_id: minted-lop-bai-dang-chung-E13b-r1
  exit_code: 1
  baseline: red
  verifier: config:executors.suite.pipeline_a
  verified_at: 2026-12-08T06:03:39Z
  output: |
    tests 524 · pass 502 · fail 1 · skipped 21
    failing: scripts/thuoc-tinh-s06-nguon-khac.test.mjs «nhánh không sửa bộ đọc hay transform của S03, S05»
    AssertionError: nhánh sửa tệp của nguồn khác: pipeline/transform-media.mjs

- eval: E13c
  run_id: r1-l7-1-20261208060339
  exit_code: 1
  baseline: red
  verifier: config:executors.suite.pipeline_b
  verified_at: 2026-12-08T06:03:39Z
  output: |
    failing: GHEP-AC-3 anh_refs theo thoi gian khi nguoc thu tu ma — đột biến phải trúng đúng dòng sắp
    failing: PL46-AC-6 parsePost và laYeuCau đọc chữ kiểu y như trước PL46 — đường gọi đổi so với trước PL46: pipeline/lib/vlm-anh.mjs

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-lop-bai-dang-chung-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-08T06:03:39Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-lop-bai-dang-chung-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-08T06:03:39Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-lop-bai-dang-chung-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-08T06:03:39Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-lop-bai-dang-chung-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-08T06:03:39Z

## Bàn đo trên M5

- Chấm trên M5 ở mã 57a27d27f3af361086d3e7d78b5dae27928690ca, lượt kit `wf_11163124-e44` (vòng 1, --no-carry), mở 07:15Z ngày 08/12 lúc tải 1′ khoảng 2 (GS đo, cho chạy); diffBase là điểm tách khỏi main b53155a3b. VHZ4 chạy song song từ 07:20Z.
- Hợp đồng trên nhánh lúc chấm vẫn ghi `status: approved`, chưa sang `implemented`; chấm theo lời giao của GS.
- Lượt kit chạy E1, E3, E4, E7, E8, E12, E13b, E13c và sáu lệnh suite (agent, app, pipeline_a, pipeline_b, ui_lint_rules, portal_static). Tách khỏi lượt kit theo luật tải M5: E2, E5, E6 (cùng lệnh với E5), E10, E11, E13d (pipeline_that) chạy tay qua cổng tải sau lượt kit, dòng eval-tay ghi vào run-log khi từng eval xong; E9 (giao diện) và E13a (app_ui) chờ khe app_ui, chưa chạy ở vòng này.
- Kết quả các eval chạy tay sau verdict là thông tin cho bên làm, không phải bằng chứng cho vòng 2 trừ khi đúng luật carry (GS 08/12).

## Known limits

## Ngoài hợp đồng

## Analyst

none — moi eval feature deu red tren baseline (co phan biet)

Baseline khong do:
- bash _acceptance/lop-bai-dang-chung/probes/lan-dang-don-vi.sh: bo qua baseline: tep _acceptance/lop-bai-dang-chung/probes/lan-dang-don-vi.sh co o cay dang kiem nhung chua co o merge-base b53155a3bf4163f9a25d9ab8dd1410fa7aed1950 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/lop-bai-dang-chung/probes/lan-dang-album.sh: bo qua baseline: tep _acceptance/lop-bai-dang-chung/probes/lan-dang-album.sh co o cay dang kiem nhung chua co o merge-base b53155a3bf4163f9a25d9ab8dd1410fa7aed1950 — eval moi, chay tren code cu khong phan biet gi
- GT2_NGUON=oneinvest_may_thu bash _acceptance/lop-bai-dang-chung/probes/gan-nhan.sh: bo qua baseline: tep _acceptance/lop-bai-dang-chung/probes/gan-nhan.sh co o cay dang kiem nhung chua co o merge-base b53155a3bf4163f9a25d9ab8dd1410fa7aed1950 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/lop-bai-dang-chung/probes/the-app.sh: bo qua baseline: tep _acceptance/lop-bai-dang-chung/probes/the-app.sh co o cay dang kiem nhung chua co o merge-base b53155a3bf4163f9a25d9ab8dd1410fa7aed1950 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/lop-bai-dang-chung/probes/khong-cot-album.sh: bo qua baseline: tep _acceptance/lop-bai-dang-chung/probes/khong-cot-album.sh co o cay dang kiem nhung chua co o merge-base b53155a3bf4163f9a25d9ab8dd1410fa7aed1950 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Iterations

Vòng 1 ở 57a27d27f: E1, E3, E4, E7, E8, E12 thoát 0. REJECT theo phán GS 08/12 với lý do trong hợp đồng: AC-5 (napTapDoc nạp bài không có album, vlm-anh.mjs:166) và AC-10 (E13c: pipeline_b đỏ GHEP-AC-3, PL46-AC-6, hai ca cũ nhánh phải cập nhật). Ba phép đo yếu (E12 chỉ chạy trên client giả, ma trận E1 chỉ 12 ca điểm, E6 «nguồn ghép khớp» chỉ kiểm thuộc tập) là mục phải sửa, ghi ở review-findings.md. E13b đỏ một ca do TS1, ngoài hợp đồng. Trả bên làm GT2; vòng 2 lấy nền có #725.
