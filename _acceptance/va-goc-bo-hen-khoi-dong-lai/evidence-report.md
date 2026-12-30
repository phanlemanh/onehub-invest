---
schema_version: 2
feature_slug: va-goc-bo-hen-khoi-dong-lai
verdict: PENDING-JUDGMENT
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: e182c35c891321bd33629aeafe3968e058d53026
human_signoff:
---

# Evidence Report: va-goc-bo-hen-khoi-dong-lai

còn 1 mục trong hợp đồng chưa định đoạt — người quyết ở Cổng Bằng chứng

Vòng 2: E1 tới E6 đạt, mọi lệnh suite hồi quy đạt, E7 chờ người phán. Bước soát mã còn một lỗi trong hợp đồng ở AC-2 mà các phép đo hiện có không bắt được (kết luận «mất phiên» sai khi lượt hỏi khác thay phiên lúc lượt này đang ở lượt hai). Người ký cần đọc mục «Trong hợp đồng» của `review-findings.md` trước khi quyết.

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
  run_id: minted-va-goc-bo-hen-khoi-dong-lai-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: collector/openclaw/tests/hoi-phien/chay.sh
  verified_at: 2026-12-30T03:09:41Z
  output: |
    VHZ3-AC-1 đạt: 33 ca

- eval: E2
  run_id: minted-va-goc-bo-hen-khoi-dong-lai-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: collector/openclaw/tests/hoi-phien/chay.sh
  verified_at: 2026-12-30T03:09:41Z
  output: |
    VHZ3-AC-2 đạt: 7 ca

- eval: E3
  run_id: minted-va-goc-bo-hen-khoi-dong-lai-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: collector/openclaw/tests/hoi-phien/chay.sh
  verified_at: 2026-12-30T03:09:41Z
  output: |
    VHZ3-AC-3 đạt

- eval: E4
  run_id: minted-va-goc-bo-hen-khoi-dong-lai-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: collector/openclaw/tests/hoi-phien/chay.sh
  verified_at: 2026-12-30T03:09:41Z
  output: |
    VHZ3-AC-4 đạt: 20 ca

- eval: E5
  run_id: minted-va-goc-bo-hen-khoi-dong-lai-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: collector/openclaw/tests/hoi-phien/chay.sh
  verified_at: 2026-12-30T03:09:41Z
  output: |
    VHZ3-AC-5 đạt: 7 lớp

- eval: E6
  run_id: minted-va-goc-bo-hen-khoi-dong-lai-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: collector/openclaw/tests/hoi-phien/chay.sh
  verified_at: 2026-12-30T03:09:41Z
  output: |
    VHZ3-AC-6 đạt

- eval: E7
  judged_by: hội đồng ba giám khảo (fresh context)
  verdict: PASS
  rationale: Đề xuất của hội đồng, ba trên ba phiếu đạt. Hợp đồng là T3 nên người phải tự phán.
  human_override:  # chi nguoi ghi

Phiếu từng giám khảo của E7:

- domain-correctness: PASS — ap.md có đủ năm thứ: lệnh áp (cai.sh), số chạy thử (mục 2), sao lưu trước (cai.sh bước 1.4), cách lùi (lui.sh) và lệnh kiểm sau (mục 5); các lệnh, biến đầu ra (BAK, TAM, MAS3_*) khớp với nội dung ba script, và không script nào tự khởi động lại gateway. Tài liệu nói rõ khởi động lại cần lời riêng của Mạnh ngay lúc làm (mục 1b, mục «Hai điều bắt buộc») và bản vá không cứu ca phiên bị máy chủ đẩy ra (chỉ có quét QR).
- operational-feasibility: PASS — Hồ sơ có đủ năm thứ: lệnh áp `cai.sh` kèm băm, số chạy thử (mục 2), sao lưu `dist.bak-vhz3-<giờ>` trước khi thay, cách lùi `lui.sh`, lệnh kiểm sau (mục 5 kèm lệnh phán lùi); các script khớp với mô tả, không script nào tự khởi động lại gateway. Hồ sơ nói rõ khởi động lại cần lời riêng của Mạnh ngay lúc làm (cả lúc cài lẫn lúc lùi) và bản vá không cứu ca phiên bị máy chủ đẩy ra (chỉ có quét QR).
- spec-alignment: PASS — ap.md có đủ năm thứ, khớp với script: lệnh áp `cai.sh` kèm kiểm trước `kiem-truoc.sh`; số chạy thử ở mục 2; sao lưu `dist.bak-vhz3-<giờ>` (cai.sh bước 1.4); cách lùi `lui.sh` kiểm bản sao lưu trước khi đụng; lệnh kiểm sau ở mục 5. Hồ sơ nói rõ khởi động lại gateway cần lời riêng của Mạnh ngay lúc làm (cả cài lẫn lùi) và "bản vá không cứu ca phiên bị máy chủ đẩy ra".

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-va-goc-bo-hen-khoi-dong-lai-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-12-30T03:09:41Z
  output: |
    duration_ms 539124.497875

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-va-goc-bo-hen-khoi-dong-lai-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-30T03:09:41Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-va-goc-bo-hen-khoi-dong-lai-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2026-12-30T03:09:41Z
  output: |
    duration_ms 133620.929292

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-va-goc-bo-hen-khoi-dong-lai-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-12-30T03:09:41Z
  output: |
    duration_ms 749143.99625

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-va-goc-bo-hen-khoi-dong-lai-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-12-30T03:09:41Z
  output: |
    duration_ms 277493.239792

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-va-goc-bo-hen-khoi-dong-lai-SUITE-test_that-r2
  exit_code: 0
  verified_at: 2026-12-30T03:09:41Z
  output: |
    duration_ms 7894827.252625

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-va-goc-bo-hen-khoi-dong-lai-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-30T03:09:41Z
  output: |
    suite-neu-doi: bỏ qua ui_lint_rules: không đổi app/**, db/**, CONTEXT.md, .claude/skills/onehub-ui/** (26 tệp đổi ngoài vùng)

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-va-goc-bo-hen-khoi-dong-lai-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-30T03:09:41Z
  output: |
    suite-neu-doi: bỏ qua portal_static: không đổi app/**, db/**, scripts/check-portal-compliance.mjs, scripts/check-ops-tier-a.mjs … (+6) (26 tệp đổi ngoài vùng)

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-va-goc-bo-hen-khoi-dong-lai-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r2
  exit_code: 0
  verified_at: 2026-12-30T03:09:41Z
  output: |
    duration_ms 52295.839458

## Known limits

## Ngoài hợp đồng

## Analyst

none — mọi eval feature deu red tren baseline (co phan biet) không được khẳng định ở đây: danh sách eval không phân biệt rỗng, nhưng baseline của cả sáu eval máy không đo được, nên chưa chứng minh được chúng phân biệt.

Các suite `ui_lint_rules` và `portal_static` được `suite-neu-doi` bỏ qua, không chạy ca nào. Kết quả xanh của chúng không chứng minh gì.

### Baseline khong do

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

Round 2: PENDING-JUDGMENT — E1 tới E6 và mọi lệnh suite đạt, E7 chờ người phán. Review còn một lỗi trong hợp đồng ở AC-2 (lượt hỏi khác thay phiên khi lượt này đang ở lượt hai), ghi ở `review-findings.md`.
