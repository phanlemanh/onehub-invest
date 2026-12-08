---
schema_version: 2
feature_slug: bac-b1-chi-khu-cap-phuong
verdict: PASS
failed_evals: []
reason: "Mọi eval máy xanh ở d806ec5d0: E1–E5, E7, E9, E10 và 8 suite trên M5 (05/12), E6 trên máy thu dưới s4 (04/12, KẾT: KHỚP). E8 judgment đề xuất PASS, chờ người chốt. Soát mã: không còn P1; hai P2 chữ README hồ sơ áp đã sửa ở e86ef7abb (chỉ _acceptance/), E8 đọc lại và E9 chạy lại trên bản sửa; còn P3 — xem review-findings.md"
verified_by: phiên chấm M5 (M5.CG12), làn tay tuần tự cham-tuan-tu.mjs trên M5 theo lời GS (không Workflow); E6 do phiên N1 chạy trên Mac mini dưới s4 (evidence/s4-v4/e6-may-thu.txt); soát mã, phân loại phạm vi và E8 bằng tác tử ngữ cảnh mới
enforcement_mode: strict
bypass_used: false
verified_commit: 394fdc0d2b1fcb1935b42a1a754ffb1e60f3e069
human_signoff: Mạnh 2026-12-05
---

# Evidence Report: bac-b1-chi-khu-cap-phuong

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | script | PASS (máy thu, dưới s4) |
| E7 | AC-7 | script | PASS |
| E8 | AC-8 | judgment | PASS (Mạnh chốt ở Cổng 2, 2026-12-05) |
| E9 | AC-8 | script | PASS |
| E10 | AC-7 | test | PASS |

## Evidence

- eval: E1
  run_id: m5-bac-b1-chi-khu-cap-phuong-E1-r4
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bac-b1-chi-khu-cap-phuong/probes/db.sh
  verified_at: 2026-12-05T03:49:36Z
  output: |
    ℹ tests 2
    ℹ suites 0
    ℹ pass 2
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0
    ℹ todo 0
    ℹ duration_ms 88.278125

- eval: E2
  run_id: m5-bac-b1-chi-khu-cap-phuong-E2-r4
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bac-b1-chi-khu-cap-phuong/probes/db.sh
  verified_at: 2026-12-05T03:49:42Z
  output: |
    ℹ tests 3
    ℹ suites 0
    ℹ pass 3
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0
    ℹ todo 0
    ℹ duration_ms 114.332542

- eval: E3
  run_id: m5-bac-b1-chi-khu-cap-phuong-E3-r4
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bac-b1-chi-khu-cap-phuong/probes/db.sh
  verified_at: 2026-12-05T03:49:49Z
  output: |
    ℹ tests 2
    ℹ suites 0
    ℹ pass 2
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0
    ℹ todo 0
    ℹ duration_ms 97.009583

- eval: E4
  run_id: m5-bac-b1-chi-khu-cap-phuong-E4-r4
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bac-b1-chi-khu-cap-phuong/probes/db.sh
  verified_at: 2026-12-05T03:49:57Z
  output: |
    ℹ tests 3
    ℹ suites 0
    ℹ pass 3
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0
    ℹ todo 0
    ℹ duration_ms 90.239541

- eval: E5
  run_id: m5-bac-b1-chi-khu-cap-phuong-E5-r4
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bac-b1-chi-khu-cap-phuong/probes/db.sh
  verified_at: 2026-12-05T03:50:04Z
  output: |
    ℹ tests 3
    ℹ suites 0
    ℹ pass 3
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0
    ℹ todo 0
    ℹ duration_ms 166.349709

- eval: E6
  run_id: maythu-bac-b1-chi-khu-cap-phuong-E6-r4
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bac-b1-chi-khu-cap-phuong/probes/may-thu.mjs
  verified_at: 2026-12-04T17:16:08Z
  ran_by: phiên N1 trên Mac mini (máy thu, vai may-thu, DB oneinvest) dưới khoá s4, ở sha d806ec5d0; bắt đầu 2026-12-04T17:04:06Z, xong 17:16:08Z theo evidence/s4-v4/e6-may-thu.txt (commit c93e427bf)
  output: |
    Đối tượng phụ thuộc hai hàm bậc trên DB này: chi_muc 0, view_ 0, view_vat 0, cot_sinh 0, ham_immutable_goi 0
    Tin đủ lõi S03: luật cũ 3646 · luật 146 3575 · đếm độc lập 3575; S05 5/5/5; S06 165590/165590/165590
    Đơn vị về B0: 71 (B0 10250 → 10321; B1 149663 → 149597; B2 19578 → 19573) · tin rơi khỏi đủ lõi: 71
    Thời gian (ms, trung vị ba lần): 610 2367 → 3557 (50.3%) · data_level_units 2252 → 3439 (52.7%) · câu đơn vị DO1 7120 → 9344 (31.2%, +2224 ms)
    Băm định nghĩa trước áp 20f8ee5e… · sau tệp lùi 20f8ee5e… · sau ROLLBACK provolatile 'i'
    KẾT: KHỚP · mã 0

- eval: E7
  run_id: m5-bac-b1-chi-khu-cap-phuong-E7-r4
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bac-b1-chi-khu-cap-phuong/probes/ba-ben.sh
  verified_at: 2026-12-05T04:03:16Z
  output: |
    ba-ben: nguồn chép oneinvest_may_thu
    ba-ben 146: 178784 tin so, lệch 0 · đối chứng thân 056: lệch 71

- eval: E8
  judged_by: cham-doc mở mới, chỉ đọc năm tệp đầu vào của ap-may-thu/ ở 28e06eee8 (bản sửa hai P2 của tác giả e86ef7abb gộp vào bản chấm), cùng contract.md và dòng sổ Hỏi-1 làm tiêu chí; lượt đọc trước ở d806ec5d0 + c93e427bf đề xuất PASS kèm hai P2 chữ README
  verdict: PASS (đề xuất)
  verified_at: không ghi được giờ chính xác — kết quả lượt đọc lại có trước 2026-12-05T05:27:50Z (giờ phiên chấm ghi khối này)
  rationale: |
    Bốn vế đều đạt. Thứ tự đúng: sao lưu (README:7-8), áp 146 (:9-12), làm tươi bac-du-lieu rồi do-hang-ngay --write (:13-17), kiểm sau (:31-34).
    Có điều kiện lùi (số kiểm sau lệch số chạy thử ngoài biên, hay job đêm lỗi ở hàm bậc) và cách lùi (146-lui.sql trả thân 056 IMMUTABLE, làm tươi lại, bản lược đồ là đường cuối) ở README:20-30.
    Số chạy thử có giờ đo 2026-12-04T17:16:08.431Z (so-chay-thu.md:8) và số đơn vị: «Đơn vị về B0: 71» kèm B0/B1/B2 trước và sau (:27), ms ở :31-35.
    README:41-45 nêu trước số dòng DO1 ngày áp theo lối A (giữ thang-0811): 71 dòng (66 B1, 5 B2), khớp so-chay-thu.md:23-27 (B1 giảm 66, B2 giảm 5), kèm câu số này tăng theo tin S03 chỉ tới tỉnh.
    Hai P2 vòng 4 hết: số 56 → 71 ở README và kiem-sau.sql:7, :13; câu lùi và khoảng gộp → áp nay nói đúng phạm vi (chỉ bậc và DO1 theo DB; 600 COMPLETE và data-flow-queries.ts luật phường, ô «đủ lõi» Ops lệch khoảng 71 tin). Giám khảo nêu thêm hai P3 chữ (ngày duyệt Hỏi-1 ở README:41; điều kiện đầu kiem-sau.sql:1) — ghi ở review-findings.md, không đổi vế nào.
  human_override: Mạnh 2026-12-05 — Đạt

- eval: E9
  run_id: m5-bac-b1-chi-khu-cap-phuong-E9-r4b
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bac-b1-chi-khu-cap-phuong/probes/db.sh
  verified_at: 2026-12-05T05:35:58Z
  note: chạy lại ở 28e06eee8 (M5, 05:35:49–05:35:58Z) vì bản sửa e86ef7abb đổi hai tệp trong paths của E9 (ap-may-thu/README.md, kiem-sau.sql); lượt đầu m5-bac-b1-chi-khu-cap-phuong-E9-r4 ở d806ec5d0 lúc 03:50:12Z cũng xanh 2/2
  output: |
    ✔ DA14B-AC-8 CORE_SQL của DO1 theo luật đang có trong DB: tệp lùi (thân 056) thì cờ area_id theo luật cũ; đột biến luật mới cố định đỏ
    ✔ DA14B-AC-8 năm tệp hồ sơ áp; sao-luu.sh ra dump không rỗng; kiem-sau.sql chạy, in 's'; đối chứng luật cũ in 'i'
    ℹ tests 2
    ℹ pass 2
    ℹ fail 0
    ℹ skipped 0

- eval: E10
  run_id: m5-bac-b1-chi-khu-cap-phuong-E10-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-05T05:03:16Z
  output: |
    ℹ tests 37
    ℹ suites 2
    ℹ pass 37
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0
    ℹ todo 0
    ℹ duration_ms 3587127.658708

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: m5-bac-b1-chi-khu-cap-phuong-SUITE-agent-r4
  exit_code: 0
  verified_at: 2026-12-05T03:55:09Z
  so_ca: 432 ca, qua 431, đỏ 0, bỏ qua 1 · 4.6′ · tải lúc bắt đầu 4.98
  chon: chạy agent — đổi db/migrations/146_bac_b1_chi_khu_cap_phuong.sql (+10 tệp trong vùng)

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: m5-bac-b1-chi-khu-cap-phuong-SUITE-app-r4
  exit_code: 0
  verified_at: 2026-12-05T03:50:33Z
  so_ca: không in số ca node:test (xem log) · 0.3′ · tải lúc bắt đầu 5.15
  chon: chạy app — đổi CONTEXT.md (+20 tệp trong vùng)

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: m5-bac-b1-chi-khu-cap-phuong-SUITE-app_ui-r4
  exit_code: 0
  verified_at: 2026-12-05T05:13:13Z
  so_ca: 1436 ca, qua 1422, đỏ 0, bỏ qua 14 · 9.9′ · tải lúc bắt đầu 6.51
  chon: chạy app_ui — đổi CONTEXT.md (+20 tệp trong vùng)

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: m5-bac-b1-chi-khu-cap-phuong-SUITE-pipeline_a-r4
  exit_code: 0
  verified_at: 2026-12-05T05:19:53Z
  so_ca: 495 ca, qua 474, đỏ 0, bỏ qua 21 · 5.8′ · tải lúc bắt đầu 8.67 (lần 2; lần 1 03:55–04:00Z đỏ 1 ca chập chờn ngoài hồ sơ — xem Iterations)
  chon: chạy pipeline_a — đổi CONTEXT.md (+21 tệp trong vùng)

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: m5-bac-b1-chi-khu-cap-phuong-SUITE-pipeline_b-r4
  exit_code: 0
  verified_at: 2026-12-05T04:02:13Z
  so_ca: 983 ca, qua 981, đỏ 0, bỏ qua 2 · 2.1′ · tải lúc bắt đầu 5.90
  chon: chạy pipeline_b — đổi CONTEXT.md (+21 tệp trong vùng)

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: m5-bac-b1-chi-khu-cap-phuong-SUITE-pipeline_that-r4
  exit_code: 0
  verified_at: 2026-12-05T05:03:16Z
  so_ca: 37 ca, qua 37, đỏ 0, bỏ qua 0 · 60.0′ · tải lúc bắt đầu 5.56
  chon: ca dữ liệu thật: chạy trong lượt này

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: m5-bac-b1-chi-khu-cap-phuong-SUITE-ui_lint_rules-r4
  exit_code: 0
  verified_at: 2026-12-05T03:50:34Z
  so_ca: 165 ca, qua 165, đỏ 0, bỏ qua 0 · 0.0′ · tải lúc bắt đầu 4.98
  chon: chạy ui_lint_rules — đổi CONTEXT.md (+11 tệp trong vùng)

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: m5-bac-b1-chi-khu-cap-phuong-SUITE-portal_static-r4
  exit_code: 0
  verified_at: 2026-12-05T03:50:34Z
  so_ca: không in số ca node:test (xem log) · 0.0′ · tải lúc bắt đầu 4.98
  chon: chạy portal_static — đổi app/src/app/ops/quality/page.tsx (+10 tệp trong vùng)

## Known limits

## Ngoài hợp đồng

Bảy mục, chi tiết và đề xuất ở review-findings.md (vòng 4), đều đề xuất «ghi Known limits»: chú thích đầu tệp 146, biên trần AC-6 mỏng, điều kiện VISIBLE của cổng Invest chưa theo luật B1 mới, kiem-sau.sql lọc theo current_date của DB, E6 đếm trong READ COMMITTED, E7 lấy phường bằng câu riêng (giới hạn hợp đồng), tên máy trong so-chay-thu.md.

## Analyst

none — eval nào cũng là thăm dò mới của hồ sơ, baseline không đo; E1–E5, E7, E9 mang đối chứng luật cũ ngay trong lệnh và đối chứng đều đỏ đúng hướng (E7: lệch 0 trên luật 146, lệch 71 trên thân 056; E9: đột biến luật mới cố định đỏ; E4: đột biến core-luat-cu đỏ).

## Variance

pipeline_a (suite, không phải eval của hồ sơ) đỏ một lần rồi xanh khi chạy lại trên cùng sha: ca CG16-AC-1 (`pipeline/scripts/khoang-gia-suy-ra.test.mjs:139`, hồ sơ khác) lọc dòng nhật ký bằng `/121/`, mà run id ngẫu nhiên của lượt 1 (`xhg-…aaee91212bb1`) chứa chuỗi «121», nên dòng tổng kết lọt vào bộ lọc. Ca chập chờn có sẵn trên main, không do DA14b. Mọi eval của hồ sơ chạy một lần, xác định.

## Iterations

Round 1: BLOCKED — lịch sử ở run-log.jsonl.
Round 2: PENDING-JUDGMENT — mọi eval máy xanh; trần câu DO1 nới lên 2,5 s (sổ dòng 19).
Round 3 (5ccb937849a9…, M5, 04/12): eval máy xanh trừ E6 chưa chạy (buộc máy thu) → BLOCKED; soát mã 1 P1 AC-8 (khoảng gộp → áp) và 5 P2. Bản chấm ở nhánh cham/bac-b1-chi-khu-cap-phuong-r3 (e0673b9f3).
Round 4 (d806ec5d0a1fd035cd8489031fdb83be98b77667, M5 05/12 03:49–05:20Z; E6 trên Mac mini 04/12 17:04–17:16Z): mọi eval máy và 8 suite xanh; E8 đề xuất PASS. P1 vòng 3 đã sửa, có ca đỏ khi bỏ bản sửa. Hai P2 trong hợp đồng ở chữ README hồ sơ áp (số DO1 ngày áp 56 → 71; câu «lùi trọn không cần revert mã» chỉ đúng cho DO1) đã sửa ở e86ef7abb, gộp vào bản chấm 28e06eee8: E8 đọc lại đề xuất PASS, E9 chạy lại trên M5. Còn năm P3 trong hợp đồng.
Ghi chú hạ tầng: lượt chạy theo ngưỡng tải 9 (tải lúc bắt đầu từng lệnh 4.8–8.7); pipeline_a chạy lại một lần vì ca chập chờn ngoài hồ sơ (xem Variance).

### Re-pin lần 1 — 2026-12-06, do E6 buộc máy thu, ghim trọn Mac mini dưới s4 sau khi E6 thôi đè hồ sơ (Mạnh «Cho đổi», GS 06/12)
run_id: repin-20261205T232648Z-94253
sha: 86a64846bdb5c60f6c7c03a0e9b9393cce5b7338 · suites: 8 lệnh exit 0 · evals: 9/9 eval máy đạt kỳ vọng · ngoài làn máy: E8 (E8 không khai paths)

### Re-pin lần 2 — 2026-12-06, do DA14b ghim lại trọn sau sửa E6 REPEATABLE READ; E6 lẻ xanh 16:50Z
run_id: repin-20261206T165048Z-44493
sha: e4b5dd044d01471a4aaa94ea50e1c6cb253b17e3 · suites: 8 lệnh exit 0 · evals: 9/9 eval máy đạt kỳ vọng · ngoài làn máy: E8 (E8 không khai paths) · chập chờn (đỏ lần đầu, đạt khi chạy lại): suite 3/8

### Re-pin lần 3 — 2026-12-08, do ghim lại sau khi Mạnh bỏ trần 2.500 ms của câu đơn vị DO1 (E6)
run_id: repin-20261208T035930Z-26248
sha: ec9731ebdc06da2f95b578528dd84a9d42383ab9 · suites: 8 lệnh exit 0 · evals: 9/9 eval máy đạt kỳ vọng · ngoài làn máy: E8 (E8 không khai paths)

### Re-pin lần 4 — 2026-12-08, do ghim lại sau khi lấy main 79d487fa để gộp liền (GS giữ cửa main)
run_id: repin-20261208T060953Z-48219
sha: 394fdc0d2b1fcb1935b42a1a754ffb1e60f3e069 · suites: 9 lệnh exit 0 · evals: 9/9 eval máy đạt kỳ vọng · ngoài làn máy: E8 (E8 không khai paths)
