---
schema_version: 2
feature_slug: khoang-gia-m2-suy-ra
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 9a734b41c43bce0a4158c62f04e8eff81c02b1bc
human_signoff: Mạnh 2026-11-30
---

# Evidence Report: khoang-gia-m2-suy-ra

Round 3. Mọi eval máy xanh; E12 (judgment) còn chờ người quyết ở Cổng 2 nên verdict là PENDING-JUDGMENT.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | script | PASS |
| E7 | AC-7 | script | PASS |
| E8 | AC-8 | ui-check | PASS |
| E9 | AC-8 | script | PASS |
| E10 | AC-8 | script | PASS |
| E11 | AC-8 | script | PASS |
| E12 | AC-9 | judgment | PASS đề xuất của hội đồng, chờ người chốt |
| E13 | AC-2 | script | PASS |
| E14 | AC-2 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-khoang-gia-m2-suy-ra-E1-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/khoang-gia-m2-suy-ra/probes/doc.sh
  verified_at: 2026-11-30T12:59:19Z
  output: |
    lệnh: bash _acceptance/khoang-gia-m2-suy-ra/probes/doc.sh AC-1
    ℹ duration_ms 55368.584958

- eval: E2
  run_id: minted-khoang-gia-m2-suy-ra-E2-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/khoang-gia-m2-suy-ra/probes/doc.sh
  verified_at: 2026-11-30T12:59:19Z
  output: |
    lệnh: bash _acceptance/khoang-gia-m2-suy-ra/probes/doc.sh AC-2
    ℹ duration_ms 55180.094083

- eval: E3
  run_id: minted-khoang-gia-m2-suy-ra-E3-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/khoang-gia-m2-suy-ra/probes/doc.sh
  verified_at: 2026-11-30T12:59:19Z
  output: |
    lệnh: bash _acceptance/khoang-gia-m2-suy-ra/probes/doc.sh AC-3
    ℹ duration_ms 57019.181625

- eval: E4
  run_id: minted-khoang-gia-m2-suy-ra-E4-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/khoang-gia-m2-suy-ra/probes/do-may-thu.sh
  verified_at: 2026-11-30T12:59:19Z
  output: |
    lệnh: bash _acceptance/khoang-gia-m2-suy-ra/probes/do-may-thu.sh
    khoang-gia-suy-ra-do: đạt

- eval: E5
  run_id: minted-khoang-gia-m2-suy-ra-E5-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/khoang-gia-m2-suy-ra/probes/doc.sh
  verified_at: 2026-11-30T12:59:19Z
  output: |
    lệnh: bash _acceptance/khoang-gia-m2-suy-ra/probes/doc.sh AC-5
    ℹ duration_ms 24402.216083

- eval: E6
  run_id: minted-khoang-gia-m2-suy-ra-E6-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/khoang-gia-m2-suy-ra/probes/doc.sh
  verified_at: 2026-11-30T12:59:19Z
  output: |
    lệnh: bash _acceptance/khoang-gia-m2-suy-ra/probes/doc.sh AC-6
    ℹ duration_ms 24845.431084

- eval: E7
  run_id: minted-khoang-gia-m2-suy-ra-E7-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/khoang-gia-m2-suy-ra/probes/doc.sh
  verified_at: 2026-11-30T12:59:19Z
  output: |
    lệnh: bash _acceptance/khoang-gia-m2-suy-ra/probes/doc.sh AC-7
    ℹ duration_ms 19553.343459

- eval: E8
  run_id: minted-khoang-gia-m2-suy-ra-E8-r3
  exit_code: 0
  baseline: n-a
  verifier: scripts/ui-capture.sh
  verified_at: 2026-11-30T12:59:19Z
  screenshot: evidence/E8-step1.png
  observed: |
    Đã mở từng frame bằng Read. Bản chạy sha 5adb97f42, cổng 3461, DB thử oneinvest_cg16_do_e8, bat = true lúc bắt đầu. step1 (1280x1500 sáng, tab=thieu page=376): 10 hàng «Rẻ trong phường» đứng trước, 5 hàng cuối có badge viền xanh nhạt «Giá tốt · suy ra» (Vinhomes Grand Park 83 căn·3PN, Ocean Park 502 căn·1PN), cột giá ghi «25–31 tr/m² · suy ra», khác hẳn badge «Giá tốt» đặc; suy ra đứng sau hàng có hạng thật. step2 (Tất cả p1): 15 hàng đều «Giá tốt» xanh đặc, giá/m² đơn, không dòng suy ra. step3 (sheet 11/15 «Căn hộ · 3PN · Long Biên», mở bằng URL ?can=, không bấm chuột): 2,5 tỷ 25–31 tr/m² · suy ra, −35%, khối «Vì sao giá tốt» đủ 5 ý: câu «Kể cả khi căn nhỏ nhất trong dải, giá/m² vẫn trong 20% thấp nhất của dự án», Khoảng giá/m² 25–31 tr/m² · suy ra, Dải m² ≈ 81–100 m² · suy ra · dự án × 3 PN, 162 căn, Thước dự án 48 tr/m² · 83 căn × 3 PN, Mức giảm ở đầu đắt 35%. step4 (tin thuê thiếu m²): «Khoảng giá/m² 192–259 nghìn/m² · suy ra», «Diện tích ≈ 27–36 m² · suy ra · dự án × 0 PN, 365 căn», không badge suy ra. step5: khung step1 chế độ tối, badge xanh đọc rõ trên nền tối. step6 390px (390x2600): bảng rút còn cột Căn/Giá, badge dưới tên, không cắt ngang; document scrollWidth 390 / clientWidth 390 (đo bằng playwright eval). step7 sheet 390px: khối «Vì sao giá tốt» đủ 5 ý; trang 390/390, dialog 389/389, thân sheet cuộn 389/389, không cuộn ngang. step8 (sáng, bat=false, 87%): khối «So với thước phường» dòng đầu «Nhãn suy ra đang tắt: kiểm ngược 87% < 90%», Khoảng giá/m² 25–31 tr/m² · suy ra và dải m² vẫn có, không badge suy ra. step9: cùng trang chế độ tối, cùng câu, đọc rõ. step10: chỉ còn khối lỗi đỏ «Không tải được căn này» + nút «Thử lại» + mã lỗi 2393743850, không render nội dung căn. Tất cả khung khớp Expected. Lưu ý quan sát: (a) bước 3 và 7 mở sheet qua URL ?can= thay vì bấm dòng; (b) để có khung nhãn tắt phải sửa cả bảng offer_inferred_price_range (ly_do) chứ không chỉ bat, vì giao diện đọc ly_do từ bảng; đã hoàn lại; (c) tin thuê step4 «Đã rời danh sách» nhưng vẫn có khoảng suy ra, khớp yêu cầu «khoảng có, không badge». Server 3461 là của giám sát, không tắt.
  network_observed: n-a (driver)
  ghi_chu: |
    Khung đã lưu (10): evidence/E8-step1.png đến E8-step10.png, công cụ scripts/ui-capture.sh (tự đăng nhập, che tầng A: đã che 0, không lộ tên). Lệnh DB thử chỉ trên oneinvest_cg16_do_e8, đã hoàn lại sau chụp (bat=true, 93.8, nhãn gia-tot-suy-ra, 87 dòng đạt ngưỡng kiểm lại). Bước 10: phiên psql thứ hai giữ khoá bảng 60 giây rồi nhả. Ảnh chụp không có đường đọc network (driver), E8-network.txt ghi rõ.

- eval: E9
  run_id: minted-khoang-gia-m2-suy-ra-E9-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/khoang-gia-m2-suy-ra/probes/doc.sh
  verified_at: 2026-11-30T12:59:19Z
  output: |
    lệnh: bash _acceptance/khoang-gia-m2-suy-ra/probes/doc.sh AC-8
    ℹ duration_ms 3438.787

- eval: E10
  run_id: minted-khoang-gia-m2-suy-ra-E10-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.app
  verified_at: 2026-11-30T12:59:19Z
  output: |
    lệnh: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
    typecheck và lint sạch

- eval: E11
  run_id: minted-khoang-gia-m2-suy-ra-E11-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.design.floor
  verified_at: 2026-11-30T12:59:19Z
  output: |
    lệnh: design-floor-s4.mjs --root .
    sàn thiết kế bậc M1 không báo hex thô mới

- eval: E13
  run_id: minted-khoang-gia-m2-suy-ra-E13-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/khoang-gia-m2-suy-ra/probes/test-hang.sh
  verified_at: 2026-11-30T12:59:19Z
  output: |
    lệnh: bash _acceptance/khoang-gia-m2-suy-ra/probes/test-hang.sh
    ℹ duration_ms 228623.985125

- eval: E14
  run_id: minted-khoang-gia-m2-suy-ra-E14-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-11-30T12:59:19Z
  output: |
    lệnh: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
    ℹ duration_ms 3410519.254

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-khoang-gia-m2-suy-ra-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r3
  exit_code: 0
  verified_at: 2026-11-30T12:59:19Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-khoang-gia-m2-suy-ra-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r3
  exit_code: 0
  verified_at: 2026-11-30T12:59:19Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-khoang-gia-m2-suy-ra-SUITE-test_a-r3
  exit_code: 0
  verified_at: 2026-11-30T12:59:19Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-khoang-gia-m2-suy-ra-SUITE-test_b-r3
  exit_code: 0
  verified_at: 2026-11-30T12:59:19Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-khoang-gia-m2-suy-ra-SUITE-test_lint_rules-r3
  exit_code: 0
  verified_at: 2026-11-30T12:59:19Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-khoang-gia-m2-suy-ra-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r3
  exit_code: 0
  verified_at: 2026-11-30T12:59:19Z

### Judgment

Đề xuất hội đồng (3 judge, cùng input), human_override để trống cho người quyết ở Cổng 2.

- eval: E12
  judged_by: judge panel (fresh context) — domain-correctness, operational-feasibility, spec-alignment
  verdict: PASS (đề xuất, chưa có chữ người)
  rationale: Cả bốn ý có kèm trích đúng chỗ. CONTEXT.md có hai mục đủ nhãn, code, «Slug URL: không có», định nghĩa và _Avoid_. ROADMAP §3 mục 50 ghi «ngoại lệ có tên» và dải vẫn không vào thước, hạng, offer_price_rank, area_m2. Hàng GC3 trong lo-trinh.json nói hiện «Khoảng giá/m² có nhãn suy ra». Câu chứng minh và ngưỡng 90% trong deals-chi-tiet.ts khớp CONTEXT.md.
  votes:
    - domain-correctness: PASS — Cả bốn ý đều có. CONTEXT.md dòng 413–427 có hai mục đủ nhãn, code, «Slug URL: không có» và _Avoid_ (giá/m² ước, giá/m² trung bình; có thể rẻ, giá tốt ước); định nghĩa nêu dải dự án × PN, đầu đắt = giá ÷ p10, dải dựng từ tin có m² thật, kiểm ngược dưới 90% thì nhãn tự tắt. ROADMAP §3 mục 50 dòng 877–882 ghi «ngoại lệ có tên» của câu «không dùng để chia giá khi chấm giá tốt», dải vẫn không vào thước, hạng phần trăm, offer_price_rank, area_m2. Hàng GC3 trong lo-trinh.json dòng 3221 viết «hiện Khoảng giá/m² có nhãn suy ra», ghi_chu dòng 3233 có «Sửa 20/11». deals-chi-tiet.ts khớp: nhãn «Giá tốt · suy ra», câu chứng minh giống từng chữ CONTEXT.md, định dạng «· suy ra» và ngưỡng 90% cũng khớp.
    - operational-feasibility: PASS — Cả bốn ý đều có. CONTEXT.md có hai mục đủ nhãn, code, «Slug URL: không có», định nghĩa và _Avoid_. ROADMAP §3 mục 50 (dòng 877-882) ghi nhãn riêng là «ngoại lệ có tên» và vẫn cấm dải vào thước, hạng, offer_price_rank, area_m2. cau_giao của GC3 ghi «hiện Khoảng giá/m² có nhãn suy ra», và chữ trong deals-chi-tiet.ts khớp CONTEXT.md.
    - spec-alignment: PASS — Cả bốn ý đều có. CONTEXT.md mục «Khoảng giá/m²» và «Giá tốt · suy ra» đủ nhãn, Code, «Slug URL: không có», định nghĩa (dải dự án × PN, đầu đắt = giá ÷ p10, nhóm dựng chỉ từ tin có m² thật, kiểm ngược dưới 90% thì tự tắt) và dòng _Avoid_. ROADMAP §3 mục 50 ghi «ngoại lệ có tên» và dải vẫn không vào thước, hạng phần trăm, offer_price_rank, area_m2. Hàng GC3 trong lo-trinh.json nói tin hiện «Khoảng giá/m² có nhãn suy ra»; các tệp trong danh sách không cho thấy lịch sử câu «không có giá/m²» cũ. Câu chứng minh trong deals-chi-tiet.ts khớp từng chữ với CONTEXT.md, nhãn «Giá tốt · suy ra» và ngưỡng 90% cũng khớp.
  human_override: Mạnh 2026-11-30 — Đạt

## Known limits

## Ngoài hợp đồng

## Analyst

Carried từ round 2 — baseline không đo lại round này (evals.yaml không đổi từ lần baseline cuối, round 2). Field baseline của từng eval ghi n-a vì round này không đo.

Eval không-phân-biệt (xanh cả HEAD lẫn baseline): không có.

## Variance

none — mọi eval chạy một lần (runs: 1), không eval nào có pass_rate lẫn.

## Iterations

Round 1: lịch sử giữ trong run-log.jsonl của hàng; không chép lại ở đây.
Round 2: 13/13 eval máy xanh trên sha 8fd500724, E14 pipeline_that chạy nền, E12 chờ người; sau đó sửa câu chứng minh «căn nhỏ nhất» ở ae9a4787e.
Round 3: chạy lại trên sha 5adb97f42, mọi eval máy xanh (E1–E11, E13, E14) và sáu lệnh suite hồi quy xanh; E8 chụp lại 10 khung trên HEAD; E12 còn chờ người quyết ở Cổng 2.

### Re-pin lần 1 — 2026-11-30, do ghim lại bằng làn eval
run_id: repin-20261130T202345Z-28107
sha: 9a734b41c43bce0a4158c62f04e8eff81c02b1bc · suites: 8 lệnh exit 0 · evals: 12/12 eval máy đạt kỳ vọng · ngoài làn máy: E8, E12 (E12 không khai paths) · AC không có chốt máy: AC-9
