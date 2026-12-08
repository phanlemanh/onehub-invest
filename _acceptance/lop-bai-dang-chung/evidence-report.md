---
schema_version: 2
feature_slug: lop-bai-dang-chung
verdict: REJECT
failed_evals: ["E13c"]
reason: "Vòng 4 ở 60f8472a9 — vòng thêm ngoài ba vòng của T3, Mạnh đã gõ trong phiên U1: «Cho chấm vòng 4». E13c (AC-10) đỏ ổn định: suite pipeline_b có một ca đỏ, GN2-AC-5 của pipeline/scripts/label-ghep.test.mjs:268 mong [4,1,4,1,0] nhận [4,1,4,1,4] — lượt --lam-lai thứ hai vẫn ghi lại 4 dòng thay vì 0; chạy lại riêng ca này trên cụm DB dùng một lần vẫn đỏ y hệt. Bản sửa 4e4e173ef chỉ giữ giờ cũ cho dấu trùng giả (thẻ chưa có cụm). Kit thêm ba phát hiện đo lường trong hợp đồng (AC-5 hai mục, AC-6 một mục) và năm mục ngoài hợp đồng ở review-findings.md. Theo phán GS 08/12, E13a, E9 và lượt đo dc1 không chạy vòng này vì verdict đã chốt. Không ghi lại hay nới ngưỡng nào."
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 60f8472a966fadaf3de01ba3eed7d686f3cacae8
human_signoff:
---

# Evidence Report: lop-bai-dang-chung

Vòng 4. Nội dung thay trọn bản vòng cũ; lịch sử các vòng nằm ở mục Iterations. Vòng này lượt kit chỉ chạy các eval máy E1, E3, E4, E8, E13b, E13c cùng bốn lệnh suite; các eval chạy tay hay ui-check của vòng trước không nằm trong lượt này.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E3 | AC-2 | test | PASS |
| E4 | AC-3 | test | PASS |
| E8 | AC-7 | test | PASS |
| E13b | AC-10 | test | PASS |
| E13c | AC-10 | test | FAIL |
| E2 | AC-1 | script | PASS (chạy tay ngoài kit) |
| E5 | AC-4 | script | PASS (chạy tay ngoài kit) |
| E6 | AC-5 | script | PASS (chạy tay ngoài kit) |
| E7 | AC-6 | test | PASS (chạy tay ngoài kit) |
| E10 | AC-8 | script | PASS (chạy tay ngoài kit) |
| E11 | AC-9 | script | PASS (chạy tay ngoài kit) |
| E12 | AC-10 | test | PASS (chạy tay ngoài kit) |
| E13d | AC-10 | test | PASS (chạy tay ngoài kit) |
| E13a | AC-10 | test | không chạy vòng này (phán GS: verdict đã chốt bởi E13c) |
| E9 | AC-7 | ui-check | không chạy vòng này (phán GS: verdict đã chốt bởi E13c) |

## Evidence

- eval: E1
  run_id: minted-lop-bai-dang-chung-E1-r4
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/lop-bai-dang-chung/probes/lan-dang-don-vi.sh
  verified_at: 2026-12-08T14:22:42Z
  output: |
    E1/E4 xanh · chiều đỏ đúng (ô hoà hai phía đỏ; E4 nối chữ ↔ ảnh ghi album đỏ, ghim a1)

- eval: E4
  run_id: minted-lop-bai-dang-chung-E4-r4
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/lop-bai-dang-chung/probes/lan-dang-don-vi.sh
  verified_at: 2026-12-08T14:22:42Z
  output: |
    E1/E4 xanh · chiều đỏ đúng (ô hoà hai phía đỏ; E4 nối chữ ↔ ảnh ghi album đỏ, ghim a1)

- eval: E3
  run_id: minted-lop-bai-dang-chung-E3-r4
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/lop-bai-dang-chung/probes/lan-dang-album.sh
  verified_at: 2026-12-08T14:22:42Z
  output: |
    E3 xanh · chiều đỏ đúng (ô album vắt hai bài chữ đỏ trên bản đột biến)

- eval: E8
  run_id: minted-lop-bai-dang-chung-E8-r4
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/lop-bai-dang-chung/probes/the-app.sh
  verified_at: 2026-12-08T14:22:42Z
  output: |
    E8 xanh · chiều đỏ đúng (lát cũ hiện album → đỏ; mã bài vào data-* → đỏ, ghim post_id)

- eval: E13b
  run_id: minted-lop-bai-dang-chung-E13b-r4
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_a
  verified_at: 2026-12-08T14:22:42Z
  output: |
    ℹ duration_ms 557697.431

- eval: E13c
  run_id: minted-lop-bai-dang-chung-E13c-r4
  exit_code: 1
  baseline: red
  verifier: config:executors.suite.pipeline_b
  verified_at: 2026-12-08T14:22:42Z
  output: |
    ℹ tests 1055
    ℹ pass 1052
    ℹ fail 1
    ℹ skipped 2
    test at scripts/label-ghep.test.mjs:263:1
    ✖ GN2-AC-5 label-ghep thường và --lam-lai: mỗi nhóm trùng một thẻ hiện, giữ dấu ẩn tay và thẻ có nhãn
    AssertionError: actual [ 4, 1, 4, 1, 4 ], expected [ 4, 1, 4, 1, 0 ]

- eval: E2
  run_id: tay-r4-E2-20261208T180812Z
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/lop-bai-dang-chung/probes/khop-cu.sh
  verified_at: 2026-12-08T18:09:48Z
  status: PASS — chạy tay trên M5 ngoài lượt kit, 96 s, tải trước 2.24 2.23 2.39, tải sau 2.42 2.28 2.39; DB thử chép từ bản chép oneinvest_suite_gt2r4 (dựng từ oneinvest_may_thu), tự xoá sau lượt
  output: |
      364968 bài · 140591 bài chỉ-ảnh · cặp ảnh → chữ so 103895 · lệch 0
      364968 bài · 140591 bài chỉ-ảnh · cặp ảnh → chữ so 103895 · lệch 2830 · post_id đầu 0005f37d6f99a9d9aee2e808c57bbd8c (ganBaiAnh cửa sổ 60 s)
    E2 xanh · chiều đỏ đúng

- eval: E5
  run_id: tay-r4-E5-20261208T181048Z
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/lop-bai-dang-chung/probes/ba-noi-truoc-sau.sh
  verified_at: 2026-12-08T18:12:22Z
  status: PASS — chạy tay trên M5 ngoài lượt kit, 94 s, tải trước 1.92 2.16 2.33, tải sau 3.57 2.70 2.53; DB thử chép từ bản chép oneinvest_suite_gt2r4 (dựng từ oneinvest_may_thu), tự xoá sau lượt
  output: |
      transform @ gt2-ban-tam.XmShKC: 3479 khoá
      transform @ cham1-gt2: 3478 khoá
    == chiều xanh
      số khoá so: 3285 · lệch: 0 · bỏ vì có album: 194
      transform @ gt2-ban-tam.MyrnVe: 3479 khoá
    == chiều đỏ
      số khoá so: 3286 · lệch: 1 · bỏ vì có album: 194 · lệch đầu: tin:undefined
      lệch (tối đa 5): tin:undefined
    E5 xanh · chiều đỏ đúng

- eval: E6
  run_id: tay-r4-E6-20261208T181322Z
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/lop-bai-dang-chung/probes/ba-noi-truoc-sau.sh
  verified_at: 2026-12-08T18:21:29Z
  status: PASS — chạy tay trên M5 ngoài lượt kit, 487 s, tải trước 2.18 2.45 2.44, tải sau 3.63 3.18 2.79; DB thử chép từ bản chép oneinvest_suite_gt2r4 (dựng từ oneinvest_may_thu), tự xoá sau lượt
  output: |
      lệch (tối đa 5): chu:0011061ace1db626cb5343913c5cc780, chu:00167e504fd4261ef25549c94770ffe7, chu:0025a97b58c4188ddfd3c89ec2d66498, chu:00396562740610837dafffd35e5ba527, chu:003b4b22aba5bc61d9c7927e91c84a9a
      cặp album cấy: 20 · bai_anh 140591 · album 3967 · suy_ra 100703 · khong 35921 · cay_da_gan 20 · anh 0 · anh_rieng 0 · anh_ghep 0 · vi phạm 0
      cặp album cấy: 20 · bai_anh 140591 · album 0 · suy_ra 103895 · khong 36696 · cay_da_gan 0 · anh 0 · anh_rieng 0 · anh_ghep 0 · vi phạm 3987
      vi phạm đầu: post_id 000025c9794e7b4f29dc70a6f4f8e2f6 — bài có khoá album mà cach không phải album
      chiều đỏ nguồn đúng
    == đường ghi: tác tử vlm-anh-s03, model giả, DB thử (BEGIN…ROLLBACK)
    GT2 AC-5 đường ghi: 2 ảnh, cach = rieng,suy-ra
    ✔ GT2 AC-5 đường ghi: cach của từng ảnh xuống silver_labels.probabilities.anh[] (ảnh riêng rieng, ảnh ghép suy-ra) (34378.026166ms)
    ℹ pass 1
    ℹ fail 0
      chiều đỏ đường ghi đúng (ghim post_id t_gt2_chu)
    E6 xanh · chiều đỏ đúng

- eval: E7
  run_id: tay-r4-E7-20261208T182229Z
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/lop-bai-dang-chung/probes/gan-nhan.sh
  verified_at: 2026-12-08T18:26:03Z
  status: PASS — chạy tay trên M5 ngoài lượt kit, 214 s, tải trước 2.17 2.84 2.69, tải sau 3.10 2.92 2.74; DB thử chép từ bản chép oneinvest_suite_gt2r4 (dựng từ oneinvest_may_thu), tự xoá sau lượt
  output: |
      dựng lát: gt2-moi 29 thẻ (10 lần đăng album) · gt2-cu 10 thẻ (từ 55455 lần đăng có bài chữ)
      lần 1: ghi 29
      gt2-moi: 29 thẻ có ghép (9 thẻ album) · lệch lớp hay thiếu luat/cach 0
      lần 2 không --lam-lai: ghi 0
      đối chứng --lam-lai: ghi 29
    == chiều đỏ: ép giu = false
      chiều đỏ ghim item_id 14003
    E7 xanh · chiều đỏ đúng

- eval: E10
  run_id: tay-r4-E10-20261208T182703Z
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/lop-bai-dang-chung/probes/ba-noi.sh
  verified_at: 2026-12-08T18:35:12Z
  status: PASS — chạy tay trên M5 ngoài lượt kit, 489 s, tải trước 2.39 2.74 2.69, tải sau 6.01 4.79 3.66; DB thử chép từ bản chép oneinvest_suite_gt2r4 (dựng từ oneinvest_may_thu), tự xoá sau lượt
  output: |
    transform-media S03: 33811 ảnh · thêm 9 · đổi 2 · xoá 8 · đã tải 23676
      tổng 140591 · ghép theo album 3927 · ghép suy ra 100723 · không lần đăng 35941 · có từ 2 bài chữ trong cửa sổ 24497 · album thắng luật thời gian 8
      transform: 11611 tin S03 · thừa 0 · thiếu 0
      doc-anh: 140591 bài chỉ-ảnh · lệch 0
      gan-nhan: 29 thẻ lát lan-dang@1 · lệch 0 · lát cũ không luat: 461 thẻ, 10 khác lớp hôm nay (không tính lệch)
    == chiều đỏ: transform-media gọi lanDang với cửa sổ 60 s
    transform-media S03: 33238 ảnh · thêm 116 · đổi 698 · xoá 689 · đã tải 23203
    do-lan-dang: lệch ở transform — đầu tiên post_id 6d902c98e1faaaa6882606aba46305cf
    E10 xanh · chiều đỏ đúng

- eval: E11
  run_id: tay-r4-E11-20261208T184113Z
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/lop-bai-dang-chung/probes/so-truoc-sau.sh
  verified_at: 2026-12-08T18:50:13Z
  status: PASS — chạy tay trên M5 ngoài lượt kit, 540 s, tải trước 1.83 3.34 3.41, tải sau 1.91 2.53 2.93; DB thử chép từ bản chép oneinvest_suite_gt2r4 (dựng từ oneinvest_may_thu), tự xoá sau lượt
  output: |
      gan-nhan: 29 thẻ lát lan-dang@1 · lệch 0 · lát cũ không luat: 461 thẻ, 10 khác lớp hôm nay (không tính lệch)
    «Ghép sai» trước / sau:
      trước: 17 thẻ có ảnh ghép đã gắn nhãn · Ghép sai 0 · chưa đủ mẫu (n < 30)
      sau: 1 thẻ có ảnh ghép đã gắn nhãn · Ghép sai 1 · chưa đủ mẫu (n < 30)
      soát đầu ra: 366333 bài đối chiếu · chuỗi kết nối 0 · trùng chữ bài 0 · trùng tên 0
    == chiều đỏ 1: bớt một nhãn Ghép sai
      bot một nhãn Ghép sai · item_id 13973
      Ghép sai: 1 → 0
    == chiều đỏ 2: cấy một đoạn chữ bài vào bản sao đầu ra
      soát đầu ra: 366333 bài đối chiếu · chuỗi kết nối 0 · trùng chữ bài 555 · trùng tên 0 · post_id đầu 00002f8962155a097df9678391d6924e
      chiều đỏ 2 ghim post_id 00002f8962155a097df9678391d6924e
    E11 xanh · chiều đỏ đúng

- eval: E12
  run_id: tay-r4-E12-20261208T154454Z
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/lop-bai-dang-chung/probes/khong-cot-album.sh
  verified_at: 2026-12-08T15:45:10Z
  status: PASS — chạy tay trên M5 ngoài lượt kit, 16 s, tải trước 2.54 2.80 3.33, tải sau 2.81 2.84 3.34; DB của lượt chép từ oneinvest_may_thu (db-thu --chay), tự xoá
  output: |
    == chiều xanh: docAlbum trên DB của lượt
      ca nguyen-trang: xanh · số bài có khoá 3927
      ca chua-co-cot: xanh · số bài có khoá 0
      ca co-cot-null: xanh · số bài có khoá 0
      ca co-gia-tri: cấy bài thu hai lần (dòng 2, khoá album chỉ ở dòng cũ)
      ca co-gia-tri: xanh · số bài có khoá 2
      ca nguyen-trang: xanh · số bài có khoá 3927
      ca chua-co-cot: ĐỎ · lỗi column "album_meta" does not exist
      ca co-cot-null: xanh · số bài có khoá 0
      ca co-gia-tri: cấy bài thu hai lần (dòng 2, khoá album chỉ ở dòng cũ)
      ca co-gia-tri: xanh · số bài có khoá 2
    E12 xanh · chiều đỏ đúng

- eval: E13d
  run_id: tay-r4-E13d-20261208T185113Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-08T19:41:25Z
  status: PASS — chạy tay trên M5 ngoài lượt kit, 3012 s, tải trước 1.70 2.34 2.83, tải sau 2.54 2.83 2.90; DB của lượt do suite tự dựng và xoá
  output: |
    ℹ tests 37
    ℹ suites 2
    ℹ pass 37
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0
    ℹ todo 0
    ℹ duration_ms 2999263.70575

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-lop-bai-dang-chung-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r4
  exit_code: 0
  verified_at: 2026-12-08T14:22:42Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-lop-bai-dang-chung-SUITE-lint-r4
  exit_code: 0
  verified_at: 2026-12-08T14:22:42Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-lop-bai-dang-chung-SUITE-test_lint_rules-r4
  exit_code: 0
  verified_at: 2026-12-08T14:22:42Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-lop-bai-dang-chung-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r4
  exit_code: 0
  verified_at: 2026-12-08T14:22:42Z

Lệnh đỏ không nằm ngoài eval: lệnh `node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'` gắn với E13c (đã ghi ở khối E13c ở trên). Không có lệnh đỏ nào không gắn eval.

## Bàn đo trên M5

- Vòng 4 là vòng thêm ngoài ba vòng của hồ sơ T3: Mạnh đã gõ trong phiên U1 «Cho chấm vòng 4»; GS giao chấm trên M5 ngày 08/12.
- Chấm ở mã 60f8472a966fadaf3de01ba3eed7d686f3cacae8 (nhánh feat/lop-bai-dang-chung; nền main 79d487fa4), lượt kit `wf_81b7fa74-f97` (vòng 4, --no-carry), mở 17:45Z ngày 08/12 lúc tải 1′ 1,62. Hồ sơ chấm vòng 3 (b9edc2980) được gộp vào trước khi ghi vòng này.
- Lượt kit chạy E1, E3, E4, E8, E13b, E13c và sáu lệnh suite (như vòng 3). Mọi phép đo chạm DB chạy trên bản chép `oneinvest_suite_gt2r4` dựng từ `oneinvest_may_thu` (db-thu, 78 s), không ghi vào hai DB gốc: E2, E5, E6, E7, E10, E11 chạy với GT2_NGUON trỏ bản chép này (lệnh của evals.yaml ghi oneinvest_may_thu; chỉ đổi biến nguồn), E12 dùng db-thu --chay như lệnh khai.
- Thứ tự chạy tay, mỗi bước qua cổng tải, dòng eval-tay ghi ngay khi xong: E12, E2, E5, E6, E7, E10, E11, E13d. Theo phán GS sau khi E13c đỏ: không chạy E13a (app_ui), E9 (ui-check) và suite dc1_thoi_gian_that vòng này — verdict đã chốt, giữ giờ M5.
- Kiểm lại E13c: chạy riêng `node --test --test-name-pattern GN2-AC-5 scripts/label-ghep.test.mjs` dưới db-thu --chay-trong (cụm dùng một lần, như test:b) — vẫn đỏ [4,1,4,1,4], không chập chờn.

## Known limits

## Ngoài hợp đồng

## Analyst

none — mọi eval feature đều đỏ trên baseline (có phân biệt) hoặc là eval mới không đo được baseline (xem dưới).

Baseline khong do:
- bash _acceptance/lop-bai-dang-chung/probes/lan-dang-don-vi.sh: bo qua baseline: tep _acceptance/lop-bai-dang-chung/probes/lan-dang-don-vi.sh co o cay dang kiem nhung chua co o merge-base 79d487fa4c51881eec50a7854b2ad5eccfe7da4e — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/lop-bai-dang-chung/probes/lan-dang-album.sh: bo qua baseline: tep _acceptance/lop-bai-dang-chung/probes/lan-dang-album.sh co o cay dang kiem nhung chua co o merge-base 79d487fa4c51881eec50a7854b2ad5eccfe7da4e — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/lop-bai-dang-chung/probes/the-app.sh: bo qua baseline: tep _acceptance/lop-bai-dang-chung/probes/the-app.sh co o cay dang kiem nhung chua co o merge-base 79d487fa4c51881eec50a7854b2ad5eccfe7da4e — eval moi, chay tren code cu khong phan biet gi

## Variance

none — mọi eval nhiều lần chạy đều đồng nhất (mọi eval ở vòng này chạy một lần, xác định).

## Iterations

Round 1: REJECT trên M5 — E1, E6, E12 đổi theo kết quả bị bác; trả về triển khai.
Round 2: REJECT theo phán GS 08/12 — E5, E6, E11, E12 đỏ do thước của bên làm chưa xử bản chép đã có album_meta, cộng sáu phát hiện trong hợp đồng.
Round 3: ở 1897543c0 — E13c đỏ: ca GN2-AC-5 của label-ghep.test.mjs, lượt --lam-lai thứ hai ghi lại 4 thẻ (mong 0) vì dấu trùng giả mang luc của từng lượt (hồi quy do bản sửa AC-6 vòng 3). Mọi eval khác xanh. REJECT; hồ sơ chấm b9edc2980.
Round 4: ở 60f8472a9, vòng thêm theo lời Mạnh «Cho chấm vòng 4» (phiên U1) — E13c vẫn đỏ ở GN2-AC-5 (--lam-lai ghi 4 dòng, mong 0; chạy lại riêng trên DB dùng một lần vẫn đỏ). các eval khác đã chạy đều xanh; E13a, E9, dc1 không chạy theo phán GS. Kit thêm ba phát hiện đo lường trong hợp đồng (AC-5, AC-5, AC-6). REJECT; vòng 5 cần lời Mạnh.
