---
schema_version: 2
feature_slug: lop-bai-dang-chung
verdict: REJECT
failed_evals: ["E6", "E13a"]
reason: "Vòng 5 ở bc50c5dee (Mạnh gõ «Cho vòng 5» ở phiên U1). E6 (AC-5) đỏ: thước so trước/sau trên kho ảnh tạm thấy 6/53 bài của tập đọc lệch danh sách sha256 (lệch đầu tap:0025a97b58c4188ddfd3c89ec2d66498). Chẩn đoán cùng bản chép: việc gán ảnh ghép không đổi (trần 1000: 6/6 cùng tập), nhưng thứ tự ảnh ghép đổi theo lớp lần đăng nên ở trần thật 4 ảnh có 3 bài đọc một tập ảnh khác (chung 3/4, 3/4, 1/4) — lệch sản phẩm, AC-5 hứa tập sha256 mỗi bài giống hệt. E13a đỏ đúng và chỉ ca E4b có sẵn trên main, không do GT2 (GS đã soát, P1 sửa ở PR riêng). Mọi eval khác đã chạy đều xanh, gồm E13c (lỗi vòng 4). E9 không chạy vì verdict đã chốt bởi E6. Không ghi lại hay nới ngưỡng nào."
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: bc50c5deeaaf27e997bc6f9c55ff66869fc4b031
human_signoff:
---

# Evidence Report: lop-bai-dang-chung

Vòng 5. Nội dung thay trọn bản vòng cũ; lịch sử các vòng nằm ở mục Iterations. Lượt kit chạy các eval máy E1, E3, E4, E8, E13b, E13c cùng bốn lệnh suite; các eval còn lại chạy tay trên M5 ngoài lượt kit, mỗi lượt một dòng `eval-tay` trong run-log.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E3 | AC-2 | test | PASS |
| E4 | AC-3 | test | PASS |
| E8 | AC-7 | test | PASS |
| E13b | AC-10 | test | PASS |
| E13c | AC-10 | test | PASS |
| E2 | AC-1 | script | PASS (chạy tay ngoài kit) |
| E5 | AC-4 | script | PASS (chạy tay ngoài kit) |
| E6 | AC-5 | script | FAIL (chạy tay ngoài kit) |
| E7 | AC-6 | test | PASS (chạy tay ngoài kit) |
| E10 | AC-8 | script | PASS (chạy tay ngoài kit) |
| E11 | AC-9 | script | PASS (chạy tay ngoài kit) |
| E12 | AC-10 | test | PASS (chạy tay ngoài kit) |
| E13a | AC-10 | test | FAIL (chạy tay ngoài kit; đỏ có sẵn trên main, ca E4b) |
| E13d | AC-10 | test | PASS (chạy tay ngoài kit) |
| E9 | AC-7 | ui-check | không chạy vòng này (verdict đã chốt bởi E6) |

## Evidence

- eval: E1
  run_id: minted-lop-bai-dang-chung-E1-r5
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/lop-bai-dang-chung/probes/lan-dang-don-vi.sh
  verified_at: 2026-12-09T01:03:12Z
  output: |
    E1/E4 xanh · chiều đỏ đúng (ô hoà hai phía đỏ; E4 nối chữ ↔ ảnh ghi album đỏ, ghim a1)

- eval: E3
  run_id: minted-lop-bai-dang-chung-E3-r5
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/lop-bai-dang-chung/probes/lan-dang-album.sh
  verified_at: 2026-12-09T01:03:12Z
  output: |
    E3 xanh · chiều đỏ đúng (ô album vắt hai bài chữ đỏ trên bản đột biến)

- eval: E4
  run_id: minted-lop-bai-dang-chung-E4-r5
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/lop-bai-dang-chung/probes/lan-dang-don-vi.sh
  verified_at: 2026-12-09T01:03:12Z
  output: |
    E1/E4 xanh · chiều đỏ đúng (ô hoà hai phía đỏ; E4 nối chữ ↔ ảnh ghi album đỏ, ghim a1)

- eval: E8
  run_id: minted-lop-bai-dang-chung-E8-r5
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/lop-bai-dang-chung/probes/the-app.sh
  verified_at: 2026-12-09T01:03:12Z
  output: |
    E8 xanh · chiều đỏ đúng (lát cũ hiện album → đỏ; mã bài vào data-* → đỏ, ghim post_id)

- eval: E13b
  run_id: minted-lop-bai-dang-chung-E13b-r5
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.pipeline_a
  verified_at: 2026-12-09T01:03:12Z
  output: |
    ℹ duration_ms 567179.692167

- eval: E13c
  run_id: minted-lop-bai-dang-chung-E13c-r5
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.pipeline_b
  verified_at: 2026-12-09T01:03:12Z
  output: |
    ℹ duration_ms 129279.284375

- eval: E2
  run_id: tay-r5-E2-20261209T013726Z
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/lop-bai-dang-chung/probes/khop-cu.sh
  verified_at: 2026-12-09T01:39:10Z
  status: PASS — chạy tay trên M5 ngoài lượt kit, 104 s, tải trước 4.89 3.07 3.01, tải sau 3.91 3.44 3.16; DB thử chép từ bản chép oneinvest_suite_gt2r5 (dựng từ oneinvest_may_thu), tự xoá sau lượt
  output: |
    == chiều đỏ: cửa sổ 60 s một bên
      364968 bài · 140591 bài chỉ-ảnh · cặp ảnh → chữ so 103895 · lệch 2830 · post_id đầu 0005f37d6f99a9d9aee2e808c57bbd8c (ganBaiAnh cửa sổ 60 s)
    E2 xanh · chiều đỏ đúng
    

- eval: E5
  run_id: tay-r5-E5-20261209T013910Z
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/lop-bai-dang-chung/probes/ba-noi-truoc-sau.sh
  verified_at: 2026-12-09T01:40:21Z
  status: PASS — chạy tay trên M5 ngoài lượt kit, 71 s, tải trước 3.91 3.44 3.16, tải sau 2.45 3.10 3.06; DB thử chép từ bản chép oneinvest_suite_gt2r5 (dựng từ oneinvest_may_thu), tự xoá sau lượt
  output: |
    == chiều xanh
      số khoá so: 3285 · lệch: 0 · bỏ vì có album: 194
      ganBaiAnh trong transform-media.mjs: 0
      transform @ gt2-ban-tam.RD6f3y: 3479 khoá
    == chiều đỏ
      số khoá so: 3286 · lệch: 1 · bỏ vì có album: 194 · lệch đầu: tin:undefined
      lệch (tối đa 5): tin:undefined
    E5 xanh · chiều đỏ đúng
    

- eval: E6
  run_id: tay-r5-E6-20261209T014021Z
  exit_code: 1
  baseline: n-a
  verifier: _acceptance/lop-bai-dang-chung/probes/ba-noi-truoc-sau.sh
  verified_at: 2026-12-09T01:46:30Z
  status: FAIL — chạy tay trên M5 ngoài lượt kit, 369 s, tải trước 2.45 3.10 3.06, tải sau 10.15 8.18 5.54; DB thử chép từ bản chép oneinvest_suite_gt2r5 (dựng từ oneinvest_may_thu), tự xoá sau lượt
  output: |
      số khoá so: 360061 (tap: 53) · lệch: 6 · bỏ vì có album: 4907 · lệch đầu: tap:0025a97b58c4188ddfd3c89ec2d66498
      lệch (tối đa 5): tap:0025a97b58c4188ddfd3c89ec2d66498, tap:0047a1fad4ca979e64379a1980642e6b, tap:0052a448ad263b13020e1c0e185e69d8, tap:00a500e00434c9722c661ef784cabe14, tap:00b150f3a3fccb72300306b178d0fb3a
    ĐỎ: chiều xanh thoát 1 (1 = lệch, 3 = không có gì để so)
    
    --- chẩn đoán sau lượt (evidence/E6-chan-doan-r5.txt, cùng bản chép, cùng kho ảnh tạm; không thay kết quả lượt):
    == thước gốc
    == trần 4
    0025a97b58c4188ddfd3c89ec2d66498: trước 3 ảnh [ghep,ghep,ghep] · sau 3 ảnh [ghep,ghep,ghep] · cùng tập, khác thứ tự · chung 3
    0047a1fad4ca979e64379a1980642e6b: trước 2 ảnh [ghep,ghep] · sau 2 ảnh [ghep,ghep] · cùng tập, khác thứ tự · chung 2
    0052a448ad263b13020e1c0e185e69d8: trước 4 ảnh [ghep,ghep,ghep,ghep] · sau 4 ảnh [ghep,ghep,ghep,ghep] · khác tập · chung 3
    00a500e00434c9722c661ef784cabe14: trước 4 ảnh [ghep,ghep,ghep,ghep] · sau 4 ảnh [ghep,ghep,ghep,ghep] · cùng tập, khác thứ tự · chung 4
    00b150f3a3fccb72300306b178d0fb3a: trước 4 ảnh [ghep,ghep,ghep,ghep] · sau 4 ảnh [ghep,ghep,ghep,ghep] · khác tập · chung 3
    00cc968209a8ea67ce08e17b37f325bf: trước 4 ảnh [ghep,ghep,ghep,ghep] · sau 4 ảnh [ghep,ghep,ghep,ghep] · khác tập · chung 1
    so 53 · lệch 6 · chỉ thứ tự 3 · khác tập 3
    == trần 1000
    0025a97b58c4188ddfd3c89ec2d66498: trước 3 ảnh [ghep,ghep,ghep] · sau 3 ảnh [ghep,ghep,ghep] · cùng tập, khác thứ tự · chung 3
    0047a1fad4ca979e64379a1980642e6b: trước 2 ảnh [ghep,ghep] · sau 2 ảnh [ghep,ghep] · cùng tập, khác thứ tự · chung 2
    0052a448ad263b13020e1c0e185e69d8: trước 5 ảnh [ghep,ghep,ghep,ghep,ghep] · sau 5 ảnh [ghep,ghep,ghep,ghep,ghep] · cùng tập, khác thứ tự · chung 5
    00a500e00434c9722c661ef784cabe14: trước 4 ảnh [ghep,ghep,ghep,ghep] · sau 4 ảnh [ghep,ghep,ghep,ghep] · cùng tập, khác thứ tự · chung 4
    00b150f3a3fccb72300306b178d0fb3a: trước 5 ảnh [ghep,ghep,ghep,ghep,ghep] · sau 5 ảnh [ghep,ghep,ghep,ghep,ghep] · cùng tập, khác thứ tự · chung 5
    00cc968209a8ea67ce08e17b37f325bf: trước 7 ảnh [ghep,ghep,ghep,ghep,ghep,ghep,ghep] · sau 7 ảnh [ghep,ghep,ghep,ghep,ghep,ghep,ghep] · cùng tập, khác thứ tự · chung 7
    so 53 · lệch 6 · chỉ thứ tự 6 · khác tập 0

- eval: E7
  run_id: tay-r5-E7-20261209T014730Z
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/lop-bai-dang-chung/probes/gan-nhan.sh
  verified_at: 2026-12-09T01:54:36Z
  status: PASS — chạy tay trên M5 ngoài lượt kit, 426 s, tải trước 8.11 8.07 5.69, tải sau 6.36 8.02 6.70; DB thử chép từ bản chép oneinvest_suite_gt2r5 (dựng từ oneinvest_may_thu), tự xoá sau lượt
  output: |
      đối chứng --lam-lai: ghi 29
    == chiều đỏ: ép giu = false
      gt2-cu: 10 thẻ so · cột ghep đổi 10 · item_id đầu 14003
      chiều đỏ ghim item_id 14003
    == chiều đỏ: cach sai lớp (suy-ra ghi thành album)
      gt2-moi: 29 thẻ có ghép (29 thẻ album) · lệch lớp hay thiếu luat/cach 20 · item_id đầu 13983
      chiều đỏ cach ghim item_id
    E7 xanh · chiều đỏ đúng
    

- eval: E10
  run_id: tay-r5-E10-20261209T015436Z
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/lop-bai-dang-chung/probes/ba-noi.sh
  verified_at: 2026-12-09T02:03:20Z
  status: PASS — chạy tay trên M5 ngoài lượt kit, 524 s, tải trước 6.36 8.02 6.70, tải sau 3.31 4.87 5.77; DB thử chép từ bản chép oneinvest_suite_gt2r5 (dựng từ oneinvest_may_thu), tự xoá sau lượt
  output: |
      sau: 0 thẻ có ảnh ghép đã gắn nhãn · Ghép sai 0 · chưa đủ mẫu (n < 30)
    == chiều đỏ: transform-media gọi lanDang với cửa sổ 60 s
    transform-media S03: 33238 ảnh · thêm 116 · đổi 698 · xoá 689 · đã tải 23203
      trước: 17 thẻ có ảnh ghép đã gắn nhãn · Ghép sai 0 · chưa đủ mẫu (n < 30)
      sau: 0 thẻ có ảnh ghép đã gắn nhãn · Ghép sai 0 · chưa đủ mẫu (n < 30)
    do-lan-dang: lệch ở transform — đầu tiên post_id 6d902c98e1faaaa6882606aba46305cf
    E10 xanh · chiều đỏ đúng
    

- eval: E11
  run_id: tay-r5-E11-20261209T020320Z
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/lop-bai-dang-chung/probes/so-truoc-sau.sh
  verified_at: 2026-12-09T02:16:16Z
  status: PASS — chạy tay trên M5 ngoài lượt kit, 776 s, tải trước 3.31 4.87 5.77, tải sau 8.13 8.16 6.72; DB thử chép từ bản chép oneinvest_suite_gt2r5 (dựng từ oneinvest_may_thu), tự xoá sau lượt
  output: |
    == chiều đỏ 1: bớt một nhãn Ghép sai
      bot một nhãn Ghép sai · item_id 13973
      Ghép sai: 1 → 0
    == chiều đỏ 2: cấy một đoạn chữ bài vào bản sao đầu ra
      soát đầu ra: 366333 bài đối chiếu · chuỗi kết nối 0 · trùng chữ bài 555 · trùng tên 0 · post_id đầu 00002f8962155a097df9678391d6924e
      chiều đỏ 2 ghim post_id 00002f8962155a097df9678391d6924e
    E11 xanh · chiều đỏ đúng
    

- eval: E12
  run_id: tay-r5-E12-20261209T013707Z
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/lop-bai-dang-chung/probes/khong-cot-album.sh
  verified_at: 2026-12-09T01:37:26Z
  status: PASS — chạy tay trên M5 ngoài lượt kit, 19 s, tải trước 3.82 2.76 2.90, tải sau 4.89 3.07 3.01; DB của lượt chép từ oneinvest_may_thu (db-thu --chay), tự xoá
  output: |
      ca chua-co-cot: xanh · số bài có khoá 0
      ca co-cot-null: xanh · số bài có khoá 0
      ca co-gia-tri: cấy bài thu hai lần (dòng 2, khoá album chỉ ở dòng cũ)
      ca co-gia-tri: xanh · số bài có khoá 2
    == chiều đỏ: bản bỏ kiểm cột
      ca nguyen-trang: xanh · số bài có khoá 3927
      ca chua-co-cot: ĐỎ · lỗi column "album_meta" does not exist
      ca co-cot-null: xanh · số bài có khoá 0
      ca co-gia-tri: cấy bài thu hai lần (dòng 2, khoá album chỉ ở dòng cũ)
      ca co-gia-tri: xanh · số bài có khoá 2
    E12 xanh · chiều đỏ đúng
    

- eval: E13a
  run_id: tay-r5-E13a-20261209T023116Z
  exit_code: 1
  baseline: n-a
  verifier: config:executors.suite.app_ui
  verified_at: 2026-12-09T02:40:11Z
  status: FAIL — đỏ đúng và chỉ ca «E4b đối chiếu DB máy thu» (tests/tin-rao-doi-chieu.test.tsx:96), lỗi có sẵn trên main không do GT2 (GS soát: vòng lật trang của thước hụt trần 1010, không lọt tin); P1 sửa ở PR riêng — chạy tay trên M5 ngoài lượt kit, 535 s, tải trước 2.10 4.12 5.54, tải sau 5.02 5.75 5.86; DB của lượt do suite tự dựng và xoá
  output: |
    ✖ E4b đối chiếu DB máy thu (131634.252458ms)
      AssertionError [ERR_ASSERTION]: tin mang định danh không đọc lại được qua đường công khai
          at TestContext.<anonymous> (app/tests/tin-rao-doi-chieu.test.tsx:96:16)
    ℹ tests / fail: một ca đỏ duy nhất trong suite (khối «failing tests» chỉ có ca này)

- eval: E13d
  run_id: tay-r5-E13d-20261209T024052Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-09T03:44:14Z
  status: PASS — chạy tay trên M5 ngoài lượt kit, 3802 s, tải trước 4.57 5.51 5.76, tải sau 5.16 7.49 7.15; DB của lượt do suite tự dựng và xoá
  output: |
    ℹ tests 37
    ℹ suites 2
    ℹ pass 37
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0
    ℹ todo 0
    ℹ duration_ms 3789751.157

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-lop-bai-dang-chung-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r5
  exit_code: 0
  verified_at: 2026-12-09T01:03:12Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-lop-bai-dang-chung-SUITE-lint-r5
  exit_code: 0
  verified_at: 2026-12-09T01:03:12Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-lop-bai-dang-chung-SUITE-test_lint_rules-r5
  exit_code: 0
  verified_at: 2026-12-09T01:03:12Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-lop-bai-dang-chung-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r5
  exit_code: 0
  verified_at: 2026-12-09T01:03:12Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: tay-r5-DC1-20261209T024011Z
  exit_code: 0
  verified_at: 2026-12-09T02:40:52Z
  status: lượt đo dc1_thoi_gian_that chạy tay trên M5, 41 s, tải trước 5.02 5.75 5.86, tải sau 4.57 5.51 5.76; DB của lượt db-thu --chay

Lệnh đỏ không nằm ngoài eval: lệnh app_ui gắn với E13a, phép đo doc-anh gắn với E6 (đã ghi ở hai khối trên). Không có lệnh đỏ nào không gắn eval.

## Bàn đo trên M5

- Vòng 5: Mạnh gõ «Cho vòng 5» ở phiên U1; GS giao chấm trên M5 ngày 09/12.
- Chấm ở mã bc50c5deeaaf27e997bc6f9c55ff66869fc4b031 (nhánh feat/lop-bai-dang-chung; gốc chung với main 79d487fa4), lượt kit `wf_8c0b5148-5da` (vòng 5, --no-carry, args cắt còn E1, E3, E4, E8, E13b, E13c và bốn suite nhẹ — `s4-args-r5.json`).
- Mọi phép đo chạm DB chạy trên bản chép `oneinvest_suite_gt2r5` dựng từ `oneinvest_may_thu` (db-thu, 91 s), không ghi vào hai DB gốc: E2, E5, E6, E7, E10, E11 chạy với GT2_NGUON trỏ bản chép này (lệnh của evals.yaml ghi oneinvest_may_thu; chỉ đổi biến nguồn), E12 dùng db-thu --chay như lệnh khai.
- Thứ tự chạy tay, mỗi bước qua cổng tải (tải 1′ < 9), dòng eval-tay ghi ngay khi xong: E12, E2, E5, E6, E7, E10, E11, E13a (giữ cờ app_ui chung), dc1, E13d (pipeline_that chạy một mình).
- Chẩn đoán E6 sau làn tay (không phải lượt eval, không thay kết quả): dựng lại kho ảnh tạm và hai tập đọc trên DB thử chép cùng bản, so ở trần 4 (thật) và trần 1000; log ở `evidence/E6-chan-doan-r5.txt`.
- Thước E6 so bản trước là origin/main 5c3cb891f (nhánh đứng sau main 460 commit, main có đổi pipeline/lib/gop-anh.mjs); chẩn đoán cho thấy việc gán ảnh không đổi, nên lệch không đến từ phần trôi này.
- E9 (ui-check) không chạy: verdict đã chốt bởi E6, theo nếp phán GS vòng 4.

## Known limits

## Ngoài hợp đồng

## Analyst

none — moi eval feature deu red tren baseline (co phan biet)

Baseline khong do:
- bash _acceptance/lop-bai-dang-chung/probes/lan-dang-don-vi.sh: bo qua baseline: tep _acceptance/lop-bai-dang-chung/probes/lan-dang-don-vi.sh co o cay dang kiem nhung chua co o merge-base 79d487fa4c51881eec50a7854b2ad5eccfe7da4e — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/lop-bai-dang-chung/probes/lan-dang-album.sh: bo qua baseline: tep _acceptance/lop-bai-dang-chung/probes/lan-dang-album.sh co o cay dang kiem nhung chua co o merge-base 79d487fa4c51881eec50a7854b2ad5eccfe7da4e — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/lop-bai-dang-chung/probes/the-app.sh: bo qua baseline: tep _acceptance/lop-bai-dang-chung/probes/the-app.sh co o cay dang kiem nhung chua co o merge-base 79d487fa4c51881eec50a7854b2ad5eccfe7da4e — eval moi, chay tren code cu khong phan biet gi
- node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a': baseline vuot tran 180 giay/lenh — da dung ca cay tien trinh; BLOCKED ha tang, khong phai ket qua cua code cu
- node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b': baseline vuot tran 180 giay/lenh — da dung ca cay tien trinh; BLOCKED ha tang, khong phai ket qua cua code cu

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: REJECT trên M5 — E1, E6, E12 đổi theo kết quả bị bác; trả về triển khai.
Round 2: REJECT theo phán GS 08/12 — E5, E6, E11, E12 đỏ do thước của bên làm chưa xử bản chép đã có album_meta, cộng sáu phát hiện trong hợp đồng.
Round 3: ở 1897543c0 — E13c đỏ: ca GN2-AC-5 của label-ghep.test.mjs, lượt --lam-lai thứ hai ghi lại 4 thẻ (mong 0) vì dấu trùng giả mang luc của từng lượt (hồi quy do bản sửa AC-6 vòng 3). Mọi eval khác xanh. REJECT; hồ sơ chấm b9edc2980.
Round 4: ở 60f8472a9, vòng thêm theo lời Mạnh «Cho chấm vòng 4» (phiên U1) — E13c vẫn đỏ ở GN2-AC-5 (--lam-lai ghi 4 dòng, mong 0; chạy lại riêng trên DB dùng một lần vẫn đỏ). các eval khác đã chạy đều xanh; E13a, E9, dc1 không chạy theo phán GS. Kit thêm ba phát hiện đo lường trong hợp đồng (AC-5, AC-5, AC-6). REJECT; vòng 5 cần lời Mạnh.
Round 5: ở bc50c5dee, theo lời Mạnh «Cho vòng 5» (phiên U1) — E13c xanh (bản sửa da6f7a78e). E6 (AC-5, thước vừa siết) đỏ: 6/53 bài tập đọc lệch sha256; chẩn đoán: gán ảnh không đổi, thứ tự ảnh ghép đổi nên trần 4 ảnh cắt khác tập ở 3 bài. E13a đỏ ca E4b có sẵn trên main. Mọi eval khác xanh; E9 không chạy. Kit thêm một phát hiện đo lường trong hợp đồng (AC-8). REJECT.
