---
schema_version: 2
feature_slug: bi-danh-toa-con-thieu
verdict: PENDING-JUDGMENT
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: d5fc83b327349e80b6de411138d08d2b1e01065d
human_signoff:
---

# Evidence Report: bi-danh-toa-con-thieu

Vòng 3 (M5.PB23). Kết quả:

- Mọi eval máy đều xanh trên `d5fc83b32`: E1–E3, E5–E10.
- Cả bảy lệnh suite (hồi quy) đều thoát 0, kể cả suite `app_ui` từng làm vòng 2 REJECT.
- Chỉ còn E4, mục judgment. Theo lời GS, E4 không chấm trên M5 mà để Mạnh chấm ở Cổng Bằng chứng.

Vì vậy verdict là PENDING-JUDGMENT.

Mốc chấm:

- Sha đo là `d5fc83b327349e80b6de411138d08d2b1e01065d`.
- Bằng chứng commit trên đầu nhánh `f929e6ecd`. Từ `d5fc83b` tới `f929e6ecd` chỉ đổi `_acceptance/bi-danh-toa-con-thieu/evidence/mau-moi-gan.md`.
- Mốc so là main `73d009f85`.

Nguồn dữ liệu:

- E5, E6 và E8 chép từ `oneinvest_may_thu`, bản chép DB máy thu lúc 2026-12-04 12:35Z (sha256 `91143f51…`, ghi trong `pg_database`), sang DB `oneinvest_suite_*` của lượt.
- Không ghi vào `oneinvest` hay `oneinvest_may_thu`.

Bộ chạy là `cham-tuan-tu`. Nó chạy tuần tự, đo tải 1 phút và đĩa máy ảo ngay trước mỗi lệnh.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | judgment | UNCERTAIN (không chấm trên M5; Mạnh chấm ở Cổng 2) |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | script | PASS |
| E7 | AC-7 | script | PASS |
| E8 | AC-8 | script | PASS |
| E9 | AC-5 | test | PASS |
| E10 | AC-2 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-bi-danh-toa-con-thieu-E1-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.bdt_ham
  verified_at: 2026-12-04T15:29:10Z
  output: |
    lệnh: node --test pipeline/scripts/bi-danh-toa/bi-danh-toa.test.mjs (tải 1′ 11.7)
    ✔ BDT-1: Smart City nằm trong phạm vi luật gắn, gắn đúng toà của chính nó
    ✔ BDT-2: dự án con của hệ thành vùng con của dự án cha
    ✔ BDT-2: đường thật HE_DU_AN_CON → docDauVao → tinhGan: hằng, parent_id, cả hai; bỏ hệ thì đỏ
    ✔ BDT-3: tên giống đơn vị diện tích, thể tích không tính là tên toà
    ✔ BDT-5: dự án con ở trong cây nhưng không là đích mức vùng
    ✔ BDT-8: đọc hồ sơ áp — mục rỗng, số sửa, lệnh còn trỏ máy thu đều đỏ đúng câu
    ✔ BDT-8b: hồ sơ là nguồn duy nhất của chuỗi DB máy thu (DT-AC-7) — thiếu dòng khai thì ném, không rơi về mặc định
    ℹ pass 7 · fail 0 · duration_ms 99.511541

- eval: E2
  run_id: minted-bi-danh-toa-con-thieu-E2-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.bdt_ham
  verified_at: 2026-12-04T15:29:10Z
  output: |
    lệnh: node --test pipeline/scripts/bi-danh-toa/bi-danh-toa.test.mjs (cùng lượt với E1)
    ✔ BDT-2 (hai ca) · ✔ BDT-5 · ℹ pass 7 · fail 0

- eval: E3
  run_id: minted-bi-danh-toa-con-thieu-E3-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.bdt_ham
  verified_at: 2026-12-04T15:29:10Z
  output: |
    lệnh: node --test pipeline/scripts/bi-danh-toa/bi-danh-toa.test.mjs (cùng lượt với E1)
    ✔ BDT-3: tên giống đơn vị diện tích, thể tích không tính là tên toà · ℹ pass 7 · fail 0

- eval: E5
  run_id: minted-bi-danh-toa-con-thieu-E5-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.bdt_that
  verified_at: 2026-12-04T15:29:53Z
  output: |
    lệnh: DA75_NGUON=oneinvest_may_thu bash pipeline/scripts/bi-danh-toa/do-that-kiem.sh (43 s, tải 1′ 11.7)
    doi toa: 0
    roi toa: 2 (offer_00ed62a1f4450382: chu-nhieu-toa; offer_cfda582697fc078e: chu-nhieu-toa)
    roi vung: 0
    moi gan toa: 337
    so-do: {"vinhomes-ocean-park-1.toa":1842,"vinhomes-grand-park.toa":2137,"vinhomes-smart-city.toa":122,"vinhomes-smart-city.tin":363,"h2.gan":91,"doi_toa":0,"roi_toa":2,"roi_vung":0,"moi_toa":337}
    chiều đỏ --lech-toa: đỏ đúng · KHONG DAT: doi toa: 1
    chiều đỏ --roi-vung: đỏ đúng · KHONG DAT: roi vung: 1
    do-that-kiem: ĐẠT

- eval: E6
  run_id: minted-bi-danh-toa-con-thieu-E6-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.bdt_that
  verified_at: 2026-12-04T15:29:53Z
  output: |
    lệnh: DA75_NGUON=oneinvest_may_thu bash pipeline/scripts/bi-danh-toa/do-that-kiem.sh (cùng lượt với E5)
    ô H2 (OP1): 91/102 tin gắn toà H2 (cần ≥ 70)
    ô H2 (OP1) không gắn, theo lý do: {"chu-nhieu-toa":11}
    Smart City: 122/363 tin gắn toà = 33.6% (cần ≥ 27%)
    chiều đỏ --bo-he: đỏ đúng · KHONG DAT: Smart City gắn toà 23.4% < 27% · ô «H2» không đạt: 0 < 70
    do-that-kiem: ĐẠT

- eval: E7
  run_id: minted-bi-danh-toa-con-thieu-E7-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.bdt_ghi
  verified_at: 2026-12-04T15:32:33Z
  output: |
    lệnh: bash db/db-thu.sh oneinvest_suite_bdt --chay node --test --test-concurrency=1 pipeline/tests/bi-danh-toa.itest.mjs (160 s, tải 1′ 13.2)
    ✔ BDT-7: lần một ghi phát biểu toà vào DB cho từng hệ: Smart City, OP1 ← Masteri Waterfront, Smart City ← Lumière Evergreen
    ✔ BDT-7: chiều đỏ — bước ghi bỏ dòng Smart City thì thước đỏ «thiếu dòng Smart City»
    ✔ BDT-7: chạy lại lần hai không đổi dòng nào
    ✔ BDT-7: gỡ dự án con khỏi hệ thì lượt kế rút đúng các dòng trỏ toà của dự án con, dòng khác giữ
    ℹ pass 8 · fail 0 · duration_ms 148925.316167

- eval: E8
  run_id: minted-bi-danh-toa-con-thieu-E8-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.bdt_ap
  verified_at: 2026-12-04T15:34:39Z
  output: |
    lệnh: bash _acceptance/bi-danh-toa-con-thieu/ap-may-thu/dien-tap.sh (126 s, tải 1′ 12.7; bản chép oneinvest_suite_bdtap từ oneinvest_may_thu)
    số chạy thử trong hồ sơ khớp số vừa đo
    chiều đỏ sửa một số: đỏ đúng «so chay thu lech: h2.gan»
    ── lenh ap · lệnh 0 · cây sau (thoát 0)
    ghep-toa: 5814/9690 tin gắn · 58 xung đột · chèn 5121 · rút 2
    chiều đỏ tệp sao lưu không có: đỏ đúng «khong phai tap da khac»
    ── cach lui · lệnh 0 · cây lui (thoát 0) — mã đã hoàn lại
    ── cach lui · lệnh 1 · cây lui (thoát 0) — lui: chèn 2 · rút 5121
    lech tap sau lui: 0
    chiều đỏ dòng lạ: đỏ đúng «lech tap sau lui: 1»
    dien-tap: ĐẠT

- eval: E9
  run_id: minted-bi-danh-toa-con-thieu-E9-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-04T17:13:57Z
  output: |
    lệnh: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that' (4216 s, trần 90′, tải 1′ lúc mở 18.0 — mở theo ngưỡng 20 của GS 15:15Z, trước khi GS hạ ngưỡng)
    suite-neu-doi: chạy pipeline_that — đổi pipeline/lib/ghep-tin-danh-muc-doc.mjs (+2 tệp trong vùng)
    chay-that: vai may-phat-trien — bỏ qua 1 ca chỉ máy thu (ON22-AC-10)
    ℹ tests 37 · pass 37 · fail 0 · skipped 0 · duration_ms 4200968.217334

- eval: E10
  run_id: minted-bi-danh-toa-con-thieu-E10-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.bdt_ghi
  verified_at: 2026-12-04T15:32:33Z
  output: |
    lệnh: bash db/db-thu.sh oneinvest_suite_bdt --chay node --test --test-concurrency=1 pipeline/tests/bi-danh-toa.itest.mjs (cùng lượt với E7)
    ✔ BDT-2 trên DB: dự án con có parent_id trỏ cha — kèm hằng hay không hằng — cho cùng danh bạ, không vào hai lần
    ✔ BDT-2 trên DB: con khai trong hằng VÀ nằm dưới một phân khu của cha vẫn vào danh bạ đúng một lần; bỏ DISTINCT thì đỏ
    ✔ BDT-2 trên DB: hệ của cha không chạm danh bạ của chính dự án con — kết quả từng bài của tin dự án con không đổi
    ✔ BDT-5 trên DB: một bài chỉ nêu dự án con không làm hỏng lượt gắn; bỏ chặn thì cả lượt lùi
    ℹ pass 8 · fail 0

### Judgment

- eval: E4
  judged_by: không chấm trên M5 (lời GS 04/12: Mạnh chấm ở Cổng Bằng chứng)
  verdict: UNCERTAIN
  rationale: Người chấm M5.PB23 dựng mẫu vòng 3 nhưng không chấm. Mẫu dựng bằng `node pipeline/scripts/bi-danh-toa/do-that.mjs --chi-doc --mau 30`, hạt giống `da75-mau-1`, trên bản chép `oneinvest_may_thu` 04/12 12:35Z, lúc 2026-12-04T15:59Z, thoát 0. Tệp ra `.acceptance-runs/bi-danh-toa-con-thieu/mau-moi-gan.md` trên M5 (gitignored) có sha256 `c07eb74d3db17eba0cb4cc2adce433936204a0b50c528a8f919d187038fcbe57`, khớp băm bản r3 P1 dựng trên máy thu (ghi ở `evidence/mau-moi-gan.md` của `f929e6ecd`). Như vậy mẫu của vòng 3 là một, đo hai nơi. So với mẫu 30/11 Mạnh chấm 30/30 đúng: 25 tin trùng, cùng toà gắn, 0 tin đổi toà; năm tin mới chưa ai chấm.
  votes: không triệu hội đồng — E4 do người chấm theo hợp đồng.
  required_evidence:
    - Mạnh chấm năm tin mới của mẫu vòng 3 trên thẻ local có đoạn chữ bài: `offer_66104a346d75195d` (A1), `offer_83cedc130f8a42e9` (A2), `offer_fb6bde6dabedc939` (SA2), `offer_1cafd18481cbc76a` (M2), `offer_b9eead2fed2d612e` (H2). 25 tin còn lại giữ kết quả 30/11 vì toà gắn không đổi; ngưỡng ≥ 27/30 vẫn đạt nếu sai không quá 3 trong 5 tin mới.
    - Chữ ký của Mạnh ở Cổng Bằng chứng nâng verdict từ PENDING-JUDGMENT lên PASS.
  human_override:  # chi nguoi ghi

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-bi-danh-toa-con-thieu-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r3
  exit_code: 0
  verified_at: 2026-12-04T15:39:53Z
  ghi chú: 314 s, tải 1′ 12.2; ℹ tests 432 · pass 431 · fail 0 · skipped 1

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-bi-danh-toa-con-thieu-SUITE-lint-r3
  exit_code: 0
  verified_at: 2026-12-04T15:40:11Z
  ghi chú: 18 s; lint 0 errors, 5 warnings

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-bi-danh-toa-con-thieu-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r3
  exit_code: 0
  verified_at: 2026-12-04T15:52:32Z
  ghi chú: 741 s, tải 1′ 12.0; ℹ tests 1421 · pass 1407 · fail 0 · skipped 14. Lỗi vòng 2 (thiếu gói pg của data-api trong worktree) không còn — worktree chấm có node_modules của app, agent, data-api.

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-bi-danh-toa-con-thieu-SUITE-test_a-r3
  exit_code: 0
  verified_at: 2026-12-04T15:59:13Z
  ghi chú: 400 s, tải 1′ 17.5; ℹ tests 495 · pass 474 · fail 0 · skipped 21

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-bi-danh-toa-con-thieu-SUITE-test_b-r3
  exit_code: 0
  verified_at: 2026-12-04T16:01:38Z
  ghi chú: 145 s, tải 1′ 14.5; ℹ tests 962 · pass 960 · fail 0 · skipped 2

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-bi-danh-toa-con-thieu-SUITE-test_lint_rules-r3
  exit_code: 0
  verified_at: 2026-12-04T16:03:40Z
  ghi chú: ℹ tests 165 · pass 165 · fail 0

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-bi-danh-toa-con-thieu-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r3
  exit_code: 0
  verified_at: 2026-12-04T16:03:41Z
  ghi chú: portal-compliance: ĐẠT

## Known limits

- Rào «chỉ chạy trên DB diễn tập» của `dien-tap.sh` có hai lỗ, theo soát mã vòng 3 (AC-8, mức trung bình). Hồ sơ áp hiện tại không đi vào lỗ nào. Chi tiết ở review-findings.md.
  - Rào chỉ soát lần gọi `node` đầu tiên của mỗi lệnh. Một lệnh `node` thứ hai không kèm `DATABASE_URL`, một lệnh `docker exec … psql -d oneinvest`, hay một đường tuyệt đối tới checkout chính đều lọt qua.
  - Máy chủ của DB diễn tập lấy từ chính hồ sơ.

## Ngoài hợp đồng

- Luật chặn đơn vị (`ghep-tin-danh-muc.mjs:28`, mẫu `(?<![0-9])[0-9]{1,3} ?M[23]`) có thể nuốt tên toà khi hai tên đứng cạnh nhau («M1 M2») hoặc khi số tầng đứng ngay trước («tầng 12 M2»). Ma trận BDT-3 chưa có hai ca này. Xem review-findings.md.

## Analyst

Không eval nào xanh trên cả hai phía. Vòng này không đo baseline: các tệp eval DA75 chưa có ở mốc main `73d009f85`, nên chạy trên mã cũ không phân biệt được gì (lý do giống vòng 2).

## Variance

none — mỗi eval chạy một lần trong lượt này.

## Iterations

Round 1: REJECT. E8 chiều đỏ cấy dòng bị trigger 117 chặn; có bốn phát hiện trong hợp đồng.
Round 2: REJECT trên `04141053b`. Eval máy xanh, nhưng suite `app_ui` thoát 1 vì worktree thiếu gói pg của data-api.
Round 3: PENDING-JUDGMENT trên `d5fc83b32`.
- E1–E3 và E5–E10 xanh; bảy suite xanh.
- E8 lấy lệnh từ hồ sơ áp. Chuỗi DB máy thu nay đọc từ hồ sơ.
- E4 chờ Mạnh chấm năm tin mới của mẫu vòng 3.
- Tải máy lúc mở lệnh nằm trong khoảng 11.7–18.0. Mọi lệnh mở dưới ngưỡng GS đang hiệu lực lúc đó (20). Không có ca đỏ nào do hạ tầng.
