---
schema_version: 2
feature_slug: danh-ba-len-cloud-sua-dong-bo
verdict: REJECT
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 0350d8900a5001fc59d795d31be410d116f7fad7
human_signoff:
---

# Evidence Report: danh-ba-len-cloud-sua-dong-bo

Round 1. Cả chín eval máy (E1 đến E9) là carry-forward từ round 1: delta không chạm paths của các eval này, nên round này không chạy lại. Verdict REJECT do hai phát hiện TRONG hợp đồng (AC-7) ở `review-findings.md`, không do eval máy nào đỏ.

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
| E10 | AC-8 | judgment | UNCERTAIN |

## Evidence

- eval: E1
  run_id: tay-r1-E1-20261217T101416Z
  exit_code: 0
  verifier: config:executors.test.dn4b_bang
  verified_at: 2026-12-17T11:11:03Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval

- eval: E2
  run_id: tay-r1-E2-20261217T101416Z
  exit_code: 0
  verifier: config:executors.test.dn4b_bang
  verified_at: 2026-12-17T11:11:03Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval

- eval: E3
  run_id: tay-r1-E3-20261217T111103Z
  exit_code: 0
  verifier: config:executors.test.dn4_sync
  verified_at: 2026-12-17T11:22:43Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval

- eval: E4
  run_id: tay-r1-E4-20261217T112243Z
  exit_code: 0
  verifier: config:executors.test.dn4b_lam_tuoi
  verified_at: 2026-12-17T11:45:10Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval

- eval: E5
  run_id: tay-r1-E5-20261217T111103Z
  exit_code: 0
  verifier: config:executors.test.dn4_sync
  verified_at: 2026-12-17T11:22:43Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval

- eval: E6
  run_id: tay-r1-E6-20261217T114510Z
  exit_code: 0
  verifier: config:executors.test.dn4b_do
  verified_at: 2026-12-17T12:14:03Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval

- eval: E7
  run_id: tay-r1-E7-20261217T121403Z
  exit_code: 0
  verifier: config:executors.test.dn4_view
  verified_at: 2026-12-17T12:48:30Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval

- eval: E8
  run_id: tay-r1-E8-20261217T124830Z
  exit_code: 0
  verifier: config:executors.test.dn4_api
  verified_at: 2026-12-17T13:00:07Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval

- eval: E9
  run_id: tay-r1-E9-20261217T130008Z
  exit_code: 0
  verifier: config:executors.test.pb5_ten_nguon
  verified_at: 2026-12-17T13:00:08Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval

- eval: E10
  judged_by: judge panel de xuat (domain-correctness, operational-feasibility, spec-alignment)
  verdict: UNCERTAIN
  rationale: Ca ba judge cung thấy năm bước ap.md đủ năm mục, cách lùi gỡ đủ đối tượng 175 tạo, bảng lời cũ và lời mới rõ. Số chạy thử chính khớp do-sync-m5.txt. Nhưng 663,2 s, 14,16 phút, 815,7 s (và hệ số 1,28) dẫn từ do-sync-m5-s4.txt nằm ngoài input; 913 toà dẫn từ contract.md; bước 4 và 5 không có số M5 trong tệp đo.
  panel:
    - domain-correctness: UNCERTAIN
    - operational-feasibility: UNCERTAIN
    - spec-alignment: UNCERTAIN
  required_evidence:
    - Nội dung evidence/do-sync-m5-s4.txt (thư mục _acceptance/danh-ba-len-cloud-sua-dong-bo/evidence/) có đúng các dòng 663,2 s, 14,16 phút (hệ số 1,28) và tổng ước 815,7 s mà ap.md trích; hoặc thêm tệp này vào Input của E10, hoặc sửa ap.md chỉ còn số của do-sync-m5.txt và ghi nguồn S4 cạnh số.
    - Một dòng trong tệp đo cho số 913 toà (registry_buildings), hoặc ap.md ghi rõ số này không phải số M5.
    - Làm rõ bước 4 và 5 không có số chạy thử từ lượt M5 (chỉ có test dn4_api và dn4_do), và nhật ký lượt chấm M5 ở 32960740f cho thấy hai test xanh; câu dò N=2 và 107.180 căn trùng mã trước miễn, 0 sau miễn lưu thành tệp trong evidence/.
  human_override:  # chi nguoi ghi

## Known limits

## Ngoài hợp đồng

## Analyst

none — moi eval feature deu red tren baseline (co phan biet)

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: không eval máy nào đỏ; REJECT do hai phát hiện trong hợp đồng AC-7 (data-api/test/khong-gian-upi.test.ts chưa gọi làm tươi sau 175; itest pipeline/tests/danh-ba-len-cloud.itest.mjs đo view tính thay vì bốn bảng chiếu). E10 còn UNCERTAIN chờ người. Returned to implementation.
