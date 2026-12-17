---
schema_version: 2
feature_slug: cong-anh-khong-giu-du-lieu
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 07ae6255451333dbdf3211ab8f6fddc798003878
human_signoff: Mạnh 2026-12-16
---

# Evidence Report: cong-anh-khong-giu-du-lieu

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-3 | script | PASS |
| E5 | AC-4 | test | PASS |
| E6 | AC-1 | judgment | PASS (đề xuất của hội đồng, chờ người chốt) |

## Evidence

- eval: E1
  run_id: minted-cong-anh-khong-giu-du-lieu-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.act_thuan
  verified_at: 2026-12-15T22:23:34Z
  output: |
    Lệnh: node --test pipeline/lib/anh-cong-khai.test.mjs && cd agent && node --import tsx --test tests/cong-anh.test.ts
    ℹ duration_ms 225.954334
    Ca «AC4-AC-1 cờ Gateway trên dây theo từng model» xanh.

- eval: E2
  run_id: minted-cong-anh-khong-giu-du-lieu-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.act_thuan
  verified_at: 2026-12-15T22:23:34Z
  output: |
    Cùng lệnh với E1 (một lần chạy phủ E1, E2, E3, E5).
    ℹ duration_ms 225.954334
    Ca «AC4-AC-2 DeepSeek khoá Baseten và tắt lập luận» xanh.

- eval: E3
  run_id: minted-cong-anh-khong-giu-du-lieu-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.act_thuan
  verified_at: 2026-12-15T22:23:34Z
  output: |
    Cùng lệnh với E1 (một lần chạy phủ E1, E2, E3, E5).
    ℹ duration_ms 225.954334
    Ca «AC4-AC-3 bộ kiểm cờ đỏ khi gỡ cờ» xanh.

- eval: E4
  run_id: minted-cong-anh-khong-giu-du-lieu-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ac4_ban_cu_do
  verified_at: 2026-12-15T22:23:34Z
  output: |
    Lệnh: bash _acceptance/cong-anh-khong-giu-du-lieu/probes/ban-cu-do.sh
    AC4 bản cũ đỏ đúng dòng «AC4 haiku thiếu cờ zeroDataRetention», bản HEAD xanh

- eval: E5
  run_id: minted-cong-anh-khong-giu-du-lieu-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.act_thuan
  verified_at: 2026-12-15T22:23:34Z
  output: |
    Cùng lệnh với E1 (một lần chạy phủ E1, E2, E3, E5).
    ℹ duration_ms 225.954334
    Các ca ACT-AC-4 hiện có và ca pipeline/lib/anh-cong-khai.test.mjs xanh.

### Judgment

- eval: E6
  judged_by: judge-subagent (fresh context), panel đề xuất ba lens
  verdict: PASS
  rationale: |
    Đề xuất tổng: PASS. Hội đồng đề xuất gồm ba lens, mỗi phiếu đều PASS.
    - domain-correctness: PASS — cong-anh.ts có đúng một lời gọi generateText (dòng 46), luôn mang providerOptions: tuyChonGui(MA_GATEWAY[m]) và reasoning "none" cho DeepSeek, giống vlm-anh-s03.ts. Cờ nằm ở generateText nên model tiêm vào qua languageModel cũng nhận cờ; nhánh lỗi chỉ ném lỗi, không gọi lại. moHinh và getModel("haiku") đều đi qua createGateway, không có nhánh môi trường nào gọi thẳng Anthropic (đường anthropic chỉ ở cau-hinh.ts của bộ đọc gộp, ngoài phạm vi cổng ảnh). Cổng ảnh chỉ gửi cau_hoi cố định và một ảnh webp thu nhỏ tới ba model luật 6 cho phép. Nội dung câu hỏi do pipeline sinh, nằm ngoài danh sách input nên không phán phần đó.
    - operational-feasibility: PASS — chỉ một lời gọi generateText, luôn có providerOptions cho cả ba model, reasoning "none" cho deepseek. maxRetries là 0, nhánh lỗi chỉ ghi sổ rồi ném, không có đường gọi lại hay lùi nào bỏ cờ. models.ts và moHinh() luôn dùng createGateway; AI_GATEWAY_BASE_URL chỉ đổi địa chỉ Gateway, không bỏ cờ. Nội dung gửi chỉ là than.cau_hoi và ảnh webp thu nhỏ, khớp luật 6 của AGENTS.md. Model ngoài ba model được phép bị ném trước khi gọi.
    - spec-alignment: PASS — một lời gọi generateText (hoiCong) luôn mang providerOptions: tuyChonGui(MA_GATEWAY[m]) và thêm reasoning "none" khi m là deepseek. Không có lời gọi thứ hai bỏ cờ. moHinh đi qua createGateway cho cả deepseek và glm; không có nhánh môi trường nào gọi thẳng Anthropic. Cổng ảnh gửi đúng cau_hoi cố định và một ảnh webp thu nhỏ, nằm trong điều luật 6 cho phép trên ba model được duyệt. Sổ ai_calls đặt trace là null và không ghi nội dung.
  required_evidence:
    - (judge không nêu bằng-chứng-thiếu)
  human_override: Đạt — Mạnh 2026-12-16

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-cong-anh-khong-giu-du-lieu-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-15T22:23:34Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-cong-anh-khong-giu-du-lieu-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-15T22:23:34Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-cong-anh-khong-giu-du-lieu-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-12-15T22:23:34Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-cong-anh-khong-giu-du-lieu-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-15T22:23:34Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-cong-anh-khong-giu-du-lieu-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-15T22:23:34Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-cong-anh-khong-giu-du-lieu-SUITE-test_that-r1
  exit_code: 0
  verified_at: 2026-12-15T22:23:34Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-cong-anh-khong-giu-du-lieu-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-15T22:23:34Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-cong-anh-khong-giu-du-lieu-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-15T22:23:34Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-cong-anh-khong-giu-du-lieu-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2026-12-15T22:23:34Z

## Known limits

## Ngoài hợp đồng

## Analyst

carried tu round 1 — baseline khong do lai round nay

Eval khong-phan-biet (xanh ca tren HEAD lan baseline): none — không có eval nào được liệt kê; baseline không đo lại ở round này nên mọi trường baseline ghi n-a.

Ghi chú về lệnh suite portal_static: lệnh chạy xong thành công nhưng suite-neu-doi đã bỏ qua suite này vì không có thay đổi trong app/**, db/**, scripts/check-portal-compliance.mjs và các tệp liên quan. Đây là kết quả bỏ qua (SKIP), không phải PASS, và không có bằng chứng kiểm tuân thủ cổng nào được sinh ra. Các suite pipeline_that và ui_lint_rules cũng được suite-neu-doi bỏ qua vì không có thay đổi trong vùng của chúng.

## Variance

none — mọi eval chạy một lần, xác định, không có eval nhiều lần chạy.

## Iterations

Round 1: mọi eval máy (E1–E5) đạt; E6 là mục judgment chờ người chốt ở Cổng 2 (human_override còn trống), nên verdict là PENDING-JUDGMENT.

### Re-pin lần 1 — 2026-12-16, do hoá cũ do lấy main 143168fb
run_id: repin-20261216T003924Z-64159
sha: 50ea7aa327d638bcc0764984b71720d545b645b6 · suites: 9 lệnh exit 0 · evals: 5/5 eval máy đạt kỳ vọng · ngoài làn máy: E6 (E6 không khai paths)

### Re-pin lần 2 — 2026-12-16, do AC5 khuôn trả lời cổng ảnh đổi một ca của AC1 (ô ma trận quote rỗng) và AC4 (vế Haiku AC4-AC-2)
run_id: repin-20261216T130129Z-19992
sha: 42cf60d1fbc1fba10ec765cadadcc2fb6313131c · suites: 9 lệnh exit 0 · evals: 5/5 eval máy đạt kỳ vọng · ngoài làn máy: E6 (E6 không khai paths)

### Re-pin lần 3 — 2026-12-17, do AC5 khuôn trả lời cổng ảnh vòng 2 đổi cong-anh.ts (khối JSON hỏng cạnh object đọc được thì đóng)
run_id: repin-20261216T231601Z-39243
sha: df18ec9ecbac3bcd1286c5686ff6a78360902797 · suites: 9 lệnh exit 0 · evals: 5/5 eval máy đạt kỳ vọng · ngoài làn máy: E6 (E6 không khai paths)

### Re-pin lần 4 — 2026-12-17, do main 7d1ff09da (BT1) làm cũ
run_id: repin-20261217T174741Z-90959
sha: 541943c1981eba37f859c4811c5fe762f4757ec6 · suites: 9 lệnh exit 0 · evals: 5/5 eval máy đạt kỳ vọng · ngoài làn máy: E6 (E6 không khai paths)

### Re-pin lần 5 — 2026-12-17, do AC6 đổi cong-anh.ts trong paths ba hồ sơ cổng ảnh
run_id: repin-20261217T194803Z-49737
sha: 07ae6255451333dbdf3211ab8f6fddc798003878 · suites: 9 lệnh exit 0 · evals: 5/5 eval máy đạt kỳ vọng · ngoài làn máy: E6 (E6 không khai paths)
