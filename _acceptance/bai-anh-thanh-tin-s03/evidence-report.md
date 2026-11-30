---
schema_version: 2
feature_slug: bai-anh-thanh-tin-s03
verdict: BLOCKED
failed_evals: ["E10"]
reason: "Lệnh suite pipeline_that (node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that') chạy quá 30 phút chưa xong (31 phút 16 giây), mặc định long_running 30 vì evals.yaml của lần chạy này không khai long_running cho lệnh đó; còn chạy nền (background task br2bc4idn) khi hết thời gian chờ, chưa có dòng kết thúc thật nên không có mã thoát. Không chạy lại, không sửa mã. Cách xử lý: chạy lại với thời gian chờ dài hơn hoặc khai long_running cho pipeline_that."
blocked:
  - cmd: "node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'"
    reason: "Lệnh chạy quá 30 phút chưa xong, khai long_running 30 (mặc định, không tìm thấy khai báo long_running cho lệnh pipeline_that trong evals.yaml của lần chạy này). Lệnh vẫn đang chạy nền (background task br2bc4idn, tiến trình suite-neu-doi.mjs pipeline_that, đã chạy 31 phút 16 giây) khi hết thời gian chờ; chưa có dòng kết thúc nên không có mã thoát thật. Không chạy lại, không git checkout, stash, reset, không sửa mã. Output tạm ở /private/tmp/claude-503/-Users-manhphan-dev-onehub-invest/485c709d-f0cd-43bb-9fc5-f3fe048c040a/tasks/br2bc4idn.output (hiện trống)."
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 63efc1b4a02c1cb66a1a0527e22f4d833620d836
human_signoff:
---

# Evidence Report: bai-anh-thanh-tin-s03

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | script | PASS |
| E7 | AC-7 | script | PASS |
| E8 | AC-8 | script | PASS |
| E9 | AC-9 | judgment | PASS (đề xuất của hội đồng, chờ human_override) |
| E10 | AC-10 | script | FAIL |
| E11 | AC-11 | script | PASS |
| E12 | AC-9 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-bai-anh-thanh-tin-s03-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bai-anh-thanh-tin-s03/probes/db.sh
  verified_at: 2026-11-30T11:58:57Z
  output: |
    db.sh: XANH GT9-AC-1 — 1 ca đạt, 0 ca hỏng (pipeline/tests/bai-anh-thanh-tin.itest.mjs)

- eval: E2
  run_id: minted-bai-anh-thanh-tin-s03-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bai-anh-thanh-tin-s03/probes/db.sh
  verified_at: 2026-11-30T11:58:57Z
  output: |
    db.sh: XANH GT9-AC-2 — 1 ca đạt, 0 ca hỏng (pipeline/tests/bai-anh-thanh-tin.itest.mjs)

- eval: E3
  run_id: minted-bai-anh-thanh-tin-s03-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bai-anh-thanh-tin-s03/probes/db.sh
  verified_at: 2026-11-30T11:58:57Z
  output: |
    db.sh: XANH GT9-AC-3 — 20 ca đạt, 0 ca hỏng (pipeline/lib/bai-anh-thanh-tin.test.mjs)

- eval: E4
  run_id: minted-bai-anh-thanh-tin-s03-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bai-anh-thanh-tin-s03/probes/db.sh
  verified_at: 2026-11-30T11:58:57Z
  output: |
    db.sh: XANH GT9-AC-4 — 1 ca đạt, 0 ca hỏng (pipeline/tests/bai-anh-thanh-tin-s03.itest.mjs)

- eval: E5
  run_id: minted-bai-anh-thanh-tin-s03-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bai-anh-thanh-tin-s03/probes/db.sh
  verified_at: 2026-11-30T11:58:57Z
  output: |
    db.sh: XANH GT9-AC-5 — 1 ca đạt, 0 ca hỏng (pipeline/tests/bai-anh-thanh-tin-s03.itest.mjs)

- eval: E6
  run_id: minted-bai-anh-thanh-tin-s03-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bai-anh-thanh-tin-s03/probes/db.sh
  verified_at: 2026-11-30T11:58:57Z
  output: |
    db.sh: XANH GT9-AC-6 — 2 ca đạt, 0 ca hỏng (pipeline/tests/bai-anh-thanh-tin.itest.mjs)

- eval: E7
  run_id: minted-bai-anh-thanh-tin-s03-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bai-anh-thanh-tin-s03/probes/db.sh
  verified_at: 2026-11-30T11:58:57Z
  output: |
    db.sh: XANH GT9-AC-7 — 5 ca đạt, 0 ca hỏng (pipeline/tests/bai-anh-thanh-tin.itest.mjs)

- eval: E8
  run_id: minted-bai-anh-thanh-tin-s03-E8-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bai-anh-thanh-tin-s03/probes/db.sh
  verified_at: 2026-11-30T11:58:57Z
  output: |
    db.sh: XANH GT9-AC-8 — 1 ca đạt, 0 ca hỏng (pipeline/tests/bai-anh-thanh-tin-s03.itest.mjs)

- eval: E10
  run_id: minted-bai-anh-thanh-tin-s03-E10-r1
  exit_code: 1
  baseline: n-a
  verifier: _acceptance/bai-anh-thanh-tin-s03/probes/do-may-thu.sh
  verified_at: 2026-11-30T11:58:57Z
  output: |
    Tin tồn 15–18/11: 120.
    Tổng tin đọc từ ảnh sống: 948. Đối chứng bỏ bộ chặn: 1370.
    Tin chữ sống: 10305 (tắt) → 10305 (bật); mất 0; cột đổi 0.
    Giờ chạy: tắt 148.7 giây, bật 199.5 giây, chậm thêm 50.8 giây (trần 10).
    Bảng số giá tổng hợp: offer_price_rank 0 ô đổi quá 2%; project_area_band 0; project_source_baseline 0.
    do-may-thu: ĐỎ — chậm thêm 50.8 giây > 10

- eval: E11
  run_id: minted-bai-anh-thanh-tin-s03-E11-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bai-anh-thanh-tin-s03/probes/do-dung.mjs
  verified_at: 2026-11-30T11:58:57Z
  output: |
    do-dung: XANH

- eval: E12
  run_id: minted-bai-anh-thanh-tin-s03-E12-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bai-anh-thanh-tin-s03/probes/luat-7.mjs
  verified_at: 2026-11-30T11:58:57Z
  output: |
    XANH luật 7: câu gốc trên origin/main còn nguyên, phần thêm trong khối LUAT7-GT9, có ROADMAP §3 mục 57 và ADR-0018

### Judgment (E9)

- eval: E9
  judged_by: hội đồng judge (fresh context), đề xuất PASS
  verdict: PASS
  rationale: Ba góc nhìn cùng đọc khối LUAT7-GT9 trong AGENTS.md, ADR-0018 và ROADMAP (§1 mục 2, §3 mục 57).
  votes:
    - domain-correctness: PASS — Chỉ mở một ngoại lệ cho nhãn đọc gộp của bài S03 chỉ có ảnh đi qua bộ luật xác định `bai-anh-thanh-tin.mjs`. Cả ba nêu lời Mạnh «Tự vào kho» (22:23Z 18/11) và mức sai chấp nhận (khoảng 4%, cận trên Wilson 95% không quá 10% trên mẫu 100 tin, vượt thì tắt). Mọi đường khác của luật 7 giữ nguyên, câu gốc (nấc 0–4, không quá nấc 1) còn đủ.
    - operational-feasibility: PASS — Ngoại lệ chỉ cho nhãn đọc gộp của bài chỉ có ảnh qua bộ luật xác định. Mức sai chấp nhận có đủ; các đường khác của luật 7 ghi là giữ nguyên ở cả ba tệp. ADR-0018 mục 7 nói rõ tin chữ không nhận giá trị từ nhãn bài ảnh. Chữ của AGENTS.md và §1 mục 2 ngắn hơn ADR, nhưng §3 mục 57 và ADR bù đủ phần thiếu.
    - spec-alignment: PASS — Cả ba tệp chỉ mở ngoại lệ cho nhãn đọc gộp của bài chỉ có ảnh, ghi lời Mạnh «Tự vào kho» kèm mốc giờ. Mức sai nằm ở AGENTS.md và ADR-0018 cùng ROADMAP mục 57. Luật 7 gốc không bị sửa chữ, khối LUAT7-GT9 chỉ thêm vào.
  human_override:  # chi nguoi ghi

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-bai-anh-thanh-tin-s03-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-11-30T11:58:57Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-bai-anh-thanh-tin-s03-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-11-30T11:58:57Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-bai-anh-thanh-tin-s03-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-11-30T11:58:57Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-bai-anh-thanh-tin-s03-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-11-30T11:58:57Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-bai-anh-thanh-tin-s03-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-11-30T11:58:57Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-bai-anh-thanh-tin-s03-SUITE-test_that-r1
  exit_code: không có (lệnh chưa kết thúc sau 31 phút 16 giây, bị chặn bởi hạn chờ long_running 30)
  verified_at: 2026-11-30T11:58:57Z
  note: BLOCKED, task nền br2bc4idn, output tạm còn trống, không chạy lại.

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-bai-anh-thanh-tin-s03-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-11-30T11:58:57Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-bai-anh-thanh-tin-s03-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-11-30T11:58:57Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — mọi eval feature đều red trên baseline (có phân biệt)

Baseline không đo (mọi eval đều mới, tệp chưa có ở merge-base 71ba3d83bc6fa2ad5b6a66f7c8002aecbc9bd4c5):

- bash _acceptance/bai-anh-thanh-tin-s03/probes/db.sh GT9-AC-1: bo qua baseline: tep _acceptance/bai-anh-thanh-tin-s03/probes/db.sh co o cay dang kiem nhung chua co o merge-base 71ba3d83bc6fa2ad5b6a66f7c8002aecbc9bd4c5 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bai-anh-thanh-tin-s03/probes/db.sh GT9-AC-2: bo qua baseline: tep _acceptance/bai-anh-thanh-tin-s03/probes/db.sh co o cay dang kiem nhung chua co o merge-base 71ba3d83bc6fa2ad5b6a66f7c8002aecbc9bd4c5 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bai-anh-thanh-tin-s03/probes/db.sh GT9-AC-3: bo qua baseline: tep _acceptance/bai-anh-thanh-tin-s03/probes/db.sh co o cay dang kiem nhung chua co o merge-base 71ba3d83bc6fa2ad5b6a66f7c8002aecbc9bd4c5 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bai-anh-thanh-tin-s03/probes/db.sh GT9-AC-4: bo qua baseline: tep _acceptance/bai-anh-thanh-tin-s03/probes/db.sh co o cay dang kiem nhung chua co o merge-base 71ba3d83bc6fa2ad5b6a66f7c8002aecbc9bd4c5 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bai-anh-thanh-tin-s03/probes/db.sh GT9-AC-5: bo qua baseline: tep _acceptance/bai-anh-thanh-tin-s03/probes/db.sh co o cay dang kiem nhung chua co o merge-base 71ba3d83bc6fa2ad5b6a66f7c8002aecbc9bd4c5 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bai-anh-thanh-tin-s03/probes/db.sh GT9-AC-6: bo qua baseline: tep _acceptance/bai-anh-thanh-tin-s03/probes/db.sh co o cay dang kiem nhung chua co o merge-base 71ba3d83bc6fa2ad5b6a66f7c8002aecbc9bd4c5 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bai-anh-thanh-tin-s03/probes/db.sh GT9-AC-7: bo qua baseline: tep _acceptance/bai-anh-thanh-tin-s03/probes/db.sh co o cay dang kiem nhung chua co o merge-base 71ba3d83bc6fa2ad5b6a66f7c8002aecbc9bd4c5 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bai-anh-thanh-tin-s03/probes/db.sh GT9-AC-8: bo qua baseline: tep _acceptance/bai-anh-thanh-tin-s03/probes/db.sh co o cay dang kiem nhung chua co o merge-base 71ba3d83bc6fa2ad5b6a66f7c8002aecbc9bd4c5 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bai-anh-thanh-tin-s03/probes/do-may-thu.sh: bo qua baseline: tep _acceptance/bai-anh-thanh-tin-s03/probes/do-may-thu.sh co o cay dang kiem nhung chua co o merge-base 71ba3d83bc6fa2ad5b6a66f7c8002aecbc9bd4c5 — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/bai-anh-thanh-tin-s03/probes/do-dung.mjs: bo qua baseline: tep _acceptance/bai-anh-thanh-tin-s03/probes/do-dung.mjs co o cay dang kiem nhung chua co o merge-base 71ba3d83bc6fa2ad5b6a66f7c8002aecbc9bd4c5 — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/bai-anh-thanh-tin-s03/probes/luat-7.mjs: bo qua baseline: tep _acceptance/bai-anh-thanh-tin-s03/probes/luat-7.mjs co o cay dang kiem nhung chua co o merge-base 71ba3d83bc6fa2ad5b6a66f7c8002aecbc9bd4c5 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — mọi eval nhiều lần chạy đều đồng đều (không có eval nào chạy nhiều hơn một lần)

## Iterations

Round 1: E10 chạy được nhưng đỏ (chậm thêm 50.8 giây so với trần 10); lệnh suite pipeline_that bị chặn vì chạy quá 30 phút chưa xong. Verdict BLOCKED, cần chạy lại pipeline_that với hạn chờ dài hơn và xử lý E10.
