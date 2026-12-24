---
schema_version: 2
feature_slug: nang-kit-3-11-0
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: cfadf678f45edcd6110777ffa04f8f0e3955c135
human_signoff: Mạnh 2026-12-24
---

# Evidence Report: nang-kit-3-11-0

Định đoạt 2026-12-24: Mạnh ký. Mục trong hợp đồng về AC-7 đã sửa trong tài liệu sau vòng 4 (chưa chấm lại); các giới hạn nằm ở Known limits của hợp đồng.

Vòng 4: E1 đến E6 và chín lệnh suite đạt. E7 chờ người quyết; hội đồng đề xuất PASS với hai phiếu đạt và một phiếu không đạt (lăng kính operational-feasibility). Còn một phát hiện mức vừa trong hợp đồng ở AC-7, ghi ở review-findings.md: câu «đạt khi» của bước 4 phần A mục lùi dựa vào một dòng mà lệnh `/dispatch:status` không in ra.

Giờ ở các dòng `verified_at` lấy từ dấu giờ trong `run_id` của lệnh suite pipeline_that (`r4-l12-1-20261223145303`); kết quả máy không ghi giờ riêng cho từng lệnh.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | script | PASS |
| E7 | AC-7 | judgment | UNCERTAIN |

## Evidence

- eval: E1
  run_id: minted-nang-kit-3-11-0-E1-r4
  exit_code: 0
  baseline: green
  verifier: _acceptance/nang-kit-3-11-0/rang/do.mjs
  verified_at: 2026-12-23T14:53:03Z
  output: |
    ok   bản phá phải đỏ, nêu «khác nền ở permissions»: khác nền ở permissions

    __EXIT=0

- eval: E2
  run_id: minted-nang-kit-3-11-0-E2-r4
  exit_code: 0
  baseline: green
  verifier: _acceptance/nang-kit-3-11-0/rang/do.mjs
  verified_at: 2026-12-23T14:53:03Z
  output: |
    ok   bản phá phải đỏ, nêu «thiếu lib/khoa-mac-dinh.cjs»: thiếu lib/khoa-mac-dinh.cjs

    __EXIT=0

- eval: E3
  run_id: minted-nang-kit-3-11-0-E3-r4
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/nang-kit-3-11-0/rang/do.mjs
  verified_at: 2026-12-23T14:53:03Z
  output: |
    ok   bản phá phải đỏ, nêu «thiếu lib/khoa-mac-dinh.cjs»: NOTE [config]: thiếu lib/khoa-mac-dinh.cjs hay lib/evidence-core.cjs cạnh pre-merge-check.sh (hay thiếu node) — risk_tiers.stale_scope đọc như trước vòng:

    __EXIT=0

- eval: E4
  run_id: minted-nang-kit-3-11-0-E4-r4
  exit_code: 0
  baseline: red
  verifier: _acceptance/nang-kit-3-11-0/rang/do.mjs
  verified_at: 2026-12-23T14:53:03Z
  output: |
    ok   bản phá phải đỏ, nêu «chạm _acceptance/nang-kit-delivery-loop-3-9-0/evals.yaml»: chạm _acceptance/nang-kit-delivery-loop-3-9-0/evals.yaml

    __EXIT=0

- eval: E5
  run_id: minted-nang-kit-3-11-0-E5-r4
  exit_code: 0
  baseline: green
  verifier: _acceptance/nang-kit-3-11-0/rang/do.mjs
  verified_at: 2026-12-23T14:53:03Z
  output: |
    ok   bản phá phải đỏ, nêu «M2-AC-6»: not ok M2-AC-6 không catalog: thoát 1, không ghi tệp, thông điệp ghim

    __EXIT=0

- eval: E6
  run_id: minted-nang-kit-3-11-0-E6-r4
  exit_code: 0
  baseline: green
  verifier: _acceptance/nang-kit-3-11-0/rang/do.mjs
  verified_at: 2026-12-23T14:53:03Z
  output: |
    ok   kiểm · kho khác trỏ chỗ không có thì chỉ cảnh báo 

    __EXIT=0

- eval: E7
  judged_by: judge-panel (fresh context, ba lăng kính)
  verdict: UNCERTAIN
  rationale: Hội đồng đề xuất PASS, hai phiếu đạt và một phiếu không đạt. Hợp đồng hạng T3 nên mục này chờ người quyết trực tiếp.
  panel:
    - domain-correctness: PASS — Tài liệu đi đúng thứ tự (sáu điều kiện, ngừng cấp lượt, khe trống hai máy, sao lưu, gộp, nâng M5 rồi Mac mini, lõi 3.11.0, mở lại phiên, thử một dãy rồi mới cấp lại), các bước có lệnh và câu «đạt khi»; mục lùi có lệnh và câu «đạt khi» cho từng máy, mô tả bốn việc khớp với `lui()` và `cho_ve()` trong kit-may.py, và phần B nêu lùi hẳn theo thứ tự kèm người làm. Điểm trừ nhỏ, không đổi phán quyết: ở lượt nâng lại, lệnh sao lưu ở bước 3 phải tự bỏ một đoạn đường dẫn thay vì chép nguyên.
    - operational-feasibility: FAIL — Trình tự, lệnh, mục lùi và phần lùi hẳn nhìn chung đủ và khớp với `lui` trong kit-may.py, nhưng đường lượt nâng lại (hiện hành, PR 848) làm theo nguyên chữ thì hỏng. Sau khi gộp 848, câu «đạt khi» tiếp theo của bước 4 (`Đạt khi lệnh sau in đã gộp và đã kéo về`) vẫn kiểm commit gộp của PR 836, đã gộp từ trước, nên in đạt mà không chứng được gì về 848. Điều kiện 5 và các lệnh sao lưu, gộp mã cứng worktree `db-tu-len-sau-khoi-dong` và chỉ được thay bằng lời văn; điều kiện 5 và bước 8.7 không có lệnh thay cho lượt nâng lại, hoặc bước 7 và 8.1 thiếu câu «đạt khi»/lệnh chép chạy được.
    - spec-alignment: PASS — Tài liệu có đủ điều kiện trước, rồi đúng thứ tự: ngừng cấp lượt, khe trống hai máy, sao lưu, gộp PR, nâng M5 rồi Mac mini, lõi từ gói 3.11.0, thử một dãy rồi mới mở pha, mỗi bước có lệnh chép được và câu «đạt khi» (bước mở lại phiên là thao tác tay, có tiêu chí đạt). Mục lùi có cách lùi và «đạt khi» cho cả M5 và Mac mini, mô tả khớp với `lui` (đưa chợ về v3.10.0, dựng lại từ sao lưu, sửa sổ cài, dời bản cao hơn mà không xoá); phần B nêu đúng thứ tự đổi ghim, worktree và kho khác, dọn 3.11.0, kiểm, kèm người làm từng bước.
  required_evidence:
    - Bản docs/plan/nang-kit-3-11-0.md mà mọi bước ở đường PR 848 có lệnh chép nguyên chạy được: sao lưu (hiện chỉ bảo người đọc tự bỏ đoạn `/.claude/worktrees/db-tu-len-sau-khoi-dong` khỏi đường dẫn) và điều kiện 5 (hiện chỉ có lệnh cd vào worktree của lượt trước) có khối lệnh riêng cho lượt nâng lại, hoặc câu xác nhận rõ lệnh cũ vẫn đúng.
    - Bản tài liệu có dòng «đạt khi» ở bước 4 kiểm đúng PR 848 (ví dụ `gh pr view 848 --json mergeCommit` + merge-base --is-ancestor) thay cho PR 836 trên đường nâng lại.
    - Bản tài liệu có lệnh chép chạy được cho bước 7 (mở lại phiên, thao tác tay) hoặc ghi rõ là thao tác tay được miễn lệnh, và dòng `rut` ở bước 8.1 đặt trong khối lệnh không cần người đọc tự thay `s4`.
  human_override: Mạnh 2026-12-24 — Đạt

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-nang-kit-3-11-0-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r4
  exit_code: 0
  verified_at: 2026-12-23T14:53:03Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-nang-kit-3-11-0-SUITE-lint-r4
  exit_code: 0
  verified_at: 2026-12-23T14:53:03Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-nang-kit-3-11-0-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r4
  exit_code: 0
  verified_at: 2026-12-23T14:53:03Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-nang-kit-3-11-0-SUITE-test_a-r4
  exit_code: 0
  verified_at: 2026-12-23T14:53:03Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-nang-kit-3-11-0-SUITE-test_b-r4
  exit_code: 0
  verified_at: 2026-12-23T14:53:03Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: r4-l12-1-20261223145303
  exit_code: 0
  verified_at: 2026-12-23T14:53:03Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-nang-kit-3-11-0-SUITE-test_lint_rules-r4
  exit_code: 0
  verified_at: 2026-12-23T14:53:03Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-nang-kit-3-11-0-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r4
  exit_code: 0
  verified_at: 2026-12-23T14:53:03Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-nang-kit-3-11-0-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r4
  exit_code: 0
  verified_at: 2026-12-23T14:53:03Z

## Known limits

- 3.11.0 tự bật chấm lại cùng lượt khi sản phẩm không đổi. Bản sửa chỉ thêm tệp mã mới chưa commit có thể bị coi là «không đổi», nên kết quả cũ được mang sang. Tắt nó phải sửa `_acceptance/config.yaml`, mà vòng này không chạm. Chỗ chặn duy nhất là lời dặn commit trước khi chấm.
- Từ 16:58 ngày 22/12, các lượt `s4` trên Mac mini (GT6, HT69, HT11, BT3) có thể đã ghép feature-loop 3.10.0 với acceptance-gate 3.11.0. Không chấm lại: theo diff, phần acceptance-gate không đổi phán quyết với cấu hình của kho; chưa đối chứng từng lượt.
- Các giới hạn AC-6 Mạnh đã nhận, và giới hạn lùi với nơi chưa ghim v3.10.0 đang chờ Mạnh nhận khi ký lại, nằm ở mục Notes của contract.md.
- Phát hiện trong hợp đồng ở AC-7 của vòng này không nằm trong các giới hạn đó.

## Ngoài hợp đồng

Bốn mục mới của vòng 4 và mười ba mục mang từ các vòng trước, chi tiết và đề xuất ở review-findings.md; người quyết ở Cổng 2. Các mục mang sang không được chấm lại ở vòng này. Một số mục nói về thư mục giữ chỗ, trong khi tiêu đề commit a801865ff ghi đã bỏ thư mục ấy, nên người đọc cần đối chiếu trước khi quyết.

## Analyst

Eval không phân biệt (đạt trên cả HEAD lẫn baseline); cần viết lại để khẳng định hành vi mới, hoặc người xác nhận đây là lưới chống hồi quy có chủ ý:

- E1 (`node _acceptance/nang-kit-3-11-0/rang/do.mjs E1`)
- E2 (`node _acceptance/nang-kit-3-11-0/rang/do.mjs E2`)
- E5 (`node _acceptance/nang-kit-3-11-0/rang/do.mjs E5`)
- E6 (`node _acceptance/nang-kit-3-11-0/rang/do.mjs E6`)

Baseline khong do

- node _acceptance/nang-kit-3-11-0/rang/do.mjs E3: baseline vuot tran 180 giay/lenh — da dung ca cay tien trinh; BLOCKED ha tang, khong phai ket qua cua code cu

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: E1 đến E6 và chín lệnh suite đạt, E7 chờ người; báo cáo được Mạnh ký PASS ngày 23/12. Sau đó công cụ nâng được sửa (Mạnh duyệt sửa cả phần nâng và phần lùi) nên chấm lại.
Round 2: E1 đến E6 và chín lệnh suite đạt; không eval nào hỏng. Hai phát hiện trong hợp đồng ở AC-6 (`lui` không giữ được khi phiên mới kéo chợ theo ref của kho; `nang` và `lui` không xét `ref` của chợ). Trả lại.
Round 3: E1 đến E6 và chín lệnh suite đạt; không eval nào hỏng. Hai phát hiện mức cao trong hợp đồng ở AC-6 (nơi gọi bộ dò không kèm `--require` vẫn chọn thư mục giữ chỗ 3.11.0, trong khi `lui` và `kiem 3.10.0` báo đạt). Đã hết ba vòng, chuyển người quyết.
Round 4: chấm thêm một vòng sau khi Mạnh đồng ý sửa AC-6 (theo contract.md). E1 đến E6 và chín lệnh suite đạt; không eval nào hỏng. Một phát hiện mức vừa trong hợp đồng ở AC-7; E7 chờ người, có một phiếu không đạt trong hội đồng.

### Re-pin lần 1 — 2026-12-23, do lấy main 59682201f sau vòng chấm 4; chạy trên Mac mini, worktree đã đủ gói cài
run_id: repin-20261223T212158Z-42961
sha: cfadf678f45edcd6110777ffa04f8f0e3955c135 · suites: 9 lệnh exit 0 · evals: 6/6 eval máy đạt kỳ vọng · ngoài làn máy: E7 · diff chạm vật đo ngoài làn máy: E7 — chưa chứng lại, đi vòng S4 delta · AC không có chốt máy: AC-7 · giữ theo phần đổi từ 71ea69a (paths không giao phần đổi, không chạy lại): E1←minted-nang-kit-3-11-0-E1-r4, E2←minted-nang-kit-3-11-0-E2-r4, E6←minted-nang-kit-3-11-0-E6-r4 · chạy lại theo phần đổi: E3 (vùng bị chạm: _acceptance/config.yaml), E4 (vùng bị chạm: _acceptance/config.yaml), E5 (vùng bị chạm: docs/plan/lo-trinh.json)
