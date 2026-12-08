---
schema_version: 2
feature_slug: bai-anh-thanh-tin-s03
verdict: REJECT
failed_evals: ["E10"]
reason: "REJECT theo phán GS 08/12, hai lý do trong hợp đồng. AC-4: test pipeline/lib/bai-anh-thanh-tin.test.mjs:163 chỉ kiểm bài có nhãn riêng được nhận, không kiểm bài dùng đúng nhãn riêng, và db.sh GT9-AC-4 không có phép đo cho vế này. AC-10 (E10): ngày 15/11 ra 53 tin mới, dưới 60 quá 10% (mức tối thiểu 54), ba ngày còn lại trong khoảng. Ca đỏ pipeline_a (thuoc-tinh-s06-nguon-khac) là lỗi ngoài hợp đồng, do TS1, đã giao sửa (P2, #725); không tính vào lý do REJECT."
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: ab8f19ccb52aeb808db9314ba94ef92e7be77efb
human_signoff:
---

# Evidence Report: bai-anh-thanh-tin-s03

Vòng 5 ở ab8f19ccb (gộp main b53155a3b, không đổi mã GT9 riêng). Verdict REJECT theo phán GS 08/12 với hai lý do trong hợp đồng: AC-4 (phép đo của E4 không kiểm bài dùng đúng nhãn riêng, xem «Trong hợp đồng» ở review-findings.md) và AC-10 (E10 đỏ: ngày 15/11 ra 53 tin mới). Lệnh suite pipeline_a đỏ một ca do TS1 (lỗi ngoài hợp đồng, đã giao sửa), không tính vào lý do REJECT.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | lệnh xanh, phép đo thiếu vế «dùng nhãn riêng» (lý do REJECT trong hợp đồng) |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | script | PASS |
| E7 | AC-7 | script | PASS |
| E8 | AC-8 | script | PASS |
| E9 | AC-9 | judgment | đề xuất PASS, chờ người điền human_override |
| E11 | AC-11 | script | PASS |
| E10 | AC-10 | script | FAIL |
| E12 | AC-9 | script | PASS |
| E13 | AC-2 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-bai-anh-thanh-tin-s03-E1-r5
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bai-anh-thanh-tin-s03/probes/db.sh
  verified_at: 2026-12-07T23:48:16Z
  output: |
    db.sh: XANH GT9-AC-1 — 1 ca đạt, 0 ca hỏng (pipeline/tests/bai-anh-thanh-tin.itest.mjs)

- eval: E2
  run_id: minted-bai-anh-thanh-tin-s03-E2-r5
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bai-anh-thanh-tin-s03/probes/db.sh
  verified_at: 2026-12-07T23:48:16Z
  output: |
    db.sh: XANH GT9-AC-2 — 1 ca đạt, 0 ca hỏng (pipeline/tests/bai-anh-thanh-tin.itest.mjs)

- eval: E3
  run_id: minted-bai-anh-thanh-tin-s03-E3-r5
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bai-anh-thanh-tin-s03/probes/db.sh
  verified_at: 2026-12-07T23:48:16Z
  output: |
    db.sh: XANH GT9-AC-3 — 26 ca đạt, 0 ca hỏng (pipeline/lib/bai-anh-thanh-tin.test.mjs + pipeline/tests/bai-anh-thanh-tin.itest.mjs)

- eval: E4
  run_id: minted-bai-anh-thanh-tin-s03-E4-r5
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bai-anh-thanh-tin-s03/probes/db.sh
  verified_at: 2026-12-07T23:48:16Z
  output: |
    db.sh: XANH GT9-AC-4 — 1 ca đạt, 0 ca hỏng (pipeline/tests/bai-anh-thanh-tin.itest.mjs)

- eval: E5
  run_id: minted-bai-anh-thanh-tin-s03-E5-r5
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bai-anh-thanh-tin-s03/probes/db.sh
  verified_at: 2026-12-07T23:48:16Z
  output: |
    db.sh: XANH GT9-AC-5 — 2 ca đạt, 0 ca hỏng (pipeline/tests/bai-anh-thanh-tin.itest.mjs)

- eval: E6
  run_id: minted-bai-anh-thanh-tin-s03-E6-r5
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bai-anh-thanh-tin-s03/probes/db.sh
  verified_at: 2026-12-07T23:48:16Z
  output: |
    db.sh: XANH GT9-AC-6 — 2 ca đạt, 0 ca hỏng (pipeline/tests/bai-anh-thanh-tin.itest.mjs)

- eval: E7
  run_id: minted-bai-anh-thanh-tin-s03-E7-r5
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bai-anh-thanh-tin-s03/probes/db.sh
  verified_at: 2026-12-07T23:48:16Z
  output: |
    db.sh: XANH GT9-AC-7 — 5 ca đạt, 0 ca hỏng (pipeline/tests/bai-anh-thanh-tin.itest.mjs)

- eval: E8
  run_id: minted-bai-anh-thanh-tin-s03-E8-r5
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bai-anh-thanh-tin-s03/probes/db.sh
  verified_at: 2026-12-07T23:48:16Z
  output: |
    db.sh: XANH GT9-AC-8 — 2 ca đạt, 0 ca hỏng (pipeline/tests/bai-anh-thanh-tin.itest.mjs)

- eval: E10
  run_id: tay-r5-E10-20261208T001610Z
  exit_code: 1
  baseline: n-a
  verifier: _acceptance/bai-anh-thanh-tin-s03/probes/do-may-thu.sh
  verified_at: 2026-12-08T00:42:08Z
  status: FAIL, chạy tay trên M5 ngoài lượt kit (long_running 45), GT9_NGUON=oneinvest_may_thu, 25,97 phút
  output: |
    - Kết quả: ĐỎ — tin mới 2026-11-15 = 53 ngoài 60–95
    | 2026-11-15 | 53 | 55 | 60–95 |
    | 2026-11-16 | 68 | 37 | 60–95 |
    | 2026-11-17 | 77 | 20 | 60–95 |
    | 2026-11-18 | 88 | 15 | 60–95 |
    Tin tồn 15–18/11: 127.
    Tổng tin đọc từ ảnh sống: 1350. Đối chứng bỏ bộ chặn: 1970.
    | Kết quả | Lý do | Bài |
    - Sống: 10781 (tắt) → 10781 (bật); mất 0; cột đổi 0.
    - Tắt: 117.4 · 169.1 · 167.9 giây (trung vị 167.9) · bật: 143.6 · 129.9 · 174.2 giây (trung vị 143.6) · chậm thêm theo trung vị -24.2 giây (trần 10).
    - Lời gọi mạng trong mô-đun: không có.
    | offer_price_rank | 715136 | 0 | 1350 | 0 |
    | project_area_band | 1520 | 0 | 0 | 0 |
    | project_source_baseline | 3535 | 0 | 0 | 0 |
    do-may-thu: ĐỎ — tin mới 2026-11-15 = 53 ngoài 60–95

- eval: E11
  run_id: minted-bai-anh-thanh-tin-s03-E11-r5
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bai-anh-thanh-tin-s03/probes/do-dung.mjs
  verified_at: 2026-12-07T23:48:16Z
  output: |
    do-dung: XANH

- eval: E12
  run_id: minted-bai-anh-thanh-tin-s03-E12-r5
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bai-anh-thanh-tin-s03/probes/luat-7.mjs
  verified_at: 2026-12-07T23:48:16Z
  output: |
    XANH luật 7: câu gốc trên origin/main còn nguyên, phần thêm trong khối LUAT7-GT9, có ROADMAP §3 mục 57 và ADR-0018

- eval: E13
  run_id: tay-r5-E13-20261208T011309Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pipeline_that
  verified_at: 2026-12-08T02:13:50Z
  status: PASS, chạy tay trên M5 ngoài lượt kit (long_running 75), 60,7 phút
  output: |
    suite-neu-doi: chạy pipeline_that — đổi db/migrations/119_s03_image_reads.sql (+6 tệp trong vùng)
    ℹ tests 37
    ℹ pass 37
    ℹ fail 0
    ℹ skipped 0
    ℹ duration_ms 3626622.833833

### Judgment

- eval: E9
  judged_by: hội đồng ba lens (đề xuất, ngữ cảnh mới)
  proposal: PASS
  votes:
    - domain-correctness: PASS — Ba tệp khớp nhau. AGENTS.md (khối LUAT7-GT9) giới hạn ngoại lệ ở nhãn đọc gộp của bài S03 chỉ có ảnh, đi qua bộ luật xác định `bai-anh-thanh-tin.mjs`. Khối này ghi lời Mạnh «Tự vào kho», mức sai (khoảng 4%, trần Wilson 95% là 10% trên mẫu 100 tin), công tắc tắt và câu «Mọi đường khác của luật 7 giữ nguyên». ADR-0018 mục 2 và 7 cùng ROADMAP §3 mục 57 nói đúng như vậy. Dòng ROADMAP §1 mục 2 ngắn hơn nhưng dẫn tới ADR-0018 và mục 57 nên không lệch.
    - operational-feasibility: PASS — Luật 7 trong AGENTS.md, ROADMAP §1 mục 2 và ADR-0018 chỉ mở một ngoại lệ, cho nhãn đọc gộp của bài S03 chỉ có ảnh. Ngoại lệ đi qua bộ luật xác định `bai-anh-thanh-tin.mjs`, có sổ dấu vết và công tắc tắt được. Ba tệp trích lời Mạnh «Tự vào kho» kèm thời điểm 22:23Z 18/11, và mức sai chấp nhận là cận trên Wilson 95% không quá 10% trên mẫu 100 tin, vượt thì tắt. AGENTS.md và ADR-0018 mục 7 ghi rõ mọi đường khác của luật 7 giữ nguyên, còn ROADMAP §1 mục 2 gọi đây là «ngoại lệ duy nhất».
    - spec-alignment: PASS — Cả ba tệp (AGENTS.md luật 7, ROADMAP §1 mục 2 và §3 mục 57, ADR-0018) chỉ mở một ngoại lệ cho nhãn đọc gộp của bài S03 chỉ có ảnh, đi qua bộ luật xác định `bai-anh-thanh-tin.mjs`. Cả ba đều ghi lời Mạnh «Tự vào kho» (22:23Z 18/11) và mức sai chấp nhận (khoảng 4%, cận trên Wilson 95% không quá 10% trên mẫu 100 tin, vượt thì tắt). Phần Thang tự chủ trong luật 7 không bị đổi, và cả ba tệp đều có câu «mọi đường khác giữ nguyên». ADR mục 7 còn nói rõ tin chữ không nhận giá trị từ nhãn bài ảnh.
  human_override:  # chi nguoi ghi

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-bai-anh-thanh-tin-s03-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r5
  exit_code: 0
  verified_at: 2026-12-07T23:48:16Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-bai-anh-thanh-tin-s03-SUITE-lint-r5
  exit_code: 0
  verified_at: 2026-12-07T23:48:16Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-bai-anh-thanh-tin-s03-SUITE-test_a-r5
  exit_code: 1
  verified_at: 2026-12-07T23:48:16Z
  output: |
    tests 524, pass 502, fail 1, skipped 21
    Ca đỏ: pipeline/scripts/thuoc-tinh-s06-nguon-khac.test.mjs:26 «nhánh không sửa bộ đọc hay transform của S03, S05»
    Thông điệp: nhánh sửa tệp của nguồn khác: pipeline/transform-zalo.mjs
    Ghi theo phán GS 08/12: lỗi ngoài hợp đồng, do TS1, đã giao sửa (P2, #725); không tính vào lý do REJECT.
    Nhánh có móc docBaiAnh trong pipeline/transform-zalo.mjs (transform của S03), nên ca bảo vệ S06 báo tệp này bị sửa.

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-bai-anh-thanh-tin-s03-SUITE-test_b-r5
  exit_code: 0
  verified_at: 2026-12-07T23:48:16Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-bai-anh-thanh-tin-s03-SUITE-test_lint_rules-r5
  exit_code: 0
  verified_at: 2026-12-07T23:48:16Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-bai-anh-thanh-tin-s03-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r5
  exit_code: 0
  verified_at: 2026-12-07T23:48:16Z

## Bàn đo trên M5

- Lượt kit `wf_7738b9d3-c6a` ở ab8f19ccb52aeb808db9314ba94ef92e7be77efb (vòng 5, --no-carry), diffBase là điểm tách b53155a3b. Lượt kit chạy E1–E9, E11, E12 và sáu suite nhẹ; E10, E13 (pipeline_that) chạy tay sau đó qua cổng tải (tải 1 phút dưới 9, dưới 3 làn nặng).
- E10: bắt đầu 00:16:10Z, 1558 giây (trần 45 phút), tải trước 2,38 / 3,48 / 5,25, sau 12,18 / 11,17 / 8,17. DB thử của lượt đã tự xoá.
- E13: bắt đầu 01:13:09Z, 3641 giây (trần 75 phút), tải trước 2,98 / 5,80 / 7,03, sau 4,66 / 5,75 / 6,49.
- app_ui: không chạy ở vòng này (vòng trả U2); ghi «không chạy», không phải «đạt».
- AC-10, đối chiếu ngày 15/11: chính mã vòng 4 (00e64ba14) đo lại trên bản chép DB máy thu của M5 lúc 01:09Z 05/12 cũng ĐỎ, ngày 15/11 = 51 (16/11 65, 17/11 76, 18/11 81). Vòng 4 xanh là số đo trên DB máy thu của Mac mini ngày 01/12, hồ sơ không lưu bảng theo ngày. Mã vòng 5 trên bản chép 08/12 ra 53 / 68 / 77 / 88. Probe chỉ in số đếm, không in danh sách tin, nên chưa chỉ ra được tin nào rơi; việc này cần chạy hai mã trên cùng một bản chép và so theo mã tin trên máy (không đưa mã tin lên hồ sơ hay kênh). Ngưỡng 60–95 giữ nguyên, không hạ nếu không có lời Mạnh.

## Known limits

## Ngoài hợp đồng

Có sáu mục ngoài hợp đồng, xem `review-findings.md`.

## Analyst

none — moi eval feature deu red tren baseline (co phan biet)

Ghi chú: baseline không đo được cho mọi eval nên không có kết luận red hay green. Dòng «none» chỉ nghĩa là không có eval nào được đo là không-phân-biệt.

Lệnh fail không gắn eval (lỗi ngoài hợp đồng, do TS1, đã giao sửa; không tính vào lý do REJECT): `node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'` (ca `thuoc-tinh-s06-nguon-khac.test.mjs`, tệp `pipeline/transform-zalo.mjs` bị coi là sửa nguồn khác). Lý do REJECT là AC-4 và AC-10 (E10), theo phán GS 08/12.

### Baseline khong do

- bash _acceptance/bai-anh-thanh-tin-s03/probes/db.sh GT9-AC-1: bo qua baseline: tep _acceptance/bai-anh-thanh-tin-s03/probes/db.sh co o cay dang kiem nhung chua co o merge-base b53155a3bf4163f9a25d9ab8dd1410fa7aed1950 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bai-anh-thanh-tin-s03/probes/db.sh GT9-AC-2: bo qua baseline: tep _acceptance/bai-anh-thanh-tin-s03/probes/db.sh co o cay dang kiem nhung chua co o merge-base b53155a3bf4163f9a25d9ab8dd1410fa7aed1950 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bai-anh-thanh-tin-s03/probes/db.sh GT9-AC-3: bo qua baseline: tep _acceptance/bai-anh-thanh-tin-s03/probes/db.sh co o cay dang kiem nhung chua co o merge-base b53155a3bf4163f9a25d9ab8dd1410fa7aed1950 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bai-anh-thanh-tin-s03/probes/db.sh GT9-AC-4: bo qua baseline: tep _acceptance/bai-anh-thanh-tin-s03/probes/db.sh co o cay dang kiem nhung chua co o merge-base b53155a3bf4163f9a25d9ab8dd1410fa7aed1950 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bai-anh-thanh-tin-s03/probes/db.sh GT9-AC-5: bo qua baseline: tep _acceptance/bai-anh-thanh-tin-s03/probes/db.sh co o cay dang kiem nhung chua co o merge-base b53155a3bf4163f9a25d9ab8dd1410fa7aed1950 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bai-anh-thanh-tin-s03/probes/db.sh GT9-AC-6: bo qua baseline: tep _acceptance/bai-anh-thanh-tin-s03/probes/db.sh co o cay dang kiem nhung chua co o merge-base b53155a3bf4163f9a25d9ab8dd1410fa7aed1950 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bai-anh-thanh-tin-s03/probes/db.sh GT9-AC-7: bo qua baseline: tep _acceptance/bai-anh-thanh-tin-s03/probes/db.sh co o cay dang kiem nhung chua co o merge-base b53155a3bf4163f9a25d9ab8dd1410fa7aed1950 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bai-anh-thanh-tin-s03/probes/db.sh GT9-AC-8: bo qua baseline: tep _acceptance/bai-anh-thanh-tin-s03/probes/db.sh co o cay dang kiem nhung chua co o merge-base b53155a3bf4163f9a25d9ab8dd1410fa7aed1950 — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/bai-anh-thanh-tin-s03/probes/do-dung.mjs: bo qua baseline: tep _acceptance/bai-anh-thanh-tin-s03/probes/do-dung.mjs co o cay dang kiem nhung chua co o merge-base b53155a3bf4163f9a25d9ab8dd1410fa7aed1950 — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/bai-anh-thanh-tin-s03/probes/luat-7.mjs: bo qua baseline: tep _acceptance/bai-anh-thanh-tin-s03/probes/luat-7.mjs co o cay dang kiem nhung chua co o merge-base b53155a3bf4163f9a25d9ab8dd1410fa7aed1950 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Iterations

Vòng 5: E1–E8, E11, E12, E13 thoát 0; E9 đề xuất PASS chờ người. REJECT vì AC-4 (phép đo thiếu vế dùng nhãn riêng) và AC-10 (E10 ngày 15/11 = 53). pipeline_a đỏ do TS1, ngoài hợp đồng. Trả U2 sửa; vòng 6 lấy main có bản sửa TS1.
