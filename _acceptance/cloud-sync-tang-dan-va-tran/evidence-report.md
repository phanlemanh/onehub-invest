---
schema_version: 2
feature_slug: cloud-sync-tang-dan-va-tran
verdict: REJECT
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: dd3fb55655d6810b7666894e3546a27f634b7c50
human_signoff:
---

# Evidence Report: cloud-sync-tang-dan-va-tran

Vòng 2 chấm trên M5 (M5.MSA, cách chấm-2): worktree riêng đứng đúng `dd3fb5565`, chạy tuần tự, chờ tải ≤ 10. E3 và E10 chạy với
`DATABASE_URL` trỏ bản chép máy thu `oneinvest_may_thu` (chỉ đọc). 12/12 eval đạt; mọi lỗi high của vòng 1 đã sửa.

REJECT vì một lệnh suite đỏ do chính hàng này gây ra. Ở suite `app_ui`, hai ca E4c (`app/tests/tin-rao-cong-khai.test.tsx`) gọi
`syncOnce` thật và nay dừng ở pha đọc với lỗi «bảng areas không có khoá chính — không so được với sổ». Lượt trọn của HT10 đòi mọi
bảng trên cloud có khoá chính, mà cloud giả của test dựng bằng `LIKE public.areas INCLUDING DEFAULTS` nên không có khoá. Câu ném
lỗi không có ở `2ec3d4db9`.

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
| E9 | AC-9 | script | PASS |
| E10 | AC-10 | script | PASS |
| E11 | AC-11 | script | PASS |
| E12 | AC-1 | test | PASS |

Lệnh fail không gắn eval: `node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'`. Ba ca đỏ: hai ca E4c do HT10, một ca
DC-AC-1 (30,4 s > 30) là chập chờn khi tải nặng, đã biết, và `main` đã nới ở #645.

## Evidence

Nhật ký trên M5: `~/dev/onehub-invest/.claude/worktrees/cham-ht10/.acceptance-runs/cloud-sync-tang-dan-va-tran/s4-r2-20261202T080726Z/`.

- eval: E1
  run_id: m5-ht10-r2-20261202T080726Z-09
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ht10_test
  verified_at: 2026-12-02T09:43:36Z
  output: |
    ✔ HT10-AC-1/doi-n: trọn rồi đổi 3 thêm, 2 sửa, 1 nghỉ → tin gửi 5, xoá 1; hai phía bằng nhau; lượt lặp 0 dòng; chiều đỏ bỏ dòng sửa
    ✔ HT10-AC-1/tu-dien: đổi từ điển che → lượt kế trọn
    ℹ tests 16 · pass 16

- eval: E2
  run_id: m5-ht10-r2-20261202T080726Z-09
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ht10_test
  verified_at: 2026-12-02T09:43:36Z
  output: |
    ✔ HT10-AC-2/tu-tro: sửa nút cha có con, cháu (asset_nodes.parent_id NO ACTION) → lượt tăng dần xong, hai phía khớp; chiều đỏ bỏ tự trỏ → 23503
    ✔ HT10-AC-2/con-cha: tin nghỉ kéo con; giữ-chỗ ON CONFLICT không xoá dòng được tham chiếu; chiều đỏ đảo thứ tự xoá

- eval: E3
  run_id: m5-ht10-r2-20261202T080726Z-14
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ht10_che
  verified_at: 2026-12-02T09:47:00Z
  output: |
    ℹ tests 5 · pass 5 (ca so JS ↔ maskedSourceExpr trên Postgres chạy, DATABASE_URL = bản chép máy thu)
    doi-chieu: 166555 tin; bị che tên 3, số 0; lệch tên 0, số 0; 308.4s

- eval: E4
  run_id: m5-ht10-r2-20261202T080726Z-09
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ht10_test
  verified_at: 2026-12-02T09:43:36Z
  output: |
    ✔ HT10-AC-4/so: tráo xong ghi sổ; tráo lỗi sổ không đổi; đứt sau khi gửi → sổ hỏng, lượt kế trọn; chiều đỏ ghi sổ trước tráo

- eval: E5
  run_id: m5-ht10-r2-20261202T080726Z-09
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ht10_test
  verified_at: 2026-12-02T09:43:36Z
  output: |
    ✔ HT10-AC-5/doi-soat: 03:00 VN lượt đầu trong ngày trọn, kéo về dòng sửa tay trên cloud; lượt sau cùng ngày tăng dần; --tron ép trọn

- eval: E6
  run_id: m5-ht10-r2-20261202T080726Z-09
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ht10_test
  verified_at: 2026-12-02T09:43:36Z
  output: |
    ✔ HT10-AC-6/tran: quá trần ở pha đọc; giữ tráo quá phần còn lại → lùi; K câu ngắn trong khối DO tổng vượt → lùi, dưới trần → COMMIT; chiều đỏ bỏ DO

- eval: E7
  run_id: m5-ht10-r2-20261202T080726Z-10
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ht10_chan
  verified_at: 2026-12-02T09:46:07Z
  output: |
    hồi quy bộ chặn: ℹ tests 66 · pass 66
    ✔ HT10-AC-7/chan: tên nguồn, S16 trong dòng đổi → dừng, 0 staging; cột ngoài CLOUD_ALLOW, anon đọc được → dừng; xoá > 50 % → chặn tụt; leak gate sau tráo tăng dần

- eval: E8
  run_id: m5-ht10-r2-20261202T080726Z-11
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ht10_tt1
  verified_at: 2026-12-02T09:46:49Z
  output: |
    ✔ HT10-AC-8 bộ đọc TT1 đọc dòng «sync xong … ; kieu tang-dan|tron» trộn với dòng cũ; SYNC FAIL [tran] không tính (kèm chiều đỏ)
    ℹ tests 50 · pass 50

- eval: E9
  run_id: m5-ht10-r2-20261202T080726Z-12
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ht10_nhip
  verified_at: 2026-12-02T09:46:49Z
  output: |
    ℹ tests 89 · pass 89

- eval: E10
  run_id: m5-ht10-r2-20261202T080726Z-15
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ht10_kho
  verified_at: 2026-12-02T09:52:08Z
  output: |
    do-toc trọn: catalog 0.0s · gate-pre 0.0s · read 6.0s · so 11.9s · che 24.1s · scan 29.1s
    do-toc tăng dần: catalog 0.0s · gate-pre 0.0s · read 4.7s · so 7.3s · che 0.0s · scan 0.0s
    do-toc: trọn 71.1s (ngưỡng 120s) · tăng dần 12.0s (ngưỡng 60s); gửi 0 dòng, xoá 0 khoá

- eval: E11
  run_id: m5-ht10-r2-20261202T080726Z-13
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ht10_do_nhip
  verified_at: 2026-12-02T09:46:59Z
  output: |
    ℹ tests 4 · pass 4

- eval: E12
  run_id: m5-ht10-r2-20261202T080726Z-06
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-02T08:37:32Z
  output: |
    ✔ SLT-DC-10 lát s03-loai-tin: lần một thêm n, lần hai cùng seed thêm 0, --thu thêm 0
    ℹ tests 37 · pass 37 · fail 0 · duration_ms 3709532

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: m5-ht10-r2-20261202T080726Z-01
  exit_code: 0
  verified_at: 2026-12-02T08:09:27Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: m5-ht10-r2-20261202T080726Z-02
  exit_code: 0
  verified_at: 2026-12-02T08:16:10Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: m5-ht10-r2-20261202T080726Z-03
  exit_code: 1
  verified_at: 2026-12-02T08:16:24Z
  output: |
    ✖ E4c sync thật, chưa catch-up — Error: bảng areas không có khoá chính — không so được với sổ (sync-cloud.mjs:1137, phase read)
    ✖ E4c sau catch-up — cùng lỗi
    ✖ DC-AC-1 thời gian thật — 600 chạy 30.4 giây > 30 (chập chờn khi tải, ngoài HT10)
    ℹ fail 3

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: m5-ht10-r2-20261202T080726Z-04
  exit_code: 0
  verified_at: 2026-12-02T08:27:49Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: m5-ht10-r2-20261202T080726Z-05
  exit_code: 0
  verified_at: 2026-12-02T08:33:13Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: m5-ht10-r2-20261202T080726Z-07
  exit_code: 0
  verified_at: 2026-12-02T09:43:35Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: m5-ht10-r2-20261202T080726Z-08
  exit_code: 0
  verified_at: 2026-12-02T09:43:35Z

### Review vòng 2

Mười mục trong hợp đồng của vòng 1: #1 (khoá ngoại tự trỏ), #3 (so băm từng dòng), #4, #5, #6, #7, #8 đã sửa, có chiều đỏ. #2 (trần
lượt trọn) đã sửa trong mã nhưng chưa có chiều đỏ. #9 cố ý để Cổng Bằng chứng quyết (sổ d-…-30). #10 sửa một phần: `--doi-chieu`
nay đỏ khi 0 tin; `runDoToc` vẫn không nêu pha khi quá giờ.

Lỗi trong hợp đồng của vòng này:

1. AC-5, high, từ suite. Lượt trọn nay dừng ở pha đọc khi một bảng trên cloud thiếu khoá chính. Trước HT10, lượt trọn không cần khoá
   (xoá rồi chép lại). Có hai cách sửa: lượt trọn vẫn tráo bảng không khoá và chỉ bỏ ghi sổ cho bảng ấy; hoặc cloud giả của test
   `tin-rao-cong-khai` dựng kèm khoá chính, nếu cloud thật chắc chắn có khoá ở mọi bảng FILL.
2. AC-6, medium, đo. Ca (d) cấy giờ ngủ vào trước `END $chk$;`, mà khối `$chk$` đã có từ vòng 1. Vì vậy mã vòng 1 (tráo trọn bằng
   nhiều câu rời) vẫn xanh. Cần cấy giờ ngủ rải giữa các câu DELETE/INSERT, hoặc ghim bằng test thuần rằng không còn câu
   `DELETE`/`INSERT INTO public.` nào nằm ngoài khối.
3. AC-6, low. Thân tráo trọn nay là một câu nên bị chặn ở `SWAP_TIMEOUT_S` 300 s dù trần lượt trọn là 1.500 s; thông điệp «quá trần
   1500 s» nêu sai nguyên nhân. 85 lượt thật lâu nhất 124 s.

## Known limits

- Baseline (A/B) không đo ở vòng này: lượt chấm chạy theo cách chấm-2, không có làn baseline.

## Ngoài hợp đồng

- (low) Chặn tụt theo sổ không có sàn cho bảng nhỏ, không có lối audit: một bảng đổi khoá trọn chặn mọi lượt tăng dần tới 03:00.
- (low) Đổi một nút gốc kéo cả cây con và bảng con, khối gửi có thể vượt trần 100 s rồi lặp tới 03:00; chưa đo trên dữ liệu thật.
- (medium, mang từ vòng 1) Không tự chuyển sang lượt trọn khi lượt tăng dần quá trần lặp lại.

## Analyst

Baseline không đo: cách chấm-2 không chạy làn baseline trên `diffBase`.

## Variance

none — không eval nhiều lượt. DC-AC-1 (suite app_ui) chập chờn theo tải, ngoài hàng này.

## Iterations

Round 1: REJECT từ review — bốn lỗi high trong hợp đồng (AC-2, AC-6, đo AC-1, đo AC-3). Trả P2 sửa.
Round 2: 12/12 eval đạt, mọi lỗi high vòng 1 đã sửa; REJECT vì suite app_ui đỏ hai ca E4c do lượt trọn nay đòi khoá chính ở mọi bảng
cloud. Kèm một lỗ đo medium (chiều đỏ ca (d) của E6). Trả P2 sửa.
