---
schema_version: 2
feature_slug: s01-bat-gia-khoi-dat-phong
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 5b938a470c890bb530f566518363276aab7da5a4
human_signoff:
---

# Evidence Report: s01-bat-gia-khoi-dat-phong

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | test | PASS |
| E8 | AC-8 | test | PASS |
| E9 | AC-9 | script | PASS |
| E10 | AC-10 | script | PASS |
| E11 | AC-2 | script | PASS |
| E12 | AC-11 | script | PASS |
| E13 | AC-11 | test | PASS |

## Evidence

- eval: E1
  run_id: minted-s01-bat-gia-khoi-dat-phong-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.s01_gia_test
  verified_at: 2026-12-21T17:36:38.668Z
  output: |
    ✔ readPrice: có phản hồi khối đặt phòng mang giá → đọc giá của căn, nguồn bookIt (0.7315ms)
    ✔ readPrice: cả hai phản hồi đều có giá → giá của phản hồi khối đặt phòng thắng (0.093ms)
    ✔ collectBatch: ca 1 — có phản hồi giá mới → item có giá, hasPrice 1, nguồn «khối đặt phòng» 1, không nạp lại (0.49825ms)
    ℹ tests 23
    ℹ pass 23
    ℹ fail 0

- eval: E2
  run_id: minted-s01-bat-gia-khoi-dat-phong-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.s01_gia_test
  verified_at: 2026-12-21T17:36:38.668Z
  output: |
    ✔ readPrice: chỉ có phản hồi cũ (pdpSections bản 08/12) mang giá → vẫn đọc được, nguồn pdpSections (0.166959ms)
    ✔ readPrice: phản hồi mới không có giá (rỗng, hỏng, không phải JSON) mà phản hồi cũ có giá → lấy giá cũ (0.077042ms)
    ✔ collectBatch: ca 2 — chỉ phản hồi cũ mang giá → item có giá như trước, không nạp lại (ca giữ hành vi cũ) (0.096083ms)
    ✔ collectBatch: ca 2 — số đo nguồn ghi «phản hồi trang» 1, «khối đặt phòng» 0, log nêu nguồn pdpSections (0.062833ms)
    ℹ tests 23
    ℹ pass 23
    ℹ fail 0

- eval: E3
  run_id: minted-s01-bat-gia-khoi-dat-phong-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.s01_gia_test
  verified_at: 2026-12-21T17:36:38.668Z
  output: |
    ✔ collect (trang giả): ca 3 — phản hồi khối đặt phòng tới SAU khi đã cuộn vẫn bắt được; lời chờ đặt trước goto (47.328334ms)
    ✔ collect (trang giả): phản hồi khối đặt phòng không tới → để trống, ghi chú «không có giá: 1», không treo (43.526833ms)
    ℹ tests 23
    ℹ pass 23
    ℹ fail 0

- eval: E4
  run_id: minted-s01-bat-gia-khoi-dat-phong-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.s01_gia_test
  verified_at: 2026-12-21T17:36:38.668Z
  output: |
    ✔ readPrice: ca 4 — không có giá nào, danh sách căn tương tự có giá → null, không lấy giá căn tương tự (0.24525ms)
    ✔ readPrice: nhánh căn tương tự đứng trước khối giá → vẫn lấy đúng giá của căn (0.091083ms)
    ✔ collectBatch: ca 4 — không có giá nào → item vẫn được ghi, hasPrice false, log ghi «price=—» (ca giữ hành vi cũ) (0.083542ms)
    ✔ collectBatch: ca 4 — không có giá nào, lịch không có cửa sổ → đếm riêng noPrice 1, không trộn vào số thử lại (0.057417ms)
    ✔ collectBatch: ca 4 — danh sách căn tương tự có giá mà không có giá nào → item vẫn trống, hasPrice 0, noPrice 1 (0.08425ms)
    ℹ tests 23
    ℹ pass 23
    ℹ fail 0

- eval: E5
  run_id: minted-s01-bat-gia-khoi-dat-phong-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.s01_gia_test
  verified_at: 2026-12-21T17:36:38.668Z
  output: |
    ✔ collectBatch: ca 4 — không có giá, lịch có cửa sổ → nạp lại một lần theo cửa sổ; lần hai có phản hồi giá mới thì lấy (0.127875ms)
    ✔ collectBatch: ca 4 — nạp lại vẫn không có giá → trống, noPrice 1, priceRetried 1, vẫn ghi một item (0.07525ms)
    ✔ collectBatch (tệp ID): trang trống lần đầu, nạp lại có phản hồi khối đặt phòng → đọc được giá sau lần nạp lại (0.085542ms)
    ℹ tests 23
    ℹ pass 23
    ℹ fail 0

- eval: E6
  run_id: minted-s01-bat-gia-khoi-dat-phong-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.s01_gia_test
  verified_at: 2026-12-21T17:36:38.668Z
  output: |
    ✔ collectBatch (tệp ID): trang chỉ có phản hồi khối đặt phòng → còn sống, không nạp lại, có giá (0.131458ms)
    ℹ tests 23
    ℹ pass 23
    ℹ fail 0

- eval: E7
  run_id: minted-s01-bat-gia-khoi-dat-phong-E7-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.s01_gia_test
  verified_at: 2026-12-21T17:36:38.668Z
  output: |
    ✔ collect (trang giả): thời gian chờ — phản hồi khối đặt phòng tới trước lịch thì collect trở về sau lịch; tới sau cùng thì chờ nó (201.953625ms)
    ℹ tests 23
    ℹ pass 23
    ℹ fail 0

- eval: E8
  run_id: minted-s01-bat-gia-khoi-dat-phong-E8-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.s01_gia_test
  verified_at: 2026-12-21T17:36:38.668Z
  output: |
    ✔ collectBatch: ba căn ba nguồn giá → khối đặt phòng 1, phản hồi trang 1, không có giá 1; tổng bằng hasPrice và alive (0.124834ms)
    ℹ tests 23
    ℹ pass 23
    ℹ fail 0

- eval: E9
  run_id: minted-s01-bat-gia-khoi-dat-phong-E9-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.s01_gia_dot_bien
  verified_at: 2026-12-21T17:37:26.656Z
  output: |
    bản thật: 23/23 xanh
    BẮT bo-loi-cho-khoi-dat-phong: đỏ đúng 1 ca («collect (trang giả): ca 3»; 3 ca đỏ)
    BẮT dat-loi-cho-sau-khi-cuon: đỏ đúng 1 ca («collect (trang giả): ca 3»; 3 ca đỏ)
    BẮT lay-gia-can-tuong-tu: đỏ đúng 2 ca («readPrice: ca 4 — không có giá nào, danh sác», «collectBatch: ca 4 — danh sách căn tương tự »; 3 ca đỏ)
    BẮT uu-tien-phan-hoi-cu: đỏ đúng 1 ca («readPrice: cả hai phản hồi đều có giá»; 1 ca đỏ)
    BẮT khong-dem-rieng-khong-gia: đỏ đúng 1 ca («collectBatch: ca 4 — không có giá nào, lịch »; 5 ca đỏ)
    BẮT nguon-chua-tinh-khoi-dat-phong: đỏ đúng 1 ca («trang chỉ có phản hồi khối đặt phòng»; 1 ca đỏ)
    BẮT quen-doc-sau-nap-lai-trang-trong: đỏ đúng 1 ca («trang trống lần đầu»; 1 ca đỏ)
    BẮT quen-doc-lan-hai-cua-so: đỏ đúng 1 ca («nạp lại một lần theo cửa sổ»; 1 ca đỏ)
    BẮT bo-ghi-chu-nguon-gia: đỏ đúng 2 ca («collect (trang giả): ca 3», «phản hồi khối đặt phòng không tới»; 2 ca đỏ)
    BẮT log-khong-noi-nguon-gia: đỏ đúng 1 ca («collectBatch: ca 1 —»; 4 ca đỏ)
    BẮT nhan-moi-chuoi-la-gia: đỏ đúng 1 ca («readPrice: giá không hợp lệ»; 1 ca đỏ)
    BẮT khong-cho-khoi-dat-phong-khi-toi-sau-cung: đỏ đúng 1 ca («collect (trang giả): thời gian chờ»; 1 ca đỏ)
    DOT-BIEN-GIA OK (12 bản phá)

- eval: E10
  run_id: minted-s01-bat-gia-khoi-dat-phong-E10-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.s01_gia_do_truoc
  verified_at: 2026-12-21T17:36:57.816Z
  output: |
    mã cũ lấy tại điểm chung 14dd2af70
    đạt: mã cũ: đúng 21 ca đỏ, mỗi ca đỏ là một ca của hành vi mới — 21 ca đỏ
    đạt: mã cũ: đúng 2 ca xanh, đều là ca giữ hành vi cũ — 2 ca xanh: collectBatch: ca 2 — chỉ phản hồi cũ mang gi · collectBatch: ca 4 — không có giá nào → item
    ✖ collectBatch: ca 4 — danh sách căn tương tự có giá mà không có giá nào → item vẫn trống, hasPric ← AssertionError [ERR_ASSERTION]: giá của căn tương tự không được tính là giá của căn
    đạt: mã mới: 23/23 xanh — 23 xanh, 0 đỏ
    DO-TRUOC OK

- eval: E11
  run_id: minted-s01-bat-gia-khoi-dat-phong-E11-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.s01_gia_doi_chieu
  verified_at: 2026-12-21T17:37:04.337Z
  output: |
    đạt: tìm đúng một bản chi tiết ngày 08/12/2026 ở máy thu — 1 bản
    bản thô: 100 item · cờ meta.hasPrice lúc thu: 62 · cách cũ đọc được giá: 62 · cách mới đọc được giá: 62
    đạt: mọi item: giá đọc bằng cách mới bằng giá đọc bằng cách cũ (hoặc cùng rỗng) — 100 item so sánh, 0 item lệch
    đạt: item có cờ meta.hasPrice lúc thu: cả hai cách đều đọc lại được giá; item không có cờ: cả hai đều rỗng — 62 item có cờ, 62 / 62 item đọc được giá theo cách cũ / mới
    đạt: nguồn của giá ở bản này là pdpSections; không item nào bị gán nhầm nguồn bookIt — 62 item nguồn pdpSections, 0 item nguồn bookIt
    đạt: chỉ đọc: thư mục bản thô không đổi sau phép đo (tên, cỡ, mtime từng tệp) — 2 tệp
    DOI-CHIEU-0812 OK

- eval: E12
  run_id: minted-s01-bat-gia-khoi-dat-phong-E12-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.s01_gia_pham_vi
  verified_at: 2026-12-21T17:36:42.534Z
  output: |
    điểm chung với origin/main: 14dd2af70 · hợp đồng đổi: không
    ok LO-TRINH.html
    ok PRODUCT-MAP.md
    ok _acceptance/config.yaml
    ok _acceptance/s01-bat-gia-khoi-dat-phong/contract.md
    ok _acceptance/s01-bat-gia-khoi-dat-phong/decisions.jsonl
    ok _acceptance/s01-bat-gia-khoi-dat-phong/evals.yaml
    ok _acceptance/s01-bat-gia-khoi-dat-phong/probes/cay-tam.mjs
    ok _acceptance/s01-bat-gia-khoi-dat-phong/probes/chay-eval.sh
    ok _acceptance/s01-bat-gia-khoi-dat-phong/probes/do-truoc.mjs
    ok _acceptance/s01-bat-gia-khoi-dat-phong/probes/doi-chieu-0812.mjs
    ok _acceptance/s01-bat-gia-khoi-dat-phong/probes/dot-bien.mjs
    ok _acceptance/s01-bat-gia-khoi-dat-phong/probes/pham-vi.mjs
    ok _acceptance/s01-bat-gia-khoi-dat-phong/trien-khai.md
    ok collector/src/collectors/airbnb-listing.ts
    ok collector/src/test/fixtures/s01-can-tuong-tu-gia.json
    ok collector/src/test/fixtures/s01-khoi-dat-phong-gia.json
    ok collector/src/test/fixtures/s01-pdp-gia-cu.json
    ok collector/src/test/fixtures/s01-pdp-khong-gia.json
    ok collector/src/test/s01-bat-gia-khoi-dat-phong.test.ts
    ok docs/plan/lo-trinh.json
    vật hồ sơ do lúc chấm sinh ra (run-log.jsonl, evidence-report.md): 2 tệp có mặt, không kể
    bộ thu giữ 11 dòng nhịp/số trang/tham số ngày và 3 chỗ nạp trang như bản cũ
    khuôn item giữ nguyên như bản cũ (không thêm khoá nào)
    DATA-CONTRACT không đổi
    bốn fixture: JSON hợp lệ, đã rút gọn, không mã phiên, không thông tin căn khác, không tên nguồn
    tệp test chỉ ghi tên nguồn ở đường dẫn import và tên đối tượng bộ thu
    _acceptance/config.yaml: chỉ thêm 6 dòng executor s01_gia_*
    lộ trình: chỉ thêm một hàng mang slug hồ sơ, hạng T2, 11 tiêu chí bằng hợp đồng
    tự kiểm: 5 tệp giả ngoài ranh giới → 5 bị từ chối (đúng)
    PHAM-VI OK

- eval: E13
  run_id: minted-s01-bat-gia-khoi-dat-phong-E13-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.s01_gia_collector
  verified_at: 2026-12-21T17:40:28.773Z
  output: |
    ✔ readPrice: có phản hồi khối đặt phòng mang giá → đọc giá của căn, nguồn bookIt (0.767291ms)
    ✔ collectBatch: ba căn ba nguồn giá → khối đặt phòng 1, phản hồi trang 1, không có giá 1; tổng bằng hasPrice và alive (0.142584ms)
    ✔ collectBatch (tệp ID): trang chỉ có phản hồi khối đặt phòng → còn sống, không nạp lại, có giá (0.161083ms)
    ✔ collect (trang giả): ca 3 — phản hồi khối đặt phòng tới SAU khi đã cuộn vẫn bắt được; lời chờ đặt trước goto (50.781542ms)
    ✔ collect (trang giả): thời gian chờ — phản hồi khối đặt phòng tới trước lịch thì collect trở về sau lịch; tới sau cùng thì chờ nó (199.100375ms)
    ✔ 1711-1(a): bộ thu S02 còn dòng AUTH FAIL [S02] khi xác thực hỏng (CA-ĐỎ tĩnh) (1.674875ms)
    ✔ 2510-32: lượt chạy THẬT vẫn ghi snapshot trọn vẹn (writer dời chỗ không gãy luồng) (32.042291ms)
    ℹ tests 328
    ℹ suites 0
    ℹ pass 328
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0
    ℹ todo 0
    ℹ duration_ms 175732.137083

## Known limits

- Đường giá mới (bookIt) chỉ được chứng trên fixture và trình duyệt giả (E1–E8, E9, E10); bản thô ở máy thu không lưu thân phản hồi khối đặt phòng nên không replay được trên dữ liệu thật — đúng [GIỚI HẠN ĐÃ BIẾT] mà hợp đồng đã ghi ở Notes. Bằng chứng trên dữ liệu thật duy nhất của hồ sơ là E11 (một bản chi tiết 08/12, 100 item, đường pdpSections).
- Các số đo thời gian thật của AC-7 (khối đặt phòng +2,46 giây, lịch +3,26 giây ở trang đo 21/12) lấy từ bản ghi `claudedp-2112-25` như expected đã khai; không phép đo nào trong hồ sơ chứng lại các số đó — E7 chỉ chứng hành vi thứ tự tới trên trình duyệt giả.
- E13 vòng 2 đo trên cây đã dọn `collector/dist` dựng lại từ sạch (kiểm trước khi chạy: `dist/test` không còn tệp dán, 32 tệp `.test.js` khớp số tệp nguồn): 328 ca đúng bằng số thật — 305 ca cũ cộng 23 ca mới; tệp test mới chạy đúng một lần (không còn hiện tượng đếm kép của vòng 1). Số «305» của bản trước là số hồ sơ khai từ lượt đo trên 513591be1, phiên chấm không đo lại độc lập — điều kiện chặt của expected chỉ là «từ 328 trở lên» và `fail 0`.

## Ngoài hợp đồng

## Analyst

none — không có eval nào thuộc loại xanh trên cả hai bản; phép phân biệt hành vi mới được chứng bằng E10 (mã cũ tại điểm chung 14dd2af70: đúng 21 ca đỏ, mỗi ca đỏ là một ca của hành vi mới, trong đó ca «danh sách căn tương tự có giá» đỏ với đúng lý do «giá của căn tương tự không được tính là giá của căn»; đúng 2 ca xanh giữ hành vi cũ; mã mới 23/23 xanh) và E9 (mười hai bản phá đều đỏ đúng ca, bản không phá 23/23 xanh).

### Baseline khong do

Không đo ở làn gốc — đường VERIFY độc lập, vắng làn baseline; phép đỏ-trước nằm ở E10.

## Variance

none — mỗi eval chạy đúng một lần mỗi vòng; hai vòng cho kết quả cùng bản chất (cùng tên ca, cùng số đếm 23/23 · 21 đỏ · 2 xanh · 328 ca), chỉ khác số giờ đo và điểm chung E10/E11/E12 (376fa51c9 → 14dd2af70 sau rebase).

## Iterations

Round 1: cả 13 eval đạt ở lượt đầu trên sha trước rebase `2784ca95a3b3f0b58870f54cc681afddf786115d` — không trả lại phần triển khai; hai phát hiện của phiên chấm: (1) `collector/dist/test` còn tệp biên dịch dán `s01-bat-gia-book-it.test.js` (bản nháp đầu đã đổi tên, gitignored) làm E13 đo 351 thay vì số thật 328; (2) phép phạm vi đếm `run-log.jsonl` (tệp do lúc chấm sinh) vào danh sách tệp đổi.
Round 2: theo hai phát hiện trên — dọn và dựng lại `collector/dist` từ sạch, sửa phép phạm vi không kể hai tệp do lúc chấm sinh ra (in dòng riêng «vật hồ sơ do lúc chấm sinh ra …: 2 tệp có mặt, không kể»), ghi sổ `decisions.jsonl` mục 11; rebase lên `origin/main` (điểm chung mới `14dd2af70`, 36 commit mới, phiên chấm kiểm lại: không commit nào chạm `collector/`), vẽ lại `LO-TRINH.html` và `PRODUCT-MAP.md`; chạy lại đủ 13 eval trên sha `5b938a470c890bb530f566518363276aab7da5a4` — đạt 13/13, E13 đo đúng 328 ca trên cây sạch.
