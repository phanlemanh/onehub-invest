---
schema_version: 2
feature_slug: ops-khach-api
verdict: PASS
failed_evals: []
reason:
verified_by: phiên M5.MSA (chạy lệnh máy và chụp E8 trên M5, đọc từng ảnh) + soát mã ngữ cảnh mới (tác tử riêng, chỉ đọc hợp đồng, evals, thiết kế, diff)
enforcement_mode: strict
bypass_used: false
verified_commit: d44c0153b2320b20529697019bc5860ae5681bcb
human_signoff: Mạnh 2026-12-05
---

# Evidence Report: ops-khach-api

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | test | PASS |
| E8 | AC-8 | ui-check | PASS |
| E9 | AC-9 | test | PASS |
| E9b | AC-9 | script | PASS |
| E9c | AC-9 | test | PASS |
| E9d | AC-9 | script | PASS |

Vòng 2, chạy trên M5 ở worktree tách riêng, cây sạch, tuần tự, đúng sha ghi ở từng log; ngưỡng tải hạng 2. Giờ, mã thoát, tải lúc
bắt đầu của mọi lệnh: `evidence/s4-m5-r2/thoi-gian-ma-thoat.md`. Tám suite của `feature_loop.suite_keys` đều chạy (bọc
`suite-neu-doi` không bỏ qua suite nào) và mã 0. E1–E7 chạy trên cụm PostGIS dùng một lần dựng từ migration (có 141).

E8 chụp trên M5 bằng dev server cổng 3460 nối cụm dùng một lần (`db-thu.sh --chay-trong`), dữ liệu giả, tài khoản owner thử; thư
điện tử đăng nhập và khoá mới che trong ảnh. Lỗi đọc, lỗi ghi, kho chưa dựng, đang tải dựng bằng cách tạm đổi tên cột, bảng hay khoá
bảng trên cụm, khôi phục trước ảnh kế. Vai owner, admin đặt bằng SQL trên cụm (lệnh tạo tài khoản thử chỉ nhận admin, viewer, ops).
Bộ chụp đặt ở `probes/e8-chay.sh`, `probes/e8-trong.sh`, `probes/e8-chup.mjs`; lượt này chạy bản chép cùng logic, khác dòng kiểm máy.
Sau lượt: dev server tắt theo cổng, cụm huỷ, cây sạch. Lượt chụp đầu (21:51:26Z) thoát 1 không ảnh — Turbopack không đọc được
`node_modules` dạng symlink; lượt hai thay bằng bản clone và đạt.

## Evidence

- eval: E1
  run_id: m5-ops-khach-api-pb16-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb16
  verified_at: 2026-12-04T20:19:51Z
  output: |
    ✔ PB16-AC-1 tạo khách nội bộ đầu tiên, ô đếm, mặc định, đầu vào sai
    ℹ tests 7 · pass 7 · fail 0 · skipped 0 — bay-ca: 7/7 đúng tên, skipped 0
    (log: evidence/s4-m5-r2/pb16.txt)

- eval: E2
  run_id: m5-ops-khach-api-pb16-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb16
  verified_at: 2026-12-04T20:19:51Z
  output: |
    ✔ PB16-AC-2 khoá hiện một lần, audit bảy hành động
    ℹ tests 7 · pass 7 · fail 0 · skipped 0
    (log: evidence/s4-m5-r2/pb16.txt)

- eval: E3
  run_id: m5-ops-khach-api-pb16-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb16
  verified_at: 2026-12-04T20:19:51Z
  output: |
    ✔ PB16-AC-3 vai × hành động 5 × 8
    ℹ tests 7 · pass 7 · fail 0 · skipped 0
    (log: evidence/s4-m5-r2/pb16.txt)

- eval: E4
  run_id: m5-ops-khach-api-pb16-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb16
  verified_at: 2026-12-04T20:19:51Z
  output: |
    ✔ PB16-AC-4 thu hồi, xoay, khoá của khách khác
    ℹ tests 7 · pass 7 · fail 0 · skipped 0
    (log: evidence/s4-m5-r2/pb16.txt)

- eval: E5
  run_id: m5-ops-khach-api-pb16-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb16
  verified_at: 2026-12-04T20:19:51Z
  output: |
    ✔ PB16-AC-5 sửa thoả thuận và đầu vào sai
    ℹ tests 7 · pass 7 · fail 0 · skipped 0
    (log: evidence/s4-m5-r2/pb16.txt)

- eval: E6
  run_id: m5-ops-khach-api-pb16-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb16
  verified_at: 2026-12-04T20:19:51Z
  output: |
    ✔ PB16-AC-6 lượt dùng hôm nay, tắt và bật khách
    ℹ tests 7 · pass 7 · fail 0 · skipped 0
    (log: evidence/s4-m5-r2/pb16.txt)

- eval: E7
  run_id: m5-ops-khach-api-pb16-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb16
  verified_at: 2026-12-04T20:19:51Z
  output: |
    ✔ PB16-AC-7 kho chưa dựng
    ℹ tests 7 · pass 7 · fail 0 · skipped 0
    (log: evidence/s4-m5-r2/pb16.txt)

- eval: E8
  run_id: m5-ops-khach-api-e8-r2
  exit_code: 0
  verifier: _acceptance/ops-khach-api/probes/e8-chay.sh
  verified_at: 2026-12-04T22:00:29Z
  screenshot: evidence/E8-01-rong-owner-1440.png … evidence/E8-16-admin-390.png (16 ảnh; mô tả: evidence/s4-m5-r2/e8-anh.json)
  observed: |
    Đang tải (E8-13): Skeleton theo bố cục — đầu trang, khung bảng năm dòng.
    Lỗi đọc (E8-11): Alert «Không tải được danh sách khách API», mã lỗi, nút «Thử lại».
    Kho chưa dựng (E8-12): Alert «Kho khách API chưa dựng ở đây», không nút «Thêm khách» hay nút ghi nào.
    Lỗi ghi (E8-03): route trả 500 (console); hộp «Thêm khách» vẫn mở, ba ô giữ nguyên chữ đã nhập; ô đếm vẫn «0 khách».
      Không thấy toast lỗi trong ảnh (ghi ở review-findings, ngoài hợp đồng).
    Rỗng (E8-01): «Chưa có khách API nào» + nút «Thêm khách»; ô đếm «0 khách API đang hoạt động».
    Có khách (E8-05): ô đếm «2 khách API đang hoạt động», bảng sáu cột, badge «Đang bật» cỡ mặc định, lượt hôm nay 1.234 / 50.000 và
      56 tin có liên hệ ở khách có dữ liệu lượt dùng.
    Dialog thêm khách (E8-02, E8-10): tên tổ chức, loại khách kèm hạn mức, người liên hệ, thư điện tử; khổ 390 mở lại là form trắng.
    Dialog khoá mới (E8-04): khoá (che trong ảnh), câu «Khoá chỉ hiện lần này…», nút «Chép khoá», «Đã chép, đóng».
    Sheet chi tiết owner (E8-06, E8-09): thoả thuận, khoá, «Sửa thoả thuận», «Cấp thêm khoá», «Xoay», «Thu hồi», «Tắt khách».
    AlertDialog thu hồi (E8-07): «Thu hồi khoá?», nút «Huỷ» và «Thu hồi» kiểu huỷ hoại.
    Admin (E8-14, E8-15, E8-16): không nút «Thêm khách»; Sheet chỉ còn «Thu hồi», «Tắt khách» — không cấp, xoay, sửa thoả thuận.
    Khổ 1440 và 390 đủ; màu theo token, badge cỡ mặc định. Khổ 390: bảng cuộn ngang, nút «Chi tiết» và «Xoay», «Thu hồi» trong Sheet
      nằm ngoài màn (ghi ở review-findings, ngoài hợp đồng).
  output: |
    [xong] e8 bat_dau=2026-12-04T21:58:17Z exit=0 giay=132; cây 0 tệp đổi; cổng 3460 trống; cụm của lượt đã huỷ
    (log: evidence/s4-m5-r2/e8-e8.txt, evidence/s4-m5-r2/e8-ket.txt)

- eval: E9
  run_id: m5-ops-khach-api-ui_lint_rules_e9-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ui_lint_rules
  verified_at: 2026-12-04T20:19:51Z
  output: |
    route-slugs.test.mjs xanh; ℹ tests 165 · fail 0
    (log: evidence/s4-m5-r2/ui_lint_rules_e9.txt)

- eval: E9b
  run_id: m5-ops-khach-api-pb16_be_mat-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pb16_be_mat
  verified_at: 2026-12-04T20:19:52Z
  output: |
    ok   sổ bề mặt API: 26/26 route khớp sổ (đường + phương thức)
    api-surface static: ĐẠT
    (log: evidence/s4-m5-r2/pb16_be_mat.txt)

- eval: E9c
  run_id: m5-ops-khach-api-app_e9c-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.app
  verified_at: 2026-12-04T20:20:12Z
  output: |
    tsc --noEmit mã 0; lint 0 lỗi, 5 cảnh báo (đều ở tệp ngoài hàng này)
    (log: evidence/s4-m5-r2/app_e9c.txt)

- eval: E9d
  run_id: m5-ops-khach-api-pb16_pha-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pb16_pha
  verified_at: 2026-12-04T20:21:31Z
  output: |
    goc xanh; lo-khoa-audit, admin-cap, xoay-hai-giao-dich, dem-ca-hom-qua, ngay-utc, ngay-may, bearer-mo, trang-mo, bo-thuat-ngu
    đều đỏ đúng ca
    pha: đủ 10 ô; cây nguồn không đổi
    (log: evidence/s4-m5-r2/pb16_pha.txt)

## Suites

| Suite | Thoát | Đạt · đỏ · bỏ qua | Log |
|---|---|---|---|
| agent | 0 | 431 · 0 · 1 | `evidence/s4-m5-r2/agent.txt` |
| app | 0 | tsc + lint 0 lỗi | `evidence/s4-m5-r2/app_e9c.txt` |
| app_ui | 0 | 1338 · 0 · 19 | `evidence/s4-m5-r2/app_ui.txt` |
| pipeline_a | 0 | 445 · 0 · 17 | `evidence/s4-m5-r2/pipeline_a.txt` |
| pipeline_b | 0 | 909 · 0 · 2 | `evidence/s4-m5-r2/pipeline_b.txt` |
| pipeline_that | 0 | 37 · 0 · 0 | `evidence/s4-m5-r2/pipeline_that.txt` |
| ui_lint_rules | 0 | 165 · 0 · 0 | `evidence/s4-m5-r2/ui_lint_rules_e9.txt` |
| portal_static | 0 | ĐẠT | `evidence/s4-m5-r2/portal_static.txt` |

## Known limits

- Bảy mục trong hợp đồng (phép đo hẹp hơn chữ AC-1, AC-3, AC-5, AC-6, AC-7, AC-9; một medium, sáu low): xem `review-findings.md` mục
  «Trong hợp đồng». Mục đáng để người đọc: AC-6 đo lượt dùng trên dữ liệu đọc, không trên ô bảng (ảnh E8-05 cho thấy ô bảng đúng
  trên dữ liệu thử); ô phá `xoay-hai-giao-dich` vẫn treo chờ Mạnh (d-20261202T182005Z-17).

## Ngoài hợp đồng

Mười mục, người quyết ở Cổng Bằng chứng: một medium (khổ 390 giấu nút «Chi tiết», «Xoay», «Thu hồi» sau thanh cuộn ngang) và chín
low. Chi tiết, căn cứ, đề xuất: `review-findings.md`.

## Analyst

Baseline không đo ở lượt này.

## Variance

none — không eval nhiều lượt.

## Iterations

Round 1: REJECT @d39acac0f. Suite app_ui đỏ 11 ca, pha không xong (quá trần ở ô xoay-hai-giao-dich), E8 chưa chạy.
Round 2: PASS @7a7075f63. Mọi eval máy, tám suite và pha mười ô mã 0; E8 chụp 16 ảnh đủ trạng thái hợp đồng đòi.

### Re-pin lần 1 — 2026-12-06, do hoá cũ do lấy main vào nhánh (GS 06/12, main d7bbf8ab có PB14 và VH1b, #709)
run_id: repin-20261206T065135Z-83974
sha: d44c0153b2320b20529697019bc5860ae5681bcb · suites: 8 lệnh exit 0 · evals: 11/11 eval máy đạt kỳ vọng · ngoài làn máy: E8 · AC không có chốt máy: AC-8
