---
schema_version: 2
feature_slug: va-goc-bo-hen-khoi-dong-lai
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 4328c50396e2bf7e3ade8d74512bc9c0781cfe94
human_signoff: Mạnh 2027-01-02
---

# Evidence Report: va-goc-bo-hen-khoi-dong-lai

còn 2 mục trong hợp đồng chưa định đoạt — người quyết ở Cổng Bằng chứng

Vòng 4: PENDING-JUDGMENT. E1 tới E6 đạt, mọi lệnh suite xanh (hai lệnh trong đó được bỏ qua, không chạy ca nào), E7 chờ người phán vì hợp đồng là T3.

Trước khi phán E7: bước soát mã còn một lỗi trong hợp đồng ở AC-6, ghi thành hai mục trong `review-findings.md`. Mục 2 của `ap.md` gán kết quả «221 ô» cho lượt đo 17:35–17:38 ngày 30/12, trong khi bảng 221 ô chỉ có từ sau lượt đo ấy.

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

Giờ chạy riêng của từng lệnh không ghi được. `verified_at` lấy từ mốc giờ nằm trong `run_id` của lệnh `pipeline_that` vòng này, dùng làm giờ của cả lượt chấm.

- eval: E1
  run_id: minted-va-goc-bo-hen-khoi-dong-lai-E1-r4
  exit_code: 0
  baseline: n-a
  verifier: collector/openclaw/tests/hoi-phien/chay.sh
  verified_at: 2027-01-01T14:51:14Z
  output: |
    VHZ3-AC-1 đạt: 33 ca

- eval: E2
  run_id: minted-va-goc-bo-hen-khoi-dong-lai-E2-r4
  exit_code: 0
  baseline: n-a
  verifier: collector/openclaw/tests/hoi-phien/chay.sh
  verified_at: 2027-01-01T14:51:14Z
  output: |
    VHZ3-AC-2 đạt: 7 ca

- eval: E3
  run_id: minted-va-goc-bo-hen-khoi-dong-lai-E3-r4
  exit_code: 0
  baseline: n-a
  verifier: collector/openclaw/tests/hoi-phien/chay.sh
  verified_at: 2027-01-01T14:51:14Z
  output: |
    VHZ3-AC-3 đạt

- eval: E4
  run_id: minted-va-goc-bo-hen-khoi-dong-lai-E4-r4
  exit_code: 0
  baseline: n-a
  verifier: collector/openclaw/tests/hoi-phien/chay.sh
  verified_at: 2027-01-01T14:51:14Z
  output: |
    VHZ3-AC-4 đạt: 20 ca

- eval: E5
  run_id: minted-va-goc-bo-hen-khoi-dong-lai-E5-r4
  exit_code: 0
  baseline: n-a
  verifier: collector/openclaw/tests/hoi-phien/chay.sh
  verified_at: 2027-01-01T14:51:14Z
  output: |
    VHZ3-AC-5 đạt: 7 lớp

- eval: E6
  run_id: minted-va-goc-bo-hen-khoi-dong-lai-E6-r4
  exit_code: 0
  baseline: n-a
  verifier: collector/openclaw/tests/hoi-phien/chay.sh
  verified_at: 2027-01-01T14:51:14Z
  output: |
    VHZ3-AC-6 đạt

- eval: E7
  judged_by: hội đồng ba giám khảo (fresh context)
  verdict: PASS
  rationale: Đề xuất của hội đồng, ba trên ba phiếu đạt. Hợp đồng là T3 nên người phải tự phán.
  human_override: Mạnh 2027-01-02 — Đạt

Phiếu từng giám khảo của E7:

- domain-correctness: PASS — ap.md có đủ năm thứ: lệnh áp (mục 1, 1b), số chạy thử (mục 2), sao lưu trước (mục 3), cách lùi (mục 4) và lệnh kiểm sau (mục 5), khớp với cai.sh, lui.sh, kiem-truoc.sh; nó cũng nói rõ khởi động lại gateway cần lời riêng của Mạnh ngay lúc làm (cả cài lẫn lùi) và bản vá không cứu ca phiên bị máy chủ đẩy ra. Lưu ý nhỏ, chưa kiểm được trong phạm vi input: lệnh ghi ~/.config/onehub/vhz3/moc.json không tự tạo thư mục, nên thêm mkdir -p cho chắc.
- operational-feasibility: PASS — Hồ sơ có đủ năm thứ: lệnh áp (`cai.sh`), số chạy thử (mục 2), sao lưu trước có `diff -r` (mục 3, bước 1.4), cách lùi (`lui.sh`, mục 4) và sáu lệnh kiểm sau (mục 5), khớp với ba script; nó cũng nói rõ khởi động lại gateway cần lời riêng của Mạnh ngay lúc làm (cả cài lẫn lùi) và bản vá không cứu ca phiên bị đẩy ra. Lưu ý nhỏ, không đổi verdict: lệnh ghi `~/.config/onehub/vhz3/moc.json` (mục 1b, 4) không kèm `mkdir -p`, và trong các tệp được đọc không thấy chỗ nào tạo thư mục đó.
- spec-alignment: PASS — ap.md có đủ năm thứ và mỗi thứ chạy được: lệnh áp `cai.sh`, mục 2 số chạy thử kèm sha256 và commit, sao lưu `dist.bak-vhz3-<giờ>` (bước 1.4 của cai.sh), cách lùi `lui.sh`, mục 5 lệnh kiểm sau; các script khớp với mô tả trong hồ sơ. Hồ sơ nói rõ khởi động lại gateway cần lời riêng của Mạnh ngay lúc làm (cả khi cài lẫn lùi) và bản vá không cứu ca phiên bị máy chủ đẩy ra (chỉ quét QR).

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-va-goc-bo-hen-khoi-dong-lai-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r4
  exit_code: 0
  verified_at: 2027-01-01T14:51:14Z
  output: |
    duration_ms 536135.385916

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-va-goc-bo-hen-khoi-dong-lai-SUITE-lint-r4
  exit_code: 0
  verified_at: 2027-01-01T14:51:14Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-va-goc-bo-hen-khoi-dong-lai-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r4
  exit_code: 0
  verified_at: 2027-01-01T14:51:14Z
  output: |
    duration_ms 137640.544208

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-va-goc-bo-hen-khoi-dong-lai-SUITE-test_a-r4
  exit_code: 0
  verified_at: 2027-01-01T14:51:14Z
  output: |
    duration_ms 762866.046084

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-va-goc-bo-hen-khoi-dong-lai-SUITE-test_b-r4
  exit_code: 0
  verified_at: 2027-01-01T14:51:14Z
  output: |
    duration_ms 273526.708625

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: r4-l12-1-20270101145114
  exit_code: 0
  verified_at: 2027-01-01T14:51:14Z
  output: |
    duration_ms 8332236.626334

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-va-goc-bo-hen-khoi-dong-lai-SUITE-test_lint_rules-r4
  exit_code: 0
  verified_at: 2027-01-01T14:51:14Z
  output: |
    suite-neu-doi: bỏ qua ui_lint_rules: không đổi app/**, db/**, CONTEXT.md, .claude/skills/onehub-ui/** (27 tệp đổi ngoài vùng)

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-va-goc-bo-hen-khoi-dong-lai-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r4
  exit_code: 0
  verified_at: 2027-01-01T14:51:14Z
  output: |
    suite-neu-doi: bỏ qua portal_static: không đổi app/**, db/**, scripts/check-portal-compliance.mjs, scripts/check-ops-tier-a.mjs … (+6) (27 tệp đổi ngoài vùng)

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-va-goc-bo-hen-khoi-dong-lai-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r4
  exit_code: 0
  verified_at: 2027-01-01T14:51:14Z
  output: |
    duration_ms 50963.404833

## Known limits

## Ngoài hợp đồng

## Analyst

none — không eval nào được ghi nhận xanh trên cả hai phía. Điều này không chứng minh các eval phân biệt được: baseline của cả sáu eval máy không đo được.

Các suite `ui_lint_rules` và `portal_static` được `suite-neu-doi` bỏ qua, không chạy ca nào. Kết quả xanh của chúng không chứng minh gì.

### Baseline khong do

- bash collector/openclaw/tests/hoi-phien/chay.sh tu-noi-lai: bo qua baseline: tep collector/openclaw/tests/hoi-phien/chay.sh co o cay dang kiem nhung chua co o merge-base 2b1218f640eb20e842344041611040a43405e9c5 — eval moi, chay tren code cu khong phan biet gi
- bash collector/openclaw/tests/hoi-phien/chay.sh mat-phien: bo qua baseline: tep collector/openclaw/tests/hoi-phien/chay.sh co o cay dang kiem nhung chua co o merge-base 2b1218f640eb20e842344041611040a43405e9c5 — eval moi, chay tren code cu khong phan biet gi
- bash collector/openclaw/tests/hoi-phien/chay.sh nhat-ky: bo qua baseline: tep collector/openclaw/tests/hoi-phien/chay.sh co o cay dang kiem nhung chua co o merge-base 2b1218f640eb20e842344041611040a43405e9c5 — eval moi, chay tren code cu khong phan biet gi
- bash collector/openclaw/tests/hoi-phien/chay.sh cho-khac: bo qua baseline: tep collector/openclaw/tests/hoi-phien/chay.sh co o cay dang kiem nhung chua co o merge-base 2b1218f640eb20e842344041611040a43405e9c5 — eval moi, chay tren code cu khong phan biet gi
- bash collector/openclaw/tests/hoi-phien/chay.sh khoa-gui: bo qua baseline: tep collector/openclaw/tests/hoi-phien/chay.sh co o cay dang kiem nhung chua co o merge-base 2b1218f640eb20e842344041611040a43405e9c5 — eval moi, chay tren code cu khong phan biet gi
- bash collector/openclaw/tests/hoi-phien/chay.sh dien-tap: bo qua baseline: tep collector/openclaw/tests/hoi-phien/chay.sh co o cay dang kiem nhung chua co o merge-base 2b1218f640eb20e842344041611040a43405e9c5 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — không eval nào chạy nhiều lần.

## Iterations

Round 1: REJECT — lệnh suite `pipeline_a` và `pipeline_b` đỏ (không gắn eval). Review còn một lỗi trong hợp đồng ở AC-2: kết luận «mất phiên» sai khi lượt hỏi khác đang đăng nhập lại. Trả về bước thi công.

Round 2: PENDING-JUDGMENT — E1 tới E6 và mọi lệnh suite đạt, E7 chờ người phán. Review còn một lỗi trong hợp đồng ở AC-2 (lượt hỏi khác thay phiên khi lượt này đang ở lượt hai).

Round 3: REJECT — lệnh suite `app_ui` đỏ (không gắn eval). E1 tới E6 đạt, E7 chờ người phán, bước soát mã không nêu lỗi trong hợp đồng. Đã hết ba vòng, chuyển người quyết.

Round 4: PENDING-JUDGMENT — vòng vượt trần, Mạnh cho chấm (`decisions.jsonl`, dòng d-20261230T212901Z-40): sửa phép đo và script lùi, bảng thử của E2 từ 246 xuống 221 ô. E1 tới E6 đạt, mọi lệnh suite xanh, E7 chờ người phán. Review còn một lỗi trong hợp đồng ở AC-6 (số chạy thử ở mục 2 của `ap.md` không khớp lượt đo được ghi).
