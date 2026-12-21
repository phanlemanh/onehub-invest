---
schema_version: 2
feature_slug: danh-ba-len-cloud-sua-dong-bo
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 953ab5e866155bba2228904141393e710a5eb1f0
human_signoff: Mạnh 2026-12-18
---

# Evidence Report: danh-ba-len-cloud-sua-dong-bo

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | test | PASS |
| E8 | AC-7 | test | PASS |
| E9 | AC-7 | test | PASS |
| E10 | AC-8 | judgment | PASS (hội đồng đề xuất, chờ người quyết ở Cổng 2) |

## Evidence

- eval: E1
  run_id: tay-r1-E1-20261217T101416Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dn4b_bang
  verified_at: 2026-12-17T11:11:03Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval

- eval: E2
  run_id: tay-r1-E2-20261217T101416Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dn4b_bang
  verified_at: 2026-12-17T11:11:03Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval

- eval: E3
  run_id: tay-r1-E3-20261217T111103Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dn4_sync
  verified_at: 2026-12-17T11:22:43Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval

- eval: E4
  run_id: tay-r1-E4-20261217T112243Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dn4b_lam_tuoi
  verified_at: 2026-12-17T11:45:10Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval

- eval: E5
  run_id: tay-r1-E5-20261217T111103Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dn4_sync
  verified_at: 2026-12-17T11:22:43Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval

- eval: E6
  run_id: tay-r1-E6-20261217T114510Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dn4b_do
  verified_at: 2026-12-17T12:14:03Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval

- eval: E7
  run_id: tay-r2-E7-20261217T152916Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dn4_view
  verified_at: 2026-12-17T16:46:46Z
  carried_from_round: 2
  output: |
    carry-forward tu round 2 — delta khong cham paths cua eval

- eval: E8
  run_id: tay-r1-E8-20261217T124830Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dn4_api
  verified_at: 2026-12-17T13:00:07Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval

- eval: E9
  run_id: tay-r1-E9-20261217T130008Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb5_ten_nguon
  verified_at: 2026-12-17T13:00:08Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval

### Judgment

Đề xuất panel cho E10: PASS. Cả ba góc nhìn bỏ phiếu PASS. Để human_override trống cho người quyết ở Cổng 2.

- eval: E10
  judged_by: judge panel (domain-correctness, operational-feasibility, spec-alignment)
  verdict: PASS
  rationale: Năm bước của ap.md đều có đủ năm mục. Số chạy thử bước 1 đến 3 khớp tệp đo M5 (run 20261217031327-7d3ac9). Cách lùi bước 1 gỡ đủ đối tượng của migration 175. Bảng «Lời nào còn phủ» tách lời 16/12 khỏi các bước cần lời mới.
  votes:
    - domain-correctness: PASS — Mọi số lấy từ tệp đo khớp đúng một dòng của do-sync-m5.txt: 949, 310392, 409110 và 150 dòng, làm tươi 627,3 s tức 13,84 phút, kho bộ chặn 0, tổng ước 817,0 s. Số nằm ngoài tệp (913 toà, 564 dự án, N=2, 107.180) ghi rõ nguồn là tờ áp DN4 hoặc «không nằm trong tệp đo». Cách lùi bước 1 gỡ đủ hàm, năm bảng, bốn view v_chieu_*, khoá GUC, thứ tự DROP hợp lý.
    - operational-feasibility: PASS — Bước 1 đến 5 đủ năm thứ; bước 4 và 5 nói rõ không có dòng trong tệp đo. Điểm nhỏ còn lại: Known limits ghi «1,44 triệu dòng» không có dòng tương ứng trong tệp đo và lệch với 1.341.922 của lượt A; không phải số chạy thử nên không đủ để hạ phiếu.
    - spec-alignment: PASS — Mọi số chạy thử khớp tệp đo, hệ số 1,323, 679,9 s, tổng ước 817,0 s không vượt 1.500. Lưu ý nhỏ: Known limits ghi lượt sync cũ 1,44 triệu dòng, còn bước 3 ghi 1.341.922 dòng, con số này chưa được đối chiếu.
  required_evidence:
    - (judge không nêu bằng-chứng-thiếu)
  human_override: Đạt — Mạnh 2026-12-18

## Known limits

## Ngoài hợp đồng

Có bốn mục known-limits và một mục wont-fix ngoài hợp đồng, xem review-findings.md; người quyết ở Cổng 2.

## Analyst

carried tu round 1 — baseline khong do lai round nay

Không có eval không-phân-biệt cần liệt kê. Field baseline của mọi eval ghi n-a vì round này không đo lại.

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: E1 đến E6, E8, E9 chạy và đạt; E7 cần chạy lại sau khi sửa phát hiện AC-7 của S4 vòng 1.
Round 2: chỉ E7 chạy lại (run tay-r2-E7-20261217T152916Z), các eval còn lại mang từ round 1; E10 do hội đồng đề xuất PASS, chờ người.

### Re-pin lần 1 — 2026-12-19, do sửa E6 ghi ra .acceptance-runs, paths E7 E10 theo lời Mạnh, lấy main 39cd886f
run_id: repin-20261219T011903Z-32532
sha: 953ab5e866155bba2228904141393e710a5eb1f0 · suites: 9 lệnh exit 0 · evals: 9/9 eval máy đạt kỳ vọng · ngoài làn máy: E10 · diff chạm vật đo ngoài làn máy: E10 — chưa chứng lại, đi vòng S4 delta · AC không có chốt máy: AC-8
