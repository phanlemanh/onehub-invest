---
schema_version: 2
feature_slug: db-thu-khong-treo
verdict: PASS
failed_evals: []
reason:
verified_by: M5.MSA (cham-tuan-tu.mjs)
enforcement_mode: strict
bypass_used: false
verified_commit: b18320a09e57e04ef16e74d83df72a0c4cf44604
human_signoff: Mạnh 2026-12-04
---

# Evidence Report: db-thu-khong-treo

Vòng chấm 2, trên máy M5, ở `5a18a3257`. Người chấm là phiên M5.MSA, không viết mã này. Mọi lệnh chạy qua bộ chạy chung `cham-tuan-tu.mjs`,
lần lượt từng lệnh, chờ tải máy ≤ 8. Không chạm DB :5433 của Mac mini. Từ `5a18a3257` tới đầu nhánh chỉ đổi `_acceptance/db-thu-khong-treo/`.

Vòng 1 ở `bdbdb12a0` trả lại: E1 đỏ (ca đối chứng không dựng lại được lỗi gốc), suite pipeline_a đỏ (tệp test mới chưa xếp nửa), ba lỗi soát mã
mức vừa. Cả năm đã sửa ở `9590b4fc4` và `5a18a3257`. Vòng 2 soát lại phần sửa và kết luận đúng (`cham-m5-0412-v2.md`).

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | script | PASS |

## Evidence

Đầu ra thô nguyên văn: `evidence/r2/E1.log` … `E6.log`. Mã thoát và giờ: `evidence/r2/thoi-gian-ma-thoat.md`, lấy từ `ket-qua.json` của bộ chạy
(`evidence/r2/bo-chay-*.json`). Giờ dưới đây là giờ bắt đầu bộ chạy ghi.

- eval: E1
  run_id: dtt-r2-20261204T075408Z
  exit_code: 0
  verifier: pipeline/scripts/db-thu-khong-treo.test.mjs
  verified_at: 2026-12-04T07:54:08Z
  output: |
    ✔ DTT-AC-1 đối chứng đỏ: bản cũ mở cùng lúc, một DB đỏ ETIMEDOUT (cấy) → kết nối mở muộn không ai đóng, treo (12208.0425ms)
    ✔ DTT-AC-1 mở cùng lúc trên bản mới, lần 1: xanh, tự thoát (957.865792ms)
    ✔ DTT-AC-1 mở cùng lúc trên bản mới, lần 2: xanh, tự thoát (937.211709ms)
    ✔ DTT-AC-1 mở cùng lúc trên bản mới, lần 3: xanh, tự thoát (974.88325ms)
    ℹ tests 4
    ℹ pass 4
    ℹ fail 0
    ℹ skipped 0

- eval: E2
  run_id: dtt-r2-20261204T075408Z
  exit_code: 0
  verifier: pipeline/scripts/db-thu-khong-treo.test.mjs
  verified_at: 2026-12-04T07:54:23Z
  output: |
    ✔ DTT-AC-2 kho mở lần lượt: xanh, đóng và xoá đủ sáu DB (4291.238459ms)
    ✔ DTT-AC-2 đối chứng đỏ: kho không xoá DB thì bị bắt (4238.29325ms)
    ✔ DTT-AC-2 đối chứng đỏ: kho không đóng kết nối thì bị bắt (15207.384209ms)
    ✔ DTT-AC-2 đòi mở sáu cùng lúc qua kho: vẫn dựng lần lượt; kho bỏ hàng đợi thì thấy chồng nhau (3105.321ms)
    ℹ tests 4
    ℹ pass 4
    ℹ fail 0
    ℹ skipped 0

- eval: E3
  run_id: dtt-r2-20261204T075408Z
  exit_code: 0
  verifier: pipeline/scripts/db-thu-khong-treo.test.mjs
  verified_at: 2026-12-04T07:54:50Z
  output: |
    ✔ DTT-AC-3 cấy lỗi giữa chừng (DB thứ tư): đỏ đúng lỗi cấy, tự thoát, không sót (2253.362458ms)
    ✔ DTT-AC-3 bước dựng lược đồ đứng mãi: đỏ ở trần giờ, gọi tên DB, tự thoát (2289.820333ms)
    ✔ DTT-AC-3 ép trần 1 ms: chỉ bước dựng lược đồ quá trần, CREATE và DROP vẫn chạy, không sót; trần chung thì bị bắt (507.136625ms)
    ✔ DTT-AC-3 một DB không xoá được: các DB khác vẫn được xoá và after() đỏ; dừng ở lỗi đầu thì bị bắt (8503.314292ms)
    ℹ tests 4
    ℹ pass 4
    ℹ fail 0
    ℹ skipped 0

- eval: E4
  run_id: dtt-r2-20261204T075408Z
  exit_code: 0
  verifier: pipeline/scripts/db-thu-khong-treo.test.mjs
  verified_at: 2026-12-04T07:55:04Z
  output: |
    ✔ DTT-AC-4 before() hết giờ khi đang mở dở (lúc dựng, lúc nối): after() huỷ, đóng kết nối mở muộn, xoá DB (3528.199416ms)
    ✔ DTT-AC-4 đối chứng đỏ: kho không huỷ và không nhớ kết nối thì cùng ca hết giờ bị bắt (lúc dựng, lúc nối) (30413.302709ms)
    ℹ tests 2
    ℹ pass 2
    ℹ fail 0
    ℹ skipped 0

- eval: E5
  run_id: dtt-r2-20261204T075408Z
  exit_code: 0
  verifier: pipeline/scripts/db-thu-khong-treo.test.mjs
  verified_at: 2026-12-04T07:55:38Z
  output: |
    ✔ DTT-AC-5 không tệp test nào dựng nhiều DB thử cùng lúc (quét pipeline, app, scripts) (47.603417ms)
    ℹ tests 1
    ℹ pass 1
    ℹ fail 0
    ℹ skipped 0

- eval: E6
  run_id: dtt-r2-20261204T075408Z
  exit_code: 0
  verifier: _acceptance/db-thu-khong-treo/probes/tam-tep.sh
  verified_at: 2026-12-04T07:56:38Z
  output: |
    ĐẠT pipeline/scripts/du-an-tren-tin-s03.test.mjs · mã 0 · 8s · ℹ pass 22 ℹ fail 0 ℹ skipped 0
    ĐẠT pipeline/scripts/hang-gia.test.mjs · mã 0 · 24s · ℹ pass 8 ℹ fail 0 ℹ skipped 0
    ĐẠT pipeline/scripts/phuong-khong-trai-du-an.test.mjs · mã 0 · 16s · ℹ pass 11 ℹ fail 0 ℹ skipped 0
    ĐẠT pipeline/scripts/phuong-tu-du-an.test.mjs · mã 0 · 12s · ℹ pass 21 ℹ fail 0 ℹ skipped 0
    ĐẠT pipeline/scripts/truong-du-an-tren-tin.test.mjs · mã 0 · 6s · ℹ pass 7 ℹ fail 0 ℹ skipped 0
    ĐẠT pipeline/scripts/danh-ba-s09.itest.mjs · mã 0 · 5s · ℹ pass 8 ℹ fail 0 ℹ skipped 0
    ĐẠT pipeline/scripts/danh-ba-vat-the.itest.mjs · mã 0 · 43s · ℹ pass 18 ℹ fail 0 ℹ skipped 0
    ĐẠT app/tests/hang-gia-doc.test.tsx · mã 0 · 5s · ℹ pass 7 ℹ fail 0 ℹ skipped 0
    thấy 131 DB thử được tạo trong lượt
    ĐẠT không sót DB thử
    ĐẠT pipeline/scripts/du-an-tren-tin-s03.test.mjs · mã 1 · 0s · ℹ pass 0 ℹ fail 22 ℹ skipped 0
    ĐẠT pipeline/scripts/hang-gia.test.mjs · mã 1 · 0s · ℹ pass 0 ℹ fail 8 ℹ skipped 0
    ĐẠT pipeline/scripts/phuong-khong-trai-du-an.test.mjs · mã 1 · 0s · ℹ pass 0 ℹ fail 11 ℹ skipped 0
    ĐẠT pipeline/scripts/phuong-tu-du-an.test.mjs · mã 1 · 1s · ℹ pass 0 ℹ fail 21 ℹ skipped 0
    ĐẠT pipeline/scripts/truong-du-an-tren-tin.test.mjs · mã 1 · 0s · ℹ pass 0 ℹ fail 7 ℹ skipped 0
    ĐẠT pipeline/scripts/danh-ba-s09.itest.mjs · mã 1 · 0s · ℹ pass 0 ℹ fail 8 ℹ skipped 0
    ĐẠT pipeline/scripts/danh-ba-vat-the.itest.mjs · mã 1 · 0s · ℹ pass 0 ℹ fail 18 ℹ skipped 0
    ĐẠT app/tests/hang-gia-doc.test.tsx · mã 1 · 0s · ℹ pass 0 ℹ fail 7 ℹ skipped 0
    thấy 5 DB thử được tạo trong lượt
    ĐẠT không sót DB thử

Lượt `xanh`: 102 ca xanh. Mốc main ở `probes/moc-main.txt` là 101 xanh và 1 đỏ sẵn (DBM-AC-5, nhánh này sửa), nên không ca nào mất. Lượt `cay-loi`: cả tám đỏ vì trần giờ 1 ms và tự thoát.
DB `oneinvest_dbv_*` trên M5 trước và sau: 12/12, danh sách giống hệt.

Suite của kho (cùng lượt, `evidence/r2/suite-tong-ket.txt`):

| Suite | Mã | Số ca |
|---|---|---|
| agent | 0 | 431 xanh, 0 đỏ, 1 bỏ qua |
| app (lint) | 0 | 0 lỗi, 5 cảnh báo |
| app_ui | 0 | 1392 xanh, 0 đỏ, 14 bỏ qua |
| pipeline_a | 0 | 474 xanh, 0 đỏ, 21 bỏ qua |
| pipeline_b | 0 | 975 xanh, 0 đỏ, 2 bỏ qua |
| pipeline_that | 0 | **không chạy**: «chưa có lần xanh nào trên main». Không tính là xanh. |
| ui_lint_rules | 0 | 165 xanh |
| portal_static | 0 | xanh |

Network truth: không có eval `ui-check`: n-a (driver).

## Phản chứng

- AC-1: bản cũ (dựng lược đồ chặn vòng sự kiện, mở sáu DB cùng lúc) treo khi một DB đỏ ETIMEDOUT. Lỗi ETIMEDOUT là cấy vào, xem Known limits.
- AC-2: kho bỏ xoá DB, kho bỏ đóng kết nối, kho bỏ hàng đợi: cả ba bị bắt.
- AC-3: trần chung cho cả câu CREATE/DROP, dừng xoá ở lỗi đầu: cả hai bị bắt.
- AC-4: kho bỏ huỷ và bỏ nhớ kết nối, ở cả lúc dựng và lúc nối: bị bắt.
- AC-5: phép quét thấy ba dạng mở cùng lúc dùng làm đối chứng, gồm `Promise.all(K.map(moDb))`.
- AC-6: lượt `cay-loi` làm cả tám tệp đỏ.

## Known limits

  - Lỗi gốc (bước dựng lược đồ chặn vòng sự kiện, làm kết nối đỏ ETIMEDOUT) hôm nay không dựng lại được: M5 0/7, Mac mini 0/3. Ca đối chứng AC-1
    cấy ETIMEDOUT, nên chứng được hậu quả (kết nối mở muộn không ai đóng, tiến trình treo), không chứng được nguyên nhân gốc (GS phán 04/12).
  - Suite pipeline_that không chạy ở cả hai vòng vì trên main chưa có lần xanh nào.

### Re-pin lần 1 — 2026-12-15, do ghim lại sau khi sửa chuỗi chép DBM-AC-5 khớp main (M5)
run_id: repin-20261215T072253Z-97648
sha: 14a408960bc532ad003730612ddfecf59c5f817c · suites: 9 lệnh exit 0 · evals: 6/6 eval máy đạt kỳ vọng

### Re-pin lần 2 — 2026-12-15, do ghim lại sau khi lấy main có PB37 gộp (M5)
run_id: repin-20261215T152817Z-62877
sha: b18320a09e57e04ef16e74d83df72a0c4cf44604 · suites: 9 lệnh exit 0 · evals: 6/6 eval máy đạt kỳ vọng
