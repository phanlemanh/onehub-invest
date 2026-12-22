---
schema_version: 2
feature_slug: s01-bat-gia-khoi-dat-phong
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 6c85bd5b8907bbb48d9564dbe1eecb3e4d286a03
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
| E14 | AC-12 | test | PASS |
| E15 | AC-12 | test | PASS |

## Evidence

- eval: E1
  run_id: minted-s01-bat-gia-khoi-dat-phong-E1-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.s01_gia_test
  verified_at: 2026-12-21T19:25:14.320Z
  output: |
    ✔ readPrice: có phản hồi khối đặt phòng mang giá → đọc giá của căn, nguồn bookIt (0.734375ms)
    ✔ readPrice: cả hai phản hồi đều có giá → giá của phản hồi khối đặt phòng thắng (0.090709ms)
    ✔ collectBatch: ca 1 — có phản hồi giá mới → item có giá, hasPrice 1, nguồn «khối đặt phòng» 1, không nạp lại (0.495333ms)
    ℹ tests 30
    ℹ pass 30
    ℹ fail 0

- eval: E2
  run_id: minted-s01-bat-gia-khoi-dat-phong-E2-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.s01_gia_test
  verified_at: 2026-12-21T19:25:14.320Z
  output: |
    ✔ readPrice: chỉ có phản hồi cũ (pdpSections bản 08/12) mang giá → vẫn đọc được, nguồn pdpSections (0.167542ms)
    ✔ readPrice: phản hồi mới không có giá (rỗng, hỏng, không phải JSON) mà phản hồi cũ có giá → lấy giá cũ (0.079333ms)
    ✔ collectBatch: ca 2 — chỉ phản hồi cũ mang giá → item có giá như trước, không nạp lại (ca giữ hành vi cũ) (0.095041ms)
    ✔ collectBatch: ca 2 — số đo nguồn ghi «phản hồi trang» 1, «khối đặt phòng» 0, log nêu nguồn pdpSections (0.063292ms)
    ℹ tests 30
    ℹ pass 30
    ℹ fail 0

- eval: E3
  run_id: minted-s01-bat-gia-khoi-dat-phong-E3-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.s01_gia_test
  verified_at: 2026-12-21T19:25:14.320Z
  output: |
    ✔ collect (trang giả): ca 3 — phản hồi khối đặt phòng tới SAU khi đã cuộn vẫn bắt được; lời chờ đặt trước goto (48.748875ms)
    ✔ collect (trang giả): phản hồi khối đặt phòng không tới → để trống, ghi chú «không có giá: 1», không treo (44.699042ms)
    ℹ tests 30
    ℹ pass 30
    ℹ fail 0

- eval: E4
  run_id: minted-s01-bat-gia-khoi-dat-phong-E4-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.s01_gia_test
  verified_at: 2026-12-21T19:25:14.320Z
  output: |
    ✔ readPrice: ca 4 — không có giá nào, danh sách căn tương tự có giá → null, không lấy giá căn tương tự (0.245125ms)
    ✔ readPrice: nhánh căn tương tự đứng trước khối giá → vẫn lấy đúng giá của căn (0.084583ms)
    ✔ collectBatch: ca 4 — không có giá nào → item vẫn được ghi, hasPrice false, log ghi «price=—» (ca giữ hành vi cũ) (0.091041ms)
    ✔ collectBatch: ca 4 — không có giá nào, lịch không có cửa sổ → đếm riêng noPrice 1, không trộn vào số thử lại (0.063125ms)
    ✔ collectBatch: ca 4 — danh sách căn tương tự có giá mà không có giá nào → item vẫn trống, hasPrice 0, noPrice 1 (0.075541ms)
    ℹ tests 30
    ℹ pass 30
    ℹ fail 0

- eval: E5
  run_id: minted-s01-bat-gia-khoi-dat-phong-E5-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.s01_gia_test
  verified_at: 2026-12-21T19:25:14.320Z
  output: |
    ✔ collectBatch: ca 4 — không có giá, lịch có cửa sổ → nạp lại một lần theo cửa sổ; lần hai có phản hồi giá mới thì lấy (0.113333ms)
    ✔ collectBatch: ca 4 — nạp lại vẫn không có giá → trống, noPrice 1, priceRetried 1, vẫn ghi một item (0.074ms)
    ✔ collectBatch (tệp ID): trang trống lần đầu, nạp lại có phản hồi khối đặt phòng → đọc được giá sau lần nạp lại (0.089042ms)
    ℹ tests 30
    ℹ pass 30
    ℹ fail 0

- eval: E6
  run_id: minted-s01-bat-gia-khoi-dat-phong-E6-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.s01_gia_test
  verified_at: 2026-12-21T19:25:14.320Z
  output: |
    ✔ collectBatch (tệp ID): trang chỉ có phản hồi khối đặt phòng → còn sống, không nạp lại, có giá (0.127792ms)
    ℹ tests 30
    ℹ pass 30
    ℹ fail 0

- eval: E7
  run_id: minted-s01-bat-gia-khoi-dat-phong-E7-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.s01_gia_test
  verified_at: 2026-12-21T19:25:14.320Z
  output: |
    ✔ collect (trang giả): thời gian chờ — phản hồi khối đặt phòng tới trước lịch thì collect trở về sau lịch; tới sau cùng thì chờ nó (200.170459ms)
    ℹ tests 30
    ℹ pass 30
    ℹ fail 0

- eval: E8
  run_id: minted-s01-bat-gia-khoi-dat-phong-E8-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.s01_gia_test
  verified_at: 2026-12-21T19:25:14.320Z
  output: |
    ✔ collectBatch: ba căn ba nguồn giá → khối đặt phòng 1, phản hồi trang 1, không có giá 1; tổng bằng hasPrice và alive (0.121417ms)
    ℹ tests 30
    ℹ pass 30
    ℹ fail 0

- eval: E9
  run_id: minted-s01-bat-gia-khoi-dat-phong-E9-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.s01_gia_dot_bien
  verified_at: 2026-12-21T19:26:21.272Z
  output: |
    bản thật: 30/30 xanh
    BẮT bo-loi-cho-khoi-dat-phong: đỏ đúng 1 ca («collect (trang giả): ca 3»; 5 ca đỏ)
    BẮT dat-loi-cho-sau-khi-cuon: đỏ đúng 1 ca («collect (trang giả): ca 3»; 3 ca đỏ)
    BẮT lay-gia-can-tuong-tu: đỏ đúng 2 ca («readPrice: ca 4 — không có giá nào, danh sác», «collectBatch: ca 4 — danh sách căn tương tự »; 3 ca đỏ)
    BẮT uu-tien-phan-hoi-cu: đỏ đúng 1 ca («readPrice: cả hai phản hồi đều có giá»; 1 ca đỏ)
    BẮT khong-dem-rieng-khong-gia: đỏ đúng 1 ca («collectBatch: ca 4 — không có giá nào, lịch »; 5 ca đỏ)
    BẮT nguon-chua-tinh-khoi-dat-phong: đỏ đúng 1 ca («trang chỉ có phản hồi khối đặt phòng»; 1 ca đỏ)
    BẮT quen-doc-sau-nap-lai-trang-trong: đỏ đúng 1 ca («trang trống lần đầu»; 1 ca đỏ)
    BẮT quen-doc-lan-hai-cua-so: đỏ đúng 1 ca («nạp lại một lần theo cửa sổ»; 2 ca đỏ)
    BẮT bo-ghi-chu-nguon-gia: đỏ đúng 2 ca («collect (trang giả): ca 3», «phản hồi khối đặt phòng không tới»; 2 ca đỏ)
    BẮT log-khong-noi-nguon-gia: đỏ đúng 1 ca («collectBatch: ca 1 —»; 4 ca đỏ)
    BẮT nhan-moi-chuoi-la-gia: đỏ đúng 1 ca («readPrice: giá không hợp lệ»; 1 ca đỏ)
    BẮT khong-cho-khoi-dat-phong-khi-toi-sau-cung: đỏ đúng 1 ca («collect (trang giả): thời gian chờ»; 1 ca đỏ)
    BẮT bo-khoa-o-loi-hang-doi: đỏ đúng 1 ca («pdpBookIt: hàng đợi bản danh sách»; 3 ca đỏ)
    BẮT bo-khoa-o-loi-tep-id: đỏ đúng 1 ca («pdpBookIt: lối tệp ID — căn còn sống mang th»; 2 ca đỏ)
    BẮT bo-khoa-khi-khong-toi: đỏ đúng 1 ca («pdpBookIt: phản hồi không tới — khoá vẫn có »; 2 ca đỏ)
    BẮT khoa-cua-lan-mot-o-lan-nap-lai-cua-so: đỏ đúng 1 ca («pdpBookIt: lối nạp lại theo cửa sổ»; 1 ca đỏ)
    BẮT khoa-cua-lan-mot-o-lan-nap-lai-trang-trong: đỏ đúng 1 ca («pdpBookIt: lối nạp lại trang trống (tệp ID)»; 2 ca đỏ)
    BẮT bo-khoa-o-can-da-roi-va-trong: đỏ đúng 1 ca («pdpBookIt: lối tệp ID — căn còn sống mang th»; 1 ca đỏ)
    BẮT bo-schema-17: đỏ đúng 1 ca («manifest: bộ lập lịch thật ghi schemaVersion»; 1 ca đỏ)
    BẮT danh-sach-cung-ghi-17: đỏ đúng 1 ca («manifest: bộ thu không khai schemaVersion vẫ»; 1 ca đỏ)
    BẮT nang-hang-mac-dinh-cua-loi: đỏ đúng 1 ca («manifest: bộ thu không khai schemaVersion vẫ»; 1 ca đỏ)
    DOT-BIEN-GIA OK (21 bản phá: 12 chỗ bắt giá, 9 khoá payload và schemaVersion)

- eval: E10
  run_id: minted-s01-bat-gia-khoi-dat-phong-E10-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.s01_gia_do_truoc
  verified_at: 2026-12-21T19:25:35.936Z
  output: |
    mã cũ lấy tại điểm chung b94ffcba4
    đạt: mã cũ: đúng 27 ca đỏ, mỗi ca đỏ là một ca của hành vi mới — 27 ca đỏ
    đạt: mã cũ: đúng 3 ca xanh, đều là ca giữ hành vi cũ — 3 ca xanh: collectBatch: ca 2 — chỉ phản hồi cũ mang gi · collectBatch: ca 4 — không có giá nào → item · manifest: bộ thu không khai schemaVersion vẫ
    ✖ pdpBookIt: hàng đợi bản danh sách — item mang thân phản hồi khối đặt phòng nguyên vẹn ở payload. ← AssertionError [ERR_ASSERTION]: khoá pdpBookIt phải có mặt trong payload
    ✖ pdpBookIt: phản hồi không tới — khoá vẫn có và bằng null, ở cả lối hàng đợi và lối tệp ID ← AssertionError [ERR_ASSERTION]: không bỏ khoá khi phản hồi không tới
    ✖ collectBatch: ca 4 — danh sách căn tương tự có giá mà không có giá nào → item vẫn trống, hasPric ← AssertionError [ERR_ASSERTION]: giá của căn tương tự không được tính là giá của căn
    đạt: mã mới: 30/30 xanh — 30 xanh, 0 đỏ
    DO-TRUOC OK

- eval: E11
  run_id: minted-s01-bat-gia-khoi-dat-phong-E11-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.s01_gia_doi_chieu
  verified_at: 2026-12-21T19:25:43.140Z
  output: |
    đạt: tìm đúng một bản chi tiết ngày 08/12/2026 ở máy thu — 1 bản
    bản thô: 100 item · cờ meta.hasPrice lúc thu: 62 · cách cũ đọc được giá: 62 · cách mới đọc được giá: 62
    đạt: mọi item: giá đọc bằng cách mới bằng giá đọc bằng cách cũ (hoặc cùng rỗng) — 100 item so sánh, 0 item lệch
    đạt: item có cờ meta.hasPrice lúc thu: cả hai cách đều đọc lại được giá; item không có cờ: cả hai đều rỗng — 62 item có cờ, 62 / 62 item đọc được giá theo cách cũ / mới
    đạt: nguồn của giá ở bản này là pdpSections; không item nào bị gán nhầm nguồn bookIt — 62 item nguồn pdpSections, 0 item nguồn bookIt
    đạt: chỉ đọc: thư mục bản thô không đổi sau phép đo (tên, cỡ, mtime từng tệp) — 2 tệp
    DOI-CHIEU-0812 OK

- eval: E12
  run_id: minted-s01-bat-gia-khoi-dat-phong-E12-r6
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.s01_gia_pham_vi
  verified_at: 2026-12-22T00:36:45.237Z
  output: |
    điểm chung với origin/main: e9184c500 · hợp đồng đổi: có (điều phối đã trả lời HỎI s02-2112-2)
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
    ok collector/docs/DATA-CONTRACT.md
    ok collector/src/collectors/airbnb-listing.ts
    ok collector/src/test/fixtures/s01-can-tuong-tu-gia.json
    ok collector/src/test/fixtures/s01-khoi-dat-phong-gia.json
    ok collector/src/test/fixtures/s01-pdp-gia-cu.json
    ok collector/src/test/fixtures/s01-pdp-khong-gia.json
    ok collector/src/test/s01-bat-gia-khoi-dat-phong.test.ts
    ok collector/src/test/s01-hang-doi-id.test.ts
    ok docs/plan/lo-trinh.json
    vật hồ sơ do lúc chấm sinh ra (run-log.jsonl, evidence-report.md): 2 tệp có mặt, không kể
    bộ thu giữ 11 dòng nhịp/số trang/tham số ngày và 3 chỗ nạp trang như bản cũ
    khuôn item: chỉ thêm đúng một khoá payload.pdpBookIt (null khi phản hồi không tới)
    DATA-CONTRACT: chỉ thêm 49 dòng, nêu khoá pdpBookIt và schemaVersion 17
    schemaVersion: bộ thu chi tiết khai 17 đúng 1 chỗ; bộ thu danh sách S01 và hằng mặc định của lõi không đổi
    tệp test cũ s01-hang-doi-id.test.ts: chỉ đổi hai khẳng định ghím bộ khoá payload của lối hàng đợi (cộng khoá pdpBookIt)
    bốn fixture: JSON hợp lệ, đã rút gọn, không mã phiên, không thông tin căn khác, không tên nguồn
    tệp test chỉ ghi tên nguồn ở đường dẫn import và tên đối tượng hai bộ thu (chi tiết, danh sách)
    _acceptance/config.yaml: chỉ thêm 6 dòng executor s01_gia_*
    lộ trình: chỉ thêm một hàng mang slug hồ sơ, hạng T2, 12 tiêu chí bằng hợp đồng
    khai báo eval: 15 eval đọc được, mọi chuỗi nháy kép đóng đủ, phủ đủ 12/12 tiêu chí
    tự kiểm: 5 tệp giả ngoài ranh giới → 4 bị từ chối (đúng; DATA-CONTRACT được phép vì điều phối đã trả lời)
    PHAM-VI OK

- eval: E13
  run_id: minted-s01-bat-gia-khoi-dat-phong-E13-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.s01_gia_collector
  verified_at: 2026-12-21T19:29:55.777Z
  output: |
    ✔ pdpBookIt: hàng đợi bản danh sách — item mang thân phản hồi khối đặt phòng nguyên vẹn ở payload.pdpBookIt (44.267042ms)
    ✔ manifest: bộ lập lịch thật ghi schemaVersion 17 cho bộ thu chi tiết S01; item trong bản ghi mang payload.pdpBookIt (46.313292ms)
    ✔ 2510-32: lượt chạy THẬT vẫn ghi snapshot trọn vẹn (writer dời chỗ không gãy luồng) (31.918666ms)
    ℹ tests 335
    ℹ suites 0
    ℹ pass 335
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0
    ℹ todo 0
    ℹ duration_ms 188822.971209

- eval: E14
  run_id: minted-s01-bat-gia-khoi-dat-phong-E14-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.s01_gia_test
  verified_at: 2026-12-21T19:25:14.320Z
  output: |
    ✔ pdpBookIt: hàng đợi bản danh sách — item mang thân phản hồi khối đặt phòng nguyên vẹn ở payload.pdpBookIt (49.85225ms)
    ✔ pdpBookIt: phản hồi không tới — khoá vẫn có và bằng null, ở cả lối hàng đợi và lối tệp ID (49.150875ms)
    ✔ pdpBookIt: lối tệp ID — căn còn sống mang thân phản hồi; căn đã rời, căn trống vẫn có khoá (thân nếu bắt được, nếu không null) (1.461542ms)
    ✔ pdpBookIt: lối nạp lại trang trống (tệp ID) — thân phản hồi thuộc lần nạp được ghi (lần hai), không lẫn lần một (0.280042ms)
    ✔ pdpBookIt: lối nạp lại theo cửa sổ — lần hai có giá thì ghi thân phản hồi và pdpSections của lần hai; lần hai không có giá thì giữ cả hai của lần một (0.474584ms)
    ℹ tests 30
    ℹ pass 30
    ℹ fail 0

- eval: E15
  run_id: minted-s01-bat-gia-khoi-dat-phong-E15-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.s01_gia_test
  verified_at: 2026-12-21T19:25:14.320Z
  output: |
    ✔ manifest: bộ lập lịch thật ghi schemaVersion 17 cho bộ thu chi tiết S01; item trong bản ghi mang payload.pdpBookIt (58.817791ms)
    ✔ manifest: bộ thu không khai schemaVersion vẫn ghi 4, hằng mặc định của lõi vẫn 4; bộ thu danh sách S01 không khai số (5.145625ms)
    ℹ tests 30
    ℹ pass 30
    ℹ fail 0

## Known limits

- Logic đọc giá từ phản hồi khối đặt phòng (bookIt) vẫn chỉ được chứng trên fixture và trình duyệt giả (E1–E8, E9, E10, E14); chưa có bằng chứng dữ liệu thật cho khoá `payload.pdpBookIt` vì chưa có lượt thu v17 nào chạy (hợp đồng Coverage: «chưa có bản nào ghi 17» — 182 manifest ở máy thu ghi 4 hoặc 2). Bằng chứng trên dữ liệu thật duy nhất của hồ sơ vẫn là E11 (một bản chi tiết 08/12, 100 item, đường pdpSections, so cách đọc với cách cũ).
- E15 chạy «bộ lập lịch thật» với trình duyệt giả trong thư mục tạm: bằng chứng phủ đường mã lập lịch → bộ thu chi tiết → manifest ghi 17, không phủ lượt thu thật trên nguồn sống; manifest v17 thật chỉ xuất hiện sau khi triển khai có điều kiện (trien-khai.md).
- Các số đo thời gian thật của AC-7 (khối đặt phòng +2,46 giây, lịch +3,26 giây ở trang đo 21/12) lấy từ bản ghi `claudedp-2112-25` như expected đã khai; không phép đo nào trong hồ sơ chứng lại các số đó — E7 chỉ chứng hành vi thứ tự tới trên trình duyệt giả.
- E13 đo trên cây đã kiểm sạch trước khi chạy (dist/test 32 tệp khớp 32 tệp nguồn, không tệp dán): 335 ca = 305 ca cũ + 23 ca vòng trước + 7 ca mới; tệp test mới chạy đúng một lần trong log. Số «305» của bản trước là số hồ sơ khai, phiên chấm không đo lại độc lập.
- Bằng chứng của 14 eval còn lại (E1–E11, E13–E15) chạy ở vòng 3 trên sha cha `fb8b6262567a27ab2efca964e16d30f3bff6cd2a`; giữa sha đó và HEAD `6c85bd5b8907bbb48d9564dbe1eecb3e4d286a03` (qua hai commit trung gian và một commit merge lấy main tiến 82 commit) phiên chấm kiểm bằng git diff: `git diff --stat fb8b62625..HEAD -- collector/` rỗng — cây `collector/` ở HEAD giống hệt sha chạy 15 eval, và diff từ nhánh sang merge không chứa tệp nào dưới `collector/` hay trong thư mục hồ sơ, nên không `paths` nào của 14 eval ấy đổi; bằng chứng vòng 3 còn giá trị trên HEAD; E12 được chạy lại ở vòng 4, 5 và 6 trên HEAD.

## Ngoài hợp đồng

## Analyst

none — không có eval nào thuộc loại xanh trên cả hai bản; phép phân biệt hành vi mới được chứng bằng E10 (mã cũ tại điểm chung b94ffcba4: đúng 27 ca đỏ, mỗi ca đỏ là một ca của hành vi mới, trong đó ca «danh sách căn tương tự có giá» đỏ với đúng lý do «giá của căn tương tự không được tính là giá của căn» và các ca pdpBookIt đỏ vì thiếu khoá; đúng 3 ca xanh giữ hành vi cũ; mã mới 30/30 xanh) và E9 (hai mươi mốt bản phá đều đỏ đúng ca, bản không phá 30/30 xanh).

### Baseline khong do

Không đo ở làn gốc — đường VERIFY độc lập, vắng làn baseline; phép đỏ-trước nằm ở E10.

## Variance

none — mỗi eval chạy đúng một lần mỗi vòng; ba vòng cùng bản chất trên phần giữ nguyên (tên ca, số đếm 23→23→30 theo số ca thêm), khác nhau ở điểm chung rebase (376fa51c9 → 14dd2af70 → b94ffcba4) và số ca E13 (328 → 335) đúng bằng số ca thêm của hồ sơ.

## Iterations

Round 1: cả 13 eval đạt ở lượt đầu trên sha trước rebase `2784ca95a3b3f0b58870f54cc681afddf786115d` — không trả lại phần triển khai; hai phát hiện của phiên chấm: (1) `collector/dist/test` còn tệp biên dịch dán `s01-bat-gia-book-it.test.js` (bản nháp đầu đã đổi tên, gitignored) làm E13 đo 351 thay vì số thật 328; (2) phép phạm vi đếm `run-log.jsonl` (tệp do lúc chấm sinh) vào danh sách tệp đổi.
Round 2: theo hai phát hiện trên — dọn và dựng lại `collector/dist` từ sạch, sửa phép phạm vi không kể hai tệp do lúc chấm sinh ra (in dòng riêng «vật hồ sơ do lúc chấm sinh ra …: 2 tệp có mặt, không kể»), ghi sổ `decisions.jsonl`; rebase lên `origin/main` (điểm chung mới `14dd2af70`, 36 commit mới, phiên chấm kiểm lại: không commit nào chạm `collector/`), vẽ lại `LO-TRINH.html` và `PRODUCT-MAP.md`; chạy lại đủ 13 eval trên sha `5b938a470c890bb530f566518363276aab7da5a4` — đạt 13/13, E13 đo đúng 328 ca trên cây sạch.
Round 3: mở lại theo trả lời HỎI `s02-2112-2` của điều phối — (1) item thêm đúng một khoá `payload.pdpBookIt` (thân phản hồi khối đặt phòng nguyên vẹn, `null` khi không tới, cùng lần nạp với `pdpSections` được ghi, đủ bốn lối vào kể cả căn đã rời và căn trống); (2) `schemaVersion` 17 khai ở `Collector.schemaVersion` của bộ thu chi tiết, manifest ghi 17; bộ thu danh sách S01 và hằng mặc định của lõi giữ 4; (3) DATA-CONTRACT chỉ thêm dòng (49 dòng) ghi bảng payload và luật đọc giá tổng theo `qualifier`; (4) tệp test cũ `s01-hang-doi-id.test.ts` đổi đúng bốn dòng (hai khẳng định ghím bộ khoá payload cộng khoá mới — kiểm bằng git diff); (5) phép đo mở rộng: `dot-bien.mjs` 21 bản phá (thêm 9 chỗ khoá payload/schemaVersion, hai bản phá trên `airbnb-discovery.ts` và `core/storage.ts`), `do-truoc.mjs` đòi 27 đỏ / 3 xanh, `pham-vi.mjs` bật `DOI_HOP_DONG` kiểm DATA-CONTRACT, khuôn item một khoá, schemaVersion và tệp test cũ; (6) hồ sơ 12 tiêu chí (AC-12 mới), 15 eval (E14, E15 mới), tờ triển khai thêm điều kiện (chỉ dựng lại bản dựng sau khi bên nạp nhận 17). Rebase lần hai lên `origin/main` (điểm chung `b94ffcba4`); chạy lại đủ 15 eval trên sha `fb8b6262567a27ab2efca964e16d30f3bff6cd2a` — đạt 15/15; E13 đo 335 ca trên cây sạch.
Round 4: theo phát hiện của phiên chấm về `evals.yaml` ở vòng 3 (expected của E13 thiếu nháy kép đóng, tệp không parse được YAML) — phiên triển khai đóng nháy, thêm vào `expected` của E12 chuỗi «khai báo eval: 15 eval đọc được, mọi chuỗi nháy kép đóng đủ, phủ đủ 12/12 tiêu chí» và cấm chuỗi «Khai báo eval hỏng», thêm mục 7 vào `probes/pham-vi.mjs` (kiểm evals.yaml đọc được, đủ nháy, phủ 12/12 tiêu chí), ghi `decisions.jsonl` dòng 16; chỉ `evals.yaml`, `probes/pham-vi.mjs`, `decisions.jsonl` và hai tệp do lúc chấm sinh ra đổi giữa hai sha (kiểm bằng `git diff fb8b62625..HEAD` — không gì dưới `collector/`, `docs/plan/`, `_acceptance/config.yaml`) nên CHỈ chạy lại E12 (vòng 4, đạt mọi vế expected mới; script kit xác nhận evals.yaml «chuẩn YAML») và giữ bằng chứng vòng 3 cho 14 eval còn lại. `verified_commit` giữ theo luật khuôn là HEAD hiện tại `24d78a7f2e2f952996f7ad9b09173995411f5fb1` (git rev-parse HEAD), khác sha của lượt chạy 14 eval vì chỉ một commit sửa hồ sơ nằm giữa, không đụng `paths` của eval nào trong 14.
Round 5: giám sát cấp mã việc ZC34 sau khi soát vòng claudedp-2112-28 ĐẠT (BÁO `claudedp-2212-4`, sửa bởi `claudedp-2212-6`) — commit `4f827138c` đổi đúng 5 tệp (phiên chấm kiểm bằng `git diff 007a81fc5..HEAD`): hàng lộ trình đổi trường `ma` từ slug sang `ZC34` và bỏ câu «Mã = slug…» ở `vi_sao` (2 dòng), tiêu đề hợp đồng và tờ triển khai thêm tên gọi «ZC34 bộ thu S01 đọc giá đặt phòng», Context thêm hai câu, `decisions.jsonl` dòng 17, `LO-TRINH.html` vẽ lại; không gì dưới `collector/`, `_acceptance/config.yaml`, `evals.yaml`, `probes/` đổi. Đổi tên gọi không chạm tiêu chí, Coverage hay expected của eval nào — không ghi «Ngoài hợp đồng». Phép phạm vi không kiểm trường `ma` nên chỉ chạy lại E12 (vòng 5, đạt mọi vế expected, đầu ra giống vòng 4 từng dòng); các eval khác không đọc tệp vừa đổi nên giữ bằng chứng vòng 3. `verified_commit` giữ theo luật khuôn là HEAD hiện tại `4f827138c925f451c75c607f3a1e8423c263e776` (git rev-parse HEAD).
Round 6: PR 830 xung đột với `main` trên GitHub — điều phối chỉ thị lấy main bằng MERGE (không rebase). Commit merge `6c85bd5b8` có hai cha `be2e8eb4e` (nhánh) và `e9184c500` (main mới; main tiến 82 commit từ `b94ffcba4` — phiên chấm kiểm lại: `git diff --stat fb8b62625..HEAD -- collector/` rỗng, cây `collector/` ở HEAD giống hệt sha chạy 15 eval vòng 3; diff từ nhánh sang merge 99 tệp, không tệp nào dưới `collector/` hay trong thư mục hồ sơ). Merge tự động sạch: `lo-trinh.json` giữ hàng của cả hai bên (hàng hồ sơ ma ZC34 nguyên vẹn), `config.yaml` thêm hai executor của main và sáu dòng `s01_gia_*` còn nguyên, `LO-TRINH.html`/`PRODUCT-MAP.md` sinh lại bằng máy. CHỈ chạy lại E12 (vòng 6, đạt mọi vế expected; dòng đầu in điểm chung mới `e9184c500` — expected của E12 không ghim sha điểm chung nên không lệch vế nào); 14 eval khác giữ bằng chứng vòng 3 vì `paths` của chúng nằm dưới `collector/` và `probes/`, cây không đổi từ `fb8b62625` tới HEAD. `verified_commit` giữ theo luật khuôn là HEAD hiện tại `6c85bd5b8907bbb48d9564dbe1eecb3e4d286a03` (git rev-parse HEAD).
