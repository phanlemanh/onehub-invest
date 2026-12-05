---
schema_version: 2
feature_slug: bang-noi-ma-du-an
verdict: REJECT
failed_evals: [E9]
reason: "E9 đỏ (lệch bộ đo S1 một bản ghi S07 — lỗi đếm của phép so E9); soát độc lập tái hiện lỗi AC-5: áp hai lượt rồi đảo đủ luật còn 90 bí danh sống"
verified_by: M5.CG7 (phiên chấm trên máy M5, làn tay theo phán của GS)
enforcement_mode: strict
bypass_used: false
verified_commit: cb5331105ca20058e135d476afc4cd08242e575f
human_signoff:
---

# Evidence — bang-noi-ma-du-an, vòng 5 (S4-r5, vòng cuối theo lời Mạnh)

Chấm tại `cb5331105ca20058e135d476afc4cd08242e575f` (mã = eb1447946; commit cuối chỉ thêm một dòng decisions.jsonl), 2026-12-05
13:42Z – 14:08Z trên M5. Làn tay theo phán của GS 05/12: tệp args `s4-args.mjs` round 5 nặng 137 KB, Workflow chỉ nhận args nội
dòng nên không gọi acceptance-verify. Mỗi eval chạy NGUYÊN chuỗi cmd đã giải trong tệp args round 5 (sha256 tệp args
`b268a473878657da9cd8311a3e280e6c144593ed46643e32274272f205bc8ad1`, `.acceptance-runs/bang-noi-ma-du-an/s4-args-r5.json`), dòng
run-log do bộ chạy ghi lúc chạy. Carry theo s4-args: E2 (từ r4, `minted-bang-noi-ma-du-an-E2-r4`, sha 44e8a024b) và panel E10
(từ r3, inputsHash `c5be8ef9…`).

Rào của GS trong lượt:
- Lượt E1 đầu (`…E1-20261205T134254-m5`) chạy với `PGOPTIONS=-c default_transaction_read_only=on`; rào lọt vào tiến trình node
  nên chặn cả DB lượt `oneinvest_suite_da3_*` — ghi run-log «hạ tầng: rào PGOPTIONS của GS», chạy lại không rào (GS phán (d)).
- Lượt E7, E8 đầu (`…E7-20261205T140210-m5`, `…E8-20261205T140320-m5`) đỏ vì `CREATE DATABASE … TEMPLATE oneinvest_may_thu` bị
  từ chối khi một phiên pg_dump khác đang nối — ghi run-log «hạ tầng: may_thu bị pg_dump giữ», chạy lại.
- Thay rào: mọi probe in «DB thử … dựng từ oneinvest_may_thu» (có đủ). Trên oneinvest_may_thu: pg_stat_database trước/sau E1–E8
  xact_commit 10660→10712, tup_inserted 1065=1065, tup_updated 2784→2791 (chỉ catalog: pg_statistic, pg_authid, pg_database do
  ANALYZE và CREATE DATABASE), tup_deleted 826=826; thước GS chốt sau — tổng n_tup_ins+upd+del của pg_stat_user_tables — 0 trước,
  0 sau. Không còn DB `oneinvest_suite_da3_*` sót. Cổng tải (tải 1′ < 9 và số làn < 3) chặn trước mỗi lệnh; lượt E1 đầu khởi
  khi số làn là 3 (lỗi của phiên chấm, đã báo GS).

| Eval | AC | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | test | PASS (carry r4) |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | script | PASS |
| E7 | AC-7 | script | PASS |
| E8 | AC-8 | test | PASS |
| E9 | AC-9 | script | FAIL |
| E10 | AC-3 | judgment | panel FAIL (carry r3), chờ người |
| E11–E13 | AC-9 | script (suite pipeline a/b/that) | không chạy: vòng đỏ ở E9, tiết kiệm M5 (GS phán) |

## Evidence

- eval: E1
  run_id: bang-noi-ma-du-an-E1-20261205T134940-m5
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bang-noi-ma-du-an/probes/bo-chuyen.sh
  verified_at: 2026-12-05T13:50:02Z
  output: |
    ℹ tests 10 · pass 10 · fail 0; DB thử dựng từ oneinvest_may_thu

- eval: E2
  run_id: minted-bang-noi-ma-du-an-E2-r4
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bang-noi-ma-du-an/probes/xep-nga.sh
  verified_at: 2026-11-29T00:10:00Z
  output: |
    carry từ vòng 4 theo s4-args round 5 (paths không chạm delta)

- eval: E3
  run_id: bang-noi-ma-du-an-E3-20261205T135002-m5
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bang-noi-ma-du-an/probes/the.sh
  verified_at: 2026-12-05T13:50:16Z
  output: |
    ℹ tests 4 · pass 4 · fail 0

- eval: E4
  run_id: bang-noi-ma-du-an-E4-20261205T135016-m5
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bang-noi-ma-du-an/probes/ap.sh
  verified_at: 2026-12-05T13:50:58Z
  output: |
    ℹ tests 7 · pass 7 · fail 0

- eval: E5
  run_id: bang-noi-ma-du-an-E5-20261205T135058-m5
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bang-noi-ma-du-an/probes/ap.sh
  verified_at: 2026-12-05T13:51:49Z
  output: |
    ℹ tests 7 · pass 7 · fail 0 (cùng probe ap.sh với E4; mọi ca BN-AC-5 chạy trong một giao dịch — xem review-findings)

- eval: E6
  run_id: bang-noi-ma-du-an-E6-20261205T140149-m5
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bang-noi-ma-du-an/probes/noi-san.sh
  verified_at: 2026-12-05T14:02:10Z
  output: |
    ℹ tests 1 · pass 1 · fail 0

- eval: E7
  run_id: bang-noi-ma-du-an-E7-20261205T140442-m5
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bang-noi-ma-du-an/probes/ben-doc.sh
  verified_at: 2026-12-05T14:06:47Z
  output: |
    bên đọc thật ba mốc khớp; chiều đỏ phần 2: nghỉ một bí danh toà S09 dung() đang dùng → đầu ra bên đọc đổi

- eval: E8
  run_id: bang-noi-ma-du-an-E8-20261205T140657-m5
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bang-noi-ma-du-an/probes/o-man.sh
  verified_at: 2026-12-05T14:07:30Z
  output: |
    ℹ tests 10 · pass 10 · fail 0

- eval: E9
  run_id: bang-noi-ma-du-an-E9-20261205T140730-m5
  exit_code: 1
  baseline: n-a
  verifier: _acceptance/bang-noi-ma-du-an/probes/dau-cuoi.sh
  verified_at: 2026-12-05T14:07:53Z
  output: |
    ✖ BN-AC-9 dau-cuoi tren ban chep: nga bang bo do S1, o tach hai hieu ung, dao ve cot doi pham vi
    AssertionError: ngả của thẻ phải bằng bộ đo S1 (app/probes/da3-dau-cuoi.test.tsx:94)
    actual: [ 'S07 nhieu_nut: DA3 1, bộ đo S1 2', 'S07 khong_khop: DA3 5719, bộ đo S1 5718' ]
    Bản ghi lệch: S07 mã 6367 — S1 xếp «nhiều nút» ở ngả K4 (nút 673 cách 931 m, nút 676 cách 317 m, trùng từ 0,5); DA3 không có
    K4 (Out of scope) nên ra khong-khop, đúng hợp đồng. Phép so E9 (~dòng 63–64) chỉ cộng s1.bong.K4 vào «không khớp», bỏ ca
    «nhiều nút tại K4» → đỏ do thước. Bản ghi nhiều nút còn lại (mã 5140, tại T) khớp hai phía.
    Probe ghi đè evidence/dau-cuoi.md và evidence/the-S07.md; phiên chấm giữ bản lượt này ở
    .acceptance-runs/bang-noi-ma-du-an/lan-tay/evidence-r5/ và trả hai tệp hồ sơ về bản cũ (đầu vào panel E10 carry).

### Judgment

- eval: E10
  judged_by: hội đồng ba lăng kính, giữ nguyên từ round 3 (inputs không đổi, không chấm lại; rationale xem round 3)
  panel_proposal: FAIL
  votes:
    - domain-correctness: FAIL (r3)
    - operational-feasibility: FAIL (r3)
    - spec-alignment: FAIL (r3)
  required_evidence:
    - Cặp #58 (S07 Ocean Park, chủ đầu tư Tổng Công ty Hàng hải Việt Nam, Đống Đa) nối vào «Vinhomes Ocean Park 1» phải bị gỡ hoặc chuyển chờ duyệt; sinh lại evidence/e10-cap-noi-S07.md và the-S07.md.
    - Luật hoặc cổng mới cho căn cứ T gặp nút đã xác minh: so địa chỉ hoặc chủ đầu tư hai phía khi tên chung chung.
    - Ghi chú xác minh cho #107 The Heritage Láng Hạ và #293 Sunshine River Park, hoặc gỡ chúng khỏi thẻ.
  human_override:  # chi nguoi ghi

### Suite

E11–E13 (pipeline a/b/that) và các suite khác không chạy ở vòng này: vòng đỏ ở E9, tiết kiệm M5 (GS phán 05/12).

## Review

Soát độc lập (tác tử chỉ đọc, ngữ cảnh mới) — xem `review-findings.md`. Một lỗi trong hợp đồng ĐÃ TÁI HIỆN trên DB lượt
`oneinvest_suite_da3_review` (dựng TEMPLATE oneinvest_may_thu, đã xoá): AC-5 — áp S07 hai lượt ở hai giao dịch rồi đảo đủ tám
luật, còn 90 bí danh `du_an/` sống (26 K2 + 64 K3), băm bí danh còn hiệu lực `3ca2ee15…` ≠ trước áp `e3a7ba67…`.

## Iterations

Round 1 đến 3: chi tiết ở run-log.jsonl và các bản review trước; panel E10 từ round 3 được giữ nguyên.
Round 4: E4, E5, E7, E8 đỏ. Nguyên nhân là trigger `danh_ba_chi_them()` chặn nghỉ bí danh lần hai (E4, E5, E7) và ca BN-AC-8 bắt mã S10 nối ở bảng tay mà project_links chưa có (E8). Trả về làm lại.
Round 5 (vòng cuối theo lời Mạnh, làn tay trên M5): E1, E3–E8 đạt (E4, E5, E7, E8 đã sửa); E9 đỏ do phép so đếm thiếu ca «nhiều nút tại K4» của bộ đo S1; soát độc lập tái hiện hồi quy AC-5 của bản sửa d-…-71 (90 bí danh sống sau đảo đủ luật). REJECT; vòng 6 cần lời Mạnh.
