---
schema_version: 2
feature_slug: data-api-lien-he-nguoi-ban-trong-tin
verdict: REJECT
failed_evals: [E4]
reason: mọi lệnh eval và suite thoát 0, nhưng soát mã thấy AC-4 sai («không gì → không khối và không tính hạn mức»): tin không tên, số lệch khuôn E.164 nhận khối rỗng và bị trừ một suất hạn mức; E4 không bắt vì tin mẫu số lệch khuôn duy nhất có tên (review-findings.md R2-1, đã sửa ở d259e1f56)
verified_by: phiên M5.MSA (chấm, chạy lệnh máy trên M5) + soát mã ngữ cảnh mới (tác tử riêng, chỉ đọc)
enforcement_mode: strict
bypass_used: false
verified_commit: 964c32be2a3ea224b2461970a7c6776858bafc42
human_signoff:
---

# Evidence Report: data-api-lien-he-nguoi-ban-trong-tin

Vòng 2, trên M5, sha 964c32be2 (sửa vòng 1 theo phán GS 05/12). Lượt chấm dựng lúc 2026-12-05T05:58:12Z (tên thư mục lượt), chờ
vòng 1 xong, chạy lệnh từ 07:32:17Z tới 07:45:28Z; bước chạy lại suite app_ui từ 07:46:25Z tới 07:56:22Z. Giờ từng lệnh lấy từ dòng
`# sha … bắt đầu …` và `# xong …` trong nhật ký (`evidence/s4-m5-r2/`).

Bước dựng tệp tham số S4 (`s4-args.mjs`) thoát 2 vì vòng ≥ 2 phải khai `--carry-anchor` hay `--no-carry`; tệp đó chỉ là phụ trợ, lượt
chạy lại trọn năm lệnh eval nên không mang kết quả eval nào từ vòng 1.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | FAIL |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | test | PASS |
| E8 | AC-8 | script | PASS |
| E8b | AC-8 | script | PASS |
| E8c | AC-8 | test | PASS |
| E9 | AC-9 | script | PASS |

E4 thoát 0 nhưng tính FAIL: tiêu chí AC-4 bị vi phạm ở một ca mà tin mẫu của eval không phủ (mục «Nguyên nhân REJECT»).

| Suite | Exit | Lượt |
|---|---|---|
| agent | 0 | vòng 1 |
| app | 0 | vòng 1 |
| ui_lint_rules | 0 | vòng 1 |
| portal_static | 0 | vòng 1 |
| pipeline_a | 0 | vòng 1 |
| pipeline_b | 0 | vòng 1 |
| pipeline_that | 0 | vòng 1 |
| app_ui | 0 | vòng 2 (chạy lại) |

Bảy suite mang từ vòng 1 (f28136489): diff 964c32be2 so f28136489 chỉ chạm `data-api/test/`, probe và `_acceptance/config.yaml`, không
suite nào có vùng ở đó. app_ui đỏ ở vòng 1 (ca đo giờ DC-AC-1 khi tải 15/22) nên không mang sang mà chạy lại: 1435 ca, 1421 đạt, 0 đỏ,
14 bỏ qua; tải lúc bắt đầu 6.35/7.42.

## Nguyên nhân REJECT (soát mã, đã đọc trong mã)

- `data-api/src/lib/lien-he.ts` `khoiLienHe` (tại 964c32be2): `if (!ten && !soGoc) return null;` xét số GỐC; số lệch khuôn bị đổi thành
  null ở dòng sau. Tin có `seller_name` NULL hay chỉ khoảng trắng và `seller_phone` lệch khuôn (vd `0911000006`) nhận khối
  `{memberFullName: null, memberPreferredPhone: null, phoneBasis: null}`, được đưa vào tập giành hạn mức và bị trừ một suất.
- Câu AC-4: «không gì → không khối và không tính hạn mức». Tin mẫu số lệch khuôn duy nhất của E4 (`b1-so-lech`) có tên, nên ca không
  tên + số lệch khuôn không được đo.
- Sửa ở d259e1f56: tính số đã kiểm khuôn trước, trả không khối khi không tên và không số đúng khuôn; thêm tin mẫu `b4-trong-lech`
  (tên khoảng trắng, số lệch khuôn) vào bảng tin của ca AC-4 (và ca AC-1, AC-2 dùng chung bảng). Dòng sổ d-20261205T075039Z-19.

## Evidence

- eval: E1
  run_id: m5-pb18-r2-20261205T055812Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb18
  verified_at: 2026-12-05T07:32:29Z
  output: |
    ✔ PB18-AC-1 khoá L3 nhận listAgent ở hai đường
    ℹ tests 7 · pass 7 · fail 0 — 11 s, tải 8.08/17.81 (evidence/s4-m5-r2/E1-7.log)

- eval: E2
  run_id: m5-pb18-r2-20261205T055812Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb18
  verified_at: 2026-12-05T07:32:29Z
  output: |
    ✔ PB18-AC-2 thiếu L3 hay chế độ mở không nhận (evidence/s4-m5-r2/E1-7.log)

- eval: E3
  run_id: m5-pb18-r2-20261205T055812Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb18
  verified_at: 2026-12-05T07:32:29Z
  output: |
    ✔ PB18-AC-3 hạn mức tin có liên hệ (evidence/s4-m5-r2/E1-7.log)

- eval: E4
  run_id: m5-pb18-r2-20261205T055812Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb18
  verified_at: 2026-12-05T07:32:29Z
  output: |
    ✔ PB18-AC-4 phoneBasis và dạng liên hệ (evidence/s4-m5-r2/E1-7.log)
    FAIL theo soát mã: ca «không tên + số lệch khuôn» không có trong tin mẫu, mã trả khối rỗng và trừ hạn mức (review-findings.md R2-1)

- eval: E5
  run_id: m5-pb18-r2-20261205T055812Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb18
  verified_at: 2026-12-05T07:32:29Z
  output: |
    ✔ PB18-AC-5 trường cấm và tin ẩn (evidence/s4-m5-r2/E1-7.log)

- eval: E6
  run_id: m5-pb18-r2-20261205T055812Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb18
  verified_at: 2026-12-05T07:32:29Z
  output: |
    ✔ PB18-AC-6 lỗi đếm thì không lộ (evidence/s4-m5-r2/E1-7.log)

- eval: E7
  run_id: m5-pb18-r2-20261205T055812Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb18
  verified_at: 2026-12-05T07:32:29Z
  output: |
    ✔ PB18-AC-7 hợp đồng (evidence/s4-m5-r2/E1-7.log)

- eval: E8
  run_id: m5-pb18-r2-20261205T055812Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pb18_all
  verified_at: 2026-12-05T07:45:28Z
  output: |
    nap-141: đã nạp 141 vào oneinvest_suite_pb18all_15943; bảng khách có mặt 4/4
    ℹ tests 85 · pass 85 · fail 0 — 672 s trên DB lượt `--chay` (bản chép có dữ liệu), tải 8.24/14.77 (evidence/s4-m5-r2/E8.log)

- eval: E8b
  run_id: m5-pb18-r2-20261205T055812Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.dapi_smp_route
  verified_at: 2026-12-05T07:34:15Z
  output: |
    chieu-do: bo-khuc-pb8 → 4 route trả 500 (đúng); seed-chay-lai: 6 bảng giữ nguyên số dòng
    moi-route: đạt — 16 s (evidence/s4-m5-r2/E8b.log)

- eval: E8c
  run_id: m5-pb18-r2-20261205T055812Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.data_api
  verified_at: 2026-12-05T07:32:18Z
  output: |
    cd data-api && npm run typecheck — thoát 0, 1 s (evidence/s4-m5-r2/E8c.log)

- eval: E9
  run_id: m5-pb18-r2-20261205T055812Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pb18_pha
  verified_at: 2026-12-05T07:33:59Z
  output: |
    {"o":"goc","rc":0,"dat":true} · bảy ô phá (bo-l3, bo-tran, doc-sao, s02-lot, sai-can-cu, khong-khoa-khach, bo-tran-chi-tiet) rc 1, ca_do đúng
    pha: đủ 8 ô; cây nguồn không đổi — 90 s (evidence/s4-m5-r2/E9.log)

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

## Việc cho vòng 3

- Chạy lại năm lệnh eval tại d259e1f56 (diff chạm `data-api/src/lib/lien-he.ts` và `data-api/test/lien-he-nguoi-ban.test.ts`, trong
  paths của E1–E9).
- Chiều đỏ của bản sửa: test mới chạy trên `lien-he.ts` của 964c32be2 phải đỏ ở ca AC-4.
- Suite: diff chỉ chạm `data-api/`, không suite nào có vùng ở đó — mang tám suite như bảng trên.
