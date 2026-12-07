---
schema_version: 2
feature_slug: hang-gia-tren-trang-tin
verdict: PASS
failed_evals: []
reason:
verified_by: M5.P2 — làn tay, run-log ghi lúc chạy (vòng 3)
enforcement_mode: strict
bypass_used: false
verified_commit: 155802b72ec01b00a6f1536cac4b5e7c1c2d96e2
human_signoff: Mạnh 2026-12-06
---

# Evidence Report: hang-gia-tren-trang-tin (S4 vòng 3, lượt c sau thu phạm vi)

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | ui-check | PASS |
| E8 | AC-8 | script | PASS (đạt-có-giới-hạn) |
| E9 | AC-10 | script | PASS |
| E10 | AC-10 | script | PASS |
| E12 | AC-10 | script | PASS |
| E13 | AC-6 | test | PASS |

không chạy theo hồ sơ: E11

## Vòng 3 (delta)

Mã chấm `7a923219286dfca807759c28c9217daee8d0a37a` (nhánh lấy main 06/12 theo lời GS; main mang CG14 #692 chạm `app/src/components/listing/**` của E7 và các
migration mới). Mọi eval máy và tám suite chạy lại trên M5 ở đúng mã này, dòng run-log ghi lúc chạy (`round: 3`); không eval nào mang sang.

- E1–E6, E9, E10, E12 và bảy suite (app, ui_lint_rules, portal_static, agent, pipeline_a, pipeline_b, pipeline_that): thoát 0.
- E13 = suite app_ui: lượt a (08:45Z) đỏ 16 ca CG8/CG9/CG10 «Cannot find package 'pg'» vì worktree chấm thiếu
  `data-api/node_modules` (lỗi môi trường). Cài data-api trong worktree (npm ci) rồi chạy lại đúng lệnh: lượt b (11:11Z) 1.489 ca,
  0 đỏ. Dòng lượt a giữ nguyên trong run-log.
- E7: lượt a (10:39Z) dev server trả 500 vì Turbopack không nhận `app/node_modules` là symlink ra ngoài worktree; lượt b (11:52Z)
  thay bằng bản nhân APFS, chụp đủ bốn bước, thoát 0. Dev server đã gỡ, DB lượt tự xoá.
- E8: lượt a (09:08Z) chạy lệnh đã ký trên DB lượt chép từ bản DB máy thu, nơi `offer_registry_link` và `registry_buildings` là view
  (mỗi lần đọc tin khoảng 21 s), vượt trần 90′ ở 2.031/93.116 tin, bị dừng. Lượt b (GS phán lối A, 10:46Z) dựng hai view thành BẢNG
  giống cloud trong DB lượt (`registry_buildings` 937 = 937, `offer_registry_link` 26.199 = 26.199, khoá chính + hai chỉ mục như cloud),
  đối chứng 20 tin đọc qua view và qua bảng trùng 20/20 (12 tin có gắn toà), rồi chạy đúng lệnh đã ký: 92.872 tin trong 1.421 s,
  đỏ.

### Môi trường đo E8 lượt b

DB lượt `oneinvest_suite_hg1e8b_*` chép bằng `db-thu.sh --chay` từ `oneinvest_may_thu` của M5 — chính bản chép 04/12 12:35Z
(COMMENT ON DATABASE: `chep_luc` 2026-12-04T12:35:00.393Z, sha256 91143f51…), cùng bản mà số ghim E8 đếm lúc 2026-12-04T19:10:51Z.
Không có bản chép mới hơn trên M5. Nhật ký: `evidence/cham-bu-0612/E8-b-chay.log` (dựng bảng, đối chứng), `E8-b-out.log` (bảng ô),
`E8-b-vet.log` (vết từng bước).

### Kết quả E8 lượt b, so với số ghim

| Cấp × chiều | Số ghim (04/12 19:10Z) | Đo 06/12 11:10Z | Lệch |
|---|---|---|---|
| dự án · thấp | 2.844 | 2.557 | −10,1% |
| dự án · ngang | 346 | 316 | −8,7% |
| dự án · cao | 4.548 | 4.160 | −8,5% |
| phường · thấp | 37.838 | 35.962 | −5,0% |
| phường · ngang | 2.034 | 1.940 | −4,6% |
| phường · cao | 31.562 | 29.870 | −5,4% |
| Tổng | 79.172 | 74.805 | −5,5% |

Mọi ô thị trường × loại tin: loader = câu đếm độc lập, lệch 0. Hai tập: sale 31.214 = 31.214, rent_lt 61.658 = 61.658 (đo trước = sau
= câu đếm). Ba đối chứng đỏ bị bắt đúng kỳ vọng. Lượt b đỏ CHỈ vì sáu tổng cấp × chiều ngoài ±3% số ghim.

Vì sao trôi: câu đếm của probe lọc `last_seen >= now() - interval '30 days'` (probe dòng 74). Trên bản chép đứng yên, mỗi giờ trôi qua
lại có tin rời cửa sổ 30 ngày. Lần ghim đếm lúc 04/12 19:10Z, lượt này đếm lúc 06/12 khoảng 11:00Z, cách gần 40 giờ. Cùng cơ chế với
khoản −3,5% Mạnh đã chấp nhận sáng 06/12 (sổ d-20261206T072040Z-28). Cấp dự án trôi mạnh hơn cấp phường; chưa đo vì sao.

Không mở vòng sửa mã (GS phán 06/12). Đề xuất cho câu đếm lấy mốc cố định nằm ở mục «Ngoài hợp đồng» của `review-findings.md`.

### Lượt c sau thu phạm vi (Mạnh duyệt lại Cổng Phạm vi 2026-12-06)

GS phán thu phạm vi E8 (sổ d-20261206T120842Z-30), Mạnh duyệt lại Cổng Phạm vi 06/12 (dấu niêm d-20261206T130605Z-31). Tiêu chí AC-8 giữ
nguyên chữ; phép so tổng với số ghim ±3% ra khỏi điều kiện đạt (OOS-5, Known limits của hợp đồng). Probe ở `a0adfc418` tách mã thoát:
khớp hết thì thoát 0; mọi ô khớp mà chỉ tổng trôi ngoài ±3% số ghim thì ra một mã riêng, chính mã `evals.yaml` E8 khai ở
`expected_exit`; có ô lệch hay lỗi khác thì ra mã đỏ thường.
Mã sản phẩm không đổi so với `7a923219` (diff chỉ ở `_acceptance/` và tệp sinh PRODUCT-MAP, LO-TRINH).

Lượt c chạy trên M5 cùng môi trường lượt b (DB lượt chép từ bản chép 04/12, hai view dựng thành bảng, đối chứng view ↔ bảng 20/20),
12:19:49Z → 12:43:11Z, 1.402 s, ra đúng mã đã khai:

- mọi ô thị trường × loại tin: loader = câu đếm độc lập, lệch 0; tập sale 31.134 = 31.134, rent_lt 61.544 = 61.544;
- tổng 74.638; so số ghim: dự án thấp 2.556/2.844 (−10,1%), ngang 313/346 (−9,5%), cao 4.154/4.548 (−8,7%); phường thấp
  35.879/37.838 (−5,2%), ngang 1.936/2.034 (−4,8%), cao 29.800/31.562 (−5,6%);
- đối chứng trong lượt: bỏ trần lệch 7 ô (bị bắt), bỏ cửa sổ 30 ngày bị bắt ở cả hai tập.

Hai đối chứng mã thoát chạy riêng ngay sau, mỗi đối chứng một dòng run-log:
`hang-gia-tren-trang-tin-E8-doi-chung-cay-lech-o-20261206T124311Z-r3c` (cấy một ô lệch → ra mã đỏ thường, đúng kỳ vọng: mã đạt-có-giới-hạn không che được ô
lệch) và `hang-gia-tren-trang-tin-E8-doi-chung-bo-tran-ghim-20261206T124311Z-r3c` (bỏ phép so số ghim → thoát 0). Nhật ký:
`evidence/cham-bu-0612/E8-c-*.log`, đã quét tên nguồn, 0 chỗ trúng.

## Evidence

- eval: E1
  run_id: hang-gia-tren-trang-tin-E1-20261206T073222Z-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.hg1_app
  verified_at: 2026-12-06T07:32:42Z
  output: |
    cd app && bash ../db/db-thu.sh oneinvest_suite_hg1 --chay node --import tsx --test --test-concurrency=1 tests/hang-gia-tren-trang-tin.test.tsx
    thoát 0 · 20 s · log evidence/cham-bu-0612/E1-E6.log

- eval: E2
  run_id: hang-gia-tren-trang-tin-E2-20261206T073222Z-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.hg1_app
  verified_at: 2026-12-06T07:32:42Z
  output: |
    cd app && bash ../db/db-thu.sh oneinvest_suite_hg1 --chay node --import tsx --test --test-concurrency=1 tests/hang-gia-tren-trang-tin.test.tsx
    thoát 0 · 20 s · log evidence/cham-bu-0612/E1-E6.log

- eval: E3
  run_id: hang-gia-tren-trang-tin-E3-20261206T073222Z-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.hg1_app
  verified_at: 2026-12-06T07:32:42Z
  output: |
    cd app && bash ../db/db-thu.sh oneinvest_suite_hg1 --chay node --import tsx --test --test-concurrency=1 tests/hang-gia-tren-trang-tin.test.tsx
    thoát 0 · 20 s · log evidence/cham-bu-0612/E1-E6.log

- eval: E4
  run_id: hang-gia-tren-trang-tin-E4-20261206T073222Z-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.hg1_app
  verified_at: 2026-12-06T07:32:42Z
  output: |
    cd app && bash ../db/db-thu.sh oneinvest_suite_hg1 --chay node --import tsx --test --test-concurrency=1 tests/hang-gia-tren-trang-tin.test.tsx
    thoát 0 · 20 s · log evidence/cham-bu-0612/E1-E6.log

- eval: E5
  run_id: hang-gia-tren-trang-tin-E5-20261206T073222Z-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.hg1_app
  verified_at: 2026-12-06T07:32:42Z
  output: |
    cd app && bash ../db/db-thu.sh oneinvest_suite_hg1 --chay node --import tsx --test --test-concurrency=1 tests/hang-gia-tren-trang-tin.test.tsx
    thoát 0 · 20 s · log evidence/cham-bu-0612/E1-E6.log

- eval: E6
  run_id: hang-gia-tren-trang-tin-E6-20261206T073222Z-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.hg1_app
  verified_at: 2026-12-06T07:32:42Z
  output: |
    cd app && bash ../db/db-thu.sh oneinvest_suite_hg1 --chay node --import tsx --test --test-concurrency=1 tests/hang-gia-tren-trang-tin.test.tsx
    thoát 0 · 20 s · log evidence/cham-bu-0612/E1-E6.log

- eval: E7
  run_id: hang-gia-tren-trang-tin-E7-20261206T115201Z-r3b
  exit_code: 0
  verifier: config:dev_server.start   # M5.P2: dev server worktree chấm (Next 16.4.2), DB lượt chép từ bản DB máy thu ở M5; người chấm xem bốn ảnh
  verified_at: 2026-12-06T11:54:46Z
  screenshot: evidence/E7-step1.png
  observed: |
    Step1 (1280 sáng, tin cấp dự án thấp hơn trung vị): thẻ giá «2,7 tỷ 44,9 tr/m²», huy hiệu «Chưa xác minh», dưới là dòng xám trung tính
    «So với 376 căn ở Vinhomes Grand Park · thấp hơn trung vị 3,9%», đọc rõ, không cắt, không màu cảnh báo. Step2 (1280 sáng, tin cấp phường
    cao hơn trung vị): «5,2 tỷ 123,8 tr/m²» + «So với 151 căn ở Phú Thọ Hòa · cao hơn trung vị 4,6%», cùng kiểu chữ trung tính. Step3 (giá tốt):
    «7,7 tỷ 98,4 tr/m²», huy hiệu xanh «Giá tốt» cạnh «Chưa xác minh», MỘT dòng «So với 27 căn ở The Global City · thấp hơn trung vị 26,5% ·
    độ tin cậy trung bình» — một khối, không dòng hạng thứ hai. Step4 (390 tối, tin bước 2): bố cục một cột, dòng so sánh xuống hai hàng trong
    khung, không cắt, ảnh không có thanh cuộn ngang; scrollWidth và clientWidth KHÔNG ghi được (ui-capture.sh không trả số đo bề rộng). Chữ trang
    trích bằng curl khớp từng bước: evidence/cham-bu-0612/E7-b-quan-sat.log. Khớp Expected trừ phần ghi số bề rộng.
  network_observed: n-a (driver)

- eval: E8
  run_id: hang-gia-tren-trang-tin-E8-20261206T121949Z-r3c
  exit_code: 4
  baseline: n-a
  verifier: config:executors.script.hg1_dem_may_thu
  verified_at: 2026-12-06T12:43:11Z
  output: |
    cd app && node --import tsx ../_acceptance/hang-gia-tren-trang-tin/probes/do-may-thu.mts
    KHỚP Ô: lệch 0 ở mọi ô, hai tập bằng nhau; chỉ tổng lệch quá ±3% số ghim — đạt-có-giới-hạn, đúng mã khai ở evals.yaml
    đối chứng mã thoát: cấy một ô lệch → 1 · bỏ phép so số ghim → 0 (đúng kỳ vọng)
    log evidence/cham-bu-0612/E8-c-out.log · lượt a (dừng ở trần), lượt b (đỏ, trước thu phạm vi) giữ trong run-log

- eval: E9
  run_id: hang-gia-tren-trang-tin-E9-20261206T073141Z-r3
  exit_code: 0
  baseline: green
  verifier: config:executors.suite.app
  verified_at: 2026-12-06T07:32:01Z
  output: |
    node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
    thoát 0 · 20 s · log evidence/cham-bu-0612/E9-app.log

- eval: E10
  run_id: hang-gia-tren-trang-tin-E10-20261206T073201Z-r3
  exit_code: 0
  verifier: config:executors.design.hg1_gate
  verified_at: 2026-12-06T07:32:12Z
  output: |
    for f in app/src/components/listing/offer-deal.tsx app/src/components/listing/offer-body.tsx; do node "${CLAUDE_PLUGIN_ROOT:-$(node $HOME/.claude/plugins/marketplaces/acceptance-gate-kit/feature-loop/scripts/resolve-plugin.mjs --plugin acceptance-gate --require scripts/design-gate.mjs)}/scripts/design-gate.mjs" --jsdom app "$f" || exit $?; done
    thoát 0 · 11 s · log evidence/cham-bu-0612/E10.log

- eval: E12
  run_id: hang-gia-tren-trang-tin-E12-20261206T073212Z-r3
  exit_code: 0
  verifier: config:executors.design.floor
  verified_at: 2026-12-06T07:32:22Z
  output: |
    node "${CLAUDE_PLUGIN_ROOT:-$(node $HOME/.claude/plugins/marketplaces/acceptance-gate-kit/feature-loop/scripts/resolve-plugin.mjs --plugin acceptance-gate --require scripts/design-floor-s4.mjs)}/scripts/design-floor-s4.mjs" --root .
    thoát 0 · 10 s · log evidence/cham-bu-0612/E12.log

- eval: E13
  run_id: hang-gia-tren-trang-tin-E13-20261206T111130Z-r3b
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.app_ui
  verified_at: 2026-12-06T11:23:21Z
  output: |
    node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
    thoát 0 · 711 s · log evidence/cham-bu-0612/E13-app_ui-b.log

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: hang-gia-tren-trang-tin-suite_agent-20261206T073302Z-r3
  exit_code: 0
  verified_at: 2026-12-06T07:37:52Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: hang-gia-tren-trang-tin-suite_pipeline_a-20261206T073753Z-r3
  exit_code: 0
  verified_at: 2026-12-06T07:48:44Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: hang-gia-tren-trang-tin-suite_pipeline_b-20261206T074844Z-r3
  exit_code: 0
  verified_at: 2026-12-06T07:51:54Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: hang-gia-tren-trang-tin-suite_pipeline_that-20261206T075154Z-r3
  exit_code: 0
  verified_at: 2026-12-06T08:45:09Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: hang-gia-tren-trang-tin-suite_ui_lint_rules-20261206T073242Z-r3
  exit_code: 0
  verified_at: 2026-12-06T07:32:52Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: hang-gia-tren-trang-tin-suite_portal_static-20261206T073252Z-r3
  exit_code: 0
  verified_at: 2026-12-06T07:33:02Z

## Known limits

- E8 (AC-8) tổng so số ghim ±3%: câu đếm lọc 30 ngày theo now(), trên bản chép đứng yên tổng trôi theo giờ đo; lượt c ra tổng 74.638
  so số ghim 79.172 (−5,7%), theo cấp từ −4,8% tới −10,1%. Mọi ô khớp, nên trang tin đúng; đo lại tổng bằng câu đếm mốc cố định là
  hợp đồng riêng (OOS-5 của hợp đồng).

## Ngoài hợp đồng

## Analyst

Eval không-phân-biệt (xanh trên cả HEAD lẫn baseline):
- E9 (node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'): xanh cả hai phía, là regression-guard có chủ ý cho typecheck và lint.

Baseline khong do:
- cd app && bash ../db/db-thu.sh oneinvest_suite_hg1 --chay node --import tsx --test --test-concurrency=1 tests/hang-gia-tren-trang-tin.test.tsx: bo qua baseline: tep app/tests/hang-gia-tren-trang-tin.test.tsx co o cay dang kiem nhung chua co o merge-base 90cb438278c4a0e93134cf76c4dcb8c718ed1647 — eval moi, chay tren code cu khong phan biet gi
- cd app && node --import tsx ../_acceptance/hang-gia-tren-trang-tin/probes/do-may-thu.mts: bo qua baseline: tep _acceptance/hang-gia-tren-trang-tin/probes/do-may-thu.mts co o cay dang kiem nhung chua co o merge-base 90cb438278c4a0e93134cf76c4dcb8c718ed1647 — eval moi, chay tren code cu khong phan biet gi
- node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test': baseline vuot tran 180 giay/lenh — da dung ca cay tien trinh; BLOCKED ha tang, khong phai ket qua cua code cu

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: E7, E10, E12 chạy và đạt ở round này; các eval còn lại được chạy lại ở round 2.
Round 2: E1–E6, E8, E9, E13 và sáu lệnh suite đều xanh; E7, E10, E12 carry-forward từ round 1 vì delta không chạm paths của chúng; E11 không chạy theo hồ sơ. Verdict PASS.
Round 3 (vòng chấm bù sau lấy main, M5): mọi eval máy và tám suite chạy lại ở 7a923219; E7 chụp lại; E13 xanh ở lượt b sau khi cài data-api; E8 đỏ vì tổng trôi ngoài ±3% số ghim do cửa sổ 30 ngày tính theo now() trên cùng bản chép 04/12, mọi ô lệch 0. Verdict REJECT (E8).
Round 3 lượt c (sau Mạnh duyệt lại Cổng Phạm vi 06/12, probe a0adfc418): E8 ra đúng mã đã khai ở expected_exit, mọi ô lệch 0, hai đối chứng mã thoát đúng. Các eval khác giữ kết quả round 3 ở 7a923219 (mã sản phẩm không đổi). Verdict PASS.

### Re-pin lần 1 — 2026-12-04, do ghim số E8 theo bản chép 04/12 (GS phán), ghim lại trên M5; DB lượt dựng offer_registry_link, registry_buildings thành bảng như cloud
run_id: repin-20261204T191342Z-85035
sha: fcb7c99439d4edf3074af8db1ea2a4e6ed93fdcd · suites: 8 lệnh exit 0 · evals: 11/11 eval máy đạt kỳ vọng · không chạy theo hồ sơ: E11 · ngoài làn máy: E7 · diff chạm vật đo ngoài làn máy: E7 — chưa chứng lại, đi vòng S4 delta · AC không có chốt máy: AC-7, AC-9

#### Môi trường đo của Re-pin lần 1 (M5, GS phán 04/12)
- DB lượt `oneinvest_suite_cg7hg1_lan` chép từ `oneinvest_may_thu` (bản chép 04/12 12:35Z, sha256 91143f51…) bằng `createdb -T` lúc 19:12:05Z, xoá sau làn (20:07:06Z).
- Trong DB lượt, hai view VT1 `offer_registry_link` và `registry_buildings` (migration 148) được đổi thành BẢNG đúng hình cloud theo `docs/ops/cloud-schema-catchup-2026-12-01-gan-tin.sql` (khoá chính, hai chỉ mục, ANALYZE). Bỏ dòng REVOKE vì máy local không có hai role cloud. Lý do: trên máy thu là view có CTE MATERIALIZED, mỗi lần `getPublicOffer` đọc một tin mất 8–14 s, nên E8 không xong trong trần của làn. Cloud, nơi trang tin chạy thật, là bảng.
- Dữ liệu bảng bằng dữ liệu view lúc dựng: `registry_buildings` 937 = 937, `offer_registry_link` 26.199 = 26.199. Sau khi đổi, đo thử 200 lời gọi `getPublicOffer` (song song 8) mất 3,7 s; cả E8 chạy 1.845,6 s.
- Số ghim E8 theo bản chép 04/12 (commit fcb7c99, một dòng fix trong decisions.jsonl). Câu đếm lọc 30 ngày theo `now()`, nên trên bản chép đứng yên số trượt giảm theo giờ; biên ±3% phủ khoản này. Nhóm dự án giảm khoảng 5% giữa bản chép 01/12 và 04/12: chưa truy.
- Probe, eval và tiêu chí không đổi ngoài số ghim. Nhật ký dựng DB ở `.acceptance-runs/hang-gia-tren-trang-tin/moi-truong-do.txt` (máy M5, không commit).

### Re-pin lần 2 — 2026-12-06, do pin vòng 3 (7a923219) chưa có làn chống lưng; ghim lại ở commit chữ ký trên M5, E8 đọc DB lượt hai view dựng thành bảng, theo lời GS 06/12
run_id: repin-20261206T160243Z-85869
sha: f0d1a90e7315fd6948106e83991bbb00372f1cca · suites: 8 lệnh exit 0 · evals: 11/11 eval máy đạt kỳ vọng · đạt-có-giới-hạn: E8=4 · không chạy theo hồ sơ: E11 · ngoài làn máy: E7 · AC không có chốt máy: AC-7, AC-9

### Re-pin lần 3 — 2026-12-06, do hoá cũ do lấy main 1a5990ed (TS1 sửa offer-body.tsx, PB16 trong app/src); ghim trọn trên M5 ở đầu gộp, E8 đọc DB lượt hai view dựng thành bảng, theo lời GS 06/12
run_id: repin-20261206T165313Z-61859
sha: 155802b72ec01b00a6f1536cac4b5e7c1c2d96e2 · suites: 8 lệnh exit 0 · evals: 11/11 eval máy đạt kỳ vọng · đạt-có-giới-hạn: E8=4 · không chạy theo hồ sơ: E11 · ngoài làn máy: E7 · diff chạm vật đo ngoài làn máy: E7 — chưa chứng lại, đi vòng S4 delta · AC không có chốt máy: AC-7, AC-9
