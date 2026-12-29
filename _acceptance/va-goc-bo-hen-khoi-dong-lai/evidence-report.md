---
schema_version: 2
feature_slug: va-goc-bo-hen-khoi-dong-lai
verdict: REJECT
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 75bcf214e32ea7a08b45f7bae54cb5f9b9f1bfb5
human_signoff:
---

# Evidence Report: va-goc-bo-hen-khoi-dong-lai

Kết luận vòng 1 là REJECT. E1 tới E6 đều đạt, E7 chờ người phán. Hai lệnh suite hồi quy không gắn eval nào (`pipeline_a`, `pipeline_b`) chạy đỏ, nên `failed_evals` rỗng mà vòng vẫn không đạt.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | script | PASS |
| E7 | AC-6 | judgment | PASS (hội đồng đề xuất, chờ người) |

## Evidence

Giờ chạy từng lệnh không ghi được; `verified_at` chỉ ghi ngày của phiên chấm.

- eval: E1
  run_id: minted-va-goc-bo-hen-khoi-dong-lai-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: collector/openclaw/tests/hoi-phien/chay.sh
  verified_at: 2026-12-29T21:13:08Z
  output: |
    VHZ3-AC-1 đạt: 33 ca

- eval: E2
  run_id: minted-va-goc-bo-hen-khoi-dong-lai-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: collector/openclaw/tests/hoi-phien/chay.sh
  verified_at: 2026-12-29T21:13:08Z
  output: |
    VHZ3-AC-2 đạt: 7 ca

- eval: E3
  run_id: minted-va-goc-bo-hen-khoi-dong-lai-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: collector/openclaw/tests/hoi-phien/chay.sh
  verified_at: 2026-12-29T21:13:08Z
  output: |
    VHZ3-AC-3 đạt

- eval: E4
  run_id: minted-va-goc-bo-hen-khoi-dong-lai-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: collector/openclaw/tests/hoi-phien/chay.sh
  verified_at: 2026-12-29T21:13:08Z
  output: |
    VHZ3-AC-4 đạt: 20 ca

- eval: E5
  run_id: minted-va-goc-bo-hen-khoi-dong-lai-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: collector/openclaw/tests/hoi-phien/chay.sh
  verified_at: 2026-12-29T21:13:08Z
  output: |
    VHZ3-AC-5 đạt: 7 lớp

- eval: E6
  run_id: minted-va-goc-bo-hen-khoi-dong-lai-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: collector/openclaw/tests/hoi-phien/chay.sh
  verified_at: 2026-12-29T21:13:08Z
  output: |
    VHZ3-AC-6 đạt

- eval: E7
  judged_by: hội đồng ba giám khảo (fresh context)
  verdict: PASS
  rationale: Đề xuất của hội đồng, ba trên ba phiếu đạt. Hợp đồng là T3 nên người phải tự phán.
  human_override:  # chi nguoi ghi

Phiếu từng giám khảo của E7:

- domain-correctness: PASS — ap.md có đủ năm thứ: lệnh áp (cai.sh), số chạy thử kèm commit và kết quả từng chế độ, sao lưu dist.bak-vhz3 có so lại từng tệp, cách lùi (lui.sh, khớp với đường BAK mà cai.sh in ra) và năm lệnh kiểm sau kèm điều kiện phải lùi. Hồ sơ nói rõ khởi động lại gateway cần lời riêng của Mạnh ngay lúc làm (cả cài lẫn lùi) và «bản vá không cứu ca phiên bị máy chủ đẩy ra»; một điểm nhỏ là mục kiểm sau số 4 (nhật ký bộ canh) không ghi đường tệp, và tôi chỉ soát bằng đọc, không chạy lệnh.
- operational-feasibility: PASS — Hồ sơ có đủ năm thứ (lệnh áp `cai.sh` và khối khởi động lại riêng, số chạy thử §2, sao lưu §3 khớp bước 1.4 của script, cách lùi `lui.sh`, năm lệnh kiểm sau §5), đường `TAM`/`BAK` script in ra khớp với chỗ hồ sơ dùng lại; hồ sơ cũng nói rõ khởi động lại gateway cần lời riêng của Mạnh ngay lúc làm (cả cài lẫn lùi) và bản vá không cứu ca phiên bị đẩy ra. Chỗ thiếu nhỏ, không chặn việc dùng: §5 không ghi đường dẫn nhật ký bộ canh và không nhắc đứng ở `~/dev/onehub-invest-zcode` cho lệnh `so-dist.mjs`; hồ sơ cũng không nhắc worktree đó phải có sẵn các tệp này trước khi cài (đây là phán xét trên văn bản, tôi không chạy lệnh nào).
- spec-alignment: PASS — ap.md có đủ năm thứ: lệnh áp (cai.sh), số chạy thử (mục 2), sao lưu trước (cai.sh bước 1.4), cách lùi (lui.sh) và năm lệnh kiểm sau kèm điều kiện phải lùi; lệnh trong hồ sơ khớp nội dung hai tệp script (TAM, BAK, đường ban-va). Hồ sơ nói rõ khởi động lại gateway cần lời riêng của Mạnh ngay lúc làm, cả khi cài lẫn khi lùi, và bản vá không cứu ca phiên bị máy chủ đẩy ra (chỉ quét QR). Phán này dựa trên đọc ba tệp, không chạy thử script.

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-va-goc-bo-hen-khoi-dong-lai-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-29T21:13:08Z
  output: |
    suite-neu-doi: bỏ qua agent (không đổi vùng của suite)

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-va-goc-bo-hen-khoi-dong-lai-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-29T21:13:08Z
  output: |
    suite-neu-doi: bỏ qua app (không đổi vùng của suite)

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-va-goc-bo-hen-khoi-dong-lai-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-12-29T21:13:08Z
  output: |
    suite-neu-doi: bỏ qua app_ui (không đổi vùng của suite)

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-va-goc-bo-hen-khoi-dong-lai-SUITE-test_a-r1
  exit_code: 1
  verified_at: 2026-12-29T21:13:08Z
  output: |
    ✖ AC-1 mười hai lối vào chạy qua symlink
      AC-1 lối vào câm (symlink, abs, rel): agent/scripts/enrich-revert.ts
    ✖ GTA-AC-8 nháp PL35 qua cửa agent (BT9), đầu-cuối với tiến trình cửa thật
      Error: cua-agent: chet (tiến trình cửa thoát)

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-va-goc-bo-hen-khoi-dong-lai-SUITE-test_b-r1
  exit_code: 1
  verified_at: 2026-12-29T21:13:08Z
  output: |
    lop: 'chet' (pipeline/lib/cua-agent.mjs)
    pipeline/scripts/tran-chung-pipeline.test.mjs:44 — AssertionError: 1 !== 4

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: r1-l12-1-20261229211308
  exit_code: 0
  verified_at: 2026-12-29T21:13:08Z
  output: |
    suite-neu-doi: bỏ qua pipeline_that (không đổi vùng của suite)

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-va-goc-bo-hen-khoi-dong-lai-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-29T21:13:08Z
  output: |
    suite-neu-doi: bỏ qua ui_lint_rules: không đổi app/**, db/**, CONTEXT.md, .claude/skills/onehub-ui/** (24 tệp đổi ngoài vùng)

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-va-goc-bo-hen-khoi-dong-lai-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-29T21:13:08Z
  output: |
    suite-neu-doi: bỏ qua portal_static (không đổi vùng của suite)

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-va-goc-bo-hen-khoi-dong-lai-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2026-12-29T21:13:08Z
  output: |
    duration_ms 53956.338208

Ghi chú về hai lệnh đỏ: worktree chấm không có thư mục `agent/node_modules`. Đây có thể là lý do tiến trình cửa agent chết và `enrich-revert.ts` câm, nhưng chưa được kiểm chứng. Cần chạy lại hai lệnh sau khi cài phụ thuộc của `agent` rồi mới kết luận đỏ do môi trường hay do mã.

## Known limits

## Ngoài hợp đồng

## Analyst

none — không eval nào xanh trên cả HEAD lẫn baseline. Baseline của sáu eval máy không đo được, nên cũng chưa chứng minh được chúng phân biệt.

Các suite `agent`, `app`, `app_ui`, `pipeline_that`, `ui_lint_rules`, `portal_static` được `suite-neu-doi` bỏ qua, không chạy ca nào. Kết quả xanh của chúng không chứng minh gì.

### Baseline không đo

- bash collector/openclaw/tests/hoi-phien/chay.sh tu-noi-lai: bo qua baseline: tep collector/openclaw/tests/hoi-phien/chay.sh co o cay dang kiem nhung chua co o merge-base c63664b5d08bb6d8c1d38be8591ab0f26930b450 — eval moi, chay tren code cu khong phan biet gi
- bash collector/openclaw/tests/hoi-phien/chay.sh mat-phien: bo qua baseline: tep collector/openclaw/tests/hoi-phien/chay.sh co o cay dang kiem nhung chua co o merge-base c63664b5d08bb6d8c1d38be8591ab0f26930b450 — eval moi, chay tren code cu khong phan biet gi
- bash collector/openclaw/tests/hoi-phien/chay.sh nhat-ky: bo qua baseline: tep collector/openclaw/tests/hoi-phien/chay.sh co o cay dang kiem nhung chua co o merge-base c63664b5d08bb6d8c1d38be8591ab0f26930b450 — eval moi, chay tren code cu khong phan biet gi
- bash collector/openclaw/tests/hoi-phien/chay.sh cho-khac: bo qua baseline: tep collector/openclaw/tests/hoi-phien/chay.sh co o cay dang kiem nhung chua co o merge-base c63664b5d08bb6d8c1d38be8591ab0f26930b450 — eval moi, chay tren code cu khong phan biet gi
- bash collector/openclaw/tests/hoi-phien/chay.sh khoa-gui: bo qua baseline: tep collector/openclaw/tests/hoi-phien/chay.sh co o cay dang kiem nhung chua co o merge-base c63664b5d08bb6d8c1d38be8591ab0f26930b450 — eval moi, chay tren code cu khong phan biet gi
- bash collector/openclaw/tests/hoi-phien/chay.sh dien-tap: bo qua baseline: tep collector/openclaw/tests/hoi-phien/chay.sh co o cay dang kiem nhung chua co o merge-base c63664b5d08bb6d8c1d38be8591ab0f26930b450 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — không eval nào chạy nhiều lần.

## Iterations

Round 1: REJECT — lệnh suite `pipeline_a` và `pipeline_b` đỏ (không gắn eval). Review còn một lỗi trong hợp đồng ở AC-2: kết luận «mất phiên» sai khi lượt hỏi khác đang đăng nhập lại. Trả về bước thi công.
