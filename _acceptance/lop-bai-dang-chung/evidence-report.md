---
schema_version: 2
feature_slug: lop-bai-dang-chung
verdict: REJECT
failed_evals: ["E13c"]
reason: "Vòng 3 (vòng cuối của hồ sơ T3) ở 1897543c0: E13c (AC-10) đỏ thật — suite pipeline_b có một ca đỏ, GN2-AC-5 của pipeline/scripts/label-ghep.test.mjs:268 mong [4,1,4,1,0] nhận [4,1,4,1,4]; chạy lại riêng ca này trên DB thử mới vẫn đỏ y hệt. Nguyên nhân: bản sửa AC-6 vòng 3 ở label-ghep.mjs (nhomTrung nhận dau) gắn luc của từng lượt ghép vào dấu trùng giả, nên lượt --lam-lai thứ hai ghi lại 4 thẻ ẩn thay vì 0; ở vòng 2 (03ad8f954) ca này xanh. Mọi eval khác đạt: kit E1, E3, E4, E8, E13b; chạy tay E2, E5, E6, E7, E10, E11, E12, E13d, E13a, E9 và dc1. Sáu phát hiện vòng 2 đã đóng (đo lại xanh). Kit thêm bốn phát hiện đo lường trong hợp đồng (AC-6, AC-9, AC-3, AC-7) ở review-findings.md. Không ghi lại hay nới ngưỡng nào."
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 1897543c08059b30202cc636d863e1f4dc06e533
human_signoff:
---

# Evidence Report: lop-bai-dang-chung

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
| E13a | AC-10 | test | PASS (chạy tay ngoài kit) |
| E9 | AC-7 | ui-check | PASS (chạy tay trên khe app_ui) |

## Evidence

- eval: E1
  run_id: minted-lop-bai-dang-chung-E1-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/lop-bai-dang-chung/probes/lan-dang-don-vi.sh
  verified_at: 2026-12-08T09:17:50Z
  output: |
    E1/E4 xanh · chiều đỏ đúng (ô hoà hai phía đỏ trên bản đột biến)

- eval: E4
  run_id: minted-lop-bai-dang-chung-E4-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/lop-bai-dang-chung/probes/lan-dang-don-vi.sh
  verified_at: 2026-12-08T09:17:50Z
  output: |
    E1/E4 xanh · chiều đỏ đúng (ô hoà hai phía đỏ trên bản đột biến)

- eval: E3
  run_id: minted-lop-bai-dang-chung-E3-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/lop-bai-dang-chung/probes/lan-dang-album.sh
  verified_at: 2026-12-08T09:17:50Z
  output: |
    E3 xanh · chiều đỏ đúng (ô album vắt hai bài chữ đỏ trên bản đột biến)

- eval: E8
  run_id: minted-lop-bai-dang-chung-E8-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/lop-bai-dang-chung/probes/the-app.sh
  verified_at: 2026-12-08T09:17:50Z
  output: |
    E8 xanh · chiều đỏ đúng (lát cũ hiện album → đỏ; mã bài vào data-* → đỏ, ghim post_id)

- eval: E13b
  run_id: minted-lop-bai-dang-chung-E13b-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.pipeline_a
  verified_at: 2026-12-08T09:17:50Z
  output: |
    bộ pipeline nửa a xanh trên nhánh (duration_ms 652475)

- eval: E13c
  run_id: minted-lop-bai-dang-chung-E13c-r3
  exit_code: 1
  baseline: red
  verifier: config:executors.suite.pipeline_b
  verified_at: 2026-12-08T09:17:50Z
  output: |
    tests 1055 · pass 1052 · fail 1 · skipped 2
    test at scripts/label-ghep.test.mjs:263:1
    GN2-AC-5 label-ghep thường và --lam-lai: mỗi nhóm trùng một thẻ hiện, giữ dấu ẩn tay và thẻ có nhãn
    AssertionError: actual [ 4, 1, 4, 1, 4 ], expected [ 4, 1, 4, 1, 0 ] (label-ghep.test.mjs:268)

- eval: E2
  run_id: tay-r3-E2-20261208T101937Z
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/lop-bai-dang-chung/probes/khop-cu.sh
  verified_at: 2026-12-08T10:21:33Z
  status: PASS — chạy tay trên M5 ngoài lượt kit, 116 s, tải trước 3.59 3.45 4.23, tải sau 3.71 3.57 4.18; DB thử chép từ bản chép oneinvest_suite_gt2r3 (dựng từ oneinvest_may_thu), tự xoá sau lượt
  output: |
      364968 bài · 140591 bài chỉ-ảnh · cặp ảnh → chữ so 103895 · lệch 0
      364968 bài · 140591 bài chỉ-ảnh · cặp ảnh → chữ so 103895 · lệch 2830 · post_id đầu 0005f37d6f99a9d9aee2e808c57bbd8c (ganBaiAnh cửa sổ 60 s)
    E2 xanh · chiều đỏ đúng

- eval: E5
  run_id: tay-r3-E5-20261208T102233Z
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/lop-bai-dang-chung/probes/ba-noi-truoc-sau.sh
  verified_at: 2026-12-08T10:24:26Z
  status: PASS — chạy tay trên M5 ngoài lượt kit, 113 s, tải trước 3.51 3.52 4.11, tải sau 3.57 3.57 4.06; DB thử chép từ bản chép oneinvest_suite_gt2r3 (dựng từ oneinvest_may_thu), tự xoá sau lượt
  output: |
      transform @ gt2-ban-tam.0tQSLF: 3479 khoá
      transform @ cham1-gt2: 3478 khoá
    == chiều xanh
      số khoá so: 3285 · lệch: 0 · bỏ vì có album: 194
      transform @ gt2-ban-tam.RPWDTM: 3479 khoá
    == chiều đỏ
      số khoá so: 3286 · lệch: 1 · bỏ vì có album: 194 · lệch đầu: tin:undefined
      lệch (tối đa 5): tin:undefined
    E5 xanh · chiều đỏ đúng

- eval: E6
  run_id: tay-r3-E6-20261208T102526Z
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/lop-bai-dang-chung/probes/ba-noi-truoc-sau.sh
  verified_at: 2026-12-08T10:34:32Z
  status: PASS — chạy tay trên M5 ngoài lượt kit, 546 s, tải trước 2.99 3.41 3.96, tải sau 2.48 3.12 3.61; DB thử chép từ bản chép oneinvest_suite_gt2r3 (dựng từ oneinvest_may_thu), tự xoá sau lượt
  output: |
      lệch (tối đa 5): chu:0011061ace1db626cb5343913c5cc780, chu:00167e504fd4261ef25549c94770ffe7, chu:0025a97b58c4188ddfd3c89ec2d66498, chu:00396562740610837dafffd35e5ba527, chu:003b4b22aba5bc61d9c7927e91c84a9a
      cặp album cấy: 20 · bai_anh 140591 · album 3967 · suy_ra 100703 · khong 35921 · cay_da_gan 20 · anh 0 · anh_rieng 0 · anh_ghep 0 · vi phạm 0
      cặp album cấy: 20 · bai_anh 140591 · album 0 · suy_ra 103895 · khong 36696 · cay_da_gan 0 · anh 0 · anh_rieng 0 · anh_ghep 0 · vi phạm 3987
      vi phạm đầu: post_id 000025c9794e7b4f29dc70a6f4f8e2f6 — bài có khoá album mà cach không phải album
      chiều đỏ nguồn đúng
    == đường ghi: tác tử vlm-anh-s03, model giả, DB thử (BEGIN…ROLLBACK)
    GT2 AC-5 đường ghi: 2 ảnh, cach = rieng,suy-ra
    ✔ GT2 AC-5 đường ghi: cach của từng ảnh xuống silver_labels.probabilities.anh[] (ảnh riêng rieng, ảnh ghép suy-ra) (37349.290333ms)
    ℹ pass 1
    ℹ fail 0
      chiều đỏ đường ghi đúng (ghim post_id t_gt2_chu)
    E6 xanh · chiều đỏ đúng

- eval: E7
  run_id: tay-r3-E7-20261208T103532Z
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/lop-bai-dang-chung/probes/gan-nhan.sh
  verified_at: 2026-12-08T10:40:06Z
  status: PASS — chạy tay trên M5 ngoài lượt kit, 274 s, tải trước 2.97 3.09 3.56, tải sau 8.60 7.12 5.24; DB thử chép từ bản chép oneinvest_suite_gt2r3 (dựng từ oneinvest_may_thu), tự xoá sau lượt
  output: |
      dựng lát: gt2-moi 29 thẻ (10 lần đăng album) · gt2-cu 10 thẻ (từ 55455 lần đăng có bài chữ)
      lần 1: ghi 29
      gt2-moi: 29 thẻ có ghép (9 thẻ album) · lệch lớp hay thiếu luat/cach 0
      lần 2 không --lam-lai: ghi 0
      đối chứng --lam-lai: ghi 29
    == chiều đỏ: ép giu = false
    E7 xanh · chiều đỏ đúng

- eval: E10
  run_id: tay-r3-E10-20261208T105606Z
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/lop-bai-dang-chung/probes/ba-noi.sh
  verified_at: 2026-12-08T11:03:35Z
  status: PASS — chạy tay trên M5 ngoài lượt kit, 449 s, tải trước 1.57 2.23 3.34, tải sau 2.65 2.66 3.13; DB thử chép từ bản chép oneinvest_suite_gt2r3 (dựng từ oneinvest_may_thu), tự xoá sau lượt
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
  run_id: tay-r3-E11-20261208T110435Z
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/lop-bai-dang-chung/probes/so-truoc-sau.sh
  verified_at: 2026-12-08T11:14:45Z
  status: PASS — chạy tay trên M5 ngoài lượt kit, 610 s, tải trước 1.75 2.40 3.00, tải sau 2.88 2.99 3.05; DB thử chép từ bản chép oneinvest_suite_gt2r3 (dựng từ oneinvest_may_thu), tự xoá sau lượt
  output: |
      doc-anh: 140591 bài chỉ-ảnh · lệch 0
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
    E11 xanh · chiều đỏ đúng

- eval: E12
  run_id: tay-r3-E12-20261208T101819Z
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/lop-bai-dang-chung/probes/khong-cot-album.sh
  verified_at: 2026-12-08T10:18:36Z
  status: PASS — chạy tay trên M5 ngoài lượt kit, 17 s, tải trước 1.73 3.14 4.20, tải sau 1.86 3.10 4.17; DB của lượt chép từ oneinvest_may_thu (db-thu --chay), tự xoá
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
  run_id: tay-r3-E13d-20261208T111545Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-08T12:15:55Z
  status: PASS — chạy tay trên M5 ngoài lượt kit, 3610 s, tải trước 1.89 2.68 2.93, tải sau 6.10 6.92 6.73; DB của lượt do suite tự dựng và xoá
  output: |
    ℹ tests 37
    ℹ suites 2
    ℹ pass 37
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0
    ℹ todo 0
    ℹ duration_ms 3595412.193792

- eval: E13a
  run_id: tay-r3-E13a-20261208T123211Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.app_ui
  verified_at: 2026-12-08T12:40:27Z
  status: PASS — chạy tay trên M5 ngoài lượt kit, 496 s, tải trước 2.00 3.73 5.15, tải sau 3.34 4.69 5.25; DB của lượt do suite tự dựng và xoá
  output: |
    ℹ tests 1511
    ℹ suites 154
    ℹ pass 1490
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 21
    ℹ todo 0
    ℹ duration_ms 485231.052541

- eval: E9
  run_id: tay-r3-E9-20261208T124321Z
  exit_code: 0
  baseline: n-a
  verifier: config:design.ui_check
  verified_at: 2026-12-08T12:46:05Z
  status: PASS — bản chạy :3461 trên cụm dùng một lần (seed đi đường thật: bộ nạp GT0 + label-ghep), ego lite 1280 px, đăng nhập tài khoản ops thử
  output: |
    step1 gt2-ui-album (sáng): «Ghép suy ra · 2 ảnh» + «2 ảnh cùng album» — evidence/E9-step1.png
    step2 gt2-ui-cu (sáng, lát cũ): «Ghép suy ra · 2 ảnh», không nhãn album — evidence/E9-step2.png
    step3 gt2-ui-suy-ra (sáng): «Ghép suy ra · 1 ảnh», không nhãn album — evidence/E9-step3.png
    step4 gt2-ui-khong-chu (sáng): «Không có tin chữ trong 2 phút» + «2 ảnh cùng album» — evidence/E9-step4.png
    step5 gt2-ui-album (tối): hai nhãn đọc được — evidence/E9-step5.png
    mã bài trong HTML cả năm khung: 0 · chi tiết evidence/E9-nhan.json

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-lop-bai-dang-chung-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r3
  exit_code: 0
  verified_at: 2026-12-08T09:17:50Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-lop-bai-dang-chung-SUITE-lint-r3
  exit_code: 0
  verified_at: 2026-12-08T09:17:50Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-lop-bai-dang-chung-SUITE-test_lint_rules-r3
  exit_code: 0
  verified_at: 2026-12-08T09:17:50Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-lop-bai-dang-chung-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r3
  exit_code: 0
  verified_at: 2026-12-08T09:17:50Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: tay-r3-dc1-20261208T124441Z
  exit_code: 0
  verified_at: 2026-12-08T12:45:17Z
  status: chạy tay một mình (khe đo thời gian: tải 1′ < 6, không app_ui, không pipeline_that), 36 s

## Bàn đo trên M5

- Chấm trên M5 ở mã 1897543c08059b30202cc636d863e1f4dc06e533 (nhánh đã gộp hồ sơ chấm vòng 2 61a2a105e; nền main 79d487fa4), lượt kit `wf_12802014-559` (vòng 3, --no-carry), mở 09:17Z ngày 08/12.
- Lượt kit chạy E1, E3, E4, E8, E13b, E13c và sáu lệnh suite. Theo lời GS 08/12, mọi phép đo chạm DB chạy lần đầu trên bản chép `oneinvest_suite_gt2r3` dựng từ `oneinvest_may_thu` (db-thu, 71 s), không ghi vào hai DB gốc: E2, E5, E6, E7, E10, E11 chạy với GT2_NGUON trỏ bản chép này (lệnh của evals.yaml ghi oneinvest_may_thu; chỉ đổi biến nguồn), E12 dùng db-thu --chay như lệnh khai. Bản chép đã xoá sau E11.
- Thứ tự chạy tay, mỗi bước qua cổng tải, dòng eval-tay ghi ngay khi xong: E12, E2, E5, E6, E7, E10, E11, E13d; rồi khe app_ui: E13a, E9; rồi suite dc1_thoi_gian_that một mình.
- E9: seed cần collector/dist mà M5 chưa build (cả cây chấm lẫn checkout chính) — em build collector trong cây chấm; next dev Turbopack không đọc node_modules dạng liên kết trỏ ra ngoài cây, nên thay bằng bản nhân APFS của app/node_modules trong cây chấm. Lệnh của E9 giữ nguyên; sau khi chấm, trả liên kết cũ, xoá collector/dist và app/AGENTS.md do next dev sinh.
- Kiểm lại E13c: chạy riêng `node --test --test-name-pattern=GN2-AC-5 scripts/label-ghep.test.mjs` dưới db-thu --chay trên DB thử mới — vẫn đỏ [4,1,4,1,4], không chập chờn.
- Sổ có bảy dòng revisit S3 Treo chờ Mạnh, không dòng nào đổi ngưỡng.

## Known limits

## Ngoài hợp đồng

## Analyst

none — moi eval feature deu red tren baseline (co phan biet)

Baseline khong do
- bash _acceptance/lop-bai-dang-chung/probes/lan-dang-don-vi.sh: bo qua baseline: tep _acceptance/lop-bai-dang-chung/probes/lan-dang-don-vi.sh co o cay dang kiem nhung chua co o merge-base 79d487fa4c51881eec50a7854b2ad5eccfe7da4e — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/lop-bai-dang-chung/probes/lan-dang-album.sh: bo qua baseline: tep _acceptance/lop-bai-dang-chung/probes/lan-dang-album.sh co o cay dang kiem nhung chua co o merge-base 79d487fa4c51881eec50a7854b2ad5eccfe7da4e — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/lop-bai-dang-chung/probes/the-app.sh: bo qua baseline: tep _acceptance/lop-bai-dang-chung/probes/the-app.sh co o cay dang kiem nhung chua co o merge-base 79d487fa4c51881eec50a7854b2ad5eccfe7da4e — eval moi, chay tren code cu khong phan biet gi
- node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a': baseline vuot tran 180 giay/lenh — da dung ca cay tien trinh; BLOCKED ha tang, khong phai ket qua cua code cu

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: không có dữ liệu trong lượt này (xem run-log và lịch sử commit).
Round 2: bị trả về trên M5 (commit 61a2a105e), E1, E6, E12 đổi theo kết quả; vòng 3 sửa do-lan-dang và các thước E1, E5, E6, E7, E11, E12.
Round 3: ở 1897543c0 — E13c đỏ: ca GN2-AC-5 của label-ghep.test.mjs, lượt --lam-lai thứ hai ghi lại 4 thẻ (mong 0) vì dấu trùng giả mang luc của từng lượt (hồi quy do bản sửa AC-6 vòng 3). Mọi eval khác và sáu phát hiện vòng 2 đã xanh. REJECT; đây là vòng cuối của hồ sơ T3.
