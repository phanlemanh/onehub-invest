---
schema_version: 2
feature_slug: chm-api-sau-insights-410
verdict: PASS
failed_evals: []
reason:
verified_by: phiên M5.MSA (chạy lệnh máy trên M5) + soát mã ngữ cảnh mới (tác tử riêng, chỉ đọc diff, hợp đồng, evals)
enforcement_mode: strict
bypass_used: false
verified_commit: 4250c5c77970a7e02f505b1176add741e94e1b14
human_signoff: Mạnh 2026-12-05
---

# Evidence Report: chm-api-sau-insights-410

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |

Chạy trên M5 ở worktree tách riêng, cây sạch, đúng sha ghi ở từng dòng. Giờ, mã thoát, tải lúc bắt đầu của mọi lệnh (kể cả lượt
không tính): `evidence/s4-m5/thoi-gian-ma-thoat.md`. Từ cac6bc40c tới 9a0fab01f chỉ thêm `probes/ghim-lech.sh` dưới
`_acceptance/`, nên E1–E4 ở cac6bc40c vẫn đứng cho `verified_commit`.

## Evidence

- eval: E1
  run_id: m5-chm-api-sau-insights-410-E1-r2b
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.chm_api
  verified_at: 2026-12-04T13:58:34Z
  output: |
    # sha cac6bc40c4f52d191c027b9e0dc1f23a356dec53 · bắt đầu 2026-12-04T13:56:19Z · CHM_GOC_MOI=1
    [truoc] /v1/markets/:id/insights: 410 đã gỡ
    [truoc] ok   truoc: 9/9 ô, 32 mã dài → data.id = mã dài
    [truoc] ✔ CHM-AC-8 data-api — ma trận 9 ô (truoc)
    [sau] /v1/markets/:id/insights: 410 đã gỡ
    [sau] ok   sau: 9/9 ô, 32 mã dài → data.id = mã ngắn, đột biến từng tệp route bị bắt
    [sau] ✔ CHM-AC-7 data-api — ma trận 9 ô (sau)
    API PASS
    (log: evidence/s4-m5/chm_api.txt)

- eval: E2
  run_id: m5-chm-api-sau-insights-410-E2-r2b
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.chm_api
  verified_at: 2026-12-04T13:58:34Z
  output: |
    cùng lượt E1
    [truoc] HT44 chiều đỏ: insights trả 200 ở bản chép → ô insights đỏ
    [sau] HT44 chiều đỏ: insights trả 200 ở bản chép → ô insights đỏ
    [sau] ok   sau: 9/9 ô, 32 mã dài → data.id = mã ngắn, đột biến từng tệp route bị bắt
    Dòng chiều đỏ in hai lần mỗi trạng thái: một ở ca ma trận, một ở ca «mã không đích». Cả hai gọi chính phép đo ô
    (doO / doOGo) trên bản route trả 200 (assert.rejects ghim «/v1/markets/:id/insights mã … HTTP 200»).

- eval: E3
  run_id: m5-chm-api-sau-insights-410-E3-r2b
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ht44_pham_vi
  verified_at: 2026-12-04T13:59:35Z
  output: |
    # sha cac6bc40c4f52d191c027b9e0dc1f23a356dec53
    pham-vi: 15 tệp đổi, đều trong ranh giới (gốc 98ffa91bb); chiều đỏ cấy tệp hồ sơ đã ký → đỏ; config.yaml chỉ thêm dòng ht44_pham_vi (cấy dòng lạ → đỏ)

- eval: E4
  run_id: m5-chm-api-sau-insights-410-E4-r2b
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.chm_api
  verified_at: 2026-12-04T13:58:34Z
  output: |
    cùng lượt E1 (CHM_GOC_MOI=1, bản gốc chép mới từ DB oneinvest của M5, DB này đã áp 064, 0 mã dài)
    dựng lại trước 064 trên bản gốc: 32 mã dài từ danh sách ghim, mã ngắn 0; gỡ dòng con: areas.parent_id 3027
    ok   api trên DB sau (itest thoát 0)   ← trạng thái «sau» áp chính tệp 064, không có dòng «chm: áp 064 lỗi»
    Vế «danh sách ghim lệch → dừng mã 2 gọi tên» (run_id m5-chm-api-sau-insights-410-E4-ghim-r2b, sha 9a0fab01f, thoát 0):
    ok   mã không có thị trường → thoát 2, gọi tên vn-tinh-khong-co
    ok   tiền tố không khớp tên (Tỉnh An Giang ghi vn-thanh-pho-) → thoát 2, gọi tên vn-thanh-pho-an-giang
    ok   mã trùng (31 mã khác nhau) → thoát 2, gọi tên 31 mã khác nhau
    ok   đối chứng xanh: danh sách ghim thật → chế độ ma thoát 0 (MA PASS)
    (log: evidence/s4-m5/chm_api.txt, evidence/s4-m5/ghim_lech.txt)

Suite của kho (không gắn eval): app, ui_lint_rules, portal_static chạy lại ở cac6bc40c, thoát 0; agent, app_ui, pipeline_a,
pipeline_b ở 146ea9624, thoát 0 (từ đó tới cac6bc40c không đổi tệp nào các suite này đọc). pipeline_that không chạy: bộ lọc
`suite-neu-doi` bỏ qua vì không tệp nào trong vùng đổi — không tính là xanh.

## Known limits

- Bước dựng trước 064 không đảo ba cột ra đời sau 064 (data_level_change, data_level_unit, group_address_cards.province_area_id) trên bản DB thử — mục Ngoài-1 của `review-findings.md`.
- `scripts/chuyen-huong-ma-thi-truong/acceptance.mjs` dùng chung với hồ sơ đã ký `chuyen-huong-ma-thi-truong`; lần chấm sau của hồ sơ đó chạy đường dựng bản gốc mới — mục Ngoài-2.
- `kiemGhim` chứng danh sách ghim khớp tên thị trường trong DB hôm nay (tiền tố «Tỉnh»/«Thành phố», mã ngắn có thật), không chứng 32 mã dài đúng là mã lịch sử trước 064 từng có.
- Không có hội đồng chấm (Workflow judge) ở lượt này: bốn eval đều là script, phán bằng mã thoát và dòng in.
- pipeline_that không chạy (bộ lọc theo vùng đổi bỏ qua).

## Ngoài hợp đồng

Hai mục, chi tiết và đề xuất ở `review-findings.md` (mục «Ngoài hợp đồng — người quyết ở Gate 2»): Ngoài-1 ba cột sau 064 không
đảo trên bản thử; Ngoài-2 bộ chấm dùng chung với hồ sơ đã ký. Cả hai đề xuất known-limits.

## Analyst

Phân biệt bằng chiều đỏ chạy trong cùng lượt, không bằng A/B trên baseline: E1/E2 có đột biến «insights trả 200» gọi chính phép đo
ô (đỏ đúng câu «HTTP 200») và đột biến «bỏ đổi mã» từng tệp route ở trạng thái sau; E3 cấy tệp hồ sơ đã ký và một dòng lạ trong
config.yaml (cả hai đỏ); E4 cấy ba kiểu danh sách ghim lệch (cả ba dừng mã 2). Trên main trước hàng, `chm_api` đỏ ở ô insights
(410 ≠ 200) — đó là lý do mở hàng HT44.

## Variance

none — mỗi eval một lượt tính ở vòng 2.

## Iterations

Round 1: REJECT ở 146ea9624 (13:34:22Z) — ca «mã không đích» đỏ `insights mã không đích khác gốc hàng (HTTP) 410 ≠ 200`; sửa ở
3215e594a. Lượt 12:39–13:25Z cùng sha đỏ vì hạ tầng (đĩa Docker M5 đầy, Postgres sập 13:21:15Z) — không tính.
Round 2: 3215e594a xanh nhưng log thiếu dòng chứng (bộ lọc in) → 804e962de xanh đủ dòng; soát mã ngữ cảnh mới tìm năm lỗi
trong hợp đồng (chiều đỏ không gọi phép đo thật, cột khoá ngoại NOT NULL, kiemGhim, nhánh dùng lại không soát, thước config.yaml)
→ sửa ở cac6bc40c, chạy lại năm lệnh xanh; thêm thăm dò ghim lệch cho vế cuối AC-4 ở 9a0fab01f (73dd4c6a2 đỏ vì cây tạm thiếu
`data-api/`, lỗi của thăm dò). Lượt 13:53Z ở cac6bc40c dừng tay khi Colima M5 tắt để nâng đĩa — không tính.

### Re-pin lần 1 — 2026-12-05, do hoá cũ do lấy main 41681ed0 vào nhánh (GS 05/12)
run_id: repin-20261205T123306Z-52436
sha: f3b1a4aa116c1fe8f3b1c7ab827ac146372a1d9d · suites: 8 lệnh exit 0 · evals: 4/4 eval máy đạt kỳ vọng · chập chờn (đỏ lần đầu, đạt khi chạy lại): suite 3/8

### Re-pin lần 2 — 2026-12-05, do hoá cũ do lấy main efa86e07 vào nhánh (GS 05/12, lần 2)
run_id: repin-20261205T134006Z-55172
sha: 4250c5c77970a7e02f505b1176add741e94e1b14 · suites: 8 lệnh exit 0 · evals: 4/4 eval máy đạt kỳ vọng
