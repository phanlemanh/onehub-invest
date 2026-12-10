---
schema_version: 2
feature_slug: bai-anh-thanh-tin-s03
verdict: PASS
failed_evals: []
reason: "Vòng 6 trên M5 ở 094f68be7: mọi eval máy (E1–E8, E10–E13) và bảy lệnh suite thoát 0. AC-4 có phép đo vế «bài có nhãn riêng dùng nhãn riêng» (81a2005a0). AC-10 đo trên bài thu tới mốc 01/12 16:04:57Z theo lời Mạnh «GT9 AC-10: A» (d-20261208T090553Z-51): 15/11 = 54, lệch đúng 10% có lý do, ba ngày còn lại trong 60–95. E9 judgment chờ người điền human_override."
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: cab6039de6518ffcc49df6213e62d828cd5787a5
human_signoff: Mạnh 2026-12-08
---

# Evidence Report: bai-anh-thanh-tin-s03

Vòng 6 ở 094f68be7 (lấy main có bản sửa TS1, AC-4 thêm phép đo vế «bài có nhãn riêng dùng nhãn riêng», E10 đo trên bài thu tới mốc 01/12 16:04:57Z theo lời Mạnh «GT9 AC-10: A», dòng sổ d-20261208T090553Z-51). Chạy trọn trên M5, DB nguồn của bản chép là oneinvest_may_thu. Mọi eval máy và bảy lệnh suite thoát 0. E9 (judgment) giữ đề xuất PASS của vòng 5 vì ba tệp nó soát không đổi; verdict PENDING-JUDGMENT, chờ người điền human_override.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | script | PASS |
| E7 | AC-7 | script | PASS |
| E8 | AC-8 | script | PASS |
| E9 | AC-9 | judgment | đề xuất PASS (mang từ vòng 5, tệp soát không đổi), chờ người điền human_override |
| E10 | AC-10 | script | PASS |
| E11 | AC-11 | script | PASS |
| E12 | AC-9 | script | PASS |
| E13 | AC-2 | script | PASS |

## Evidence

- eval: E1
  run_id: bai-anh-thanh-tin-s03-E1-20261208T090908-m5r6
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bai-anh-thanh-tin-s03/probes/db.sh
  verified_at: 2026-12-08T09:10:19Z
  output: |
    db.sh: XANH GT9-AC-1 — 1 ca đạt, 0 ca hỏng (pipeline/tests/bai-anh-thanh-tin.itest.mjs)

- eval: E2
  run_id: bai-anh-thanh-tin-s03-E2-20261208T091019-m5r6
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bai-anh-thanh-tin-s03/probes/db.sh
  verified_at: 2026-12-08T09:11:26Z
  output: |
    db.sh: XANH GT9-AC-2 — 1 ca đạt, 0 ca hỏng (pipeline/tests/bai-anh-thanh-tin.itest.mjs)

- eval: E3
  run_id: bai-anh-thanh-tin-s03-E3-20261208T091126-m5r6
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bai-anh-thanh-tin-s03/probes/db.sh
  verified_at: 2026-12-08T09:21:03Z
  output: |
    db.sh: XANH GT9-AC-3 — 26 ca đạt, 0 ca hỏng (pipeline/lib/bai-anh-thanh-tin.test.mjs + pipeline/tests/bai-anh-thanh-tin.itest.mjs)

- eval: E4
  run_id: bai-anh-thanh-tin-s03-E4-20261208T092103-m5r6
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bai-anh-thanh-tin-s03/probes/db.sh
  verified_at: 2026-12-08T09:23:06Z
  output: |
    db.sh: XANH GT9-AC-4 — 2 ca đạt, 0 ca hỏng (pipeline/tests/bai-anh-thanh-tin.itest.mjs)
    Ca mới «GT9-AC-4 bài có nhãn riêng dùng nhãn riêng: sổ và giá tin theo nhãn của chính bài» (81a2005a0) so label_id của từng bài với nhãn của chính nó và giá tin 3,2 tỷ / 5 tỷ; vòng 5 chỉ có 1 ca.

- eval: E5
  run_id: bai-anh-thanh-tin-s03-E5-20261208T092306-m5r6
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bai-anh-thanh-tin-s03/probes/db.sh
  verified_at: 2026-12-08T09:29:17Z
  output: |
    db.sh: XANH GT9-AC-5 — 2 ca đạt, 0 ca hỏng (pipeline/tests/bai-anh-thanh-tin.itest.mjs)

- eval: E6
  run_id: bai-anh-thanh-tin-s03-E6-20261208T092917-m5r6
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bai-anh-thanh-tin-s03/probes/db.sh
  verified_at: 2026-12-08T09:30:25Z
  output: |
    db.sh: XANH GT9-AC-6 — 2 ca đạt, 0 ca hỏng (pipeline/tests/bai-anh-thanh-tin.itest.mjs)

- eval: E7
  run_id: bai-anh-thanh-tin-s03-E7-20261208T093025-m5r6
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bai-anh-thanh-tin-s03/probes/db.sh
  verified_at: 2026-12-08T09:35:11Z
  output: |
    db.sh: XANH GT9-AC-7 — 5 ca đạt, 0 ca hỏng (pipeline/tests/bai-anh-thanh-tin.itest.mjs)

- eval: E8
  run_id: bai-anh-thanh-tin-s03-E8-20261208T093511-m5r6
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bai-anh-thanh-tin-s03/probes/db.sh
  verified_at: 2026-12-08T09:37:24Z
  output: |
    db.sh: XANH GT9-AC-8 — 2 ca đạt, 0 ca hỏng (pipeline/tests/bai-anh-thanh-tin.itest.mjs)

- eval: E10
  run_id: bai-anh-thanh-tin-s03-E10-20261208T100712-m5r6
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bai-anh-thanh-tin-s03/probes/do-may-thu.sh
  verified_at: 2026-12-08T10:28:02Z
  status: PASS, long_running 45 (khai trong evals.yaml), GT9_NGUON=oneinvest_may_thu, 1250 giây (20,8 phút)
  output: |
    - Mốc dữ liệu: chỉ bài S03 thu tới 2026-12-01T16:04:57Z (bỏ 61281 bài thu sau mốc trên bản chép; Mạnh «GT9 AC-10: A» 08/12)
    - Kết quả: XANH — mọi ngưỡng đạt
    - Ngày lệch trong dung sai: 2026-11-15 = 54 ngoài 60–95, trong ±10% biên; lý do: Chủ nhật, 6.965 bài (ít nhất 4 ngày); ngày đầu sau mốc dồn tin tồn vì kho bài bắt đầu 14/11 18:00
    | 2026-11-15 | 54 | 55 | 60–95 |
    | 2026-11-16 | 70 | 41 | 60–95 |
    | 2026-11-17 | 77 | 20 | 60–95 |
    | 2026-11-18 | 88 | 15 | 60–95 |
    Tin tồn 15–18/11: 131.
    Tổng tin đọc từ ảnh sống: 1198. Đối chứng bỏ bộ chặn: 1747.
    - Sống: 9984 (tắt) → 9984 (bật); mất 0; cột đổi 0.
    - Tắt: 104.6 · 129.2 · 159.5 giây (trung vị 129.2) · bật: 109.1 · 103.8 · 134.8 giây (trung vị 109.1) · chậm thêm theo trung vị -20.1 giây (trần 10).
    - Lời gọi mạng trong mô-đun: không có.
    | offer_price_rank | 752344 | 0 | 1198 | 0 |
    | project_area_band | 1548 | 0 | 0 | 0 |
    | project_source_baseline | 3635 | 0 | 0 | 0 |
    do-may-thu: XANH

- eval: E11
  run_id: bai-anh-thanh-tin-s03-E11-20261208T093724-m5r6
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bai-anh-thanh-tin-s03/probes/do-dung.mjs
  verified_at: 2026-12-08T09:37:24Z
  output: |
    do-dung: 1/100 tin sai · cận trên Wilson 95% 5.4% (trần 10.0%)
    do-dung: đối chứng đổi 11 dòng thành sai → 12/100 · cận trên 19.8%
    do-dung: XANH

- eval: E12
  run_id: bai-anh-thanh-tin-s03-E12-20261208T093724-m5r6
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bai-anh-thanh-tin-s03/probes/luat-7.mjs
  verified_at: 2026-12-08T09:37:24Z
  output: |
    XANH luật 7: câu gốc trên origin/main còn nguyên, phần thêm trong khối LUAT7-GT9, có ROADMAP §3 mục 57 và ADR-0018

- eval: E13
  run_id: bai-anh-thanh-tin-s03-E13-20261208T111016-m5r6
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-08T12:08:48Z
  status: PASS, long_running 75 (khai trong evals.yaml), 3512 giây (58,5 phút)
  output: |
    suite-neu-doi: chạy pipeline_that — đổi db/migrations/119_s03_image_reads.sql (+6 tệp trong vùng)
    chay-that: vai may-phat-trien — bỏ qua 1 ca chỉ máy thu
    ℹ tests 37
    ℹ pass 37
    ℹ fail 0
    ℹ skipped 0
    ℹ duration_ms 3494966.995375

### Judgment

- eval: E9
  judged_by: hội đồng ba lens (đề xuất, ngữ cảnh mới)
  proposal: PASS
  votes:
    - domain-correctness: PASS — Ba tệp khớp nhau. AGENTS.md (khối LUAT7-GT9) giới hạn ngoại lệ ở nhãn đọc gộp của bài S03 chỉ có ảnh, đi qua bộ luật xác định `bai-anh-thanh-tin.mjs`. Khối này ghi lời Mạnh «Tự vào kho», mức sai (khoảng 4%, trần Wilson 95% là 10% trên mẫu 100 tin), công tắc tắt và câu «Mọi đường khác của luật 7 giữ nguyên». ADR-0018 mục 2 và 7 cùng ROADMAP §3 mục 57 nói đúng như vậy. Dòng ROADMAP §1 mục 2 ngắn hơn nhưng dẫn tới ADR-0018 và mục 57 nên không lệch.
    - operational-feasibility: PASS — Luật 7 trong AGENTS.md, ROADMAP §1 mục 2 và ADR-0018 chỉ mở một ngoại lệ, cho nhãn đọc gộp của bài S03 chỉ có ảnh. Ngoại lệ đi qua bộ luật xác định `bai-anh-thanh-tin.mjs`, có sổ dấu vết và công tắc tắt được. Ba tệp trích lời Mạnh «Tự vào kho» kèm thời điểm 22:23Z 18/11, và mức sai chấp nhận là cận trên Wilson 95% không quá 10% trên mẫu 100 tin, vượt thì tắt. AGENTS.md và ADR-0018 mục 7 ghi rõ mọi đường khác của luật 7 giữ nguyên, còn ROADMAP §1 mục 2 gọi đây là «ngoại lệ duy nhất».
    - spec-alignment: PASS — Cả ba tệp (AGENTS.md luật 7, ROADMAP §1 mục 2 và §3 mục 57, ADR-0018) chỉ mở một ngoại lệ cho nhãn đọc gộp của bài S03 chỉ có ảnh, đi qua bộ luật xác định `bai-anh-thanh-tin.mjs`. Cả ba đều ghi lời Mạnh «Tự vào kho» (22:23Z 18/11) và mức sai chấp nhận (khoảng 4%, cận trên Wilson 95% không quá 10% trên mẫu 100 tin, vượt thì tắt). Phần Thang tự chủ trong luật 7 không bị đổi, và cả ba tệp đều có câu «mọi đường khác giữ nguyên». ADR mục 7 còn nói rõ tin chữ không nhận giá trị từ nhãn bài ảnh.
  human_override: Mạnh 2026-12-08 — Đạt

### Lệnh suite (hồi quy)

Bảy lệnh chạy lại 14:15Z–14:42Z ở 094f68be7 (cây tách riêng tại đúng sha), mỗi lệnh ghi dòng run-log lúc chạy. Lượt 09:37Z–12:21Z cũng thoát 0 (app_ui ở lần thứ hai) nhưng kịch bản không ghi dòng run-log cho suite, nên không dùng làm bằng chứng.

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: bai-anh-thanh-tin-s03-SUITE-agent-20261208T141534-m5r6
  exit_code: 0
  verified_at: 2026-12-08T14:20:56Z
  output: |
    tests 432, pass 431, fail 0, skipped 1

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: bai-anh-thanh-tin-s03-SUITE-app-20261208T142056-m5r6
  exit_code: 0
  verified_at: 2026-12-08T14:21:18Z
  output: |
    tsc sạch; lint 0 lỗi, 5 cảnh báo

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: bai-anh-thanh-tin-s03-SUITE-pipeline_a-20261208T142119-m5r6
  exit_code: 0
  verified_at: 2026-12-08T14:31:08Z
  output: |
    tests 523, pass 502, fail 0, skipped 21 (ca TS1 đỏ ở vòng 5 đã gỡ khỏi bộ chung qua #725)

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: bai-anh-thanh-tin-s03-SUITE-pipeline_b-20261208T143108-m5r6
  exit_code: 0
  verified_at: 2026-12-08T14:33:25Z
  output: |
    tests 1058, pass 1056, fail 0, skipped 2

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: bai-anh-thanh-tin-s03-SUITE-ui_lint_rules-20261208T143325-m5r6
  exit_code: 0
  verified_at: 2026-12-08T14:33:26Z
  output: |
    tests 165, pass 165, fail 0

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: bai-anh-thanh-tin-s03-SUITE-portal_static-20261208T143326-m5r6
  exit_code: 0
  verified_at: 2026-12-08T14:33:26Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: bai-anh-thanh-tin-s03-SUITE-app_ui-20261208T143327-m5r6
  exit_code: 0
  verified_at: 2026-12-08T14:42:13Z
  output: |
    tests 1505, pass 1484, fail 0, skipped 21
    Lượt app_ui đầu (09:55Z) thoát 1: 16 ca đỏ đều do worktree chấm thiếu symlink data-api/node_modules (ERR_MODULE_NOT_FOUND hono, pg), không do mã GT9.

## Bàn đo trên M5

- Chạy tay ngoài lượt kit, mỗi eval ghi dòng run-log ngay lúc chạy (round 6, run_id …-m5r6, kèm log_sha256, tải trước/sau). Cổng tải: eval nhẹ khi tải 1′ < 9 và < 3 làn; app_ui khi không có app_ui khác và không cờ khe chung; E10, E13 khi tải < 6 và không lệnh nặng nào khác (kể cả pipeline_that của chấm-1).
- E10: bắt đầu 10:07:12Z, 1250 giây (trần 45′), tải trước 3,74, sau 4,21. Bản chép oneinvest_suite_gt9m_* chép từ oneinvest_may_thu, xoá bài sau mốc chỉ trên bản chép (rào tên DB ở do-may-thu.mjs:19), DB lượt đã tự xoá (kiểm lại sau lượt: không còn DB oneinvest_suite_gt9*). Không lệnh nào ghi vào oneinvest hay oneinvest_may_thu.
- E13: bắt đầu 11:10:16Z sau khi chờ lượt nặng khác xong, 3512 giây (trần 76′), tải trước 2,52, sau 6,55.
- app_ui: lượt đầu đỏ do môi trường (xem trên), lượt lại 12:12:37Z xanh; lượt có ghi sổ 14:33:27Z, 526 giây, tải trước 3,70, sau 5,13.
- Không chạy: dc1_thoi_gian_that (bộ đo thời gian DC-AC-1 cần khe máy trống riêng), như vòng 5; ghi «không chạy», không phải «đạt».
- So vòng 5 (cùng bản chép máy thu, không mốc): 15/11 = 53 / 16/11 = 68 / 17/11 = 77 / 18/11 = 88. Vòng 6 có mốc: 54 / 70 / 77 / 88. Ngưỡng 60–95 và dung sai giữ nguyên.

## Known limits

## Ngoài hợp đồng

Có sáu mục ngoài hợp đồng (mang từ vòng 5, chưa đổi), xem `review-findings.md`.

## Analyst

none — moi eval feature deu red tren baseline (co phan biet)

Ghi chú: vòng 6 chạy tay, không đo baseline trên merge-base; dòng «none» chỉ nghĩa là không có eval nào được đo là không-phân-biệt.

## Variance

none — every multi-run eval is uniform

## Iterations

Vòng 5: REJECT vì AC-4 (phép đo thiếu vế dùng nhãn riêng) và AC-10 (15/11 = 53). Vòng 6: AC-4 thêm ca itest + assert quan hệ ở test thuần; AC-10 đo trên bài thu tới mốc vòng 4 theo lời Mạnh. Mọi eval máy và bảy suite xanh; E9 chờ người.

### Re-pin lần 1 — 2026-12-08, do lấy main sau chữ ký
run_id: repin-20261208T162041Z-65071
sha: cab6039de6518ffcc49df6213e62d828cd5787a5 · suites: 9 lệnh exit 0 · evals: 12/12 eval máy đạt kỳ vọng · ngoài làn máy: E9
