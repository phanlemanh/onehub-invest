---
schema_version: 2
feature_slug: lich-nguon-kho
verdict: PASS
failed_evals: []
reason:
verified_by: feature-loop:cham-lenh
enforcement_mode: strict
bypass_used: false
verified_commit: bf6a12fff9b7ae5400c45f845d692061a9283b8e
human_signoff: Mạnh 2026-12-02
---

# Evidence Report: lich-nguon-kho

Vòng verify 3, làn tay trên M5 (GS chọn (c) ngày 10/12), HEAD `bf6a12ff` (nhánh `fix/lich-nguon-kho-gd2-sach`, PR #713).
Worktree `.claude/worktrees/ghim-lnk-m5`, cây sạch. Từ lần ghim xanh `82f8dd96` tới HEAD nhánh chỉ nhận gộp main; mã của
chính hồ sơ (bộ thu, probe, evals) không đổi. Vòng này thay lượt ghim lại vì làn ghim lại của kit không nhận kết quả eval
chạy ở máy khác: E7 chỉ chạy được trên Mac mini.

Chín suite chạy trọn trên M5, đều thoát 0. Tám eval chạy trên M5 (E1–E6, E8, E9) đều đạt. E7 «chờ Mac mini» theo cách
VH4 vòng 4 làm với E4, rồi ghép khối LL chạy tay trên Mac mini ở đúng sha `bf6a12ff`: thoát 0. Cả 9 eval đạt `expected`.
«Ngoài hợp đồng» giữ 2 mục của vòng 2, không chặn.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | script | PASS (LL chạy tay trên Mac mini, ghép vào vòng này) |
| E8 | AC-8 | test | PASS |
| E9 | AC-9 | script | PASS |

## Evidence

Run_id chung của lượt M5 `r3-20261210T082528Z` (bắt đầu 08:25:29Z, xong 09:51:31Z, 86 phút, tải 1′ lúc khởi 1.50).
Output thô ở `.acceptance-runs/lich-nguon-kho/r3-20261210T082528Z/<E>.log` trên M5. Mỗi eval có dòng riêng trong
`run-log.jsonl`, ghi ngay lúc chạy. E1 và E2 cùng lệnh, chạy một lần. Dòng log có tên nguồn thật được lược khỏi output dưới.

- eval: E1
  run_id: r3-20261210T082528Z
  exit_code: 0
  verifier: probes/bo-nap-nhan.mjs
  verified_at: 2026-12-10T09:42:04Z
  output: |
    OK S09 sinh snapshot vn__s09-danh-ba__*
    OK S09 bộ nạp nhận manifest, 1 item
    OK đối chứng S09 schema 4 bị từ chối: schemaVersion 4 chưa hỗ trợ (chỉ 15,16)
    BO NAP NHAN OK

- eval: E2
  run_id: r3-20261210T082528Z
  exit_code: 0
  verifier: probes/bo-nap-nhan.mjs
  verified_at: 2026-12-10T09:42:04Z
  output: |
    OK S16 sinh snapshot vn__s16-thuoc-tinh__*
    OK S16 bộ nạp qua kiểm manifest + sha256, dừng ở bước nối DB
    OK đối chứng S16 schema 4 bị từ chối
    BO NAP NHAN OK
  note: dùng chung lượt với E1.

- eval: E3
  run_id: r3-20261210T082528Z
  exit_code: 0
  verifier: config:executors.test.collector
  verified_at: 2026-12-10T09:42:20Z
  output: |
    ✔ scheduler thật: snapshot s09-danh-ba schema 16 — bộ nạp S09 nhận (nguồn + schema)
    ✔ scheduler thật: snapshot s16-thuoc-tinh schema 14 — bộ nạp chi-tiet nhận (s16-* + sha256)
    ✔ S07 mã 0 qua scheduler — KHÔNG để thư mục nào, thoát 0
    ✔ S07 mã 5 qua scheduler — dọn .partial, thoát 45, không thư mục thật
    ℹ tests 9
    ℹ pass 9
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0

- eval: E4
  run_id: r3-20261210T082528Z
  exit_code: 0
  verifier: probes/cli-ma-thoat.sh
  verified_at: 2026-12-10T09:42:36Z
  output: |
    OK s16-thuoc-tinh FAKE=5 → 45
    OK s16-thuoc-tinh FAKE=4 → 40
    OK S07 không để thư mục bản thu
    CLI MA THOAT OK
  note: đủ 5 dòng OK mã thoát đúng bảng AC-4; ba dòng ca S07 lược khỏi output vì log in kèm tên nguồn thật.

- eval: E5
  run_id: r3-20261210T082528Z
  exit_code: 0
  verifier: config:executors.test.collector
  verified_at: 2026-12-10T09:42:42Z
  output: |
    ✔ docKetQua: tách items JSONL, bỏ dòng HTML, nhận dừng và xong
    ✔ khoá một-bộ-một-lúc: tươi chặn, thoát trả
    ✔ S10_BANG_HANG_BASE thiếu → ném rõ
    ✔ khoá 60′ tuổi vẫn chặn (ngưỡng trần + 10′)
    ℹ tests 13
    ℹ pass 13
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0

- eval: E6
  run_id: r3-20261210T082528Z
  exit_code: 0
  verifier: config:executors.test.collector
  verified_at: 2026-12-10T09:45:28Z
  output: |
    ✔ scheduler thật: snapshot s09-danh-ba schema 16 — bộ nạp S09 nhận (nguồn + schema)
    ✔ S07 mã 0 qua scheduler — KHÔNG để thư mục nào, thoát 0
    ℹ tests 16
    ℹ pass 16
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0

- eval: E7
  run_id: ll-macmini-20261210T082111Z
  exit_code: 0
  verifier: probes/soat-ten.sh
  verified_at: 2026-12-10T08:21:15Z
  output: |
    12 tệp soát phần thêm · 0 trúng
    SOAT TEN OK
  note: |
    Chờ Mac mini: probe soát tên đọc danh sách tên nguồn thật chỉ có trên Mac mini, nên không chạy ở lượt M5 (cùng cách
    VH4 vòng 4 làm với E4). LL chạy tay trên Mac mini (hostname -s `Mac-mini`), cây sạch ở đúng sha
    bf6a12fff9b7ae5400c45f845d692061a9283b8e, lệnh `bash _acceptance/lich-nguon-kho/probes/soat-ten.sh`,
    08:21:11Z → 08:21:15Z, thoát 0. Kết quả chuyển qua GS; M5.chấm-2 ghép vào run-log (dòng `ghi_sau: true`).
    Log thô giữ trên Mac mini.

- eval: E8
  run_id: r3-20261210T082528Z
  exit_code: 0
  verifier: config:executors.test.collector
  verified_at: 2026-12-10T09:48:09Z
  output: |
    > tsc -p tsconfig.json && cp -R src/test/fixtures dist/test/ && node --test 'dist/test/*.test.js'
    ℹ tests 261
    ℹ pass 261
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0

- eval: E9
  run_id: r3-20261210T082528Z
  exit_code: 0
  verifier: probes/s16-script-con-cach-ly.mjs
  verified_at: 2026-12-10T09:51:21Z
  output: |
    ĐẠT  script con thoát 0
    ĐẠT  ghi đúng 1 item mngt-can-chi-tiet
    ĐẠT  /api/v2/users/me: 1 lời, token a+b
    ĐẠT  /aggregate-fields: 2 lời, token a+b
    ĐẠT  /property-prepare: 1 lời, token a+b
    S16 CACH LY OK
  note: phản chứng đột biến của E9 chạy ở vòng 2 (xem Iterations); mã probe và bộ thu S16 không đổi từ đó.

### Suite hồi quy (cùng lượt `r3-20261210T082528Z`, chạy trên M5)

Lệnh lấy từ `executors.suite.*` của `_acceptance/config.yaml`; app_ui chạy khi giữ cờ app_ui chung của M5, pipeline_that
chạy một mình (không lượt pipeline_that khác). Log pipeline_that giữ trên M5, không đưa vào evidence.

| Suite | Thoát | Giây | Xong lúc |
|---|---|---|---|
| agent | 0 | 362 | 08:31:31Z |
| app | 0 | 20 | 08:31:51Z |
| app_ui | 0 | 486 | 08:39:58Z |
| pipeline_a | 0 | 527 | 08:48:46Z |
| pipeline_b | 0 | 135 | 08:51:02Z |
| pipeline_that | 0 | 3014 | 09:41:17Z |
| ui_lint_rules | 0 | 5 | 09:41:22Z |
| portal_static | 0 | 5 | 09:41:28Z |
| dc1_thoi_gian_that | 0 | 35 | 09:42:04Z |

ui_lint_rules và portal_static tự bỏ qua theo `scripts/suite-neu-doi.mjs` (diff từ merge-base không chạm vùng của chúng).

Network truth: không có eval `ui-check`; mọi eval chạy với nguồn giả, không gọi mạng thật: n-a (driver).

Kho sạch sau lượt chạy: `dist/` gitignored và đã dựng lại từ `src`; `git status` chỉ có `run-log.jsonl` và báo cáo này.

## Known limits

- Ngoài-1: S07 mã 1 (bộ chạy lỗi) và 4 (lượt khác đang chạy) qua scheduler thoát 0, không thoát khác 0; lịch không thấy lỗi bộ
  chạy S07 qua mã thoát, chỉ qua log và thước độ tươi.
- Ngoài-2: scheduler mặc định chỉ chạy trong khung `CONDUCT_WINDOW` 19–23 giờ; plist chạy ngoài khung (08:50, 09:10) phải đặt
  `CONDUCT_WINDOW=off`, không thì lượt bỏ qua im lặng — ghi vào lời GIAO cài plist.
- Ngoài-3: lỗi S09 không phải 403/429 (5xx, mạng) ghi vào `meta.loi` của item rồi đi tiếp, không làm lượt hỏng.

## Ngoài hợp đồng

1. **Thiếu cấu hình S16 → CLI thoát 1** (round 1 đã ghi, xét lại: còn đúng). Chạy CLI thật trên bản chép dist trong
   scratchpad, bỏ `S16_COOKIE_NAME`: «Error: thiếu env S16_COOKIE_NAME …», exit 1, để lại `.partial` có manifest lỗi.
   Mã 1 trùng với mọi lỗi chung khác, lịch không phân biệt được «chưa cấu hình» với «bộ thu hỏng». `.partial` là hành vi
   chủ ý của scheduler (1711-1b), không phải lỗi. Không chặn; nên ghi vào lời GIAO cài plist (kiểm env trước lượt đầu).
2. **Test scheduler không tắt `CONDUCT_JITTER`** (round 1 đã ghi, xét lại: còn đúng). `lich-nguon-kho-scheduler.test.ts`
   chỉ đặt `CONDUCT_WINDOW=off`; `scheduler.ts` bọc `rateLimit` bằng jitter ngủ 2–15 giây khi `CONDUCT_JITTER != "0"`.
   Ca «scheduler thật: snapshot s09-danh-ba schema 16» mất 14 377 ms (E3) và 10 663 ms (E6). Test xanh nhưng chậm và
   thời gian không tất định; test `snapshot-loi-khong-tac-thu-muc` đã đặt `CONDUCT_JITTER: "0"` làm mẫu.

## Analyst

Baseline không đo: hồ sơ dựng trên cùng nhánh, tệp bộ thu mới không có trên `origin/main`. Riêng E9 có phản chứng
đột biến thay baseline (vòng 2).

## Variance

none — eval tất định với nguồn giả, mỗi lệnh chạy một lần; E1/E2 dùng chung output. Thời gian ca S09 qua scheduler dao
động theo jitter (xem «Ngoài hợp đồng» 2) nhưng kết quả không đổi.

## Iterations

Round 1: HỎNG. Probe `bo-nap-nhan.mjs` chưa đặt `S16_COOKIE_NAME`, biến trở thành bắt buộc từ vòng 4 của bộ thu S16,
nên vế S16 ném «thiếu env» trước khi sinh bản thu. Lỗi ở probe, không ở code; sửa ở `2204a61d4`.

Round 2: 9/9 eval đạt trên `2204a61d4` (code `cf6b12d4a`), lượt `r2-20261202T002230Z`. Phản chứng E9: sửa
`collector/dist/collectors/s16-thuoc-tinh.js` dòng 119 `await new Promise((r) => setTimeout(r, 600));` thành
`await sleep(600);` → probe thoát 1 («ReferenceError: sleep is not defined», «S16 CACH LY HONG (3)»); dựng lại từ `src`
→ thoát 0. Eval phân biệt được đúng lỗi vòng 7. PASS; Mạnh ký Cổng Bằng chứng 02/12.

Ghim lại sau chữ ký, bằng làn ghim lại của kit, đều xanh 9/9 eval máy:
- lần 1, 03/12, gộp main mới vào nhánh #649; AC-7 dò phần nhánh thêm (Mạnh đồng ý 03/12): lượt
  `repin-20261203T000124Z-40381`, sha `16d2bf13dd2baa5b4b3fd576c0b7c061dff573a9`, 8 suite thoát 0;
- lần 2, 03/12, gộp main `fb0f05c73`: lượt `repin-20261203T015529Z-35361`, sha `c8c4314f6b4871715c9ca672467ed8d0c9732b77`,
  8 suite thoát 0;
- lần 3, 10/12, sau che trích tầng A (E7), trước gộp #713: lượt `repin-20261210T003753Z-61960`, sha
  `82f8dd96f05009bd87a21f0fe56d5830873432d3`, 9 suite thoát 0.

Hai lượt ghim lại sau đó không thành (dòng `repin-do` trong run-log): `a82f0b57` bị ngắt; `9025cbf6` đỏ ở pipeline_that
(SLT-DC-7, SLT-DC-9 vượt 900 giây trên Mac mini, không do nhánh).

Round 3: làn tay trên M5 ở `bf6a12ff`, lượt `r3-20261210T082528Z`: 9 suite thoát 0, 8 eval đạt; E7 chờ Mac mini rồi ghép
lượt LL `ll-macmini-20261210T082111Z` ở cùng sha, thoát 0. 9/9 eval đạt. PASS. Delta so lần ghim xanh `82f8dd96` chỉ là
gộp main; mã và evals của hồ sơ không đổi, nên chữ ký 02/12 giữ nguyên.
