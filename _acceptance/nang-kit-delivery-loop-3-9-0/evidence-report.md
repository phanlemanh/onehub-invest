---
schema_version: 2
feature_slug: nang-kit-delivery-loop-3-9-0
verdict: PENDING-JUDGMENT
failed_evals: []
reason: "T3 — mọi eval máy đạt; E10 (judgment) chờ chữ ký trực tiếp của người ở Cổng Bằng chứng"
verified_by: lượt chấm tuần tự trên M5 (cham-tuan-tu.mjs, worktree ht65-cham) cho E1–E9 và chín suite; E10 do một tác tử chấm ngữ cảnh sạch chỉ đọc tệp inputs
enforcement_mode: strict
bypass_used: false
verified_commit: 7a1b92ec3890074a032eca30d52411e185d5a54a
human_signoff:
---

# Evidence Report: nang-kit-delivery-loop-3-9-0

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
| E9 | AC-9 | script | PASS |
| E10 | AC-10 | judgment | PASS (chờ người) |

## Evidence

- eval: E1
  run_id: m5-nang-kit-delivery-loop-3-9-0-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ht65_settings
  verified_at: 2026-12-20T05:36:50Z
  output: |
    ok   HT65-AC-1 K1 đạt
    ok   HT65-AC-1 K2 đạt
    ok   HT65-AC-1 K3 đạt
    ok   HT65-AC-1 chợ acceptance-gate-kit không còn trong extraKnownMarketplaces
    ok   HT65-AC-1 $schema/permissions/hooks trùng nền 800f68eabbdc
    ok   HT65-AC-1 bản phá k1 đỏ: K1: chợ delivery-loop có, gói chưa bật: feature-loop
    ok   HT65-AC-1 bản phá k2 đỏ: K2: chưa tắt đích danh: dieu-phoi
    ok   HT65-AC-1 bản phá quyen đỏ: khác nền ở permissions
    ok   HT65-AC-1 bản phá cho-cu đỏ: chợ cũ còn khai trong extraKnownMarketplaces

- eval: E2
  run_id: m5-nang-kit-delivery-loop-3-9-0-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ht65_chep
  verified_at: 2026-12-20T05:36:50Z
  output: |
    ok   HT65-AC-2 33/33 trùng byte 3.10.0
    ok   HT65-AC-2 không có lib/out-of-contract.js
    ok   HT65-AC-2 bản phá lech đỏ: lệch lib/evidence-core.cjs
    ok   HT65-AC-2 bản phá thieu đỏ: thiếu scripts/so-khoa.cjs
    ok   HT65-AC-2 bản phá js-cu đỏ: còn lib/out-of-contract.js

- eval: E3
  run_id: m5-nang-kit-delivery-loop-3-9-0-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ht65_lenh
  verified_at: 2026-12-20T05:36:50Z
  output: |
    ok   HT65-AC-3 0 dòng còn marketplaces/acceptance-gate-kit
    ok   HT65-AC-3 can-cung-tieu-chi-gom-tin-suy-ra/evals.yaml chỉ đổi đường
    ok   HT65-AC-3 can-cung-tieu-chi-gom-tin-suy-ra có dòng sổ revisit trỏ nang-kit-delivery-loop-3-9-0
    ok   HT65-AC-3 thay chuỗi trên nền 800f68eabbdc = bản nhánh (ngoài khoá ht65_*): 32 dòng đổi
    ok   HT65-AC-3 bản phá doi-nghia đỏ: dòng 970 khác ngoài đường
    ok   HT65-AC-3 bản phá sot đỏ: còn chuỗi cũ ở dòng 970

- eval: E4
  run_id: m5-nang-kit-delivery-loop-3-9-0-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ht65_chay_moi
  verified_at: 2026-12-20T05:36:50Z
  output: |
    ok   HT65-AC-4 design gate qua bộ giải bố cục mới: /Users/manhphan/.claude/plugins/cache/delivery-loop/acceptance-gate/3.10.0
    ok   HT65-AC-4 check-lo-trinh bước 6 so gói 3.10.0, 0 bản chép lệch
         ngoài AC-4: răng phủ pham-vi-phan-loai-2310.md đỏ vì cảnh báo (rc=0, phủ 37 mã, phạm vi 37 mã, cần 37) — đỏ sẵn ở merge-base
         ngoài AC-4: răng phủ pham-vi-cam-mau-2310.md đỏ vì cảnh báo (rc=0, phủ 14 mã, phạm vi 14 mã, cần 14) — đỏ sẵn ở merge-base
    ok   HT65-AC-4 bản phá home-rong đỏ (thoát 1)

- eval: E5
  run_id: m5-nang-kit-delivery-loop-3-9-0-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ht65_script
  verified_at: 2026-12-20T05:36:52Z
  output: |
    ok   HT65-AC-5 K4 đạt
    ok   HT65-AC-5 scripts/ không còn acceptance-gate-kit ngoài tệp chép kit
    ok   HT65-AC-5 node --test design-floor-vung + don-hex-tho: # fail 0, skipped 0
    ok   HT65-AC-5 bản phá chuoi-cu đỏ: scripts/glossary/acceptance.mjs

- eval: E6
  run_id: m5-nang-kit-delivery-loop-3-9-0-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ht65_ten_lenh
  verified_at: 2026-12-20T05:36:53Z
  output: |
    ok   HT65-AC-6 K5 còn 14 chỗ, cả 14 nằm trong danh sách lịch sử
    ok   HT65-AC-6 danh sách lịch sử nằm trọn trong tập đã khai (14 dòng; ROADMAP §3 = dòng 435–1650)
    ok   HT65-AC-6 AGENTS.md, ROADMAP §0, lo-trinh.json ghi_chu dùng tên mới
    ok   HT65-AC-6 bản phá ngoai-ds đỏ: docs/plan/gia-ht65.md:1
    ok   HT65-AC-6 bản phá ngoai-tap-lich-su đỏ: AGENTS.md:8

- eval: E7
  run_id: m5-nang-kit-delivery-loop-3-9-0-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ht65_thay_the
  verified_at: 2026-12-20T05:36:54Z
  output: |
    ok   HT65-AC-7 bat-dieu-phoi-cap-du-an/E1 not-run, superseded_by nang-kit-delivery-loop-3-9-0#AC-1
    ok   HT65-AC-7 bat-dieu-phoi-cap-du-an/E2 not-run, superseded_by nang-kit-delivery-loop-3-9-0#AC-1
    ok   HT65-AC-7 bat-dieu-phoi-cap-du-an/E3 not-run, superseded_by nang-kit-delivery-loop-3-9-0#AC-1
    ok   HT65-AC-7 bat-dieu-phoi-cap-du-an/E4 not-run, superseded_by nang-kit-delivery-loop-3-9-0#AC-1
    ok   HT65-AC-7 design doc nêu đủ bốn thẻ bat-dieu-phoi-cap-du-an/E1…E4
    ok   HT65-AC-7 lo-trinh-2310/evals.yaml trùng merge-base 800f68eabbdc
    ok   HT65-AC-7 lo_trinh_static bước 1: settings.json: bật roadmap@delivery-loop, quyền/hook giữ nguyên như nền
    ok   HT65-AC-7 lo_trinh_static: không dòng đỏ mới; 2 dòng răng phủ đỏ vì cảnh báo, đã đỏ ở merge-base 800f68eabbdc (pham-vi-phan-loai-2310.md, pham-vi-cam-mau-2310.md)
    ok   HT65-AC-7 bat-dieu-phoi-cap-du-an có dòng sổ revisit trỏ nang-kit-delivery-loop-3-9-0
    ok   HT65-AC-7 lo-trinh-2310 có dòng sổ revisit trỏ nang-kit-delivery-loop-3-9-0
    ok   HT65-AC-7 bản phá thieu-tro đỏ: E4
    ok   HT65-AC-7 bản phá thieu-the đỏ: E4
    ok   HT65-AC-7 bản phá lo-trinh-sua đỏ
    ok   HT65-AC-7 bản phá do-moi đỏ: bản chép khác kit

- eval: E8
  run_id: m5-nang-kit-delivery-loop-3-9-0-E8-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ht65_luoi
  verified_at: 2026-12-20T05:36:55Z
  output: |
         của chính vòng (bat-dieu-phoi cũ vì evals.yaml khai thay thế): [bat-dieu-phoi-cap-du-an] evidence is stale (verified_commit bfde6bf2cd50)
         của chính vòng (can-cung cũ vì evals.yaml đổi đường): [can-cung-tieu-chi-gom-tin-suy-ra] evidence is stale (verified_commit 1752c743f175)
         của chính vòng (HT65 chưa ký): [nang-kit-delivery-loop-3-9-0] status=implemented but no evidence-report.md
    ok   HT65-AC-8 lưới: 0 VIOLATION ngoài hồ sơ của chính vòng (3 dòng của chính vòng)
    ok   HT65-AC-8 bản đồ khớp
    ok   HT65-AC-8 bản phá vi-pham-khac đỏ: hs-khac
    ok   HT65-AC-8 bản phá chinh-vong-khac đỏ

- eval: E9
  run_id: m5-nang-kit-delivery-loop-3-9-0-E9-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ht65_ghim_lai
  verified_at: 2026-12-20T05:39:28Z
  output: |
    ok   HT65-AC-9 lệnh in 49 hồ sơ, bảng ghi 49, trùng tập
    ok   HT65-AC-9 mọi dòng bảng có lý do
    ok   HT65-AC-9 mục nói bước 6 ghim khi lưới gọi tên
    ok   HT65-AC-9 tập độc lập 49 hồ sơ = bảng (49 khoá)
    ok   HT65-AC-9 bản phá thieu-dong đỏ: anh-tren-the-gan-nhan
    ok   HT65-AC-9 bản phá thua-dong đỏ
    ok   HT65-AC-9 bản phá thieu-cau-buoc-6 đỏ

- eval: E10
  run_id: m5-nang-kit-delivery-loop-3-9-0-E10-r1
  judged_by: một tác tử chấm ngữ cảnh sạch (feature-loop:cham-doc), chỉ đọc docs/plan/nang-kit-3-9-0.md tại 7a1b92ec3890
  verdict: PASS
  rationale: Bốn vế đều trích được. Yếu nhỏ: gói cài ở phạm vi người dùng, kho bật sau gộp (tệp giải thích); tệp không nói diagram-design trên Mac mini đã đúng bản; lệnh restore chỉ viết cho checkout chính Mac mini.
  votes:
    - vế 1: có — M5: vòng «for p in acceptance-gate feature-loop diagram-design dispatch roadmap knowledge; do claude plugin install "$p@delivery-loop"; … done»; Mac mini: «Mac mini đã có bốn gói 3.9.0 …, thiếu roadmap, knowledge» + lệnh install roadmap/knowledge + update ba gói.
    - vế 2: có — «Bước 5» phần «Lệnh kiểm»: kiem-ban-cai.mjs --may --ref v3.10.0 cho hai máy; «Sau gộp» bước 3: chuyen-kho.mjs --kho ~/dev/onehub-invest --phien cho Mac mini và M5 (cùng kiem-ban-cai).
    - vế 3: có — «… thì trả tệp về: git -C ~/dev/onehub-invest restore .claude/settings.json», kèm git diff --exit-code.
    - vế 4: có — «Bỏ sáu dòng "<gói>@delivery-loop": false khỏi … settings.local.json …, và khỏi … của mọi worktree còn mang chúng» + lệnh grep -l.
  human_override:  # chi nguoi ghi

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: m5-nang-kit-delivery-loop-3-9-0-SUITE-agent-r1
  exit_code: 0
  verified_at: 2026-12-20T05:08:54Z
  so_ca: 491 ca, qua 490, đỏ 0, bỏ qua 1 · 5.3′
  chon: chạy agent — đổi scripts/can-cu-s1.cjs (+20 tệp trong vùng)

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: m5-nang-kit-delivery-loop-3-9-0-SUITE-app-r1
  exit_code: 0
  verified_at: 2026-12-20T05:14:13Z
  so_ca: tsc không lỗi; lint 0 lỗi, 5 cảnh báo · 0.2′
  chon: chạy app — đổi scripts/can-cu-s1.cjs (+19 tệp trong vùng)

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: m5-nang-kit-delivery-loop-3-9-0-SUITE-app_ui-r1
  exit_code: 0
  verified_at: 2026-12-20T05:14:24Z
  so_ca: 1615 ca, qua 1590, đỏ 0, bỏ qua 25 · 8.9′
  chon: chạy app_ui — đổi scripts/can-cu-s1.cjs (+19 tệp trong vùng)

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: m5-nang-kit-delivery-loop-3-9-0-SUITE-pipeline_a-r1
  exit_code: 0
  verified_at: 2026-12-20T05:23:17Z
  so_ca: 906 ca, qua 885, đỏ 0, bỏ qua 21 · 9.2′
  chon: chạy pipeline_a — đổi LO-TRINH.html (+21 tệp trong vùng)

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: m5-nang-kit-delivery-loop-3-9-0-SUITE-pipeline_b-r1
  exit_code: 0
  verified_at: 2026-12-20T05:32:28Z
  so_ca: 1092 ca, qua 1090, đỏ 0, bỏ qua 2 · 3.7′
  chon: chạy pipeline_b — đổi LO-TRINH.html (+21 tệp trong vùng)

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: m5-nang-kit-delivery-loop-3-9-0-SUITE-pipeline_that-r1
  exit_code: 0
  verified_at: 2026-12-20T05:36:12Z
  so_ca: bỏ qua theo vùng · 0.0′
  chon: bỏ qua pipeline_that — nhánh không đổi tệp nào trong vùng của suite

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: m5-nang-kit-delivery-loop-3-9-0-SUITE-ui_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-20T05:36:13Z
  so_ca: bỏ qua theo vùng · 0.0′
  chon: bỏ qua ui_lint_rules — không đổi app/**, db/**, CONTEXT.md, .claude/skills/onehub-ui/**

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: m5-nang-kit-delivery-loop-3-9-0-SUITE-portal_static-r1
  exit_code: 0
  verified_at: 2026-12-20T05:36:13Z
  so_ca: bỏ qua theo vùng · 0.0′
  chon: bỏ qua portal_static — không đổi app/**, db/**, scripts/check-portal-compliance.mjs, scripts/check-ops-tier-a.mjs

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: m5-nang-kit-delivery-loop-3-9-0-SUITE-dc1_thoi_gian_that-r1
  exit_code: 0
  verified_at: 2026-12-20T05:36:13Z
  so_ca: 1 ca, qua 1, đỏ 0, bỏ qua 0 · 0.6′
  chon: luôn chạy (không bọc suite-neu-doi), DB lượt trên M5

## Known limits

- **AC-7 đổi một vế sau Cổng 1.5 (chờ người duyệt, dòng sổ d-20261220T045809Z-21).** Lệnh `lo_trinh_static` đã thoát khác 0 ở merge-base 800f68e: hai dòng «răng phủ» đỏ vì cảnh báo của bộ cắt lượt đời mới (chưa khai vùng, cỡ tiêu chí ngoài mục tiêu, cần tách), trong khi hồ sơ `lo-trinh-2310` E5 đòi «0 cảnh báo». E7 nay đo «không dòng đỏ mới». Hồ sơ `lo-trinh-2310` đỏ trên main từ trước HT65; sửa dữ liệu lộ trình hay phép đo E5 là việc riêng.
- **Con trỏ thay thế chỉ được nhận sau chữ ký.** Lưới chỉ nhận `superseded_by` của `bat-dieu-phoi-cap-du-an` khi HT65 đã `signed-off`; tới lúc đó lưới báo `bat-dieu-phoi-cap-du-an` và `can-cung-tieu-chi-gom-tin-suy-ra` là bằng chứng cũ. Làn ghim lại hai hồ sơ trên M5 chạy ngay sau chữ ký (dòng sổ d-20261220T042906Z-16), rồi lưới phải ra `clean` trước khi mở PR.
- **K6 chưa đo.** `chuyen-kho.mjs --phien` chỉ đo được khi `.claude/settings.json` của checkout chính đã đổi, nên nằm ở mục «Sau gộp» của `docs/plan/nang-kit-3-9-0.md`.
- **Danh sách lịch sử ghim theo `tệp:dòng`.** `lich-su-giu-nguyen.txt` có `docs/ROADMAP.md:1400`; gộp main mà §3 đổi số dòng thì E6 đỏ khi ghim lại — sinh lại danh sách bằng hàm `choK5` của probe.
- **Ba ca design-floor đỏ sẵn trên main, ngoài eval của vòng.** `scripts/design-floor/*.test.mjs` còn 3 ca đỏ (hai ca M2-AC-5 của gen-registry, ca tmp-sạch), cả ba đỏ trên main; vòng này làm xanh 13 ca khác nhờ đổi đường gói.
- **E10: ba chỗ yếu nhỏ người chấm nêu.** Tệp không nói `diagram-design` trên Mac mini đã đúng bản; gói cài ở phạm vi người dùng, kho bật sau gộp (tệp có giải thích); lệnh `restore` chỉ viết cho checkout chính Mac mini.
- **Cách chấm.** E1–E9 và suite chạy tuần tự trên M5 bằng `cham-tuan-tu.mjs` (không qua Workflow acceptance-verify); E10 do một tác tử chấm ngữ cảnh sạch, không phải hội đồng ba vai; không đo baseline.

## Ngoài hợp đồng

## Analyst

baseline: không đo — lượt chấm tuần tự trên M5 không chạy lại lệnh trên merge-base. Mỗi eval máy tự mang chiều đỏ (các dòng «bản phá … đỏ» trong output), cùng hàm, cùng fixture.

## Variance

none — mỗi eval chạy một lần

## Iterations

Round 1: mọi eval máy đạt trên commit 7a1b92ec3890074a032eca30d52411e185d5a54a (M5, 05:08–05:39Z, 18 lệnh, 0 đỏ); E10 judgment PASS, chờ người ký trực tiếp (T3).
