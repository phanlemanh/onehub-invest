---
schema_version: 2
feature_slug: dien-tich-suy-ra-len-cong
verdict: REJECT
failed_evals: [E3, E4, E5, E8, E9]
reason: gc3_app (E3, E4, E5, E8, E9) thoát 1 — ba ca AC-3, AC-4, AC-5 đỏ vì phép đo so hai lần đọc qua cửa sổ last_seen >= now() - 30 ngày trên bản chép đứng yên; mã sản phẩm chưa thấy sai
verified_by: phiên M5.MSA (chấm độc lập, chạy lệnh máy trên M5) + hội đồng E7 (tác tử riêng, chỉ đọc) + soát mã ngữ cảnh mới (tác tử riêng, chỉ đọc)
enforcement_mode: strict
bypass_used: false
verified_commit: 075d21d43c6c0ec8bfa00a488b8c1fbf6ae90c35
human_signoff:
---

# Evidence Report: dien-tich-suy-ra-len-cong

Vòng 1, trên M5, sha 075d21d43. Lượt chấm bắt đầu 2026-12-05T02:54:29Z (tên thư mục lượt). Bộ chạy dừng tay lúc khoảng 03:28Z sau khi
gc3_app đỏ và P2 đã đẩy bản sửa: chạy tiếp suite trên sha cũ chỉ tốn giờ M5, vòng 2 chạy lại trọn. Giờ từng lệnh lấy từ dòng `# sha …
bắt đầu …` và `[xong]` trong nhật ký; giờ dừng tay lấy từ đồng hồ phiên.

Tải M5 (1′/5′) ghi cạnh từng lệnh. gc3_app bắt đầu ở tải 3.81/7.09, xong ở 13.09/12.35. Ca đỏ không phải ca đo thời gian, nên luật bỏ qua
lần đỏ khi quá tải không áp.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E2b | AC-2 | script | PASS |
| E3 | AC-3 | script | FAIL |
| E4 | AC-4 | script | FAIL |
| E5 | AC-5 | script | FAIL |
| E6 | AC-6 | ui-check | BLOCKED |
| E7 | AC-6 | judgment | PASS |
| E8 | AC-7 | script | FAIL |
| E9 | AC-8 | script | FAIL |
| E10 | AC-9 | script | PASS |
| E11 | AC-2 | test | BLOCKED |

E8, E9 dùng chung lệnh gc3_app với E3–E5. Ca riêng của chúng (GC3-AC-7, GC3-AC-8) xanh, nhưng lệnh thoát 1 nên eval tính FAIL.

## Nguyên nhân đỏ (đã đo)

- `VISIBLE` (app/src/lib/offers-public.ts:51) có `o.last_seen >= now() - interval '30 days'`. Bản chép DB máy thu đứng yên, `now()` trôi.
- Đếm trên `oneinvest_may_thu` của M5 (chỉ đọc): 37 tin thuê và 15 tin bán có last_seen nằm giữa mép cửa sổ lúc gc3_app bắt đầu
  (02:54:48Z) và lúc xong (03:04:43Z), tức rơi khỏi tập hiện ngay trong lượt.
- AC-3 «rent_lt: bảng vắng mà danh sách khác hôm nay»: bốn tin thiếu ở cuối (offer_60ce863c9018fdfe, offer_3fbca011df7df641,
  offer_21dd3c388e508d8a, offer_b8e8cedf79e626a5) có last_seen 2026-11-05 02:58:55Z–02:59:16Z, rơi khỏi cửa sổ giữa hai lần đọc.
- AC-5 «rent_lt sort=perm2-asc: sắp làm rơi tin dải 1309 !== 1311»: tập tin dải dựng ở before() lúc ~02:55Z; tới lúc AC-5 chạy, hai tin dải
  đã rơi khỏi cửa sổ.
- AC-4 «gỡ nhãn inquiry mà tin không về»: mẫu là tin dải có offer_id nhỏ nhất của tập dựng ở before(). Cùng gốc là khả năng cao nhất, chưa
  chứng riêng cho đúng tin mẫu (phép đo xếp ở vòng 2).
- Bản sửa: 075d8f9d1 (P2) dời last_seen của tin nằm trong 2 giờ sát mép vào sâu thêm 2 giờ trên bản chép của lượt, trước mọi lần đọc.

## Evidence

- eval: E1
  run_id: m5-gc3-r1-20261205T025429Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.gc3_test
  verified_at: 2026-12-05T02:54:39Z
  output: |
    ✔ GC3-AC-0 chạy trong cụm dùng một lần
    ✔ GC3-AC-1/view: một dòng mỗi tin có dải; loại tin có m², tin nghỉ, ba nhãn khác offer; khớp đếm độc lập; chiều đỏ bỏ lọc nhãn
    ℹ tests 2 · pass 2 · fail 0 — 8 s, tải 3.97/7.28 (evidence/s4-m5-r1/E1.log)

- eval: E2
  run_id: m5-gc3-r1-20261205T025429Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.gc3_sync
  verified_at: 2026-12-05T02:54:31Z
  output: |
    ✔ GC3-AC-2/cau-hinh: FILL, CHILD_OF_LIVE, BANG_TUY_CHON (kèm chiều đỏ)
    ✔ GC3-AC-2/ddl: cột bảng cloud bằng cột view 158; REVOKE anon/authenticated; không GRANT trong tệp DDL; tệp GRANT đúng ba quyền
    ℹ tests 31 · pass 31 · fail 0 — dưới 1 s (evidence/s4-m5-r1/E2.log)

- eval: E2b
  run_id: m5-gc3-r1-20261205T025429Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.gc3_sync_pg
  verified_at: 2026-12-05T02:54:47Z
  output: |
    ✔ GC3-AC-2/sync: cloud bằng view; tin nghỉ rời; bảng vắng bỏ qua có cảnh báo; anon không đọc được
    ℹ tests 2 · pass 2 · fail 0 — 8 s, tải 4.05/7.19 (evidence/s4-m5-r1/E2b.log)

- eval: E3
  run_id: m5-gc3-r1-20261205T025429Z
  exit_code: 1
  baseline: n-a
  verifier: config:executors.script.gc3_app
  verified_at: 2026-12-05T03:04:43Z
  output: |
    GC3-AC-3 sale: trước 26946 · sau 27190 · thêm 244 · đếm độc lập 244
    GC3-AC-3 rent_lt: trước 52480 · sau 53791 · thêm 1311 · đếm độc lập 1311
    ✖ GC3-AC-3 … AssertionError: rent_lt: bảng vắng mà danh sách khác hôm nay (thiếu 4 tin cuối)
    ℹ tests 5 · pass 2 · fail 3 — 595 s, tải lúc bắt đầu 3.81/7.09, lúc xong 13.09/12.35 (evidence/s4-m5-r1/gc3_app.log)

- eval: E4
  run_id: m5-gc3-r1-20261205T025429Z
  exit_code: 1
  baseline: n-a
  verifier: config:executors.script.gc3_app
  verified_at: 2026-12-05T03:04:43Z
  output: |
    GC3-AC-4 inquiry: giao 0 · not_listing: giao 0 · unknown: giao 0
    ✖ GC3-AC-4 … AssertionError: gỡ nhãn inquiry mà tin không về

- eval: E5
  run_id: m5-gc3-r1-20261205T025429Z
  exit_code: 1
  baseline: n-a
  verifier: config:executors.script.gc3_app
  verified_at: 2026-12-05T03:04:43Z
  output: |
    ✖ GC3-AC-5 … AssertionError: rent_lt sort=perm2-asc: sắp làm rơi tin dải — 1309 !== 1311

- eval: E6
  run_id: m5-gc3-r1-20261205T025429Z
  baseline: n-a
  verifier: ui-check trên M5 (pipeline/scripts/gc3-ui-db.sh + playwright-cli)
  status: BLOCKED (chưa chạy — bộ chụp xếp sau lượt máy, lượt dừng sau gc3_app đỏ; chụp ở vòng 2)

- eval: E7
  run_id: m5-gc3-r1-e7-20261205T025437Z
  baseline: n-a
  verifier: hội đồng một tác tử ngữ cảnh mới, chỉ đọc năm tệp inputs của E7
  verified_at: 2026-12-05T02:54:37Z
  output: |
    PASS. Thẻ in «≈ a–b m² · suy ra» (format.ts:60-61, khớp CONTEXT.md:450); trang tin thêm mức «theo trục/toà/phân khu»
    (offer-body.tsx:42, format.ts:65); tin bán ở trang tin in «Khoảng giá/m² … · suy ra» (offer-body.tsx:73, khớp CONTEXT.md:442-443);
    tin thuê không giá/m² (offer-card.tsx:39); tin có m² đi đường cũ. Hai điểm nhẹ: tiêu đề và aria-label nối «suy ra» như một mục riêng
    («Căn hộ · ≈ 51–64 m² · suy ra · 2 PN»); thẻ in «45–60 tr/m² · suy ra» không có tiền tố «Khoảng giá/m²» (CONTEXT.md chỉ đòi ở trang tin).
    verified_at = giờ ghi tệp kết quả của tác tử.

- eval: E8
  run_id: m5-gc3-r1-20261205T025429Z
  exit_code: 1
  baseline: n-a
  verifier: config:executors.script.gc3_app
  verified_at: 2026-12-05T03:04:43Z
  output: |
    ✔ GC3-AC-7 toPublicOffer tin dải: areaM2 null, areaBand; DEAL_GROUP tách tin dải; comps rỗng; tin có m² không đổi
    (ca riêng xanh; lệnh chung thoát 1 vì AC-3, AC-4, AC-5)

- eval: E9
  run_id: m5-gc3-r1-20261205T025429Z
  exit_code: 1
  baseline: n-a
  verifier: config:executors.script.gc3_app
  verified_at: 2026-12-05T03:04:43Z
  output: |
    GC3-AC-8: S03 9870 · complete SQL 3486 · levelOf ≥ B1 3486 · tin dải 1555
    ✔ GC3-AC-8 tin dải là B0; câu complete của Dòng chảy dữ liệu khớp levelOf trên S03
    (ca riêng xanh; lệnh chung thoát 1)

- eval: E10
  run_id: m5-gc3-r1-20261205T025429Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.gc3_tu_vung
  verified_at: 2026-12-05T02:54:31Z
  output: |
    grep «Diện tích · suy ra» trong CONTEXT.md khớp; route-slugs: ℹ tests 11 · pass 11 · fail 0 (evidence/s4-m5-r1/E10.log)

- eval: E11
  run_id: m5-gc3-r1-20261205T025429Z
  baseline: n-a
  verifier: config:executors.suite.pipeline_that
  status: BLOCKED (đã bắt đầu, bị ngắt tay cùng lượt; nhật ký cắt ở evidence/s4-m5-r1/pipeline_that-bi-ngat.log; chạy lại ở vòng 2)

## Suite

Chưa chạy (agent, app, app_ui, pipeline_a, pipeline_b, ui_lint_rules, portal_static): lượt dừng trước. Chạy trọn ở vòng 2.

## Soát mã (vòng 1)

Tác tử ngữ cảnh mới, chỉ đọc, chạy 38/38 test thuần không chạm DB trên bản chép `git archive`. 8 phát hiện, cao nhất medium, không mục
nào chặn ký. Phân loại và số đo đi cùng `review-findings.md` ở vòng 2. Hai mục đã chuyển P2 sửa ngay: lối lùi cloud trong `ap.md` (075d8f9d1
tách ba bước) và mẫu nhãn «unknown» do model lỗi (P2 giữ theo AC-4 đã duyệt, chờ số đo để ghi Known limits).
