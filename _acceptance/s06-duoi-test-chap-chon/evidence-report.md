---
schema_version: 2
feature_slug: s06-duoi-test-chap-chon
verdict: PASS
failed_evals: []
verified_by: M5.CG7 (phiên chấm trên máy M5, làn tay theo phán của GS)
enforcement_mode: strict
bypass_used: false
verified_commit: 9a97ec14a855c06f6d71b7bb03d893c5efb13500
human_signoff: Mạnh 2026-12-06
---

# Evidence — s06-duoi-test-chap-chon, vòng 1 (S4-r1)

Chấm tại `9a97ec14a855c06f6d71b7bb03d893c5efb13500`, 2026-12-05 14:30Z – 14:43Z trên M5. Làn tay theo phán của GS 05/12 (cùng lối
s06-thu-so-goc-co-dinh): không gọi acceptance-verify; mỗi lệnh chạy đúng chuỗi cmd của `config:executors.*` mà evals.yaml trỏ tới,
dòng run-log do bộ chạy ghi lúc chạy; cổng tải (tải 1′ < 9 và số làn < 3) đo trước mỗi lệnh. Không DB, không mạng (shim).
Nhánh chỉ đổi `pipeline/scripts/collect-s06-duoi.test.mjs` ngoài hồ sơ, nên suite chạy là pipeline_a và pipeline_b.

| Eval | AC | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test (s06dtc_lap) | PASS |
| E2 | AC-2 | test (s06dtc_ca) | PASS |
| E3 | AC-3 | test (s06dtc_ep_cu) | PASS |

## Evidence

- eval: E1
  run_id: s06-duoi-test-chap-chon-E1-20261205T143008-m5
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.s06dtc_lap
  verified_at: 2026-12-05T14:30:14Z
  output: |
    tự kiểm: bản cũ ép 0,5 → bộ đếm nhận đỏ (exit 1 · pass 53 · fail 2 · skipped 5)
    lặp 30 lần: 30/30 xanh (mỗi lần đòi pass 56 · fail 0 · skipped 5)

- eval: E2
  run_id: s06-duoi-test-chap-chon-E2-20261205T143014-m5
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.s06dtc_ca
  verified_at: 2026-12-05T14:30:14Z
  output: |
    HEAD: exit 0 · pass 56 · fail 0 · skipped 5
    ✔ có: nghỉ trước lời gọi rơi đúng 3000 ms → vẫn chỉ có hai lần lùi [1500, 3000]
    ✔ có: lỗi mạng → thử lại tới đủ 3 lần rồi ném lỗi thường (không phải bị chặn)
    ✔ có: 429 và 403 → ném dungLuot ngay sau đúng 1 lời, không thử lại
    cấy lọc theo giá trị: thoát 1 (đúng kỳ vọng) · pass 55 · fail 1 · skipped 5 · ✖ đúng ca tái tạo
    CA OK

- eval: E3
  run_id: s06-duoi-test-chap-chon-E3-20261205T143015-m5
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.s06dtc_ep_cu
  verified_at: 2026-12-05T14:30:15Z
  output: |
    HEAD, ép Math.random=0,5: exit 0 · pass 56 · fail 0 · skipped 5
    bản cũ 4cf355a0d, ép Math.random=0,5: thoát 1 (đúng kỳ vọng) · pass 53 · fail 2 · skipped 5 · ✖ ca 429/403 và ca lỗi mạng
    dãy lùi đếm được: lỗi mạng [3000,1500,3000,3000,3000] · 429/403 [3000]
    EP OK

## Suite

- pipeline_a — lượt `s06-duoi-test-chap-chon-SUITE-pipeline_a-20261205T143015-m5`: xanh, tests 504 · pass 483 · fail 0 · skipped 21.
- pipeline_b — lượt `s06-duoi-test-chap-chon-SUITE-pipeline_b-20261205T144109-m5`: xanh, tests 1008 · pass 1006 · fail 0 · skipped 2.

## Review

Một tác tử soát chỉ đọc, ngữ cảnh mới: không lỗi trong hợp đồng; cấy năm lỗi vào bộ thu đều làm ca có tên đỏ; một mục ngoài hợp
đồng mức thấp — xem `review-findings.md`.

## Iterations

- r1 (2026-12-05, M5, làn tay theo phán của GS): E1 · E2 · E3 PASS; pipeline_a, pipeline_b xanh; verdict PASS.
