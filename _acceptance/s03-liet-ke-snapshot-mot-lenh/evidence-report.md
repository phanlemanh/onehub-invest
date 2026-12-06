---
schema_version: 2
feature_slug: s03-liet-ke-snapshot-mot-lenh
verdict: PASS
failed_evals: []
verified_by: M5.CG7 (phiên chấm trên máy M5, làn tay theo phán của GS; E3 chạy trên Mac mini bởi LL)
enforcement_mode: strict
bypass_used: false
verified_commit: 3d8c3ea637a000e725b4c70199457f86a728a352
human_signoff: Mạnh 2026-12-05
---

# Evidence — s03-liet-ke-snapshot-mot-lenh, vòng 1 (S4-r1)

Chấm tại `bdcba51a643dd5ca647f96d9cbab06e43e379556` (vật mã = 5eeab013f; sau đó chỉ thêm dòng run-log), 2026-12-05
10:15Z – 10:50Z. Làn tay theo phán của GS 05/12: không gọi acceptance-verify, không sinh s4-args; mỗi lệnh chạy đúng chuỗi
cmd của `config:executors.*` mà evals.yaml trỏ tới, dòng run-log do bộ chạy ghi lúc chạy (máy, giờ, mã thoát, băm nhật ký).
E1, E2, E4 và suite scripts chạy trên M5; E3 cần cây snapshot thật, không có ở M5 (raw snapshot không chép sang M5), nên LL
chạy trên Mac mini ở cùng sha. Verdict tính trên kết quả thật của cả bốn eval.

| Eval | AC | Executor | Máy | Verdict |
|---|---|---|---|---|
| E1 | AC-1 | test (s03lk_test) | M5 | PASS |
| E2 | AC-1 | test (s03lk_mau) | M5 | PASS |
| E3 | AC-2 | test (s03lk_that) | chạy trên Mac mini bởi LL, vì cây snapshot không có ở M5 (raw snapshot không chép sang M5) | PASS |
| E4 | AC-3 | test (s03lk_cay) | M5 | PASS |

## Evidence

- eval: E1
  run_id: s03-liet-ke-snapshot-mot-lenh-E1-20261205T101505-m5
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.s03lk_test
  verified_at: 2026-12-05T10:16:05Z
  output: |
    ℹ tests 57 · ℹ pass 57 · ℹ fail 0 · ℹ skipped 0; không dòng ✖ (60 s)

- eval: E2
  run_id: s03-liet-ke-snapshot-mot-lenh-E2-20261205T101605-m5
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.s03lk_mau
  verified_at: 2026-12-05T10:16:06Z
  output: |
    awk: /usr/bin/awk · awk version 20200816
    [locale phiên chấm] mới · mới-apify · cũ: exit 0 · 6 dòng danh sách (băm 104cf65084d91b41) · 1 dòng cảnh báo (băm 4823b3e119cb1678)
    [LC_ALL=C] mới · mới-apify · cũ: exit 0 · 6 dòng danh sách (băm 104cf65084d91b41) · 1 dòng cảnh báo (băm 4823b3e119cb1678)
    phần trước nạp: mới 0.013 s · mới-apify 0.013 s (cây mẫu)
    cây rỗng: ba bản cùng 1 dòng (băm 01ba4719c80b6fe9) · 1 dòng cảnh báo (băm 0798e9b3c587ff29)
    MAU OK; không dòng TS-RE-LECH, KHOI-LECH, DANH-SACH-LECH, CANH-BAO-LECH, MOI-HAI-BAN-LECH, THOAT-KHAC-0, MAU-SAI-SO, TRUOC-NAP-CHAM

- eval: E3
  run_id: may-thu-E3-20261205T101347
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.s03lk_that
  verified_at: 2026-12-05T10:23:02Z
  output: |
    chạy trên Mac mini (máy thu) bởi LL ở bdcba51a6, cùng chuỗi cmd; dòng run-log do lệnh bọc ghi lúc chạy (log_sha256 51903a57…), CG7 chép nguyên văn
    [LC_ALL=C] mới · mới-apify · cũ: exit 0 · 42.711 dòng danh sách (băm 7ba8681c7994b2fd) · 0 dòng cảnh báo (băm e3b0c44298fc1c14)
    bản cũ chỉ khối liệt kê 551,2 s (in đối chiếu, không ghim)
    phần trước nạp: mới 0,794 s · mới-apify 0,755 s · trần 10 s
    [locale phiên chấm] hai bản mới trùng; THAT OK
    dòng E3 cũ may-thu-E3-20261205T100200 (sha 5eeab013f, cùng mã — git diff 5eeab013f bdcba51a6 chỉ đổi run-log.jsonl) cũng thoát 0, 42.700 dòng

- eval: E4
  run_id: s03-liet-ke-snapshot-mot-lenh-E4-20261205T101606-m5
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.s03lk_cay
  verified_at: 2026-12-05T10:19:08Z
  output: |
    bản chép HEAD: exit 0 · pass 38 · fail 0
    cấy bỏ bước (c): thoát 1 (đúng kỳ vọng) · pass 35 · fail 3 · ✖ đúng ba ca 0412-5 · đúng ba ca 0412-5: có
    cấy dời bước (c) lên trước vòng thu: thoát 1 (đúng kỳ vọng) · pass 37 · fail 1 · ca lượt lành đỏ: có
    CAY OK

## Suite

Suite scripts (`bash db/db-thu.sh oneinvest_suite_scripts --chay node --test scripts/*.test.mjs`), lượt
`s03-liet-ke-snapshot-mot-lenh-SUITE-scripts-20261205T101917-m5`: đỏ sẵn trên nền, không phải của vật.
tests 951 · pass 947 · fail 3 · skipped 1. Ba ca đỏ: HT48-AC-4 (`scripts/check-freshness.test.mjs`), KDM-AC-3
(`scripts/kiem-tin-rao-gan-khu-vuc.test.mjs`), NK-AC-1 (`scripts/so-nguon-kho.test.mjs`).

Đối chứng: ba tệp ấy chạy ở gốc main 73d009f85 trên cùng M5, cùng bản mẫu DB thử (10:37Z–10:50Z) đỏ đúng ba ca này (tests
105 · pass 102 · fail 3; nhật ký `.acceptance-runs/s03-liet-ke-snapshot-mot-lenh/lan-tay/nen-73d009f85-ba-tep.log`). Ba tệp
không đổi trên nhánh (`git diff 73d009f85 bdcba51a6` không chạm). Hai ca đỏ vì nhịp S02/S06 trong bản mẫu DB thử của M5 lệch
bảng mong đợi; KDM-AC-3 vì lượt nền gỡ 7 tin có phường trên cùng bản mẫu đó (bản mẫu chép từ `oneinvest` của M5, cũ từ 28/11
theo GS). Các suite khác của `feature_loop.suite_keys` không có vùng bị nhánh đổi (nhánh chỉ đổi `scripts/`).

## Review

Một tác tử soát chỉ đọc, ngữ cảnh mới: không lỗi hành vi ở AC-1..AC-3; ba mục ngoài hợp đồng mức thấp — xem
`review-findings.md`.

## Iterations

- r1 (2026-12-05, M5, làn tay theo phán của GS): E1 · E2 · E4 PASS trên M5; E3 PASS trên Mac mini (LL); suite scripts đỏ sẵn
  trên nền (đối chứng ở 73d009f85); verdict PASS.

### Re-pin lần 1 — 2026-12-05, do test e2e thu đuôi dùng transform giả sau CI đỏ #696
run_id: repin-20261205T120101Z-59016
sha: 3d8c3ea637a000e725b4c70199457f86a728a352 · suites: 8 lệnh exit 0 · evals: 4/4 eval máy đạt kỳ vọng
