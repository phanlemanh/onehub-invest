---
schema_version: 2
feature_slug: bai-anh-thanh-tin-s03
verdict: REJECT
failed_evals: ["E3","E8"]
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 8a1f4a23283b9b976f0d47223907e82355ebfe17
human_signoff:
---

# Evidence Report: bai-anh-thanh-tin-s03

Round 2. Hai eval máy đỏ (E3, E8), nên kết luận là REJECT. Mười eval máy còn lại xanh, E9 chỉ có đề xuất của hội đồng, chưa có chữ ký người.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | FAIL |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | script | PASS |
| E7 | AC-7 | script | PASS |
| E8 | AC-8 | script | FAIL |
| E9 | AC-9 | judgment | PASS (đề xuất của hội đồng, chờ human_override) |
| E10 | AC-10 | script | PASS |
| E11 | AC-11 | script | PASS |
| E12 | AC-9 | script | PASS |
| E13 | AC-2 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-bai-anh-thanh-tin-s03-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bai-anh-thanh-tin-s03/probes/db.sh
  verified_at: 2026-11-30T14:25:28Z
  output: |
    db.sh: XANH GT9-AC-1 — 1 ca đạt, 0 ca hỏng (pipeline/tests/bai-anh-thanh-tin.itest.mjs)

- eval: E2
  run_id: minted-bai-anh-thanh-tin-s03-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bai-anh-thanh-tin-s03/probes/db.sh
  verified_at: 2026-11-30T14:25:28Z
  output: |
    db.sh: XANH GT9-AC-2 — 1 ca đạt, 0 ca hỏng (pipeline/tests/bai-anh-thanh-tin.itest.mjs)

- eval: E3
  run_id: minted-bai-anh-thanh-tin-s03-E3-r2
  exit_code: 1
  baseline: n-a
  verifier: _acceptance/bai-anh-thanh-tin-s03/probes/db.sh
  verified_at: 2026-11-30T14:25:28Z
  output: |
    Ca "GT9-AC-3 gỡ từng luật chặn trên bản sao lib, chạy qua transform" đỏ sau khoảng 204 giây.
    Lỗi từ Postgres, mã 23502: cột "kind" của bảng sale_offer_records vi phạm ràng buộc not-null.
    Dòng ghi hỏng đến từ writeOffers (pipeline/lib/write-offers.mjs:57) khi runTransformZalo (transform-zalo.mjs:1199) chạy trong hàm nap của itest (bai-anh-thanh-tin.itest.mjs:58).
    Dòng hỏng mang kind rỗng, giá 3,2 tỷ, diện tích 70, nguồn S03, nhóm t_gt9_63058_bai_24, bài s_gt9_ac3_3.
    Tổng: 1 ca đạt, 1 ca hỏng.

- eval: E4
  run_id: minted-bai-anh-thanh-tin-s03-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bai-anh-thanh-tin-s03/probes/db.sh
  verified_at: 2026-11-30T14:25:28Z
  output: |
    db.sh: XANH GT9-AC-4 — 1 ca đạt, 0 ca hỏng (pipeline/tests/bai-anh-thanh-tin.itest.mjs)

- eval: E5
  run_id: minted-bai-anh-thanh-tin-s03-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bai-anh-thanh-tin-s03/probes/db.sh
  verified_at: 2026-11-30T14:25:28Z
  output: |
    db.sh: XANH GT9-AC-5 — 2 ca đạt, 0 ca hỏng (pipeline/tests/bai-anh-thanh-tin-s03.itest.mjs)

- eval: E6
  run_id: minted-bai-anh-thanh-tin-s03-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bai-anh-thanh-tin-s03/probes/db.sh
  verified_at: 2026-11-30T14:25:28Z
  output: |
    db.sh: XANH GT9-AC-6 — 2 ca đạt, 0 ca hỏng (pipeline/tests/bai-anh-thanh-tin.itest.mjs)

- eval: E7
  run_id: minted-bai-anh-thanh-tin-s03-E7-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bai-anh-thanh-tin-s03/probes/db.sh
  verified_at: 2026-11-30T14:25:28Z
  output: |
    db.sh: XANH GT9-AC-7 — 5 ca đạt, 0 ca hỏng (pipeline/tests/bai-anh-thanh-tin.itest.mjs)

- eval: E8
  run_id: minted-bai-anh-thanh-tin-s03-E8-r2
  exit_code: 1
  baseline: n-a
  verifier: _acceptance/bai-anh-thanh-tin-s03/probes/db.sh
  verified_at: 2026-11-30T14:25:28Z
  output: |
    Ca "GT9-AC-8 đột biến bộ lọc trên bản sao sync-cloud" đỏ sau khoảng 68 giây.
    Lỗi từ Postgres, mã 23505: khoá duy nhất property_offers_offer_id_key bị trùng, offer_947f2a98af7c2886 đã tồn tại.
    Lỗi xảy ra ở bước dựng dữ liệu dungAc8 (bai-anh-thanh-tin.itest.mjs:482), trước khi tới phép đo bộ lọc của sync-cloud.

- eval: E10
  run_id: minted-bai-anh-thanh-tin-s03-E10-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bai-anh-thanh-tin-s03/probes/do-may-thu.sh
  verified_at: 2026-11-30T14:25:28Z
  output: |
    do-may-thu: XANH

- eval: E11
  run_id: minted-bai-anh-thanh-tin-s03-E11-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bai-anh-thanh-tin-s03/probes/do-dung.mjs
  verified_at: 2026-11-30T14:25:28Z
  output: |
    do-dung: XANH

- eval: E12
  run_id: minted-bai-anh-thanh-tin-s03-E12-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bai-anh-thanh-tin-s03/probes/luat-7.mjs
  verified_at: 2026-11-30T14:25:28Z
  output: |
    XANH luật 7: câu gốc trên origin/main còn nguyên, phần thêm trong khối LUAT7-GT9, có ROADMAP §3 mục 57 và ADR-0018

- eval: E13
  run_id: minted-bai-anh-thanh-tin-s03-E13-r2
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-11-30T14:25:28Z
  output: |
    Suite pipeline_that (cd pipeline && npm run test:that) xanh, thời gian khoảng 3511 giây.

### Judgment (E9)

- eval: E9
  judged_by: judge panel đề xuất (domain-correctness, operational-feasibility, spec-alignment)
  verdict: PASS
  rationale: Hội đồng đề xuất PASS. Luật 7 chỉ mở một ngoại lệ, cho nhãn đọc gộp của bài S03 chỉ có ảnh, qua bộ luật xác định bai-anh-thanh-tin.mjs. Ba tệp (AGENTS.md, ADR-0018, ROADMAP) khớp nhau và giữ nguyên mọi đường khác.
  human_override:  # chi nguoi ghi

Phiếu của từng góc nhìn:

- domain-correctness: PASS — Luật 7 trong AGENTS.md, ADR-0018 và ROADMAP (§1 mục 2, §3 mục 57) chỉ mở một ngoại lệ, cho nhãn đọc gộp của bài S03 chỉ có ảnh, đi qua bộ luật xác định `bai-anh-thanh-tin.mjs`. Cả ba tệp đều nêu lời «Tự vào kho» của Mạnh với mốc giờ. AGENTS.md, ADR-0018 và §3 mục 57 nêu mức sai chấp nhận (khoảng 4%, trần Wilson 95% không quá 10% trên mẫu 100 tin); riêng §1 mục 2 chỉ dẫn tới ADR và mục 57. Cả ba đều ghi «mọi đường khác giữ nguyên» và nêu sổ dấu vết cùng công tắc tắt được. ADR-0018 mục 7 còn nói tin chữ không nhận giá trị từ nhãn bài ảnh.
- operational-feasibility: PASS — AGENTS.md (khối LUAT7-GT9) chỉ mở ngoại lệ cho nhãn đọc gộp của bài S03 chỉ có ảnh, qua bộ luật xác định bai-anh-thanh-tin.mjs. Khối đó nêu lời «Tự vào kho» của Mạnh kèm giờ, mức sai chấp nhận (cận trên Wilson 95% không quá 10% trên mẫu 100 tin, vượt thì tắt) và câu «Mọi đường khác của luật 7 giữ nguyên». ADR-0018 mục 1, 2, 5, 7 và ROADMAP §1 mục 2 cùng §3 mục 57 khớp với AGENTS.md, không nới thêm đường nào.
- spec-alignment: PASS — Khối LUAT7-GT9 trong AGENTS.md và ADR-0018 mở đúng một ngoại lệ: nhãn đọc gộp của bài S03 chỉ có ảnh, đi qua bộ luật xác định `bai-anh-thanh-tin.mjs`. Hai tệp trích lời Mạnh «Tự vào kho» kèm giờ, nêu mức sai chấp nhận (khoảng 4%, trần Wilson 10% trên mẫu 100), có sổ dấu vết và công tắc. Cả ba tệp đều ghi «mọi đường khác giữ nguyên». ROADMAP §1 mục 2 chỉ nhắc ngắn «Ngoại lệ duy nhất» và trỏ sang ADR-0018 và §3 mục 57, nơi có đủ phần còn lại; luật gốc về gate/judge/extract không bị đổi.

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-bai-anh-thanh-tin-s03-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-11-30T14:25:28Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-bai-anh-thanh-tin-s03-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-11-30T14:25:28Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-bai-anh-thanh-tin-s03-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2026-11-30T14:25:28Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-bai-anh-thanh-tin-s03-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-11-30T14:25:28Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-bai-anh-thanh-tin-s03-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-11-30T14:25:28Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-bai-anh-thanh-tin-s03-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-11-30T14:25:28Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-bai-anh-thanh-tin-s03-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-11-30T14:25:28Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — không eval nào pass trên cả baseline lẫn HEAD: E13 đỏ trên baseline (có phân biệt), các eval còn lại không đo được baseline (liệt kê dưới đây).

Lệnh đỏ không gắn eval: không có. Hai lệnh đỏ đều gắn eval (E3 cho db.sh GT9-AC-3, E8 cho db.sh GT9-AC-8).

Baseline không đo:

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

none — every multi-run eval is uniform (mọi eval chạy một lần, không có eval ngẫu nhiên).

## Iterations

Round 1: lịch sử round cũ không được cung cấp trong lượt này.
Round 2: E3, E8 failed — E3 đỏ vì thước gỡ luật ghi dòng có cột kind rỗng vào sale_offer_records khi chạy transform; E8 đỏ vì dựng dữ liệu dungAc8 chèn trùng khoá offer_id ở property_offers trước khi đo bộ lọc. Returned to implementation.
