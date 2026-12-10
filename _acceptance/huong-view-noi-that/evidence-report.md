---
schema_version: 2
feature_slug: huong-view-noi-that
verdict: PASS
failed_evals: []
reason: "mọi phép chấm máy đạt và E8 PASS ở vòng 5; E10 (judgment) tác tử chấm PASS, Mạnh chốt Đạt ở Cổng Bằng chứng 2026-12-10"
verified_by: phiên chấm M5.CG12, chạy tuần tự trên M5 (không qua s4-args/Workflow, theo lời GS 02/12); E8, E10 do tác tử chấm mở mới
enforcement_mode: strict
bypass_used: false
verified_commit: ec8040bf495920006c31a29bc3f6c67775b6c3b3
human_signoff: Mạnh 2026-12-10
---

# Evidence Report: huong-view-noi-that

Vòng 5 chấm hai sha. Lượt đầu chạy trọn ở `7b70db3f` (lấy main có TS1 169). Lượt ấy đỏ ba lệnh: pipeline_a, pipeline_b, hvn_db. Bản sửa nằm ở `8d458059e` và `ec8040bf`, chỉ chạm năm tệp: `170-lui.sql`, `decisions.jsonl`, hai tệp nhãn trả về bản main, và một dòng test TS1. Ở `ec8040bf` đã chạy lại mọi lệnh có vùng bị năm tệp này chạm: tám suite và hvn_db (E1, E4, E10c). Các eval còn lại dùng kết quả ở `7b70db3f`, vì `paths` của chúng không chứa tệp nào bị sửa. Ngoại lệ là E10: bốn tệp đầu vào có băm ở `ec8040bf` bằng lúc chấm. Mỗi khối dưới ghi rõ sha đã chạy.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | test | PASS |
| E6b | AC-6 | test | PASS |
| E7 | AC-7 | test | PASS |
| E7b | AC-7 | test | PASS |
| E8 | AC-8 | ui-check | PASS |
| E9 | AC-9 | test | PASS |
| E10 | AC-10 | judgment | PASS (Mạnh chốt Đạt 2026-12-10) |
| E10b | AC-10 | script | PASS |
| E10c | AC-10 | test | PASS |

## Evidence

- eval: E1
  run_id: m5-huong-view-noi-that-E1-r5
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.hvn_db
  verified_at: 2026-12-09T15:30:51Z
  output: |
    chạy ở ec8040bf495920006c31a29bc3f6c67775b6c3b3 (lượt cg12r5b, 495 s)
    ✔ HVN-AC-10 vocab --check-db khớp CHECK và trigger miền của 170 trên DB của lượt (620.526916ms)
    ℹ tests 9
    ℹ suites 0
    ℹ pass 9
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0
    ℹ todo 0
    ℹ duration_ms 483902.799334

- eval: E2
  run_id: m5-huong-view-noi-that-E2-r5
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.hvn_thuan
  verified_at: 2026-12-09T14:35:28Z
  output: |
    chạy ở 7b70db3ff3421e087c44171720bb86b4dfda316f (lượt cg12r5); bản sửa không chạm paths của E2
    ℹ tests 53
    ℹ suites 0
    ℹ pass 53
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0
    ℹ todo 0
    ℹ duration_ms 67.014542

- eval: E3
  run_id: m5-huong-view-noi-that-E3-r5
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.hvn_thuan
  verified_at: 2026-12-09T14:35:28Z
  output: |
    chạy ở 7b70db3ff3421e087c44171720bb86b4dfda316f (lượt cg12r5); bản sửa không chạm paths của E3
    ℹ tests 53
    ℹ suites 0
    ℹ pass 53
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0
    ℹ todo 0
    ℹ duration_ms 67.014542

- eval: E4
  run_id: m5-huong-view-noi-that-E4-r5
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.hvn_db
  verified_at: 2026-12-09T15:30:51Z
  output: |
    chạy ở ec8040bf495920006c31a29bc3f6c67775b6c3b3 (lượt cg12r5b, cùng lệnh với E1)
    ℹ tests 9
    ℹ suites 0
    ℹ pass 9
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0
    ℹ todo 0
    ℹ duration_ms 483902.799334

- eval: E5
  run_id: m5-huong-view-noi-that-E5-r5
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.hvn_app
  verified_at: 2026-12-09T14:35:52Z
  output: |
    chạy ở 7b70db3ff3421e087c44171720bb86b4dfda316f (lượt cg12r5); bản sửa không chạm paths của E5
    ℹ tests 9
    ℹ suites 0
    ℹ pass 9
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0
    ℹ todo 0
    ℹ duration_ms 9769.843625

- eval: E6
  run_id: m5-huong-view-noi-that-E6-r5
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.hvn_app
  verified_at: 2026-12-09T14:35:52Z
  output: |
    chạy ở 7b70db3ff3421e087c44171720bb86b4dfda316f (lượt cg12r5, cùng lệnh với E5)
    ℹ tests 9
    ℹ suites 0
    ℹ pass 9
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0
    ℹ todo 0
    ℹ duration_ms 9769.843625

- eval: E6b
  run_id: m5-huong-view-noi-that-E6b-r5
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.hvn_so_can
  verified_at: 2026-12-09T14:37:40Z
  output: |
    chạy ở 7b70db3ff3421e087c44171720bb86b4dfda316f (lượt cg12r5); bản sửa không chạm paths của E6b
    ℹ tests 5
    ℹ suites 0
    ℹ pass 5
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0
    ℹ todo 0
    ℹ duration_ms 100197.598833

- eval: E7
  run_id: m5-huong-view-noi-that-E7-r5
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.hvn_app
  verified_at: 2026-12-09T14:35:52Z
  output: |
    chạy ở 7b70db3ff3421e087c44171720bb86b4dfda316f (lượt cg12r5, cùng lệnh với E5)
    ℹ tests 9
    ℹ suites 0
    ℹ pass 9
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0
    ℹ todo 0
    ℹ duration_ms 9769.843625

- eval: E7b
  run_id: m5-huong-view-noi-that-E7b-r5
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.hvn_sync
  verified_at: 2026-12-09T14:37:40Z
  output: |
    chạy ở 7b70db3ff3421e087c44171720bb86b4dfda316f (lượt cg12r5); bản sửa không chạm paths của E7b
    ℹ tests 63
    ℹ suites 0
    ℹ pass 63
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0
    ℹ todo 0
    ℹ duration_ms 90.014708

- eval: E8
  run_id: m5-huong-view-noi-that-E8-r5
  exit_code: 0
  baseline: n-a
  verifier: config:dev_server.start   # cham-ui mở mới, ego lite qua e8.localhost:3462 (đường hầm tới dev server chỉ nghe ở 10.77.77.2:3462), mã app ec8040bf, DB oneinvest_suite_hvndo do E9 vòng này dựng ở 7b70db3f
  verified_at: 2026-12-09T15:40:43Z
  network_observed: unscoped-partial
  screenshot: evidence/E8-step1.png
  observed: |
    exit_code 0 đọc từ bản ghi lệnh của tác tử chấm. Bảy ảnh: E8-step1..6.png và E8-step5b.png.
    Cả bảy khung PASS, chấm 15:34:40Z–15:40:43Z 09/12 (giờ từ date -u của tác tử). Trước khi chấm, phiên giao kiểm trên M5: sha, tên DB, bốn cột direction_faces, furnished, documents_available, view có trong sale_offers. Phiên giao đã mở lại cả bảy ảnh: ảnh tin, tiêu đề, chữ bài, tên, SĐT, email che đủ.
    Bước 1 (1280 px sáng): trước khi chọn Căn hộ có 7.988 căn, phủ 1.545 / 498 / 3.585 / 5.708. Chọn Căn hộ: Tất cả 2.129 (Đủ để gọi 316, Cần xác minh 254, Còn thiếu 1.559). Phủ trên 2.129: Hướng 435, View 453, Nội thất 1.391, Pháp lý 1.248, số nằm dưới từng ô.
    Bước 2 Đủ nội thất: số cạnh lựa chọn 1.079, danh sách sau khi chọn 1.079; URL có furnished=furnished; «Đang ẩn 738 tin chưa có nội thất».
    Bước 3 thêm View Hồ: số cạnh lựa chọn 12, còn 12 căn; mở cả 12 sheet, đều có Hồ và đủ bốn dòng; chỗ trống hiện «chưa có». Tab Đủ để gọi: 147 = 147 và 1 = 1.
    Bước 4 tối: đọc được. Bước 5 (390 px): scrollWidth/clientWidth 390/390, thanh lọc ba dòng ô chọn, không ô nào cắt chữ.
    Bước 5b: tên vị trí «Vinhomes Ocean Park 1» (21 ký tự), ô hiện «Vinho…», mở ô thấy «Đang chọn: Vinhomes Ocean Park 1», vẫn ba dòng. Bước 6: URL về /ops/deals, hết bốn tham số, về 7.988 căn.
    Ngoài phạm vi đo: ở 390 px hàng tab trạng thái bị cắt ở mép phải.
    Lệch E9 và E8: E9 (14:48Z) đếm 2.130 căn hộ bán, phủ nội thất 1.392; màn (15:35Z) đếm 2.129 và 1.391. Mọi loại: 7.995 so 7.988; nội thất 3.589 so 3.585; pháp lý 5.714 so 5.708. Hướng, view khớp. Vòng này không truy vấn chứng nguyên nhân. Vòng 4 lệch cùng kiểu, nguyên nhân khi đó là hạng giá hết hạn theo giờ.
    Console: 134 lỗi, đều 404 của /api/zalo-media. Mạng: 53 phản hồi 404 của ảnh, do M5 không có kho ảnh. Không có exception JS. Đã đăng xuất khi xong.
    Tác tử gặp bốn lỗi công cụ rồi chạy lại xanh: Network.getCookies bị chặn, chờ popup hết giờ, máy không có PIL, bộ chọn nút đăng xuất sai cú pháp.

- eval: E9
  run_id: m5-huong-view-noi-that-E9-r5
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.hvn_do
  verified_at: 2026-12-09T14:48:17Z
  output: |
    chạy ở 7b70db3ff3421e087c44171720bb86b4dfda316f (lượt cg12r5, 637 s); bản sửa không chạm paths của E9
    HVN-AC-9 tin bán S03: hướng 3,8% — giới hạn đã biết, không xét ngưỡng
    HVN-AC-9 tin bán S03: pháp lý 12,9% — giới hạn đã biết, không xét ngưỡng
    HVN-AC-9 căn hộ bán S06: nội thất 75,7% ≥ 50
    HVN-AC-9 căn hộ bán S06: pháp lý 77,0% ≥ 40
    HVN-AC-9 căn hộ bán S06: hướng 29,1% ≥ 20
    HVN-AC-9 căn hộ bán S06: view 25,7% ≥ 20
    HVN-AC-9 căn hộ bán S06: nội thất 75,7% ≥ 20
    HVN-AC-9 căn hộ bán S06: pháp lý 77,0% ≥ 20
    HVN-AC-9 tin bán S03: view 35,8% ≥ 20
    HVN-AC-9 tin bán S03: nội thất 25,5% ≥ 20
    DB chung không đổi
    HVN-AC-9 sale × mọi loại: x/y direction_faces 1545/7995, view 498/7995, furnished 3589/7995, documents_available 5714/7995
    HVN-AC-9 sale × apartment: x/y direction_faces 435/2130, view 453/2130, furnished 1392/2130, documents_available 1248/2130
    ✔ HVN-AC-9 số phủ bộ lọc thật: soPhuDacDiem bằng câu đếm độc lập ở mọi tổ hợp kind × loại hình (2625.965459ms)
    ℹ tests 1
    ℹ suites 0
    ℹ pass 1
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0
    ℹ todo 0
    ℹ duration_ms 2773.608542

- eval: E10
  run_id: m5-huong-view-noi-that-E10-r5
  verdict: PENDING-JUDGMENT
  baseline: n-a
  judged_by: cham-doc mở mới, chỉ đọc bốn tệp đầu vào ở 7b70db3f; băm bốn tệp ở ec8040bf bằng lúc chấm
  verified_at: 2026-12-09T12:54:31Z
  human_override: Mạnh 2026-12-10 — Đạt
  output: |
    Tác tử chấm: PASS (phiên giao nhận kết quả 2026-12-09T12:54:31Z theo date -u).
    Vế 1: assertion_field khai view (dd_lookup View, mappings dòng 561). Trục view có dd_field View, columns [sale_offers.view], tám mã đều có dd_lookup (dòng 839–853). Nội thất và pháp lý dùng furnished/documents_available của TS1, không có cột trùng nghĩa (dòng 212–214). Không còn trục legal_status.
    Vế 2: MUC_NOI_THAT (deals-chi-tiet.ts dòng 392–396) gom năm chữ về ba mức, đúng ghi chú Furnished (mappings dòng 808). Ô lọc có ba mã (dòng 399).
    Vế 3: CONTEXT.md dòng 180–182 (tham số furnished) và 185–187 (tham số legal) nằm trên hai thuật ngữ Nội thất, Pháp lý; khớp LOC_DAC_DIEM (deals-chi-tiet.ts dòng 382–383).
    Ghi chú không đổi verdict:
    - mappings dòng 808 còn chữ «chưa dùng ở hàng TS1… sau này»;
    - mappings dòng 854 ghi checked_on 2026-11-06, trong khi dòng 215 ghi 2026-12-08;
    - spec dòng 68–88, phần thân, còn tả migration 156 và legal_status (đầu tệp, dòng 9–10, đã chốt bỏ);
    - CONTEXT.md chưa có thuật ngữ riêng cho tham số lọc view, direction (câu hỏi không đòi).
    Băm đầu vào sha256:
    b8b55b1b323399ade9773cb4d1f2f072a7d1ef4ef850babd16801da8f411e9a7 pipeline/mappings.yaml
    e1e18abe46ff06d3ce0ead7d5be7eeb623f4d11704f2c322dd24117cd663ed71 CONTEXT.md
    b30e3fb5480757f6a371a1a208b35c5d7779a863d7bd7c3ae53973e4ab86eb3b app/src/lib/deals-chi-tiet.ts
    fec650bbf78a40bcb26bf40c842d24c4507424cf01ef91d31bd2f47f4ba1a241 docs/superpowers/specs/2026-12-02-huong-view-noi-that-design.md

- eval: E10b
  run_id: m5-huong-view-noi-that-E10b-r5
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.vocab_check
  verified_at: 2026-12-09T14:48:17Z
  output: |
    chạy ở 7b70db3ff3421e087c44171720bb86b4dfda316f (lượt cg12r5); bản sửa không chạm mappings.yaml hay tệp sinh
    vocab --check: 5/5 đích khớp sổ

- eval: E10c
  run_id: m5-huong-view-noi-that-E10c-r5
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.hvn_db
  verified_at: 2026-12-09T15:30:51Z
  output: |
    chạy ở ec8040bf495920006c31a29bc3f6c67775b6c3b3 (lượt cg12r5b, cùng lệnh với E1)
    ✔ HVN-AC-10 vocab --check-db khớp CHECK và trigger miền của 170 trên DB của lượt (620.526916ms)
    ℹ tests 9
    ℹ suites 0
    ℹ pass 9
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0
    ℹ todo 0
    ℹ duration_ms 483902.799334

### Lệnh suite (hồi quy)

Tám suite bọc suite-neu-doi chạy ở ec8040bf. Bốn suite ở lượt cg12r5b, bắt đầu 15:00:37Z, tải 5.39. Bốn suite ở lượt cg12r5c, bắt đầu 15:39:31Z, tải 4.75. Suite dc1 không bọc suite-neu-doi; nó chạy ở 7b70db3f, và bản sửa không chạm tệp nào của nó.

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: m5-huong-view-noi-that-SUITE-agent-r5
  exit_code: 0
  verified_at: 2026-12-09T15:45:01Z
  so_ca: 437 ca, qua 436, đỏ 0, bỏ qua 1 · 5.5′ · ec8040bf
  chon: chạy agent — đổi agent/src/vocab.generated.ts (+21 tệp trong vùng)

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: m5-huong-view-noi-that-SUITE-app-r5
  exit_code: 0
  verified_at: 2026-12-09T15:00:53Z
  so_ca: tsc sạch; lint 0 lỗi, 5 cảnh báo · 0.3′ · ec8040bf
  chon: chạy app — đổi CONTEXT.md (+31 tệp trong vùng)

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: m5-huong-view-noi-that-SUITE-app_ui-r5
  exit_code: 0
  verified_at: 2026-12-09T15:10:15Z
  so_ca: 1535 ca, qua 1518, đỏ 0, bỏ qua 17 · 9.4′ · ec8040bf
  chon: chạy app_ui — đổi CONTEXT.md (+31 tệp trong vùng)

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: m5-huong-view-noi-that-SUITE-pipeline_a-r5
  exit_code: 0
  verified_at: 2026-12-09T15:20:19Z
  so_ca: 550 ca, qua 529, đỏ 0, bỏ qua 21 · 10.1′ · ec8040bf
  chon: chạy pipeline_a — đổi CONTEXT.md (+33 tệp trong vùng)

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: m5-huong-view-noi-that-SUITE-pipeline_b-r5
  exit_code: 0
  verified_at: 2026-12-09T15:22:36Z
  so_ca: 1069 ca, qua 1067, đỏ 0, bỏ qua 2 · 2.3′ · ec8040bf
  chon: chạy pipeline_b — đổi CONTEXT.md (+33 tệp trong vùng)

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: m5-huong-view-noi-that-SUITE-pipeline_that-r5
  exit_code: 0
  verified_at: 2026-12-09T16:44:10Z
  so_ca: 37 ca, qua 37, đỏ 0, bỏ qua 0 · 59.2′ · ec8040bf
  chon: chạy pipeline_that — đổi db/migrations/170_view_cua_tin.sql (+9 tệp trong vùng)

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: m5-huong-view-noi-that-SUITE-ui_lint_rules-r5
  exit_code: 0
  verified_at: 2026-12-09T16:44:10Z
  so_ca: 165 ca, qua 165, đỏ 0, bỏ qua 0 · 0.0′ · ec8040bf
  chon: chạy ui_lint_rules — đổi CONTEXT.md (+13 tệp trong vùng)

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: m5-huong-view-noi-that-SUITE-portal_static-r5
  exit_code: 0
  verified_at: 2026-12-09T16:44:11Z
  so_ca: «portal-compliance: ĐẠT» · 0.0′ · ec8040bf
  chon: chạy portal_static — đổi app/src/components/ops/deal-body.tsx (+12 tệp trong vùng)

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: m5-huong-view-noi-that-SUITE-dc1-r5
  exit_code: 0
  verified_at: 2026-12-09T14:26:45Z
  so_ca: 1 ca, qua 1, đỏ 0 · 0.7′ · 7b70db3f (trung vị 13.537 giây)
  chon: trần, không bọc suite-neu-doi

## Known limits

- Tin bán S03 có hướng 3,8% và pháp lý 12,9%, đều dưới 20%. Mạnh chọn lối (a) ngày 02/12; đọc các trường này bằng model là một hàng riêng.
- Pháp lý đo trên cột documents_available của TS1 (169): căn hộ bán S06 đạt 77,0%. Nhà và đất chưa có nhãn mã nguồn; việc này ngoài phạm vi.
- Lỗi đọc chữ nhỏ khi một bài có nhiều căn: 26 trên 5.158 tin (0,5%). Số này đo ngày 03/12; vòng này không đo lại.
- Tên vị trí dài hơn ô được cắt bằng «…», mở ô thấy đủ tên. Số tổ hợp bị cắt đo ở vòng 4, vòng này không đo lại.
- Ở 390 px, hàng tab trạng thái bị cắt ở mép phải. Đây là ngoài phạm vi đo của E8, thấy ở vòng 5.
- Số đếm của E9 và màn E8 lệch nhỏ (2.130 so 2.129 căn hộ bán; mọi loại 7.995 so 7.988). Vòng này chưa truy vấn chứng nguyên nhân.
- 404 ảnh vì M5 không có kho ảnh.
- Lượt chấm chạy tuần tự trên M5 bằng script shell (lời GS 02/12: không gọi s4-args hay Workflow). Hội đồng (E10) và soát màn (E8) là tác tử mở mới, dựng tay. Vòng soi lỗi của Workflow `acceptance-verify.js` không chạy. Baseline không đo: mọi eval ghi n-a.
- Vòng 5 chấm trên hai sha. Eval có `paths` không bị bản sửa chạm thì dùng kết quả ở 7b70db3f; điều này ghi rõ trong từng khối.
- Chưa chứng trên M5: các ca PX1 của `pipeline_a` bỏ qua, vì DB của lượt không có 34 thị trường thật.
- Còn chữ cũ trong sổ và tài liệu (E10 ghi chú): mappings dòng 808, mappings dòng 854, spec dòng 68–88. Các dòng này chưa sửa, vì không được đổi tệp giữa lượt chấm.

## Ngoài hợp đồng

## Analyst

Baseline không đo: các eval của hồ sơ này đều mới; chạy chúng trên mã cũ không chứng được gì, nên ghi n-a.
Mã thoát lấy từ dòng `[kq]` của từng lệnh trong `cg12r5.log`, `cg12r5b.log`, `cg12r5c.log` trên M5, đối chiếu số fail trong log từng lệnh.
Mỗi script bắt đầu bằng hàm chờ: app_ui rảnh, tải 1′ < 9, dưới ba làn chạy cùng lúc.
«DB chung không đổi»: băm `field_assertions` của DB máy thu trước và sau lượt bằng nhau.
Ba lệnh đỏ ở lượt đầu đều là test giả định cũ, không phải lỗi sản phẩm:
- pipeline_a: TS1 COT-MOI-SAI. Test giả định view kết thúc bằng ba cột 169, nay 170 thêm cột view ở đuôi.
- pipeline_b: VL-AC-5 allowStale. Hai tệp nhãn lệch bản main; ngoại lệ lint mà TS1 đã ký phủ đúng bản main.
- hvn_db: ca lùi 170. Tệp lùi chỉ nhận dạng `"view"` có nháy, nhưng pg_get_viewdef in không nháy.
GS phán từng bản sửa ngày 09/12. Bản sửa test TS1 có dòng sổ d-20261209T145248Z-51. Lưới trước khi gộp ở ec8040bf báo hồ sơ TS1 vẫn PASS, không hoá cũ.

## Variance

Mỗi lệnh chạy một lần ở mỗi sha. Ở `7b70db3f`, ba lệnh đỏ đã kể ở mục Analyst; các lệnh còn lại xanh. Ở `ec8040bf`, chín lệnh chạy lại đều xanh.

## Iterations

Round 1 (M5, `2ff248c961e98754388a7869f3699856992d68d1`): dừng sau năm suite; app_ui, pipeline_a, pipeline_b đỏ; eval chưa chạy. REJECT.

Round 2 (M5, `2610ac09d05c55a71ca9ff5b972e05a2533c22a7`): app_ui, pipeline_a, hvn_db, hvn_app thoát khác 0, hvn_do thoát khác 0. REJECT.

Lượt bị dừng (`6a56b4383`, 17:20:55Z–17:21:31Z 02/12): chưa lệnh chấm nào chạy; GS phán không tính là một lượt chấm.

Round 3 (M5, `8c138374aca0a2a5cd34408cb783c748d8da093e`): E8 FAIL; app_ui đỏ bốn ca thiếu bảng. REJECT, failed_evals [E8].

Round 4 (M5, `a333bd31d3e55b4f89e5096d2cbde8dde7bcaa15`, 161 thay 156, có main 98ffa91bb): 15/15 lệnh máy thoát 0, E8 và E10 PASS.
Tiêu chí do Mạnh duyệt lại 03/12 và 04/12 (đổi số migration); vòng được GS gật sẵn sau khi PL37 trên bản chép có 161 và lượt thử màn đều đạt.

Vòng 4 — ghim lại lần 1 (đã thay bằng chấm trọn vòng 5): Re-pin lần 1 — 2026-12-05, do lấy main có HT10 (cb98082aa), gỡ xung đột sync-cloud.test.mjs; lượt trước vượt trần 80′ · run_id repin-20261205T054243Z-98488 · sha 3e8ef09c7941142d80028223304f4a9a733e64d6 · suites: 8 lệnh exit 0 · evals: 12/12 eval máy đạt kỳ vọng · ngoài làn máy: E8, E10 (E10 không khai paths) · diff chạm vật đo ngoài làn máy: E8 — chưa chứng lại, đi vòng S4 delta · AC không có chốt máy: AC-8

Round 5 (M5; làm lại trên nền TS1 169, bỏ 161, 170 chỉ thêm cột view; tiêu chí Mạnh duyệt đổi lời 07/12):
- Lượt cg12r5 ở `7b70db3ff3421e087c44171720bb86b4dfda316f`, 12:57:14Z–14:48:17Z 09/12. Đỏ ba lệnh: pipeline_a (COT-MOI-SAI của TS1), pipeline_b (VL-AC-5), hvn_db (ca lùi 170). Mười ba lệnh còn lại xanh (16 lệnh: chín suite, bảy lệnh eval).
- E10 do tác tử mở mới chấm ở 7b70db3f: PASS, chờ người chấm.
- Bản sửa, mỗi bản GS phán ngày 09/12: `8d458059e` (tệp lùi nhận cả hai dạng; hai tệp nhãn về bản main) và `ec8040bf4` (một dòng test TS1, kèm dòng sổ -51).
- Lượt cg12r5b và cg12r5c ở `ec8040bf495920006c31a29bc3f6c67775b6c3b3`, 15:00:37Z–16:44:11Z: tám suite và hvn_db thoát 0.
- E8 chấm trên mã ec8040bf: PASS, 15:34:40Z–15:40:43Z.
