---
schema_version: 2
feature_slug: trang-du-an-invest
verdict: FAIL
failed_evals: [E4, E17]
verified_by: M5.chấm-2 — làn tay, run-log ghi lúc chạy (Workflow không cấp cho phiên này)
enforcement_mode: strict
bypass_used: false
verified_commit: ba28751b0a31567971fb865b14f77fe5a728b84f
---

# Evidence Report: trang-du-an-invest (S4 vòng 1)

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | FAIL |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | test | PASS |
| E8 | AC-7 | script | PASS |
| E9 | AC-8 | ui-check | PASS |
| E10 | AC-8 | test | PASS |
| E11 | AC-8 | script | PASS |
| E12 | AC-9 | script | PASS |
| E13 | AC-9 | script | PASS |
| E14 | AC-10 | test | PASS |
| E15 | AC-10 | test | PASS |
| E16 | AC-11 | test | PASS |
| E17 | AC-12 | script | FAIL |
| E19 | AC-4 | judgment | PASS |

Nơi chạy: M5, worktree tách ở `ba28751b0` (đã gộp main 0750adebc). Lệnh nguyên văn ở `_acceptance/config.yaml`; run-log ghi từng
lượt NGAY khi lệnh dừng (`run-log.jsonl`, trường `cmd` rút chuỗi kết nối thành `<localhost:5433/<DB>>` theo CHUNG.md điểm 11). Log
thô của eval ở `evidence/cham-r1/`. DB của E9, E17: `oneinvest_suite_da13ui`, chép `CREATE DATABASE … TEMPLATE oneinvest_may_thu` lúc
08:07:34–08:07:45Z (không phiên nào nối bản mẫu), áp migration 164 chỉ trên DB này sau E17, xoá sau lượt; không ghi vào
`oneinvest_may_thu` hay `oneinvest`.

## Evidence

- eval: E1
  run_id: trang-du-an-invest-da13_view-20261205T080516Z-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.da13_view
  verified_at: 2026-12-05T08:05:26Z
  output: |
    12/12 ca đạt; đột biến «bỏ dao_at IS NULL» lệch ở daoLuat · «nhận ung-vien» lệch ở ungVien · «bỏ vế xã» lệch ở khongXa ·
    «chỉ nhận nguồn S08» lệch ở s09Luat, noiTay, s06Luat

- eval: E2
  run_id: trang-du-an-invest-da13_view-20261205T080516Z-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.da13_view
  verified_at: 2026-12-05T08:05:26Z
  output: |
    cùng lệnh E1: 12/12 ca đạt

- eval: E3
  run_id: trang-du-an-invest-da13_view-20261205T080516Z-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.da13_view
  verified_at: 2026-12-05T08:05:26Z
  output: |
    cùng lệnh E1: 12/12 ca đạt (ma trận huy hiệu trên lược đồ cấy; chữ tiến độ thật đo ở E17)

- eval: E4
  run_id: trang-du-an-invest-da13_app-20261205T080627Z-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.da13_app
  verified_at: 2026-12-05T08:06:38Z
  output: |
    ✔ DA13-E4/du-an-day-du-va-du-an-thieu — mã 0, nhưng người chấm phán FAIL: ca so «cập nhật ${fmtVnDate(NGAY)}» với NGAY =
    "2026-12-01"; fmtVnDate trả «—» cho chuỗi ngày không múi, nên ca khẳng định «cập nhật —». Trên dữ liệu thật (E9-step1, step5)
    91/91 dự án có giá hay quỹ hiện «cập nhật —.». Chi tiết: review-findings.md, mục AC-4.

- eval: E5
  run_id: trang-du-an-invest-da13_app-20261205T080627Z-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.da13_app
  verified_at: 2026-12-05T08:06:38Z
  output: |
    ✔ DA13-E5/404-308-noindex

- eval: E6
  run_id: trang-du-an-invest-da13_app-20261205T080627Z-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.da13_app
  verified_at: 2026-12-05T08:06:38Z
  output: |
    ✔ DA13-E6/tin-cua-du-an

- eval: E7
  run_id: trang-du-an-invest-da13_app-20261205T080627Z-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.da13_app
  verified_at: 2026-12-05T08:06:38Z
  output: |
    ✔ DA13-E7/khong-lo-nguon-sdt

- eval: E8
  run_id: trang-du-an-invest-E8-20261205T080457Z-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.cn_quet
  verified_at: 2026-12-05T08:04:58Z
  output: |
    ✔ DA13-E8 trang dự án trong thước quét · CN-AC-1 (2 ca) · CN-AC-3 — 0 fail

- eval: E9
  run_id: trang-du-an-invest-E9-20261205T094007Z-r1
  baseline: n-a
  verifier: M5.chấm-2 — ego-browser trên dev :3456 của worktree, DATABASE_URL tường minh trỏ DB riêng lượt
  verified_at: 2026-12-05T09:46:58Z
  observed: |
    step1 (1280 sáng, dự án đủ nhất theo câu chọn của ghi-chu-cham): tên, «phường, thị trường», huy hiệu «Đang mở bán», bốn ô số
    (Tin đang rao 1.701 = 1.504 bán · 197 thuê, Toà 160, Căn CĐT còn 342, Giá CĐT 1,8 tỷ – 94,9 tỷ), Thông tin dự án năm dòng
    (Tình trạng «Chưa có thông tin»), khối Toà, lưới 24 tin, phân trang 1/63. Dòng nguồn ghi «cập nhật —» (lỗi AC-4, xem E4).
    step2 (dự án thiếu mọi trường CĐT): ba ô số «—» kèm «Chưa có thông tin», năm dòng «Chưa có thông tin», Toà trống có chữ,
    tab Bán (0) trống có nút «Xem tin cho thuê», không dòng nguồn.
    step3: tab Cho thuê (197), trang 1/9. step4: tab Bán trang 2/63.
    step5 (390 tối, run_id trang-du-an-invest-E9-step5-20261205T094454Z-r1): scrollWidth 390 = clientWidth 390, html class dark,
    đọc được. Lượt đầu ra nền sáng vì hồ sơ trình duyệt lưu theme=light (next-themes) — chụp lại với theme=dark, trả lại light
    sau khi chụp; ảnh lần đầu không giữ trong evidence.
    step6: /vn/hanoi/projects/khong-co-du-an-nay → 404 «Không tìm thấy dự án», nút «Về thị trường» (/vn/hanoi).
  screenshot: evidence/E9-step1.png, evidence/E9-step2.png, evidence/E9-step3.png, evidence/E9-step4.png, evidence/E9-step5.png, evidence/E9-step6.png

- eval: E10
  run_id: trang-du-an-invest-da13_app-20261205T080627Z-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.da13_app
  verified_at: 2026-12-05T08:06:38Z
  output: |
    ✔ DA13-E10/vung-tin-ba-trang-thai

- eval: E11
  run_id: trang-du-an-invest-E11-20261205T080514Z-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.design.da13_gate
  verified_at: 2026-12-05T08:05:16Z
  output: |
    4 tệp, mỗi tệp verdict PASS, p0_count 0. (Lượt trước 08:04:59Z mã 127 là lỗi của người chấm khi rút lệnh từ config — không
    chạy design gate; giữ trong run-log.)

- eval: E12
  run_id: trang-du-an-invest-E12-20261205T080458Z-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ui_route_slugs
  verified_at: 2026-12-05T08:04:59Z
  output: |
    ✔ slug URL của cây route thật · checkRouteSlugs · parseContextSlugs

- eval: E13
  run_id: trang-du-an-invest-suite_app-20261205T080643Z-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.app
  verified_at: 2026-12-05T08:07:04Z
  output: |
    tsc sạch; lint 0 lỗi, 5 cảnh báo

- eval: E14
  run_id: trang-du-an-invest-da13_sync-20261205T080533Z-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.da13_sync
  verified_at: 2026-12-05T08:06:10Z
  output: |
    5/5: trong-fill · fill-so-voi-main · luot-sach · cloud-thieu-bang · che-va-soat-ro

- eval: E15
  run_id: trang-du-an-invest-da13_ddl-20261205T080610Z-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.da13_ddl
  verified_at: 2026-12-05T08:06:19Z
  output: |
    8/8: ap-hai-lan · chi-mot-bang · cot-khop-view · cot-khop-view-chieu-do · khong-fk · role-app-doc-anon-khong ·
    quyen-sync-swap · ap-md-nam-muc (câu hỏi role đọc chờ Mạnh — sổ quyết định d-20261205T013521Z-20)

- eval: E16
  run_id: trang-du-an-invest-da13_app-20261205T080627Z-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.da13_app
  verified_at: 2026-12-05T08:06:38Z
  output: |
    ✔ DA13-E16/ten-du-an-thanh-lien-ket

- eval: E17
  run_id: trang-du-an-invest-da13_dem-20261205T080804Z-r1
  exit_code: 2
  baseline: n-a
  verifier: config:executors.script.da13_dem
  verified_at: 2026-12-05T09:36:34Z
  output: |
    view dựng tạm trong giao dịch đã lùi (164 chưa áp trên bản chép)
    đạt số dòng view = câu đếm độc lập: {"view":417,"dem":417}
    đạt cùng tập nút · đạt trong ±5% của đích Hỏi-2 (417): 417 (lệch 0.0%)
    vế (a) | câu đếm | Coverage 04/12: s08_the_luat 89 | 154 · s09_the_luat 12 | 14 · s06_the_luat 333 | 334 · khac 0 · noi_tay 2 | 2 · s08_links 2 | 2
    HỎNG chữ tiến độ S08 … chữ lạ = 0: 2 chữ chưa ánh xạ (nguyên văn ở review-findings, đã che mã nhà)
    HỎNG tin mỗi dự án qua bộ nạp thật = câu đếm: 22 dự án lệch, đầu tiên 183: bộ nạp 3/20 ≠ đếm 4/20
    KHÔNG ĐO ĐƯỢC: bind message supplies 2 parameters, but prepared statement "" requires 1
    — 5310 giây. Người chấm soát sau: lệch tin là do mốc 30 ngày trôi trong lượt (đếm lại hai đường cùng ra 3; 43 dự án có tin rơi qua
    mốc giữa 08:08Z và 09:37Z) — lỗi thước, không phải bộ nạp. Chữ tiến độ là lỗi thật. Lượt 08:07:49Z mã 2 là lỗi người chấm (biến DB
    đặt sai chỗ, lệnh từ chối DB tên `oneinvest` trước khi đọc gì).
  ghi_chu: chạy trên DB riêng lượt chép từ oneinvest_may_thu (cùng dữ liệu), không trên chính oneinvest_may_thu, để lệnh --ap-tam-164 không mở giao dịch ghi nào trên bản chép gốc.

- eval: E19
  run_id: trang-du-an-invest-E19-20261205T094826Z-r1
  baseline: n-a
  verifier: feature-loop:cham-doc, ngữ cảnh mới, giao bởi M5.chấm-2
  verified_at: 2026-12-05T09:48:26Z
  rationale: |
    PASS. Năm câu (của ai, pháp lý, giá CĐT, còn bao nhiêu căn, có tin nào) trả lời được trong 900 px đầu ở 1280 px; không có «thẻ
    luật», «nút», mã S0x. Vấp: danh sách toà dài, có toà hiện hai lần (trung bình); huy hiệu «Đang mở bán» cạnh «Tình trạng: Chưa có
    thông tin», và «Căn CĐT còn 342 · Trên 342 căn» (trung bình); «cập nhật —» (nhẹ). Dòng phụ «Theo danh bạ» gần ngưỡng thuật ngữ.

### Lệnh suite (hồi quy)

- cmd: config:executors.suite.portal_static
  run_id: trang-du-an-invest-suite_portal_static-20261205T094340Z-r1
  exit_code: 0
  verified_at: 2026-12-05T09:43:40Z

- cmd: config:executors.suite.ui_lint_rules
  run_id: trang-du-an-invest-suite_ui_lint_rules-20261205T094340Z-r1
  exit_code: 0
  verified_at: 2026-12-05T09:43:41Z

- cmd: config:executors.suite.app
  run_id: trang-du-an-invest-suite_app-20261205T080643Z-r1
  exit_code: 0
  verified_at: 2026-12-05T08:07:04Z

- cmd: config:executors.suite.agent
  run_id: trang-du-an-invest-suite_agent-20261205T094341Z-r1
  exit_code: 0
  verified_at: 2026-12-05T09:48:17Z

- cmd: config:executors.suite.pipeline_a
  run_id: trang-du-an-invest-suite_pipeline_a-20261205T094818Z-r1
  exit_code: 0
  verified_at: 2026-12-05T09:59:35Z

- cmd: config:executors.suite.pipeline_b
  run_id: trang-du-an-invest-suite_pipeline_b-20261205T095935Z-r1
  exit_code: 0
  verified_at: 2026-12-05T10:01:46Z

- cmd: config:executors.suite.app_ui
  run_id: trang-du-an-invest-suite_app_ui-20261205T100146Z-r1
  exit_code: 1
  verified_at: 2026-12-05T10:13:37Z
  ghi_chu: 1441 ca, 1426 đạt, 1 hỏng — ON12-AC-5 (bảng kiểm DQ có 0 dòng trong 7 ngày trên DB M5), không do hàng; xem review-findings. Nhánh chưa có #663 (db-thu-nguon) nên DB lượt chép theo đường cũ; nhánh có #663 chép từ oneinvest_may_thu.

- cmd: config:executors.suite.pipeline_that
  run_id: trang-du-an-invest-suite_pipeline_that-20261205T101437Z-r1
  exit_code: 0
  verified_at: 2026-12-05T10:54:22Z
  ghi_chu: 37/37, 2385 giây (trần làn 4221 giây = số đo gần nhất 3377 + 25%); khởi lúc tải 1′ 6,75.

## Known limits

- E18 (nửa cloud của AC-12) khai `status: not-run`: chạy sau gộp, áp DDL theo lời Mạnh và triển khai.
- E17 đo trên DB riêng lượt chép nguyên từ `oneinvest_may_thu`, không trên chính bản chép gốc.
- Suite log có tên nguồn thật trong ca test nên không đưa vào evidence; chỉ ghi số ca ở trên. Log eval trong `evidence/cham-r1/` đã soát:
  0 tên nguồn thật, 0 chuỗi kết nối; log E17 đã che một mã nhà trong chữ tiến độ (bản `-che-ma.log`).

## Ngoài hợp đồng

Xem `review-findings.md` mục «Ngoài hợp đồng — người quyết ở Gate 2».
