---
schema_version: 2
feature_slug: lop-bai-dang-chung
verdict: REJECT
failed_evals: ["E10", "E11"]
reason: "Vòng 6 ở 414327439 (Mạnh gõ «Cho vòng 6» ở phiên U1 lúc 09:36Z). Lượt kit wf_4f5d1c4c-e32 trả PASS cho E1, E3, E4, E8, E13b, E13c và sáu lệnh suite. Chạy tay: E10 (AC-8) và E11 (AC-9) đỏ cùng một chỗ — do-lan-dang thoát 1 ở nơi transform: 11995 tin S03, thừa 0, thiếu 24, post_id đầu cb90c345bf7cfcb7ffe8f1a66d4ebe9a; đọc ảnh và gắn nhãn lệch 0. Theo chẩn đoán chỉ đọc, gốc nằm ở lệnh đo do-lan-dang (soLechTransform, pipeline/do-lan-dang.mjs:47): nó lấy ảnh mong đợi bằng kq.lan.get(id) cho MỌI post_id của tin, không lọc chu_ref, nên tin GT9 đúc từ bài chỉ có ảnh mà bài ấy đứng đầu một lần đăng không có bài chữ bị đòi cả album; transform-media chỉ ghép ảnh vào bài chữ nên báo thiếu. Cách làm này trái chú thích của chính hàm («E = ảnh của các lần có chu_ref thuộc post_ids»). Mới soi 1/24 ảnh thiếu (bài đầu cb90c345…: album 8 bài đều chỉ có ảnh, đăng 01:53Z 09/12 — sau lượt chép DB vòng 5; bốn tin S03 mỗi tin một bài ảnh của album này); 23 ảnh còn lại chưa đối chiếu vì DB thử của E10 tự xoá sau lượt. Phán GS 09/12: ghi verdict theo kết quả, không đổi thước, không bỏ ca. E6 (lỗi vòng 5) xanh: 0 khoá lệch trên 367369, và ca thuần trần 4 chạy đích danh xanh ở HEAD, đỏ trên mã vòng 5. E13a xanh (#737 đã vào). E9 chưa chạy. Không ghi lại hay nới ngưỡng nào."
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 4143274397ecaa61e1bd3d82d0ba759722094976
human_signoff:
---

# Evidence Report: lop-bai-dang-chung

Vòng 6. Nội dung thay trọn bản vòng cũ; lịch sử các vòng nằm ở mục Iterations. Lượt kit chạy các eval máy E1, E3, E4, E8, E13b, E13c cùng sáu lệnh suite; các eval còn lại chạy tay trên M5 ngoài lượt kit, mỗi lượt một dòng `eval-tay` trong run-log.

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
| E6 | AC-5 | script | PASS (chạy tay ngoài kit) |
| E7 | AC-6 | test | PASS (chạy tay ngoài kit) |
| E10 | AC-8 | script | FAIL (chạy tay ngoài kit) |
| E11 | AC-9 | script | FAIL (chạy tay ngoài kit) |
| E12 | AC-10 | test | PASS (chạy tay ngoài kit) |
| E13a | AC-10 | test | PASS (chạy tay ngoài kit; app_ui) |
| E13d | AC-10 | test | PASS (chạy tay ngoài kit) |
| E9 | AC-7 | ui-check | chưa chạy (verdict đã chốt bởi E10, E11; phán GS 09/12) |

## Evidence

- eval: E1
  run_id: minted-lop-bai-dang-chung-E1-r6
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/lop-bai-dang-chung/probes/lan-dang-don-vi.sh
  verified_at: 2026-12-09T10:51:30Z
  output: |
    E1/E4 xanh · chiều đỏ đúng (ô hoà hai phía đỏ; E4 nối chữ ↔ ảnh ghi album đỏ, ghim a1)

- eval: E3
  run_id: minted-lop-bai-dang-chung-E3-r6
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/lop-bai-dang-chung/probes/lan-dang-album.sh
  verified_at: 2026-12-09T10:51:30Z
  output: |
    E3 xanh · chiều đỏ đúng (ô album vắt hai bài chữ đỏ trên bản đột biến)

- eval: E4
  run_id: minted-lop-bai-dang-chung-E4-r6
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/lop-bai-dang-chung/probes/lan-dang-don-vi.sh
  verified_at: 2026-12-09T10:51:30Z
  output: |
    E1/E4 xanh · chiều đỏ đúng (ô hoà hai phía đỏ; E4 nối chữ ↔ ảnh ghi album đỏ, ghim a1)

- eval: E8
  run_id: minted-lop-bai-dang-chung-E8-r6
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/lop-bai-dang-chung/probes/the-app.sh
  verified_at: 2026-12-09T10:51:30Z
  output: |
    E8 xanh · chiều đỏ đúng (lát cũ hiện album → đỏ; mã bài vào data-* → đỏ, ghim post_id)

- eval: E13b
  run_id: minted-lop-bai-dang-chung-E13b-r6
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_a
  verified_at: 2026-12-09T10:51:30Z
  output: |
    ℹ duration_ms 690152.818917

- eval: E13c
  run_id: minted-lop-bai-dang-chung-E13c-r6
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_b
  verified_at: 2026-12-09T10:51:30Z
  output: |
    ℹ duration_ms 134961.829792

- eval: E2
  run_id: tay-r6-E2-20261209T110323Z
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/lop-bai-dang-chung/probes/khop-cu.sh
  verified_at: 2026-12-09T11:04:27Z
  status: PASS — chạy tay trên M5 ngoài lượt kit, 64 s, tải trước 3.51 5.40 6.16, tải sau 4.60 5.36 6.09; DB thử chép từ bản chép oneinvest_suite_gt2r6 (dựng từ oneinvest_may_thu), tự xoá sau lượt
  output: |
      376043 bài · 145042 bài chỉ-ảnh · cặp ảnh → chữ so 107469 · lệch 0
      376043 bài · 145042 bài chỉ-ảnh · cặp ảnh → chữ so 107469 · lệch 2888 · post_id đầu 0005f37d6f99a9d9aee2e808c57bbd8c (ganBaiAnh cửa sổ 60 s)
    E2 xanh · chiều đỏ đúng

- eval: E5
  run_id: tay-r6-E5-20261209T110528Z
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/lop-bai-dang-chung/probes/ba-noi-truoc-sau.sh
  verified_at: 2026-12-09T11:06:39Z
  status: PASS — chạy tay trên M5 ngoài lượt kit, 71 s, tải trước 4.96 5.40 6.06, tải sau 5.92 5.62 6.09; DB thử chép từ bản chép oneinvest_suite_gt2r6 (dựng từ oneinvest_may_thu), tự xoá sau lượt
  output: |
      transform @ gt2-ban-tam.JnlZkK: 3619 khoá
      transform @ cham1-gt2: 3618 khoá
    == chiều xanh
      số khoá so: 3294 · lệch: 0 · bỏ vì có album: 325
      transform @ gt2-ban-tam.sZQltM: 3619 khoá
    == chiều đỏ
      số khoá so: 3295 · lệch: 1 · bỏ vì có album: 325 · lệch đầu: tin:undefined
      lệch (tối đa 5): tin:undefined
    E5 xanh · chiều đỏ đúng

- eval: E6
  run_id: tay-r6-E6-20261209T110739Z
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/lop-bai-dang-chung/probes/ba-noi-truoc-sau.sh
  verified_at: 2026-12-09T11:14:55Z
  status: PASS — 0 khoá lệch trên 367369; chiều đỏ, nguồn ghép và đường ghi đúng — chạy tay trên M5 ngoài lượt kit, 436 s, tải trước 4.72 5.34 5.95, tải sau 3.71 4.49 5.29; DB thử chép từ bản chép oneinvest_suite_gt2r6 (dựng từ oneinvest_may_thu), tự xoá sau lượt
  output: |
      cặp album cấy: 20 · bai_anh 145042 · album 6904 · suy_ra 101960 · khong 36178 · cay_da_gan 20 · anh 71 · anh_rieng 2 · anh_ghep 69 · vi phạm 0
      cặp album cấy: 20 · bai_anh 145042 · album 0 · suy_ra 107469 · khong 37573 · cay_da_gan 0 · anh 71 · anh_rieng 2 · anh_ghep 69 · vi phạm 6924
      vi phạm đầu: post_id 000025c9794e7b4f29dc70a6f4f8e2f6 — bài có khoá album mà cach không phải album
      chiều đỏ nguồn đúng
    == đường ghi: tác tử vlm-anh-s03, model giả, DB thử (BEGIN…ROLLBACK)
    GT2 AC-5 đường ghi: 2 ảnh, cach = rieng,suy-ra
    ✔ GT2 AC-5 đường ghi: cach của từng ảnh xuống silver_labels.probabilities.anh[] (ảnh riêng rieng, ảnh ghép suy-ra) (26323.43575ms)
    ℹ pass 1
    ℹ fail 0
      chiều đỏ đường ghi đúng (ghim post_id t_gt2_chu)
      chiều đỏ cach sai nguồn đúng (ghim post_id t_gt2_chu)
    E6 xanh · chiều đỏ đúng

- eval: E7
  run_id: tay-r6-E7-20261209T111555Z
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/lop-bai-dang-chung/probes/gan-nhan.sh
  verified_at: 2026-12-09T11:19:13Z
  status: PASS — chạy tay trên M5 ngoài lượt kit, 198 s, tải trước 3.44 4.30 5.16, tải sau 5.15 4.57 5.08; DB thử chép từ bản chép oneinvest_suite_gt2r6 (dựng từ oneinvest_may_thu), tự xoá sau lượt
  output: |
      dựng lát: gt2-moi 29 thẻ (10 lần đăng album) · gt2-cu 10 thẻ (3 lần đăng album) (từ 57502 lần đăng có bài chữ)
      lần 1: ghi 29
      gt2-moi: 29 thẻ có ghép (9 thẻ album) · lệch lớp hay thiếu luat/cach 0
      lần 2 không --lam-lai: ghi 0
      đối chứng --lam-lai: ghi 29
    == chiều đỏ: ép giu = false
      chiều đỏ ghim item_id 14023
    == chiều đỏ: cach sai lớp (suy-ra ghi thành album)
      gt2-moi: 29 thẻ có ghép (29 thẻ album) · lệch lớp hay thiếu luat/cach 20 · item_id đầu 14003
      chiều đỏ cach ghim item_id
    E7 xanh · chiều đỏ đúng

- eval: E10
  run_id: tay-r6-E10-20261209T112013Z
  exit_code: 1
  baseline: n-a
  verifier: _acceptance/lop-bai-dang-chung/probes/ba-noi.sh
  verified_at: 2026-12-09T11:23:23Z
  status: FAIL — đỏ ở nơi transform (thiếu 24); gốc nằm ở lệnh đo do-lan-dang (soLechTransform, pipeline/do-lan-dang.mjs:47): nó lấy ảnh mong đợi bằng kq.lan.get(id) cho MỌI post_id của tin, không lọc chu_ref, nên tin GT9 đúc từ bài chỉ có ảnh mà bài ấy đứng đầu một lần đăng không có bài chữ bị đòi cả album; transform-media chỉ ghép ảnh vào bài chữ nên báo thiếu. Cách làm này trái chú thích của chính hàm («E = ảnh của các lần có chu_ref thuộc post_ids»). Mới soi 1/24 ảnh thiếu (bài đầu cb90c345…: album 8 bài đều chỉ có ảnh, đăng 01:53Z 09/12 — sau lượt chép DB vòng 5; bốn tin S03 mỗi tin một bài ảnh của album này); 23 ảnh còn lại chưa đối chiếu vì DB thử của E10 tự xoá sau lượt. Phần mới của E10 xanh: lát cũ 461 thẻ, khác lớp 10 > 0 — chạy tay trên M5 ngoài lượt kit, 190 s, tải trước 3.90 4.30 4.94, tải sau 3.69 3.91 4.64; DB thử chép từ bản chép oneinvest_suite_gt2r6 (dựng từ oneinvest_may_thu), tự xoá sau lượt
  output: |
    transform-media S03: 34681 ảnh · thêm 9 · đổi 2 · xoá 8 · đã tải 24542
      tổng 145042 · ghép theo album 6864 · ghép suy ra 101980 · không lần đăng 36198 · có từ 2 bài chữ trong cửa sổ 24960 · album thắng luật thời gian 10
      transform: 11995 tin S03 · thừa 0 · thiếu 24 · đầu tiên post_id cb90c345bf7cfcb7ffe8f1a66d4ebe9a
      doc-anh: 145042 bài chỉ-ảnh · lệch 0
      gan-nhan: 29 thẻ lát lan-dang@1 · lệch 0 · lát cũ không luat: 461 thẻ, 10 khác lớp hôm nay (không tính lệch)
    «Ghép sai» trước / sau:
      trước: 17 thẻ có ảnh ghép đã gắn nhãn · Ghép sai 0 · chưa đủ mẫu (n < 30)
      sau: 0 thẻ có ảnh ghép đã gắn nhãn · Ghép sai 0 · chưa đủ mẫu (n < 30)
    do-lan-dang: lệch ở transform — đầu tiên post_id cb90c345bf7cfcb7ffe8f1a66d4ebe9a
    ĐỎ: do-lan-dang thoát 1 trên đầu ra của nhánh

- eval: E11
  run_id: tay-r6-E11-20261209T112423Z
  exit_code: 1
  baseline: n-a
  verifier: _acceptance/lop-bai-dang-chung/probes/so-truoc-sau.sh
  verified_at: 2026-12-09T11:27:29Z
  status: FAIL — đỏ cùng gốc với E10: do-lan-dang thoát 1 ở nơi transform trước khi tới phần so «Ghép sai» — chạy tay trên M5 ngoài lượt kit, 186 s, tải trước 2.97 3.67 4.50, tải sau 3.59 3.74 4.36; DB thử chép từ bản chép oneinvest_suite_gt2r6 (dựng từ oneinvest_may_thu), tự xoá sau lượt
  output: |
      cay một nhãn Ghép sai · item_id 13993
      transform: 11995 tin S03 · thừa 0 · thiếu 24 · đầu tiên post_id cb90c345bf7cfcb7ffe8f1a66d4ebe9a
      doc-anh: 145042 bài chỉ-ảnh · lệch 0
      gan-nhan: 29 thẻ lát lan-dang@1 · lệch 0 · lát cũ không luat: 461 thẻ, 10 khác lớp hôm nay (không tính lệch)
    «Ghép sai» trước / sau:
      trước: 17 thẻ có ảnh ghép đã gắn nhãn · Ghép sai 0 · chưa đủ mẫu (n < 30)
      sau: 1 thẻ có ảnh ghép đã gắn nhãn · Ghép sai 1 · chưa đủ mẫu (n < 30)
    ĐỎ: do-lan-dang thoát 1
    do-lan-dang: lệch ở transform — đầu tiên post_id cb90c345bf7cfcb7ffe8f1a66d4ebe9a

- eval: E12
  run_id: tay-r6-E12-20261209T110050Z
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/lop-bai-dang-chung/probes/khong-cot-album.sh
  verified_at: 2026-12-09T11:02:23Z
  status: PASS — chạy tay trên M5 ngoài lượt kit, 93 s, tải trước 3.37 6.29 6.56, tải sau 5.05 6.00 6.41; DB của lượt chép từ oneinvest_may_thu (db-thu --chay), tự xoá
  output: |
    == chiều xanh: docAlbum trên DB của lượt
      ca nguyen-trang: xanh · số bài có khoá 6868
      ca chua-co-cot: xanh · số bài có khoá 0
      ca co-cot-null: xanh · số bài có khoá 0
      ca co-gia-tri: cấy bài thu hai lần (dòng 2, khoá album chỉ ở dòng cũ)
      ca co-gia-tri: xanh · số bài có khoá 2
      ca nguyen-trang: xanh · số bài có khoá 6868
      ca chua-co-cot: ĐỎ · lỗi column "album_meta" does not exist
      ca co-cot-null: xanh · số bài có khoá 0
      ca co-gia-tri: cấy bài thu hai lần (dòng 2, khoá album chỉ ở dòng cũ)
      ca co-gia-tri: xanh · số bài có khoá 2
    E12 xanh · chiều đỏ đúng

- eval: E13a
  run_id: tay-r6-E13a-20261209T112829Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.app_ui
  verified_at: 2026-12-09T11:36:50Z
  status: PASS — chạy tay trên M5 ngoài lượt kit, 501 s, tải trước 2.84 3.49 4.23, tải sau 4.00 5.17 4.99; DB của lượt do suite tự dựng và xoá
  output: |
    ℹ tests 1521
    ℹ suites 154
    ℹ pass 1507
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 14
    ℹ todo 0
    ℹ duration_ms 488067.381875

- eval: E13d
  run_id: tay-r6-E13d-20261209T113829Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-09T12:29:37Z
  status: PASS — chạy tay trên M5 ngoài lượt kit, 3068 s, tải trước 2.72 4.36 4.69, tải sau 3.25 3.00 2.77; DB của lượt do suite tự dựng và xoá
  output: |
    ℹ tests 37
    ℹ suites 2
    ℹ pass 37
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0
    ℹ todo 0
    ℹ duration_ms 3058756.765959

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-lop-bai-dang-chung-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r6
  exit_code: 0
  verified_at: 2026-12-09T10:51:30Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-lop-bai-dang-chung-SUITE-lint-r6
  exit_code: 0
  verified_at: 2026-12-09T10:51:30Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-lop-bai-dang-chung-SUITE-test_lint_rules-r6
  exit_code: 0
  verified_at: 2026-12-09T10:51:30Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-lop-bai-dang-chung-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r6
  exit_code: 0
  verified_at: 2026-12-09T10:51:30Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: tay-r6-dc1-20261209T113650Z
  exit_code: 0
  verified_at: 2026-12-09T11:37:29Z
  status: lượt đo dc1_thoi_gian_that chạy tay trên M5, 39 s, tải trước 4.00 5.17 4.99, tải sau 3.14 4.80 4.86; DB của lượt db-thu --chay

Lệnh đỏ không nằm ngoài eval: phép đo do-lan-dang gắn với E10 và E11 (đã ghi ở hai khối trên). Không có lệnh đỏ nào không gắn eval.

## Bàn đo trên M5

- Vòng 6: Mạnh gõ «Cho vòng 6» ở phiên U1 lúc 09:36Z; GS giao chấm trên M5 ngày 09/12.
- Chấm ở mã 4143274397ecaa61e1bd3d82d0ba759722094976 (nhánh feat/lop-bai-dang-chung, đã có main 812ff8b9f — gốc chung dùng làm diffBase), lượt kit `wf_4f5d1c4c-e32` (vòng 6, --no-carry, args cắt còn E1, E3, E4, E8, E13b, E13c và sáu suite — `s4-args-r6.json`). Soát M5 của U1 chạy ở 267bf791 trước khi lấy main, nên suite chạy lại trọn.
- Mọi phép đo chạm DB chạy trên bản chép `oneinvest_suite_gt2r6` dựng từ `oneinvest_may_thu` (db-thu, 82 s), không ghi vào hai DB gốc: E2, E5, E6, E7, E10, E11 chạy với GT2_NGUON trỏ bản chép này (lệnh của evals.yaml ghi oneinvest_may_thu; chỉ đổi biến nguồn), E12 dùng db-thu --chay như lệnh khai.
- Thứ tự chạy tay, mỗi bước qua cổng tải (tải 1′ < 9), dòng eval-tay ghi ngay khi xong: E12, E2, E5, E6, E7, E10, E11, E13a (giữ cờ app_ui chung), dc1, E13d (pipeline_that chạy một mình).
- E6 thuần (theo GS): `cd pipeline && node --test tests/vlm-anh.test.mjs` chạy đích danh vì ca trần 4 không nằm trong npm test — ở HEAD 19/19 xanh; cùng lệnh trên bản chép với pipeline/lib/vlm-anh.mjs của bc50c5dee thì đỏ đúng ca «ảnh ghép xếp theo thứ tự bài đầu vào … trần 4 cắt đúng tập cũ» (18 xanh, 1 đỏ). Log ở `evidence/E6-thuan-r6.txt`.
- Chẩn đoán E10/E11 sau làn tay (không phải lượt eval, không thay kết quả): chỉ đọc trên `oneinvest_suite_gt2r6`, dựng lại lớp lần đăng và soi khoá lệch đầu; ghi ở `evidence/E10-chan-doan-r6.txt`. Mới soi 1/24 ảnh thiếu.
- E9 (ui-check) chưa chạy: verdict đã chốt bởi E10, E11 (phán GS 09/12). Lần chạy gần nhất ở vòng 3 (1897543c0, run-log dòng tay-r3-E9-20261208T124321Z); các tệp E9 đo chưa đổi từ đó.

## Known limits

## Ngoài hợp đồng

## Analyst

none — mọi eval feature đều red trên baseline (có phân biệt) hoặc là eval mới không đo được baseline (xem dưới).

Baseline không đo:
- bash _acceptance/lop-bai-dang-chung/probes/lan-dang-don-vi.sh: bỏ qua baseline: tệp _acceptance/lop-bai-dang-chung/probes/lan-dang-don-vi.sh có ở cây đang kiểm nhưng chưa có ở merge-base 812ff8b9fb97bba73800a2ceaf1422c7b07b93cb — eval mới, chạy trên code cũ không phân biệt gì
- bash _acceptance/lop-bai-dang-chung/probes/lan-dang-album.sh: bỏ qua baseline: tệp _acceptance/lop-bai-dang-chung/probes/lan-dang-album.sh có ở cây đang kiểm nhưng chưa có ở merge-base 812ff8b9fb97bba73800a2ceaf1422c7b07b93cb — eval mới, chạy trên code cũ không phân biệt gì
- bash _acceptance/lop-bai-dang-chung/probes/the-app.sh: bỏ qua baseline: tệp _acceptance/lop-bai-dang-chung/probes/the-app.sh có ở cây đang kiểm nhưng chưa có ở merge-base 812ff8b9fb97bba73800a2ceaf1422c7b07b93cb — eval mới, chạy trên code cũ không phân biệt gì

## Variance

none — mọi eval nhiều lần chạy đều đồng nhất (mọi eval ở vòng này chạy một lần, tất định).

## Iterations

Round 1: REJECT trên M5 — E1, E6, E12 đổi theo kết quả bị bác; trả về triển khai.
Round 2: REJECT theo phán GS 08/12 — E5, E6, E11, E12 đỏ do thước của bên làm chưa xử bản chép đã có album_meta, cộng sáu phát hiện trong hợp đồng.
Round 3: ở 1897543c0 — E13c đỏ: ca GN2-AC-5 của label-ghep.test.mjs, lượt --lam-lai thứ hai ghi lại 4 thẻ (mong 0) vì dấu trùng giả mang luc của từng lượt (hồi quy do bản sửa AC-6 vòng 3). Mọi eval khác xanh. REJECT; hồ sơ chấm b9edc2980.
Round 4: ở 60f8472a9, vòng thêm theo lời Mạnh «Cho chấm vòng 4» (phiên U1) — E13c vẫn đỏ ở GN2-AC-5 (--lam-lai ghi 4 dòng, mong 0; chạy lại riêng trên DB dùng một lần vẫn đỏ). các eval khác đã chạy đều xanh; E13a, E9, dc1 không chạy theo phán GS. Kit thêm ba phát hiện đo lường trong hợp đồng (AC-5, AC-5, AC-6). REJECT; vòng 5 cần lời Mạnh.
Round 5: ở bc50c5dee, theo lời Mạnh «Cho vòng 5» (phiên U1) — E13c xanh (bản sửa da6f7a78e). E6 (AC-5, thước vừa siết) đỏ: 6/53 bài tập đọc lệch sha256; chẩn đoán: gán ảnh không đổi, thứ tự ảnh ghép đổi nên trần 4 ảnh cắt khác tập ở 3 bài. E13a đỏ ca E4b có sẵn trên main. Mọi eval khác xanh; E9 không chạy. Kit thêm một phát hiện đo lường trong hợp đồng (AC-8). REJECT.
Round 6: ở 414327439, theo lời Mạnh «Cho vòng 6» (phiên U1) — E6 xanh (bản sửa 00b103e51: 0 khoá lệch, ca thuần trần 4 xanh). E10 (AC-8) và E11 (AC-9) đỏ: do-lan-dang thiếu 24 ảnh ở nơi transform; gốc ở thước — tin GT9 đúc từ bài chỉ có ảnh bị đòi cả album của lần đăng không có bài chữ. E13a xanh. Mọi eval khác xanh; E9 chưa chạy. REJECT.
