---
schema_version: 2
feature_slug: cong-anh-khong-giu-du-lieu
verdict: BLOCKED
failed_evals: []
reason: "Lệnh `node --test pipeline/lib/anh-cong-khai.test.mjs && cd agent && node --import tsx --test tests/cong-anh.test.ts` (phủ E1, E2, E3, E5) dừng ở bước đầu do thiếu phụ thuộc môi trường: pipeline/lib/anh-cong-khai.test.mjs import package 'sharp' nhưng worktree /Users/manhphan/dev/onehub-invest/.claude/worktrees/ac4-cham không có node_modules tương ứng (ERR_MODULE_NOT_FOUND). Chuỗi nối bằng &&, nên bước agent/tests/cong-anh.test.ts không chạy. Không cài đặt hay sửa gì; cần nối node_modules cho worktree rồi chạy lại."
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: ee715d0bd2abe17ba50dff64d022427d64a89c41
human_signoff:
---

# Evidence Report: cong-anh-khong-giu-du-lieu

Round 1. Kết quả BLOCKED: bốn eval E1, E2, E3, E5 chưa chạy được vì môi trường worktree thiếu `sharp`. Đây là lỗi môi trường, không phải lỗi mã.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | BLOCKED (không chạy được) |
| E2 | AC-2 | test | BLOCKED (không chạy được) |
| E3 | AC-3 | test | BLOCKED (không chạy được) |
| E4 | AC-3 | script | PASS |
| E5 | AC-4 | test | BLOCKED (không chạy được) |
| E6 | AC-1 | judgment | đề xuất PASS, chờ người chốt |

## Evidence

- eval: E1
  run_id: minted-cong-anh-khong-giu-du-lieu-E1-r1
  baseline: red
  verifier: config:executors.test.act_thuan
  verified_at: 2026-12-15T21:53:57Z
  output: |
    Không chạy được: Cannot find package 'sharp' imported from pipeline/lib/anh-cong-khai.test.mjs (ERR_MODULE_NOT_FOUND).
    Bước agent/tests/cong-anh.test.ts không chạy vì chuỗi nối bằng &&.

- eval: E2
  run_id: minted-cong-anh-khong-giu-du-lieu-E2-r1
  baseline: red
  verifier: config:executors.test.act_thuan
  verified_at: 2026-12-15T21:53:57Z
  output: |
    Không chạy được: cùng lệnh với E1, dừng do thiếu package 'sharp' trong worktree.

- eval: E3
  run_id: minted-cong-anh-khong-giu-du-lieu-E3-r1
  baseline: red
  verifier: config:executors.test.act_thuan
  verified_at: 2026-12-15T21:53:57Z
  output: |
    Không chạy được: cùng lệnh với E1, dừng do thiếu package 'sharp' trong worktree.

- eval: E4
  run_id: minted-cong-anh-khong-giu-du-lieu-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ac4_ban_cu_do
  verified_at: 2026-12-15T21:53:57Z
  output: |
    AC4 bản cũ đỏ đúng dòng «AC4 haiku thiếu cờ zeroDataRetention», bản HEAD xanh

- eval: E5
  run_id: minted-cong-anh-khong-giu-du-lieu-E5-r1
  baseline: red
  verifier: config:executors.test.act_thuan
  verified_at: 2026-12-15T21:53:57Z
  output: |
    Không chạy được: cùng lệnh với E1, dừng do thiếu package 'sharp' trong worktree.

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-cong-anh-khong-giu-du-lieu-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-15T21:53:57Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-cong-anh-khong-giu-du-lieu-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-15T21:53:57Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-cong-anh-khong-giu-du-lieu-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-12-15T21:53:57Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-cong-anh-khong-giu-du-lieu-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-15T21:53:57Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-cong-anh-khong-giu-du-lieu-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-15T21:53:57Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-cong-anh-khong-giu-du-lieu-SUITE-test_that-r1
  exit_code: 0
  verified_at: 2026-12-15T21:53:57Z
  ghi chú: suite tự bỏ qua vì không đổi tệp thuộc vùng của nó.

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-cong-anh-khong-giu-du-lieu-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-15T21:53:57Z
  ghi chú: suite tự bỏ qua, 6 tệp đổi nằm ngoài vùng app/**, db/**, CONTEXT.md, .claude/skills/onehub-ui/**.

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-cong-anh-khong-giu-du-lieu-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-15T21:53:57Z
  ghi chú: suite tự bỏ qua, 6 tệp đổi nằm ngoài vùng của nó. Lệnh kết thúc sạch nhưng không có kiểm tra thật nào chạy, nên đây không phải bằng chứng PASS của check-portal-compliance.

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-cong-anh-khong-giu-du-lieu-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2026-12-15T21:53:57Z

### Phán xét (E6)

- eval: E6
  judged_by: hội đồng judge (fresh context), ba lăng kính
  proposal: PASS
  votes:
    - domain-correctness: PASS — cong-anh.ts chỉ có một lời gọi generateText, luôn mang providerOptions theo tuyChonGui của mã Gateway; DeepSeek thêm reasoning none. Cờ đặt ở generateText nên model tiêm vào hay nhánh lỗi đều không bỏ được cờ. Không có nhánh đi thẳng Anthropic. Nội dung gửi chỉ gồm câu hỏi cố định và ảnh webp thu nhỏ. Judge không đọc nội dung câu hỏi do pipeline/lib/anh-cong-khai.mjs tạo vì tệp đó ngoài danh sách input.
    - operational-feasibility: PASS — một lời gọi generateText, luôn mang cờ; model tiêm vào cũng nhận cờ; nhánh lỗi chỉ ném lại, không gọi lần hai. AI_GATEWAY_BASE_URL chỉ đổi địa chỉ Gateway, không đổi provider.
    - spec-alignment: PASS — một lời gọi generateText mang cờ, không có lời gọi dự phòng (maxRetries 0), mọi đường đi qua createGateway. Agent chỉ gửi câu hỏi và một ảnh webp, khớp luật 6 về ảnh thu nhỏ.
  human_override:  # chi nguoi ghi

## Known limits

## Ngoài hợp đồng

## Analyst

none — moi eval feature deu red tren baseline (co phan biet)

Lưu ý: kết quả red của E1, E2, E3, E5 là baseline của lệnh chung; chính lệnh đó chưa chạy được ở cây hiện tại do thiếu `sharp`, nên chưa có bằng chứng xanh cho bốn eval này.

Baseline khong do:
- bash _acceptance/cong-anh-khong-giu-du-lieu/probes/ban-cu-do.sh: bo qua baseline: tep _acceptance/cong-anh-khong-giu-du-lieu/probes/ban-cu-do.sh co o cay dang kiem nhung chua co o merge-base 0c1199a34dae8185a0daac67786a98c14583e7c9 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: E1, E2, E3, E5 chưa chạy được (BLOCKED) — worktree thiếu node_modules nên package 'sharp' không resolve được. Cần nối node_modules rồi chạy lại; chưa phải lỗi mã.
