---
schema_version: 2
feature_slug: cloud-sync-tang-dan-va-tran
verdict: REJECT
failed_evals: [E1, E3, E6, E7, E11]
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 03871cf024a61faca52bf69f95c65af4e83b309d
human_signoff:
---

# Evidence Report: cloud-sync-tang-dan-va-tran

Vòng 1, chấm trên M5 (M5.MSA, cách M5.chấm-2: worktree riêng đứng đúng sha, chạy tuần tự, chờ tải ≤ 10). REJECT từ phần review:
bốn lỗi mức cao, đều nằm trong hợp đồng: AC-2, AC-6 là lỗi mã; AC-1, AC-3 là lỗ đo. GS dừng lượt máy khi mới xong 2/13 lệnh, nên
các eval máy chưa chạy ở vòng này. `failed_evals` liệt các eval mà review chỉ ra là không bắt được lỗi mà AC của nó hứa bắt.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | FAIL (review: chỉ so tập khoá, không so băm dòng) |
| E2 | AC-2 | script | không chạy — lỗi mã AC-2 (khoá ngoại tự trỏ) ngoài ca thử |
| E3 | AC-3 | script | FAIL (review: ca so SQL skip khi lệnh không đặt DATABASE_URL) |
| E4 | AC-4 | script | không chạy |
| E5 | AC-5 | script | không chạy |
| E6 | AC-6 | script | FAIL (review: lượt trọn nhiều câu vượt trần vẫn COMMIT; staging dọn chưa đếm) |
| E7 | AC-7 | script | FAIL (review: chặn tụt đo tổng dòng, không đo số khoá xoá) |
| E8 | AC-8 | script | không chạy |
| E9 | AC-9 | script | không chạy |
| E10 | AC-10 | script | không chạy |
| E11 | AC-11 | script | FAIL (review: so thời lượng tới «sync xong» với trần tới COMMIT) |
| E12 | AC-1 | test | không chạy |

## Evidence

Lượt máy dừng theo lệnh GS sau hai suite. Nhật ký trên M5:
`~/dev/onehub-invest/.claude/worktrees/cham-ht10/.acceptance-runs/cloud-sync-tang-dan-va-tran/s4-r1-20261202T074235Z/chinh/`.

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: m5-ht10-r1-20261202T074235Z-01
  exit_code: 0
  verified_at: 2026-12-02T07:57:36Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: m5-ht10-r1-20261202T074235Z-02
  exit_code: 0
  verified_at: 2026-12-02T08:02:47Z

### Review — trong hợp đồng

Bảng đủ, kèm kịch bản: `review-findings.md`.

1. AC-2, high. `pipeline/sync-cloud.mjs` `keoCon` bỏ khoá ngoại tự trỏ (`f.src === cha`), nên khi sửa một nút cha
   `asset_nodes` có nút con thì câu DELETE cha trong tráo tăng dần gặp 23503. Giao dịch lùi, sổ không đổi, mọi lượt sau lặp lại lỗi,
   cloud đứng tới lượt trọn 03:00.
2. AC-6, high. `buildSwapSql` (lượt trọn) là nhiều câu rời. `statement_timeout` tính riêng từng câu, nên tổng vượt trần vẫn COMMIT.
   Ca chiều đỏ `ngoai(6)` của chính test chứng điều này. E6 chỉ thử lượt tăng dần.
3. AC-1, high (đo). `lechHaiPhia` chỉ so tập khoá hai phía cộng một cột của ba tin, không so băm từng dòng mọi bảng FILL.
4. AC-3, high (đo). Ca so JS với `maskedSourceExpr` trên Postgres skip khi lệnh `ht10_che` không đặt `DATABASE_URL`.
5. AC-7, medium. Chặn tụt dùng `shrinkVerdict` trên tổng số dòng hai phía, không xét số khoá xoá so với số dòng sổ.
6. AC-6, medium (đo). Staging dọn sau quá trần chỉ được đếm ở ca quá trần pha đọc, lúc staging còn rỗng.
7. AC-11, medium. `do-nhip-cloud-sync.mjs` đo thời lượng tới dòng «sync xong» (đã gồm leak gate) rồi so với trần tính tới COMMIT.
   p50 khoảng cách gộp cả lượt trọn.
8. AC-4, low–medium. Mọi lỗi có SQLSTATE bị coi là đã lùi, sai với 08xxx, 57P01/02, XX000.
9. AC-6, AC-10, AC-3, low (đo). Không ca nào thử trần leak gate 45 s hay trần trọn. E10 chỉ đỏ khi quá giờ. `--doi-chieu` không kiểm số tin.

## Known limits

- Eval máy E1–E12 chưa chạy ở vòng này, chỉ hai suite chạy. Vòng 2 chạy trọn trên sha sửa.

## Ngoài hợp đồng

- (medium) Không tự chuyển sang lượt trọn khi khối đổi vượt trần lặp lại, nên cloud đứng tới 03:00. `keoCon` kéo con của bảng
  giữ-chỗ `areas` là thừa.
- (low) `scripts/cloud-sync.sh` ghi dấu bước phụ sau `push-ops-facts`, nên với nhịp 900 s bước phụ chỉ chạy mỗi 30′.
- (low) Một cột giờ chung có hơn một giá trị thì dừng mọi lượt tăng dần.

## Analyst

Baseline không đo: vòng dừng trước các eval máy.

## Variance

none — không eval nhiều lượt.

## Iterations

Round 1: REJECT từ review. Bốn lỗi high trong hợp đồng (AC-2 khoá ngoại tự trỏ, AC-6 trần lượt trọn, đo AC-1, đo AC-3) cộng bốn
lỗi medium/low. Lượt máy dừng sau 2/13 lệnh, cả hai xanh. Trả P2 sửa.
