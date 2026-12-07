---
schema_version: 2
feature_slug: data-api-lien-he-nguoi-ban-trong-tin
verdict: PASS
failed_evals: []
reason: mọi lệnh eval thoát 0 tại d259e1f56; bản sửa R2-1 (AC-4) có chiều đỏ — test mới trên lien-he.ts cũ đỏ ở ca AC-4; tám suite xanh (bảy từ vòng 1, app_ui chạy lại ở vòng 2), diff từ đó chỉ chạm data-api
verified_by: phiên M5.MSA (chấm, chạy lệnh máy trên M5) + soát mã ngữ cảnh mới vòng 2 (tác tử riêng, chỉ đọc)
enforcement_mode: strict
bypass_used: false
verified_commit: 95478c8770feb9645536e2298b99f993ec231213
human_signoff: Mạnh 2026-12-05
---

# Evidence Report: data-api-lien-he-nguoi-ban-trong-tin

Vòng 3 (vòng cuối trong trần), trên M5, sha d259e1f56. Lượt chấm dựng lúc 2026-12-05T07:51:37Z (tên thư mục lượt), chờ bước app_ui của
vòng 2 xong, chạy lệnh từ 07:57:41Z tới 08:09:50Z. Giờ từng lệnh lấy từ dòng `# sha … bắt đầu …` và `# xong …` trong nhật ký
(`evidence/s4-m5-r3/`). Năm lệnh eval chạy lại trọn, không mang kết quả eval nào từ vòng trước.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | test | PASS |
| E8 | AC-8 | script | PASS |
| E8b | AC-8 | script | PASS |
| E8c | AC-8 | test | PASS |
| E9 | AC-9 | script | PASS |

| Suite | Exit | Lượt |
|---|---|---|
| agent | 0 | vòng 1 (f28136489) |
| app | 0 | vòng 1 |
| ui_lint_rules | 0 | vòng 1 |
| portal_static | 0 | vòng 1 |
| pipeline_a | 0 | vòng 1 |
| pipeline_b | 0 | vòng 1 |
| pipeline_that | 0 | vòng 1 |
| app_ui | 0 | vòng 2 (964c32be2, chạy lại) |

Suite mang sang: diff d259e1f56 so f28136489 chỉ chạm `data-api/` (src, test), probe, `_acceptance/` và `_acceptance/config.yaml`; không
suite nào có vùng ở `data-api/`. app_ui đỏ ở vòng 1 (ca đo giờ DC-AC-1 khi tải 15/22), chạy lại ở vòng 2 tải 6.35: 1421 đạt, 0 đỏ.

## Chiều đỏ của bản sửa R2-1

Trước năm lệnh eval, lượt chép `data-api/src/lib/lien-he.ts` của 964c32be2 đè lên cây, chạy lệnh của E1–E7, rồi trả tệp về (cây sạch,
kiểm bằng `git status`). Kết quả: thoát 1 (`evidence/s4-m5-r3/chieu-do-R2-1.log`):

- PB18-AC-4: «PB18 phoneBasis sai: khong-gi có khối | PB18 phoneBasis sai: tin không liên hệ bị tính hạn mức» — đúng hai vế của câu
  AC-4 mà lỗi phạm.
- PB18-AC-1: «b4-trong-lech trang có khối khi không liên hệ | … chi-tiet có khối khi không liên hệ»; PB18-AC-2: «đối chứng L3 không có
  khối» (đếm khối lệch vì tin b4 có khối). Ba ca khác xanh.

Trên mã đã sửa, cùng lệnh xanh 7/7 (E1–E7).

## Evidence

- eval: E1
  run_id: m5-pb18-r3-20261205T075137Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb18
  verified_at: 2026-12-05T07:58:02Z
  output: |
    ✔ PB18-AC-1 khoá L3 nhận listAgent ở hai đường
    ℹ tests 7 · pass 7 · fail 0 — 9 s, tải 5.93/10.85 (evidence/s4-m5-r3/E1-7.log)

- eval: E2
  run_id: m5-pb18-r3-20261205T075137Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb18
  verified_at: 2026-12-05T07:58:02Z
  output: |
    ✔ PB18-AC-2 thiếu L3 hay chế độ mở không nhận (evidence/s4-m5-r3/E1-7.log)

- eval: E3
  run_id: m5-pb18-r3-20261205T075137Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb18
  verified_at: 2026-12-05T07:58:02Z
  output: |
    ✔ PB18-AC-3 hạn mức tin có liên hệ (evidence/s4-m5-r3/E1-7.log)

- eval: E4
  run_id: m5-pb18-r3-20261205T075137Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb18
  verified_at: 2026-12-05T07:58:02Z
  output: |
    ✔ PB18-AC-4 phoneBasis và dạng liên hệ — gồm tin mẫu b4-trong-lech (tên trống, số lệch khuôn: không khối, không tính hạn mức)
    chiều đỏ: cùng lệnh trên lien-he.ts cũ thoát 1 ở ca này (evidence/s4-m5-r3/chieu-do-R2-1.log)

- eval: E5
  run_id: m5-pb18-r3-20261205T075137Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb18
  verified_at: 2026-12-05T07:58:02Z
  output: |
    ✔ PB18-AC-5 trường cấm và tin ẩn (evidence/s4-m5-r3/E1-7.log)

- eval: E6
  run_id: m5-pb18-r3-20261205T075137Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb18
  verified_at: 2026-12-05T07:58:02Z
  output: |
    ✔ PB18-AC-6 lỗi đếm thì không lộ (evidence/s4-m5-r3/E1-7.log)

- eval: E7
  run_id: m5-pb18-r3-20261205T075137Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb18
  verified_at: 2026-12-05T07:58:02Z
  output: |
    ✔ PB18-AC-7 hợp đồng (evidence/s4-m5-r3/E1-7.log)

- eval: E8
  run_id: m5-pb18-r3-20261205T075137Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pb18_all
  verified_at: 2026-12-05T08:09:50Z
  output: |
    nap-141: đã nạp 141 vào oneinvest_suite_pb18all_96249; bảng khách có mặt 4/4
    ℹ tests 85 · pass 85 · fail 0 — 616 s trên DB lượt `--chay` (bản chép có dữ liệu), tải 7.34/9.77 (evidence/s4-m5-r3/E8.log)

- eval: E8b
  run_id: m5-pb18-r3-20261205T075137Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.dapi_smp_route
  verified_at: 2026-12-05T07:59:34Z
  output: |
    moi-route: đạt — 12 s (evidence/s4-m5-r3/E8b.log)

- eval: E8c
  run_id: m5-pb18-r3-20261205T075137Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.data_api
  verified_at: 2026-12-05T07:57:52Z
  output: |
    cd data-api && npm run typecheck — thoát 0 (evidence/s4-m5-r3/E8c.log)

- eval: E9
  run_id: m5-pb18-r3-20261205T075137Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pb18_pha
  verified_at: 2026-12-05T07:59:22Z
  output: |
    pha: đủ 8 ô; cây nguồn không đổi — 80 s (evidence/s4-m5-r3/E9.log)

### Lệnh suite (hồi quy)

- cmd: config:executors.suite.agent
  run_id: m5-pb18-r1-20261205T033048Z
  exit_code: 0
  verified_at: 2026-12-05T05:56:48Z

- cmd: config:executors.suite.app
  run_id: m5-pb18-r1-20261205T033048Z
  exit_code: 0
  verified_at: 2026-12-05T05:59:15Z

- cmd: config:executors.suite.ui_lint_rules
  run_id: m5-pb18-r1-20261205T033048Z
  exit_code: 0
  verified_at: 2026-12-05T05:59:16Z

- cmd: config:executors.suite.portal_static
  run_id: m5-pb18-r1-20261205T033048Z
  exit_code: 0
  verified_at: 2026-12-05T05:59:17Z

- cmd: config:executors.suite.pipeline_a
  run_id: m5-pb18-r1-20261205T033048Z
  exit_code: 0
  verified_at: 2026-12-05T06:12:17Z

- cmd: config:executors.suite.pipeline_b
  run_id: m5-pb18-r1-20261205T033048Z
  exit_code: 0
  verified_at: 2026-12-05T06:14:31Z

- cmd: config:executors.suite.pipeline_that
  run_id: m5-pb18-r1-20261205T033048Z
  exit_code: 0
  verified_at: 2026-12-05T07:18:30Z

- cmd: config:executors.suite.app_ui
  run_id: m5-pb18-r2-20261205T055812Z
  exit_code: 0
  verified_at: 2026-12-05T07:56:22Z

## Treo cho Cổng 2 (sổ quyết định)

- d-20261205T055647Z-16: lối A — API1-AC-5 miễn đúng `listAgent`, PB2-AC-10c thêm nhánh khoá tuỳ chọn; «sửa ca API1-AC-5 và PB2-AC-10c
  của hồ sơ đã ký». Mạnh bác thì về lối B.
- d-20261205T055647Z-17: E8 đo trên `db-thu.sh --chay` có nạp 141 thay vì cụm trống; sau khi #663 vào main chạy lại E8 một lần.
- d-20261205T055647Z-18: đề nghị đổi chữ AC-8 «cụm dùng một lần» thành «DB lượt dùng một lần (bản chép có dữ liệu)».

Ngoài hợp đồng: năm mục ở `review-findings.md` (một medium đề xuất hợp đồng mới, bốn low đề xuất Known limits).

### Re-pin lần 1 — 2026-12-06, do hoá cũ do #719 sửa chữ PB5 và test PB18 (GS 06/12)
run_id: repin-20261206T111106Z-42432
sha: 95478c8770feb9645536e2298b99f993ec231213 · suites: 8 lệnh exit 0 · evals: 11/11 eval máy đạt kỳ vọng · chập chờn (đỏ lần đầu, đạt khi chạy lại): suite 3/8
