---
schema_version: 2
feature_slug: data-api-lien-he-nguoi-ban-trong-tin
verdict: REJECT
failed_evals: [E8, E9, SUITE-app_ui]
reason: E8 thoát 1 (9 ca của bộ test data-api chung — 7 ca cần dữ liệu đỏ trên cụm trống, PB2-AC-10c và API1-AC-5 đỏ vì listAgent mới ở openapi); E9 thoát 1 (ô goc của probe phá thiếu pipeline/mappings.yaml trong bản chép); suite app_ui thoát 1 ở ca đo giờ DC-AC-1 khi M5 quá tải
verified_by: phiên M5.MSA (chấm, chạy lệnh máy trên M5)
enforcement_mode: strict
bypass_used: false
verified_commit: f28136489d6ef7a8a1d2cd9e8d84367060b021b9
human_signoff:
---

# Evidence Report: data-api-lien-he-nguoi-ban-trong-tin

Vòng 1, trên M5, sha f28136489. Lượt chấm dựng lúc 2026-12-05T03:30:48Z (tên thư mục lượt), chờ GC3 E6 xong, bắt đầu chạy lệnh lúc
05:47:58Z, xong lúc 07:30:28Z. Giờ từng lệnh lấy từ dòng `# sha … bắt đầu …` và `# xong …` trong nhật ký (`evidence/s4-m5-r1/`). Tải M5
(1′/5′) ghi cạnh từng lệnh.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | test | PASS |
| E8 | AC-8 | script | FAIL |
| E8b | AC-8 | script | PASS |
| E8c | AC-8 | test | PASS |
| E9 | AC-9 | script | FAIL |

E1–E7 dùng chung một lệnh (`executors.test.pb18`): 7 ca, 7 đạt.

| Suite | Exit |
|---|---|
| agent | 0 |
| app | 0 |
| ui_lint_rules | 0 |
| portal_static | 0 |
| pipeline_a | 0 |
| pipeline_b | 0 |
| pipeline_that | 0 |
| app_ui | 1 |

## Nguyên nhân đỏ (đã đọc trong nhật ký)

- **E8** — `bash db/db-thu.sh oneinvest_suite_pb18all --chay-trong … test/*.test.ts`: 85 ca, 76 đạt, 9 đỏ.
  - Bảy ca cần dữ liệu tin, căn, toà: PB4-AC-1..4 («PB4 không có tin để cấy: sale (200, 0 tin)»), DRL-PB6 («DB thử không có toà nào có
    căn»), PB20-AC-1, PB20-AC-2 («tập rỗng, đối chứng dương hỏng»). Cụm `--chay-trong` dựng từ migration, không có dữ liệu. Các ca này
    không do PB18 gây ra; phép đo của E8 chọn sai loại DB.
  - Hai ca do PB18: PB2-AC-10c («AC-10 openapi lệch hợp đồng: listAgent») và API1-AC-5 («API1 Listing (L2) mang khoá liên hệ người bán:
    openapi:listAgent»). Lược đồ Listing ở openapi thêm `listAgent` (chỉ khoá L3 nhận), hai ca của hồ sơ đã ký coi mọi khoá mới là lệch.
- **E9** — probe phá `probes/pha.mjs`: ô `goc` (cây gốc, phải đạt) đỏ ở PB18-AC-7 với `ENOENT … pipeline/mappings.yaml` trong bản chép
  tạm. Bản chép của probe thiếu `pipeline/mappings.yaml` và `data-api/README.md` mà ca AC-7 đọc. Lỗi ở bản chép của probe, không ở mã
  sản phẩm (E7 trên cây thật đạt).
- **SUITE-app_ui** — 1435 ca, 1420 đạt, 1 đỏ, 14 bỏ qua. Ca đỏ: DC-AC-1 «thời gian thật — 600 trên DB local thật trong giao dịch
  ROLLBACK»: «600 chạy trung vị 45.2 giây > 45 (lần đo: 31.1, 259.5, 45.2)». Tải lúc bắt đầu 8.09/10.44, lúc xong 15.73/22.62. Diff PB18
  so main e074eda74 không chạm `app/` (ngoài vùng app chỉ `pipeline/mappings.yaml`, 7 dòng). Đây là ca đo giờ đỏ khi máy quá tải; không
  mang suite đỏ sang vòng sau — vòng 2 chạy lại app_ui.

## Evidence

- eval: E1
  run_id: m5-pb18-r1-20261205T033048Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb18
  verified_at: 2026-12-05T05:48:12Z
  output: |
    ✔ PB18-AC-1 khoá L3 nhận listAgent ở hai đường
    ℹ tests 7 · pass 7 · fail 0 — 13 s, tải 8.26/7.66 (evidence/s4-m5-r1/E1-7.log)

- eval: E2
  run_id: m5-pb18-r1-20261205T033048Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb18
  verified_at: 2026-12-05T05:48:12Z
  output: |
    ✔ PB18-AC-2 thiếu L3 hay chế độ mở không nhận (evidence/s4-m5-r1/E1-7.log)

- eval: E3
  run_id: m5-pb18-r1-20261205T033048Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb18
  verified_at: 2026-12-05T05:48:12Z
  output: |
    ✔ PB18-AC-3 hạn mức tin có liên hệ (evidence/s4-m5-r1/E1-7.log)

- eval: E4
  run_id: m5-pb18-r1-20261205T033048Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb18
  verified_at: 2026-12-05T05:48:12Z
  output: |
    ✔ PB18-AC-4 phoneBasis và dạng liên hệ (evidence/s4-m5-r1/E1-7.log)

- eval: E5
  run_id: m5-pb18-r1-20261205T033048Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb18
  verified_at: 2026-12-05T05:48:12Z
  output: |
    ✔ PB18-AC-5 trường cấm và tin ẩn (evidence/s4-m5-r1/E1-7.log)

- eval: E6
  run_id: m5-pb18-r1-20261205T033048Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb18
  verified_at: 2026-12-05T05:48:12Z
  output: |
    ✔ PB18-AC-6 lỗi đếm thì không lộ (evidence/s4-m5-r1/E1-7.log)

- eval: E7
  run_id: m5-pb18-r1-20261205T033048Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb18
  verified_at: 2026-12-05T05:48:12Z
  output: |
    ✔ PB18-AC-7 hợp đồng (evidence/s4-m5-r1/E1-7.log)

- eval: E8
  run_id: m5-pb18-r1-20261205T033048Z
  exit_code: 1
  baseline: n-a
  verifier: config:executors.script.pb18_all
  verified_at: 2026-12-05T05:51:02Z
  output: |
    ✖ PB4-AC-1..4, DRL-PB6, PB20-AC-1, PB20-AC-2 (cụm trống, không có tin để cấy)
    ✖ PB2-AC-10c openapi và version — AC-10 openapi lệch hợp đồng: listAgent
    ✖ API1-AC-5 lớp L2 — API1 Listing (L2) mang khoá liên hệ người bán: openapi:listAgent
    ℹ tests 85 · pass 76 · fail 9 — 69 s, tải 10.05/9.06 (evidence/s4-m5-r1/E8.log)

- eval: E8b
  run_id: m5-pb18-r1-20261205T033048Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.dapi_smp_route
  verified_at: 2026-12-05T05:48:52Z
  output: |
    moi-route: 19 lời gọi trên 12 đường openapi; route trả 500: 0; sai mã: 0
    chieu-do: bo-khuc-pb8 → 4 route trả 500 (đúng); seed-chay-lai: 6 bảng giữ nguyên số dòng
    moi-route: đạt — 27 s, tải 11.01/8.37 (evidence/s4-m5-r1/E8b.log)

- eval: E8c
  run_id: m5-pb18-r1-20261205T033048Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.data_api
  verified_at: 2026-12-05T05:47:59Z
  output: |
    cd data-api && npm run typecheck — thoát 0, 1 s (evidence/s4-m5-r1/E8c.log)

- eval: E9
  run_id: m5-pb18-r1-20261205T033048Z
  exit_code: 1
  baseline: n-a
  verifier: config:executors.script.pb18_pha
  verified_at: 2026-12-05T05:48:25Z
  output: |
    {"o":"goc","rc":1,"dat":false}
    ✖ PB18-AC-7 hợp đồng — ENOENT … <tmp>/pb18-pha-…/pipeline/mappings.yaml
    pha: ô goc sai — 13 s, tải 9.30/7.92 (evidence/s4-m5-r1/E9.log)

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
  run_id: m5-pb18-r1-20261205T033048Z
  exit_code: 1
  verified_at: 2026-12-05T07:30:27Z

## Việc cho vòng 2 (GS phán 05/12)

- E8: đo trên `db-thu.sh --chay` (bản chép có dữ liệu), nạp migration 141 vào DB lượt trước (`probes/nap-141.mjs`); không sửa câu AC-8,
  đề xuất đổi câu thành mục Treo riêng.
- PB2-AC-10c, API1-AC-5: lối A — giữ `listAgent` ở lược đồ Listing, mô tả «chỉ khoá lớp L3»; API1-AC-5 miễn đúng `listAgent`; PB2-AC-10c
  thêm nhánh khoá tuỳ chọn; ca chạy thật chứng L2 không nhận listAgent là PB18-AC-2. Ghi Treo «sửa ca API1-AC-5 và PB2-AC-10c của hồ sơ đã
  ký» lên thẻ Cổng 2; Mạnh bác thì về lối B.
- E9: probe chép thêm `data-api/README.md`, `pipeline/mappings.yaml`.
- app_ui: chạy lại ở vòng 2, không mang suite đỏ.
