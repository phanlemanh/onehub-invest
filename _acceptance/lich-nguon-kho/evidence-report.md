---
schema_version: 2
feature_slug: lich-nguon-kho
verdict: PASS
failed_evals: []
reason:
verified_by: feature-loop:cham-lenh
enforcement_mode: strict
bypass_used: false
verified_commit: c8c4314f6b4871715c9ca672467ed8d0c9732b77
human_signoff: Mạnh 2026-12-02
---

# Evidence Report: lich-nguon-kho

Vòng verify 2, HEAD `2204a61d4` (nhánh `feat/lich-nguon-kho`; code trên đỉnh `cf6b12d4a`, từ đó tới HEAD chỉ đổi tệp
trong `_acceptance/lich-nguon-kho/`). Worktree `.claude/worktrees/soat-0112-2c`. Không chạm DB: probe bộ nạp tự trỏ
`DATABASE_URL` vào cổng đóng. Phiên chấm không viết mã này.

Cả 9 eval đạt `expected`. Phản chứng E9 bắt đúng lỗi biến ngoài trong callback, sau khi dựng lại thì xanh. «Ngoài hợp
đồng» có 2 mục, không chặn.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | script | PASS |
| E8 | AC-8 | test | PASS |
| E9 | AC-9 | script | PASS |

## Evidence

Một run_id chung `r2-20261202T002230Z`; output thô ở `.acceptance-runs/lich-nguon-kho/r2-20261202T002230Z/<E>.log`.
E1 và E2 cùng lệnh, chạy một lần (E2.log là bản chép E1.log). Mỗi eval có dòng riêng trong `run-log.jsonl`.

- eval: E1
  run_id: r2-20261202T002230Z
  exit_code: 0
  verifier: probes/bo-nap-nhan.mjs
  verified_at: 2026-12-02T00:22:41Z
  output: |
    OK S09 sinh snapshot vn__s09-danh-ba__*
    OK S09 bộ nạp nhận manifest, 1 item
    OK đối chứng S09 schema 4 bị từ chối: schemaVersion 4 chưa hỗ trợ (chỉ 15,16)
    BO NAP NHAN OK

- eval: E2
  run_id: r2-20261202T002230Z
  exit_code: 0
  verifier: probes/bo-nap-nhan.mjs
  verified_at: 2026-12-02T00:22:41Z
  output: |
    OK S16 sinh snapshot vn__s16-thuoc-tinh__*
    OK S16 bộ nạp qua kiểm manifest + sha256, dừng ở bước nối DB
    OK đối chứng S16 schema 4 bị từ chối
    BO NAP NHAN OK
  note: dùng chung lượt với E1.

- eval: E3
  run_id: r2-20261202T002230Z
  exit_code: 0
  verifier: config:executors.test.collector
  verified_at: 2026-12-02T00:22:57Z
  output: |
    ✔ S07 mã 0 qua scheduler — KHÔNG để thư mục nào, thoát 0
    ✔ S07 mã 5 qua scheduler — dọn .partial, thoát 45, không thư mục thật
    ✔ bộ chạy giả thoát 3 (đang nghỉ) → không tính failed
    ℹ tests 9
    ℹ pass 9
    ℹ fail 0
    ℹ skipped 0

- eval: E4
  run_id: r2-20261202T002230Z
  exit_code: 0
  verifier: probes/cli-ma-thoat.sh
  verified_at: 2026-12-02T00:23:00Z
  output: |
    OK s07-danh-muc FAKE=0 → 0
    OK s07-danh-muc FAKE=3 → 0
    OK s07-danh-muc FAKE=5 → 45
    OK s16-thuoc-tinh FAKE=5 → 45
    OK s16-thuoc-tinh FAKE=4 → 40
    OK S07 không để thư mục bản thu
    CLI MA THOAT OK
  note: đủ 5 dòng OK mã thoát đúng bảng AC-4. Không làm đột biến `dist/cli.js` (theo lời giao).

- eval: E5
  run_id: r2-20261202T002230Z
  exit_code: 0
  verifier: config:executors.test.collector
  verified_at: 2026-12-02T00:23:01Z
  output: |
    ✔ khoá một-bộ-một-lúc: tươi chặn, thoát trả
    ✔ S10_BANG_HANG_BASE thiếu → ném rõ
    ℹ tests 4
    ℹ pass 4
    ℹ fail 0

- eval: E6
  run_id: r2-20261202T002230Z
  exit_code: 0
  verifier: config:executors.test.collector
  verified_at: 2026-12-02T00:23:14Z
  output: |
    ✔ S09 403 → ném CHAN-403 VÀ khoá đã trả
    ✔ s09-quy-can: quét trang từ 0 tới đủ total, payload nguyên văn, item rỗng vẫn ghi
    ✔ s09-quy-can: 403 → ném tiền tố CHAN-403 (CLI ánh xạ mã thoát)
    ℹ tests 8
    ℹ pass 8
    ℹ fail 0

- eval: E7
  run_id: r2-20261202T002230Z
  exit_code: 0
  verifier: probes/soat-ten.sh
  verified_at: 2026-12-02T00:23:20Z
  output: |
    20 tệp soát · 0 trúng
    SOAT TEN OK

- eval: E8
  run_id: r2-20261202T002230Z
  exit_code: 0
  verifier: config:executors.test.collector
  verified_at: 2026-12-02T00:24:48Z
  output: |
    > tsc -p tsconfig.json --noEmit
    ℹ tests 203
    ℹ pass 203
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0

- eval: E9
  run_id: r2-20261202T002230Z
  exit_code: 0
  verifier: probes/s16-script-con-cach-ly.mjs
  verified_at: 2026-12-02T00:23:27Z
  output: |
    ĐẠT  script con thoát 0
    ĐẠT  ghi đúng 1 item mngt-can-chi-tiet
    ĐẠT  /api/v2/users/me: 1 lời, token a+b
    ĐẠT  /aggregate-fields: 2 lời, token a+b
    ĐẠT  /property-prepare: 1 lời, token a+b
    S16 CACH LY OK
  note: |
    Phản chứng: sửa `collector/dist/collectors/s16-thuoc-tinh.js` dòng 119 `await new Promise((r) => setTimeout(r, 600));`
    thành `await sleep(600);`, chạy probe → exit 1 (log `E9-phan-chung-dot-bien.log`):
      HỎNG script con thoát 1 — ReferenceError: sleep is not defined
      HỎNG ghi đúng 1 item mngt-can-chi-tiet
      HỎNG /property-prepare: 0 lời, token -
      S16 CACH LY HONG (3)
    Rồi `cd collector && npm run build`, dòng 119 về bản gốc, chạy lại → exit 0, 5 dòng ĐẠT, «S16 CACH LY OK»
    (`E9-phan-chung-phuc-hoi.log`). Eval phân biệt được đúng lỗi vòng 7.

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
đột biến thay baseline.

## Variance

none — eval tất định với nguồn giả, mỗi lệnh chạy một lần; E1/E2 dùng chung output. Thời gian ca S09 qua scheduler dao
động theo jitter (xem «Ngoài hợp đồng» 2) nhưng kết quả không đổi.

## Iterations

Round 1: HỎNG. Probe `bo-nap-nhan.mjs` chưa đặt `S16_COOKIE_NAME`, biến trở thành bắt buộc từ vòng 4 của bộ thu S16,
nên vế S16 ném «thiếu env» trước khi sinh bản thu. Lỗi ở probe, không ở code; sửa ở `2204a61d4`.

Round 2: 9/9 eval đạt trên `2204a61d4` (code `cf6b12d4a`). Phản chứng E9 đỏ đúng lý do, xanh lại sau build. PASS.

### Re-pin lần 1 — 2026-12-03, do gộp main mới vào nhánh #649; AC-7 dò phần nhánh thêm (Mạnh đồng ý 03/12)
run_id: repin-20261203T000124Z-40381
sha: 16d2bf13dd2baa5b4b3fd576c0b7c061dff573a9 · suites: 8 lệnh exit 0 · evals: 9/9 eval máy đạt kỳ vọng

### Re-pin lần 2 — 2026-12-03, do gộp main fb0f05c73 vào nhánh #649
run_id: repin-20261203T015529Z-35361
sha: c8c4314f6b4871715c9ca672467ed8d0c9732b77 · suites: 8 lệnh exit 0 · evals: 9/9 eval máy đạt kỳ vọng

Ghi chú 2026-12-08 (HT50, ghim lại trên M5): bản mẫu M5 chép trước 146; ca ghi-tam E8 đỏ trên DB máy thu là lỗi có sẵn trên main, #729 treo. Hai lượt ghim trên máy thu hôm nay bị ngắt (dòng `repin-do` 13:35Z và 13:42Z trong run-log), không ghi pin.
