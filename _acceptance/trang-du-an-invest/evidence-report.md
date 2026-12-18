---
schema_version: 2
feature_slug: trang-du-an-invest
verdict: PASS
failed_evals: []
verified_by: M5.chấm-2 — làn tay, run-log ghi lúc chạy (Workflow không cấp cho phiên này)
enforcement_mode: strict
bypass_used: false
verified_commit: 60fdc2b588aa300b0543f53302c0bcacdd521cd9
human_signoff: Mạnh 2026-12-06
---

# Evidence Report: trang-du-an-invest (S4 vòng 2)

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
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
| E17 | AC-12 | script | PASS |
| E19 | AC-4 | judgment | PASS |

E18 khai `status: not-run` (nửa cloud của AC-12, chạy sau gộp), ngoài bảng.

Nơi chạy: M5, worktree `cham2-da13r2` ở `5f49fa38a` (nhánh feat, đã có #663 db-thu-nguon nên DB lượt chép từ `oneinvest_may_thu` theo
`~/.config/onehub/hai-may.env`). Lệnh nguyên văn ở `_acceptance/config.yaml`; run-log ghi từng lượt NGAY khi lệnh dừng (`cmd` rút chuỗi
kết nối thành `<localhost:5433/<DB>>`). Log thô của eval ở `evidence/cham-r2/`. DB của E9, E17: `oneinvest_suite_da13ui`, chép
`CREATE DATABASE … TEMPLATE oneinvest_may_thu` lúc 14:57:26–14:57:38Z (không phiên nào nối bản mẫu), áp migration 164 chỉ trên DB này
trước E17, xoá 15:52Z; không ghi vào `oneinvest_may_thu` hay `oneinvest`.

Các suite từ portal_static trở đi chạy sau hai commit WIP của người chấm (f47f47386, b43a4f564) nên trường `sha` của dòng run-log là sha
đó; hai commit chỉ đổi tệp trong `_acceptance/trang-du-an-invest/` (`git diff --stat 5f49fa38a b43a4f564 -- . ':(exclude)_acceptance'`
rỗng), mã chạy giống hệt `verified_commit`.

## Evidence

- eval: E1
  run_id: trang-du-an-invest-da13_view-20261205T144203Z-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.da13_view
  verified_at: 2026-12-05T14:42:13Z
  output: |
    12/12 ca đạt (gồm các đột biến của view)

- eval: E2
  run_id: trang-du-an-invest-da13_view-20261205T144203Z-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.da13_view
  verified_at: 2026-12-05T14:42:13Z
  output: |
    cùng lệnh E1: 12/12 ca đạt

- eval: E3
  run_id: trang-du-an-invest-da13_view-20261205T144203Z-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.da13_view
  verified_at: 2026-12-05T14:42:13Z
  output: |
    cùng lệnh E1: 12/12 ca đạt (ma trận huy hiệu trên lược đồ cấy; chữ tiến độ thật đo ở E17: chữ lạ = 0)

- eval: E4
  run_id: trang-du-an-invest-da13_app-20261205T144624Z-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.da13_app
  verified_at: 2026-12-05T14:46:38Z
  output: |
    ✔ DA13-E4/du-an-day-du-va-du-an-thieu — đáp án viết tay «cập nhật 2026-12-01.» và ca đòi không in «cập nhật —». Trên dữ liệu thật
    (E9-step1, step3) dòng nguồn in «cập nhật 2026-12-03.». Lỗi vòng 1 đã sửa.

- eval: E5
  run_id: trang-du-an-invest-da13_app-20261205T144624Z-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.da13_app
  verified_at: 2026-12-05T14:46:38Z
  output: |
    ✔ DA13-E5/404-308-noindex

- eval: E6
  run_id: trang-du-an-invest-da13_app-20261205T144624Z-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.da13_app
  verified_at: 2026-12-05T14:46:38Z
  output: |
    ✔ DA13-E6/tin-cua-du-an

- eval: E7
  run_id: trang-du-an-invest-da13_app-20261205T144624Z-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.da13_app
  verified_at: 2026-12-05T14:46:38Z
  output: |
    ✔ DA13-E7/khong-lo-nguon-sdt

- eval: E8
  run_id: trang-du-an-invest-E8-20261205T144200Z-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.cn_quet
  verified_at: 2026-12-05T14:42:01Z
  output: |
    42/42 ca đạt, gồm DA13-E8 trang dự án trong thước quét

- eval: E9
  run_id: trang-du-an-invest-E9-20261205T155224Z-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.design.ui_check
  verified_at: 2026-12-05T15:52:24Z
  observed: |
    Người chấm M5.chấm-2, ego-browser trên dev :3456 của worktree, DATABASE_URL tường minh trỏ DB riêng lượt.
    step1 (1280 sáng, dự án đủ nhất theo câu chọn của ghi-chu-cham): tên, phường, thị trường, huy hiệu «Đang mở bán», bốn ô số, Thông
    tin dự án năm dòng (một «Chưa có thông tin»: Tình trạng), Quy mô «423,6 ha», khối Toà, lưới tin; dòng nguồn «cập nhật ####-##-##»
    (ngày thật); scrollWidth = clientWidth = 1280.
    step2 (dự án thiếu mọi trường CĐT): năm dòng «Chưa có thông tin», ô số «—» kèm chữ, Toà trống có chữ, tin trống có nút sang loại kia.
    step3: tab Cho thuê (aria-pressed), «cho thuê · trang 1/9», URL ?kind=rent. step4: «bán · trang 2/61», ?page=2.
    step5 (390 tối, html.dark): scrollWidth = clientWidth = 390, 0 phần tử lá bị cắt; theme trả lại light sau khi chụp.
    step6: /vn/hanoi/projects/khong-co-du-an-nay → HTTP 404 «Không tìm thấy dự án», nút về /vn/hanoi, noindex.
    Giới hạn: bước 1–2 chụp khoảng 14:59Z (giờ chính xác không ghi được); lần mở tab Cho thuê đầu tiên lúc E17 chạy song song ra trang lỗi
    do Postgres hết shm 64 MB (không phải code, xem review-findings), chụp lại 15:47–15:52Z sau E17; ảnh bước 3–4 rộng 1444 px vì task
    space mới không giữ override 1280.
  screenshot: evidence/E9-step1.png, evidence/E9-step2.png, evidence/E9-step3.png, evidence/E9-step4.png, evidence/E9-step5.png, evidence/E9-step6.png

- eval: E10
  run_id: trang-du-an-invest-da13_app-20261205T144624Z-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.da13_app
  verified_at: 2026-12-05T14:46:38Z
  output: |
    ✔ DA13-E10/vung-tin-ba-trang-thai

- eval: E11
  run_id: trang-du-an-invest-E11-20261205T144201Z-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.design.da13_gate
  verified_at: 2026-12-05T14:42:03Z
  output: |
    mỗi tệp verdict PASS, p0_count 0

- eval: E12
  run_id: trang-du-an-invest-E12-20261205T144201Z-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ui_route_slugs
  verified_at: 2026-12-05T14:42:01Z
  output: |
    11/11 ca đạt

- eval: E13
  run_id: trang-du-an-invest-suite_app-20261205T144638Z-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.app
  verified_at: 2026-12-05T14:47:03Z
  output: |
    tsc sạch; lint 0 lỗi, 5 cảnh báo

- eval: E14
  run_id: trang-du-an-invest-da13_sync-20261205T144213Z-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.da13_sync
  verified_at: 2026-12-05T14:43:05Z
  output: |
    5/5 ca đạt

- eval: E15
  run_id: trang-du-an-invest-da13_ddl-20261205T144306Z-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.da13_ddl
  verified_at: 2026-12-05T14:43:24Z
  output: |
    8/8 ca đạt (câu hỏi role đọc vẫn chờ Mạnh — sổ quyết định d-20261205T013521Z-20)

- eval: E16
  run_id: trang-du-an-invest-da13_app-20261205T144624Z-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.da13_app
  verified_at: 2026-12-05T14:46:38Z
  output: |
    ✔ DA13-E16/ten-du-an-thanh-lien-ket

- eval: E17
  run_id: trang-du-an-invest-da13_dem-20261205T145738Z-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.da13_dem
  verified_at: 2026-12-05T15:46:01Z
  output: |
    đạt số dòng view = câu đếm độc lập: {"view":417,"dem":417} · đạt cùng tập nút · đạt trong ±5% của đích Hỏi-2 (417): lệch 0.0%
    vế (a) | câu đếm | Coverage 04/12: s08_the_luat 89 | 154 · s09_the_luat 12 | 14 · s06_the_luat 333 | 334 · khac 0 · noi_tay 2 | 2 · s08_links 2 | 2
    đạt chữ tiến độ S08, trạng thái bán S09 đều có dòng ánh xạ (chữ lạ = 0): 13 chữ tiến độ, 1 chữ trạng thái bán
    đạt tin mỗi dự án qua bộ nạp thật = câu đếm (bán/thuê): 417 dự án, 10106 tin
    đạt đối chứng đột biến: bỏ tin gắn mức toà thì lệch 2/2 dự án
    đạt mọi mục — 2903 giây, chạy một mình (không app_ui nào trên M5), khởi ở tải 5.51
  ghi_chu: view có sẵn trên DB lượt (164 đã áp) nên cờ --ap-tam-164 không dùng tới nhánh dựng tạm.

### Judgment (E19)

- eval: E19
  run_id: trang-du-an-invest-E19-20261205T155256Z-r2
  verdict: PASS
  verified_by: feature-loop:cham-doc, ngữ cảnh mới, giao bởi M5.chấm-2; chỉ đọc E9-step1, 2, 3, 5, 6
  verified_at: 2026-12-05T15:53:37Z
  rationale: |
    Năm câu (của ai, pháp lý, giá CĐT, còn bao nhiêu căn, có tin nào) trả lời được ngay màn đầu ở 1280 px; không có «thẻ luật»,
    «nút», mã S0x. Vấp: huy hiệu «Đang mở bán» cạnh «Tình trạng: Chưa có thông tin»; «Căn CĐT còn 342 · Trên 342 căn»; Toà và Phân khu
    còn tên trùng khác lối viết. Ca sát ngưỡng: «Theo danh bạ», «Trên 342 căn trong quỹ».
  human_override: Mạnh 2026-12-06 — Đạt

### Lệnh suite (hồi quy)

- cmd: config:executors.suite.portal_static
  run_id: trang-du-an-invest-suite_portal_static-20261205T150817Z-r2
  exit_code: 0
  verified_at: 2026-12-05T15:08:17Z

- cmd: config:executors.suite.ui_lint_rules
  run_id: trang-du-an-invest-suite_ui_lint_rules-20261205T150817Z-r2
  exit_code: 0
  verified_at: 2026-12-05T15:08:18Z

- cmd: config:executors.suite.app
  run_id: trang-du-an-invest-suite_app-20261205T144638Z-r2
  exit_code: 0
  verified_at: 2026-12-05T14:47:03Z

- cmd: config:executors.suite.agent
  run_id: trang-du-an-invest-suite_agent-20261205T154719Z-r2
  exit_code: 0
  verified_at: 2026-12-05T15:55:40Z
  ghi_chu: 432 ca, 431 đạt, 1 bỏ qua; 501 giây

- cmd: config:executors.suite.pipeline_a
  run_id: trang-du-an-invest-suite_pipeline_a-20261205T155640Z-r2
  exit_code: 0
  verified_at: 2026-12-05T16:08:41Z
  ghi_chu: 504 ca, 483 đạt, 21 bỏ qua; 721 giây

- cmd: config:executors.suite.pipeline_b
  run_id: trang-du-an-invest-suite_pipeline_b-20261205T161241Z-r2
  exit_code: 0
  verified_at: 2026-12-05T16:15:09Z
  ghi_chu: 986 ca, 984 đạt, 2 bỏ qua; 148 giây

- cmd: config:executors.suite.app_ui
  run_id: trang-du-an-invest-suite_app_ui-20261205T232500Z-r2
  exit_code: 0
  verified_at: 2026-12-05T23:39:27Z
  ghi_chu: 1474 ca, 1460 đạt, 14 bỏ qua, 0 hỏng (ON12-AC-5 nay xanh trên DB chép từ oneinvest_may_thu); 867 giây, khe một mình khởi ở tải 1.11. Lượt 19:21:20Z (mã 143, 49 giây) là lượt người chấm dừng theo lời GS giữ M5 cho làn khác — không phải kết quả; dòng giữ trong run-log.

- cmd: config:executors.suite.pipeline_that
  run_id: trang-du-an-invest-suite_pipeline_that-20261206T030132Z-r2
  exit_code: 0
  verified_at: 2026-12-06T03:43:31Z
  ghi_chu: 37 ca, 37 đạt, 0 hỏng; 2519 giây (trần 2981), khe một mình khởi ở tải 2.06. Ba lượt trước trong run-log không phải kết quả:
    00:00:28Z vượt trần (tải 11–17; dòng ghi sau từ tom.log vì bộ chạy bị dừng cùng cây, exit_code null), 01:00:07Z mã 143 vượt trần
    (2982 giây, 30 đạt, 2 bị cắt, tải 11–17), 01:57:20Z mã 143 sau 103 giây (người chấm dừng theo lời GS nhường M5 cho HG1 E8).

## Known limits

- E18 (nửa cloud của AC-12) khai `status: not-run`: chạy sau gộp, áp DDL theo lời Mạnh và triển khai.
- E17 đo trên DB riêng lượt chép nguyên từ `oneinvest_may_thu`, không trên chính bản chép gốc.
- Postgres của M5 chạy với `/dev/shm` 64 MB: hai việc đọc nặng song song (E17 cùng trang dự án) làm trang ra lỗi «Không tải được dữ
  liệu». Giới hạn hạ tầng M5, không phải code.
- Suite log có tên nguồn thật trong ca test nên không đưa vào evidence (trừ suite app và ui_lint_rules đã soát sạch); chỉ ghi số ca ở trên.
  Log eval trong `evidence/cham-r2/` đã soát: 0 tên nguồn thật, 0 chuỗi kết nối.

## Ngoài hợp đồng

Xem `review-findings.md` mục «Ngoài hợp đồng — người quyết ở Gate 2» (năm mục mức thấp) và mục «Đính chính vòng 1».

### Re-pin lần 1 — 2026-12-06, do hoá cũ sau lấy main, ghim lại sau chữ ký (GS 07/12)
run_id: repin-20261206T200127Z-18434
sha: 9c70aa826aef35246626577367741cc2ffbe428f · suites: 8 lệnh exit 0 · evals: 16/16 eval máy đạt kỳ vọng · không chạy theo hồ sơ: E18 · ngoài làn máy: E9, E19

### Re-pin lần 2 — 2026-12-11, do lấy main 8d8efc62 (GT2), sửa 42703 __dien_tich__; E17 trên DB lượt oneinvest_suite_da13ui chép bản máy thu
run_id: repin-20261211T074629Z-49004
sha: 8cd3bc7c8981726c7ea936c1af9a6a00e2b36f09 · suites: 9 lệnh exit 0 · evals: 16/16 eval máy đạt kỳ vọng · không chạy theo hồ sơ: E18 · ngoài làn máy: E9, E19

### Re-pin lần 3 — 2026-12-11, do sửa test nạp offers-public trong before() (CI 714 đỏ 5 ca); E17 trên DB lượt oneinvest_suite_da13ui chép bản máy thu; DB lượt app_ui không có view offer_area_band (mẫu = bản chép may_thu)
run_id: repin-20261211T101700Z-15829
sha: 60fdc2b588aa300b0543f53302c0bcacdd521cd9 · suites: 9 lệnh exit 0 · evals: 16/16 eval máy đạt kỳ vọng · không chạy theo hồ sơ: E18 · ngoài làn máy: E9, E19 · chập chờn (đỏ lần đầu, đạt khi chạy lại): trang-du-an-invest E8
