---
schema_version: 2
feature_slug: lop-bai-dang-chung
verdict: PASS
failed_evals: []
reason: "Vòng 7 ở 2822ec2b9 (Mạnh «GT2: cho vòng 7» 13:50Z; GS giao 09/12). Mã sản phẩm không đổi so với vòng 6; chỉ đổi lệnh đo do-lan-dang (2cbd06862) và thêm lệnh soát (a151fa76f). Bước 0 (soát 24 ảnh ở 2cbd06862): lệnh soát thoát 0 — 30 ảnh luật cũ đòi thêm đều thuộc 10 tin GT9 bài-chỉ-ảnh, khác 0; do-lan-dang thoát 0, transform thiếu 0. Lượt kit wf_9b5aaf08-543 trả PASS cho E13b, E13c và sáu lệnh suite, mang E1, E3, E4, E8 từ vòng 6. Chạy tay: E10, E11 (AC-8, AC-9) xanh — transform 11995 tin, thừa 0, thiếu 0; E13a, E13d, dc1 xanh; E9 xanh trên bản chạy :3461. E2, E5, E6, E7, E12 mang từ lượt tay vòng 6 theo cùng luật carry của kit (paths không chạm delta). Không ghi lại hay nới ngưỡng nào."
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 8b60016ea516931e5353a1e1abc1e87542a7b7de
human_signoff: Mạnh 2026-12-10
---

# Evidence Report: lop-bai-dang-chung

Vòng 7. Nội dung thay trọn bản vòng cũ; lịch sử các vòng nằm ở mục Iterations. Lượt kit chạy E13b, E13c cùng sáu lệnh suite và mang E1, E3, E4, E8 từ vòng 6; E10, E11, E13a, E13d, E9 và dc1 chạy tay trên M5 ngoài lượt kit, mỗi lượt một dòng `eval-tay` trong run-log; E2, E5, E6, E7, E12 mang từ lượt tay vòng 6.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E3 | AC-2 | test | PASS |
| E4 | AC-3 | test | PASS |
| E8 | AC-7 | test | PASS |
| E13b | AC-10 | test | PASS |
| E13c | AC-10 | test | PASS |
| E10 | AC-8 | script | PASS (chạy tay ngoài kit) |
| E11 | AC-9 | script | PASS (chạy tay ngoài kit) |
| E13a | AC-10 | test | PASS (chạy tay ngoài kit; app_ui) |
| E13d | AC-10 | test | PASS (chạy tay ngoài kit) |
| E2 | AC-1 | script | PASS (mang từ lượt tay vòng 6) |
| E5 | AC-4 | script | PASS (mang từ lượt tay vòng 6) |
| E6 | AC-5 | script | PASS (mang từ lượt tay vòng 6) |
| E7 | AC-6 | test | PASS (mang từ lượt tay vòng 6) |
| E12 | AC-10 | test | PASS (mang từ lượt tay vòng 6) |
| E9 | AC-7 | ui-check | PASS (chạy tay trên khe app_ui) |

## Evidence

- eval: E13b
  run_id: r7-l1-1-20261209150538
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.pipeline_a
  verified_at: 2026-12-09T15:05:38Z
  output: |
    ℹ duration_ms 612561.416209

- eval: E13c
  run_id: minted-lop-bai-dang-chung-E13c-r7
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.pipeline_b
  verified_at: 2026-12-09T15:05:38Z
  output: |
    ℹ duration_ms 132106.450583

- eval: E1
  run_id: minted-lop-bai-dang-chung-E1-r6
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/lop-bai-dang-chung/probes/lan-dang-don-vi.sh
  verified_at: 2026-12-09T10:51:30Z
  carried_from_round: 6
  # carry-forward tu round 6 — delta khong cham paths cua eval

- eval: E3
  run_id: minted-lop-bai-dang-chung-E3-r6
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/lop-bai-dang-chung/probes/lan-dang-album.sh
  verified_at: 2026-12-09T10:51:30Z
  carried_from_round: 6
  # carry-forward tu round 6 — delta khong cham paths cua eval

- eval: E4
  run_id: minted-lop-bai-dang-chung-E4-r6
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/lop-bai-dang-chung/probes/lan-dang-don-vi.sh
  verified_at: 2026-12-09T10:51:30Z
  carried_from_round: 6
  # carry-forward tu round 6 — delta khong cham paths cua eval

- eval: E8
  run_id: minted-lop-bai-dang-chung-E8-r6
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/lop-bai-dang-chung/probes/the-app.sh
  verified_at: 2026-12-09T10:51:30Z
  carried_from_round: 6
  # carry-forward tu round 6 — delta khong cham paths cua eval

- eval: E10
  run_id: tay-r7-E10-20261209T152726Z
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/lop-bai-dang-chung/probes/ba-noi.sh
  verified_at: 2026-12-09T15:33:23Z
  status: PASS — chạy tay trên M5 ngoài lượt kit, 357 s, tải trước 3.71 4.79 5.46, tải sau 9.39 6.22 5.80; DB thử chép từ bản chép oneinvest_suite_gt2r6 (dựng từ oneinvest_may_thu lúc 10:59:50Z 09/12, cùng bản vòng 6), tự xoá sau lượt
  output: |
    transform-media S03: 34681 ảnh · thêm 9 · đổi 2 · xoá 8 · đã tải 24542
      tổng 145042 · ghép theo album 6864 · ghép suy ra 101980 · không lần đăng 36198 · có từ 2 bài chữ trong cửa sổ 24960 · album thắng luật thời gian 10
      transform: 11995 tin S03 · thừa 0 · thiếu 0
      doc-anh: 145042 bài chỉ-ảnh · lệch 0
      gan-nhan: 29 thẻ lát lan-dang@1 · lệch 0 · lát cũ không luat: 461 thẻ, 10 khác lớp hôm nay (không tính lệch)
    «Ghép sai» trước / sau:
      trước: 17 thẻ có ảnh ghép đã gắn nhãn · Ghép sai 0 · chưa đủ mẫu (n < 30)
      sau: 0 thẻ có ảnh ghép đã gắn nhãn · Ghép sai 0 · chưa đủ mẫu (n < 30)
    == chiều đỏ: transform-media gọi lanDang với cửa sổ 60 s
    transform-media S03: 34098 ảnh · thêm 122 · đổi 702 · xoá 705 · đã tải 24059
      trước: 17 thẻ có ảnh ghép đã gắn nhãn · Ghép sai 0 · chưa đủ mẫu (n < 30)
      sau: 0 thẻ có ảnh ghép đã gắn nhãn · Ghép sai 0 · chưa đủ mẫu (n < 30)
    do-lan-dang: lệch ở transform — đầu tiên post_id 6d902c98e1faaaa6882606aba46305cf
    E10 xanh · chiều đỏ đúng

- eval: E11
  run_id: tay-r7-E11-20261209T153924Z
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/lop-bai-dang-chung/probes/so-truoc-sau.sh
  verified_at: 2026-12-09T15:48:15Z
  status: PASS — chạy tay trên M5 ngoài lượt kit, 531 s, tải trước 5.17 10.77 8.82, tải sau 8.61 7.87 7.89; DB thử chép từ bản chép oneinvest_suite_gt2r6 (dựng từ oneinvest_may_thu lúc 10:59:50Z 09/12, cùng bản vòng 6), tự xoá sau lượt
  output: |
      transform: 11995 tin S03 · thừa 0 · thiếu 0
      doc-anh: 145042 bài chỉ-ảnh · lệch 0
      gan-nhan: 29 thẻ lát lan-dang@1 · lệch 0 · lát cũ không luat: 461 thẻ, 10 khác lớp hôm nay (không tính lệch)
    «Ghép sai» trước / sau:
      trước: 17 thẻ có ảnh ghép đã gắn nhãn · Ghép sai 0 · chưa đủ mẫu (n < 30)
      sau: 1 thẻ có ảnh ghép đã gắn nhãn · Ghép sai 1 · chưa đủ mẫu (n < 30)
      soát đầu ra: 377408 bài đối chiếu · chuỗi kết nối 0 · trùng chữ bài 0 · trùng tên 0
    == chiều đỏ 1: bớt một nhãn Ghép sai
      bot một nhãn Ghép sai · item_id 13993
      Ghép sai: 1 → 0
    == chiều đỏ 2: cấy một đoạn chữ bài vào bản sao đầu ra
      soát đầu ra: 377408 bài đối chiếu · chuỗi kết nối 0 · trùng chữ bài 663 · trùng tên 0 · post_id đầu 00002f8962155a097df9678391d6924e
      chiều đỏ 2 ghim post_id 00002f8962155a097df9678391d6924e
    E11 xanh · chiều đỏ đúng

- eval: E13a
  run_id: tay-r7-E13a-20261209T163135Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.app_ui
  verified_at: 2026-12-09T16:40:39Z
  status: PASS — chạy tay trên M5 ngoài lượt kit, 544 s, tải trước 4.27 4.11 4.22, tải sau 5.91 6.81 5.83; DB của lượt do suite tự dựng và xoá
  output: |
    ℹ tests 1521
    ℹ suites 154
    ℹ pass 1507
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 14
    ℹ todo 0
    ℹ duration_ms 527239.256292

- eval: E13d
  run_id: tay-r7-E13d-20261209T175924Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-09T18:50:20Z
  status: PASS — chạy tay trên M5 ngoài lượt kit, 3056 s, tải trước 3.04 2.69 2.94, tải sau 3.08 2.78 2.70; DB của lượt do suite tự dựng và xoá
  output: |
    ℹ tests 37
    ℹ suites 2
    ℹ pass 37
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0
    ℹ todo 0
    ℹ duration_ms 3044925.921708

- eval: E2
  run_id: tay-r6-E2-20261209T110323Z
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/lop-bai-dang-chung/probes/khop-cu.sh
  verified_at: 2026-12-09T11:04:27Z
  carried_from_round: 6
  # carry-forward tu round 6 (luot tay o 414327439) — delta vong 7 (pipeline/do-lan-dang.mjs, pipeline/tests/do-lan-dang.test.mjs, tep _acceptance) khong cham paths cua eval

- eval: E5
  run_id: tay-r6-E5-20261209T110528Z
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/lop-bai-dang-chung/probes/ba-noi-truoc-sau.sh
  verified_at: 2026-12-09T11:06:39Z
  carried_from_round: 6
  # carry-forward tu round 6 (luot tay o 414327439) — delta vong 7 (pipeline/do-lan-dang.mjs, pipeline/tests/do-lan-dang.test.mjs, tep _acceptance) khong cham paths cua eval

- eval: E6
  run_id: tay-r6-E6-20261209T110739Z
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/lop-bai-dang-chung/probes/ba-noi-truoc-sau.sh
  verified_at: 2026-12-09T11:14:55Z
  carried_from_round: 6
  # carry-forward tu round 6 (luot tay o 414327439) — delta vong 7 (pipeline/do-lan-dang.mjs, pipeline/tests/do-lan-dang.test.mjs, tep _acceptance) khong cham paths cua eval

- eval: E7
  run_id: tay-r6-E7-20261209T111555Z
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/lop-bai-dang-chung/probes/gan-nhan.sh
  verified_at: 2026-12-09T11:19:13Z
  carried_from_round: 6
  # carry-forward tu round 6 (luot tay o 414327439) — delta vong 7 (pipeline/do-lan-dang.mjs, pipeline/tests/do-lan-dang.test.mjs, tep _acceptance) khong cham paths cua eval

- eval: E12
  run_id: tay-r6-E12-20261209T110050Z
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/lop-bai-dang-chung/probes/khong-cot-album.sh
  verified_at: 2026-12-09T11:02:23Z
  carried_from_round: 6
  # carry-forward tu round 6 (luot tay o 414327439) — delta vong 7 (pipeline/do-lan-dang.mjs, pipeline/tests/do-lan-dang.test.mjs, tep _acceptance) khong cham paths cua eval

- eval: E9
  run_id: tay-r7-E9-20261209T164054Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.design.ui_check
  verified_at: 2026-12-09T16:42:04Z
  status: PASS — bản chạy :3461 trên cụm dùng một lần (seed đi đường thật: bộ nạp GT0 + label-ghep, collector/dist build trong cây chấm), ego lite 1280 px, đăng nhập tài khoản ops thử
  output: |
    step1 gt2-ui-album (sáng): «Ghép suy ra · 2 ảnh» + «2 ảnh cùng album» — evidence/E9-step1.png
    step2 gt2-ui-cu (sáng, lát cũ): «Ghép suy ra · 2 ảnh», không nhãn album — evidence/E9-step2.png
    step3 gt2-ui-suy-ra (sáng): «Ghép suy ra · 1 ảnh», không nhãn album — evidence/E9-step3.png
    step4 gt2-ui-khong-chu (sáng): «Không có tin chữ trong 2 phút» + «2 ảnh cùng album» — evidence/E9-step4.png
    step5 gt2-ui-album (tối): hai nhãn đọc được — evidence/E9-step5.png
    mã bài trong HTML cả năm khung: 0 · email thanh bên đã che · chi tiết evidence/E9-nhan.json

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: r7-l1-1-20261209150538
  exit_code: 0
  verified_at: 2026-12-09T15:05:38Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-lop-bai-dang-chung-E13c-r7
  exit_code: 0
  verified_at: 2026-12-09T15:05:38Z

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-lop-bai-dang-chung-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r7
  exit_code: 0
  verified_at: 2026-12-09T15:05:38Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-lop-bai-dang-chung-SUITE-lint-r7
  exit_code: 0
  verified_at: 2026-12-09T15:05:38Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-lop-bai-dang-chung-SUITE-test_lint_rules-r7
  exit_code: 0
  verified_at: 2026-12-09T15:05:38Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-lop-bai-dang-chung-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r7
  exit_code: 0
  verified_at: 2026-12-09T15:05:38Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: tay-r7-dc1-20261209T164439Z
  exit_code: 0
  verified_at: 2026-12-09T16:45:22Z
  status: lượt đo dc1_thoi_gian_that chạy tay một mình trên M5 (tải 1′ < 6, không app_ui, không pipeline_that khác), 43 s, tải trước 3.87 5.87 5.70, tải sau 3.42 5.51 5.57

## Bàn đo trên M5

- Vòng 7: Mạnh gõ «GT2: cho vòng 7» lúc 13:50Z; GS đã soát và giao chấm trên M5 ngày 09/12.
- Bước 0, soát 24 ảnh (GS giao trước vòng 7, chạy ở 2cbd068624589e8a2198763f0c3a3673ff1c9522): DB `oneinvest_gt2_soat` dựng 14:59:06Z bằng TEMPLATE `oneinvest_suite_gt2r6` (bản chép từ oneinvest_may_thu, xong 10:59:50Z, không ghi sau đó), chạy transform-media S03 của nhánh, gan-nhan dung, label-ghep --lat gt2-moi như E10. `probes/soat-thieu-khong-chu.mjs` (giao dịch READ ONLY) thoát 0: luật cũ đòi thêm 30 ảnh (chưa trừ ảnh không tệp hay trùng ảnh riêng), cả 30 thuộc 10 tin GT9 bài-chỉ-ảnh có lần đăng không chữ, khác 0. `do-lan-dang.mjs` của bản này thoát 0: transform 11995 tin, thừa 0, thiếu 0; doc-anh lệch 0; gan-nhan lệch 0. DB soát đã xoá sau lượt. Giữa 2cbd06862 và 2822ec2b9 chỉ thêm commit hồ sơ.
- Chấm ở mã 2822ec2b9103ca49efbb23188cab4e4bbd25f352 (nhánh feat/lop-bai-dang-chung; gốc chung với main 812ff8b9f dùng làm diffBase), lượt kit `wf_9b5aaf08-543` (vòng 7, --carry-anchor 4143274397ecaa61e1bd3d82d0ba759722094976; args cắt còn E1, E3, E4, E8, E13b, E13c và sáu suite — `s4-args-r7.json`). Kit mang E1, E3, E4, E8 và năm phát hiện vòng 6; delta là pipeline/do-lan-dang.mjs, pipeline/tests/do-lan-dang.test.mjs và tệp hồ sơ.
- E2, E5, E6, E7, E12 (chạy tay ở vòng 6, đều xanh) mang sang theo cùng luật carry của kit: paths của chúng không chạm delta vòng 7. Theo GS: eval đã xanh ở vòng 6 mà vật không đổi thì carry; E10, E11, E9 chạy lại đủ.
- E10, E11 chạy với GT2_NGUON trỏ bản chép `oneinvest_suite_gt2r6` (cùng bản vòng 6 và lượt soát; lệnh của evals.yaml ghi oneinvest_may_thu, chỉ đổi biến nguồn). Mỗi bước qua cổng tải (tải 1′ < 9, dưới 3 làn nặng, một app_ui, tối đa hai pipeline_that), dòng eval-tay ghi ngay khi xong. Thứ tự: E10, E11, E13a (cờ app_ui theo thứ tự GS xếp sau HT45; lượt này GS xếp vào khi cổng còn đếm 3 làn nặng, tải 1′ 4,6), E9, dc1 (một mình), E13d.
- E9: build collector trong cây chấm; next dev Turbopack không đọc node_modules dạng liên kết ra ngoài cây, nên dùng bản nhân APFS của app/node_modules trong cây chấm. Lần khởi next dev đầu tự dừng sau dòng nhắc nâng bản Next.js; khởi lại cùng lệnh thì chạy tiếp. Sau khi chấm: trả liên kết cũ, xoá collector/dist và app/AGENTS.md do next dev sinh.

## Known limits

## Ngoài hợp đồng

## Analyst

carried tu round 6 — baseline khong do lai round nay

none — round nay khong do lai baseline; moi block eval ghi baseline n-a. Lenh suite xanh o ca hai phia la regression-guard binh thuong.

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: REJECT trên M5 — E1, E6, E12 đổi theo kết quả bị bác; trả về triển khai.
Round 2: REJECT theo phán GS 08/12 — E5, E6, E11, E12 đỏ do thước của bên làm chưa xử bản chép đã có album_meta, cộng sáu phát hiện trong hợp đồng.
Round 3: ở 1897543c0 — E13c đỏ: ca GN2-AC-5 của label-ghep.test.mjs, lượt --lam-lai thứ hai ghi lại 4 thẻ (mong 0) vì dấu trùng giả mang luc của từng lượt (hồi quy do bản sửa AC-6 vòng 3). Mọi eval khác xanh. REJECT; hồ sơ chấm b9edc2980.
Round 4: ở 60f8472a9, vòng thêm theo lời Mạnh «Cho chấm vòng 4» (phiên U1) — E13c vẫn đỏ ở GN2-AC-5 (--lam-lai ghi 4 dòng, mong 0; chạy lại riêng trên DB dùng một lần vẫn đỏ). các eval khác đã chạy đều xanh; E13a, E9, dc1 không chạy theo phán GS. Kit thêm ba phát hiện đo lường trong hợp đồng (AC-5, AC-5, AC-6). REJECT; vòng 5 cần lời Mạnh.
Round 5: ở bc50c5dee, theo lời Mạnh «Cho vòng 5» (phiên U1) — E13c xanh (bản sửa da6f7a78e). E6 (AC-5, thước vừa siết) đỏ: 6/53 bài tập đọc lệch sha256; chẩn đoán: gán ảnh không đổi, thứ tự ảnh ghép đổi nên trần 4 ảnh cắt khác tập ở 3 bài. E13a đỏ ca E4b có sẵn trên main. Mọi eval khác xanh; E9 không chạy. Kit thêm một phát hiện đo lường trong hợp đồng (AC-8). REJECT.
Round 6: ở 414327439, theo lời Mạnh «Cho vòng 6» (phiên U1) — E6 xanh (bản sửa 00b103e51: 0 khoá lệch, ca thuần trần 4 xanh). E10 (AC-8) và E11 (AC-9) đỏ: do-lan-dang thiếu 24 ảnh ở nơi transform; gốc ở thước — tin GT9 đúc từ bài chỉ có ảnh bị đòi cả album của lần đăng không có bài chữ. E13a xanh. Mọi eval khác xanh; E9 chưa chạy. REJECT.
Round 7: ở 2822ec2b9, theo lời Mạnh «GT2: cho vòng 7» — bản sửa thước do-lan-dang (2cbd06862: chỉ đòi ảnh của lần có bài chữ thuộc tin); soát 24 ảnh thoát 0 (30/30 thuộc tin GT9 bài-chỉ-ảnh). E10, E11 xanh (transform thiếu 0); E13a, E13b, E13c, E13d, dc1, E9 xanh; E1, E3, E4, E8 (kit) và E2, E5, E6, E7, E12 (tay) mang từ vòng 6. PASS.

### Re-pin lần 1 — 2026-12-11, do lấy main f07d5c6a
run_id: repin-20261211T012216Z-91769
sha: 9175b0677d33502d147c5972538496445012dfd0 · suites: 9 lệnh exit 0 · evals: 15/15 eval máy đạt kỳ vọng · ngoài làn máy: E9

### Re-pin lần 2 — 2026-12-11, do lấy main 0665f8d2, VH15 chạm scripts/**
run_id: repin-20261211T030558Z-46868
sha: 8b60016ea516931e5353a1e1abc1e87542a7b7de · suites: 9 lệnh exit 0 · evals: 15/15 eval máy đạt kỳ vọng · ngoài làn máy: E9
