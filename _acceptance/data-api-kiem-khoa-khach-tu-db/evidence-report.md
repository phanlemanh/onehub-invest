---
schema_version: 2
feature_slug: data-api-kiem-khoa-khach-tu-db
verdict: PASS
failed_evals: []
reason:
verified_by: phiên M5.MSA (chạy lệnh máy trên M5) + soát mã ngữ cảnh mới (tác tử riêng, chỉ đọc diff, hợp đồng, evals)
enforcement_mode: strict
bypass_used: false
verified_commit: 4306406c82406fd42f9c58f1c2fd7a915282efef
human_signoff: Mạnh 2026-12-05
---

# Evidence Report: data-api-kiem-khoa-khach-tu-db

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
| E8d | AC-8 | script | PASS |
| E8e | AC-8 | test | PASS |
| E9 | AC-9 | script | PASS |

Vòng 1, chạy trên M5 ở worktree tách riêng, cây sạch, tuần tự, đúng sha ghi ở từng log. Giờ, mã thoát, tải lúc bắt đầu của mọi lệnh:
`evidence/s4-m5/thoi-gian-ma-thoat.md`. Không còn DB thử `oneinvest_suite_pb14%` hay `dapi_smp_route` nào sau lượt.

## Evidence

- eval: E1
  run_id: m5-data-api-kiem-khoa-khach-tu-db-pb14-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb14
  verified_at: 2026-12-04T15:15:46Z
  output: |
    ✔ PB14-AC-1 khoá hợp lệ qua mọi đường, DB chỉ giữ băm
    (log: evidence/s4-m5/pb14.txt)

- eval: E2
  run_id: m5-data-api-kiem-khoa-khach-tu-db-pb14-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb14
  verified_at: 2026-12-04T15:15:46Z
  output: |
    ✔ PB14-AC-2 ma trận lớp 6 × 16
    (log: evidence/s4-m5/pb14.txt)

- eval: E3
  run_id: m5-data-api-kiem-khoa-khach-tu-db-pb14-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb14
  verified_at: 2026-12-04T15:15:46Z
  output: |
    ✔ PB14-AC-3 khoá không dùng được và thoả thuận
    (log: evidence/s4-m5/pb14.txt)

- eval: E4
  run_id: m5-data-api-kiem-khoa-khach-tu-db-pb14-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb14
  verified_at: 2026-12-04T15:15:46Z
  output: |
    PB14 AC-4 thu-hoi: 30.2 s
    PB14 AC-4 khach-disabled: 30.2 s
    PB14 AC-4 dong-thoa-thuan: 30.2 s
    ✔ PB14-AC-4 thu hồi, tắt khách, đóng thoả thuận có hiệu lực ≤ 60 s
    (log: evidence/s4-m5/pb14.txt)

- eval: E5
  run_id: m5-data-api-kiem-khoa-khach-tu-db-pb14-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb14
  verified_at: 2026-12-04T15:15:46Z
  output: |
    ✔ PB14-AC-5 kho khoá hỏng thì đóng
    (log: evidence/s4-m5/pb14.txt)

- eval: E6
  run_id: m5-data-api-kiem-khoa-khach-tu-db-pb14-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb14
  verified_at: 2026-12-04T15:15:46Z
  output: |
    PB14 AC-6: 64 ô — mở 4, đòi khoá 14, cấu hình sai 46; 12 đường /v1
    ✔ PB14-AC-6 ma trận môi trường 64 ô
    ✔ PB14-AC-6b NODE_ENV viết hoa hay có khoảng trắng không phải môi trường mở
    ✔ PB14-AC-6c đọc biến ở mỗi lời gọi
    ✔ PB14-AC-6d index.ts: cấu hình sai và kho khoá vắng không khởi động
    (log: evidence/s4-m5/pb14.txt)

- eval: E7
  run_id: m5-data-api-kiem-khoa-khach-tu-db-pb14-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb14
  verified_at: 2026-12-04T15:15:46Z
  output: |
    ✔ PB14-AC-7 không lộ giá trị DATA_API_KEYS
    ✔ PB14-AC-7 không lộ khoá; khuôn khoá
    (dòng đối chứng in khoá thử của cụm dùng một lần — đã che trong log commit)
    (log: evidence/s4-m5/pb14.txt)

- eval: E8
  run_id: m5-data-api-kiem-khoa-khach-tu-db-pb14_all-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pb14_all
  verified_at: 2026-12-04T15:44:11Z
  output: |
    ℹ tests 64 · pass 64 · fail 0 · skipped 0 (test/*.test.ts trên cụm dùng một lần có 141)
    (log: evidence/s4-m5/pb14_all.txt)

- eval: E8b
  run_id: m5-data-api-kiem-khoa-khach-tu-db-dapi_smp_route-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.dapi_smp_route
  verified_at: 2026-12-04T15:28:51Z
  output: |
    moi-route: 19 lời gọi trên 12 đường openapi; route trả 500: 0; sai mã: 0
    moi-route: đạt
    (log: evidence/s4-m5/dapi_smp_route.txt)

- eval: E8c
  run_id: m5-data-api-kiem-khoa-khach-tu-db-data_api-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.data_api
  verified_at: 2026-12-04T15:15:47Z
  output: |
    npm run typecheck thoát 0
    (log: evidence/s4-m5/data_api.txt)

- eval: E8d
  run_id: m5-data-api-kiem-khoa-khach-tu-db-pb14_tai_lieu-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pb14_tai_lieu
  verified_at: 2026-12-04T15:15:47Z
  output: |
    tai-lieu: 4 tệp không còn DATA_API_KEYS ngoài dòng báo đã bỏ; có DATA_API_AUTH và khoa:tao; 0 tệp probe của hồ sơ khác đổi (gốc 8d5b77da5, 16 tệp đổi); chiều đỏ README và probe đều đỏ
    (log: evidence/s4-m5/pb14_tai_lieu.txt)

- eval: E8e
  run_id: m5-data-api-kiem-khoa-khach-tu-db-pb14-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb14
  verified_at: 2026-12-04T15:15:46Z
  output: |
    ✔ PB14-AC-8 ngữ cảnh apiKey
    (log: evidence/s4-m5/pb14.txt)

- eval: E9
  run_id: m5-data-api-kiem-khoa-khach-tu-db-pb14_pha-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pb14_pha
  verified_at: 2026-12-04T15:28:40Z
  output: |
    goc xanh; 10 ô phá đều đỏ đúng (bo-thu-hoi, bo-het-han, bo-hieu-luc, bo-lop, chan-sau, nuot-loi, dem-lau, so-chuoi, bo-khach-tat, in-khoa: rc 1, ca_do true, thieu [])
    pha: đủ 11 ô; cây nguồn không đổi
    (log: evidence/s4-m5/pb14_pha.txt)

Suite của kho ở 9c69dcde2 (thoát 0, tuần tự): agent 431 · 0 · 1; app (tsc + lint) 0 lỗi; app_ui 1338 · 0 · 12; pipeline_a 445 · 0 · 17;
pipeline_b 909 · 0 · 2; pipeline_that 37 · 0 · 0 (4666 s); ui_lint_rules, portal_static thoát 0 (chạy 18:30Z theo ngưỡng mới của GS).

## Known limits

- Hai mục low trong hợp đồng ở `review-findings.md`: đối chứng dương AC-2 chỉ đòi một ô có bộ đếm truy vấn > 0, không đòi mọi ô được
  trao lớp; AC-7 chưa soát stdout/stderr của `src/index.ts` với khoá thật đã băm trong DB.

## Ngoài hợp đồng

Ba mục ở `review-findings.md` (mục «Ngoài hợp đồng — người quyết ở Gate 2»): lời gọi chưa xác thực vẫn tra DB và đẩy khoá của khách
thật ra khỏi bộ đệm (medium, đề xuất new-contract); DB treo thì lời gọi treo theo (low, known-limits); ca PB12 «khoá sai» thành ca
«không khoá» (low, known-limits).

## Analyst

Không đo A/B trên baseline: các eval là ca mới của hàng. Phân biệt bằng chiều đỏ chạy trong cùng lượt: E9 cấy mười lỗi vào bản chép
tạm (bỏ thu hồi, bỏ hết hạn, bỏ hiệu lực thoả thuận, bỏ lớp, chặn sau handler, nuốt lỗi kho khoá, đệm lâu, so chuỗi env, bỏ khách tắt,
in khoá) — mỗi ô đỏ đúng ca và đúng thông điệp ghim, bản gốc xanh, cây nguồn không đổi; E8d cấy vào bản chép README và probe hồ sơ
khác, cả hai đỏ; E8b có bốn chiều đỏ của probe PB8.

## Variance

none — mỗi eval một lượt tính ở vòng 1.

## Iterations

Round 1: PASS ở 9c69dcde2. Lượt đầu (trước 15:14Z) chờ tải < 6 mà không chạy lệnh nào (tải M5 khoảng 14), dừng tay theo ngưỡng mới của GS —
không tính. Lượt tính 15:14:51Z → 16:14:49Z + pipeline_that tới 17:32Z; ui_lint_rules, portal_static dời sau VH1b theo ngưỡng hạng 2
của GS, chạy 18:30Z.

### Re-pin lần 1 — 2026-12-06, do hoá cũ do lấy main vào nhánh (GS 06/12, main 5aab68f4 có PB13, #707)
run_id: repin-20261206T041351Z-17021
sha: 4306406c82406fd42f9c58f1c2fd7a915282efef · suites: 8 lệnh exit 0 · evals: 13/13 eval máy đạt kỳ vọng
