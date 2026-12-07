---
schema_version: 2
feature_slug: bang-noi-ma-du-an
verdict: PENDING-JUDGMENT
failed_evals: []
verified_by: M5.chấm-2 (phiên chấm trên máy M5, làn tay, run-log ghi lúc chạy)
enforcement_mode: strict
bypass_used: false
verified_commit: 8f456844a2fb76f237faa72ec431f81db4bb54a3
human_signoff:
---

# Evidence — bang-noi-ma-du-an, vòng 6 (S4-r6, lời Mạnh 06/12 «DA3: vòng 6»)

Chấm tại `8f456844a2fb76f237faa72ec431f81db4bb54a3` trên M5, 2026-12-06 21:53Z – 22:39Z, làn tay: mỗi eval chạy nguyên lệnh của
`evals.yaml` với `DA3_NGUON=oneinvest_may_thu`, dòng run-log do bộ chạy ghi ngay lúc lệnh xong (trường `sha` của dòng là
`f03308a57`, tức `8f456844a` cộng một commit chỉ mang hồ sơ vòng 5 sang; không tệp nào ngoài `_acceptance/`). Cổng tải trước mỗi
lệnh: tải 1′ dưới 9, dưới 3 làn, không app_ui; E13 chạy một mình, tải dưới 6. Thứ tự khe app_ui do GS xếp.

Mang sang theo lời P3 (paths không chạm phần đổi cb5331105 → 8f456844a): E1, E8 từ vòng 5, E2 từ vòng 4. Chạy lại: E3–E7, E9,
E11–E13. E10: hội đồng ba lăng kính chấm lại ở vòng này trên đầu vào hiện có (`evidence/the-S07.md` tại `8f456844a` và
`evidence/e10-cap-noi-S07.md` chưa sinh lại); theo P3 không sinh lại tệp cặp nối giữa vòng.

Mọi probe in «DB thử … dựng từ oneinvest_may_thu» và tự xoá DB lượt; sau vòng không còn DB `oneinvest_suite_da3_*`.

| Eval | AC | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS (carry r5) |
| E2 | AC-2 | test | PASS (carry r4) |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | script | PASS |
| E7 | AC-7 | script | PASS |
| E8 | AC-8 | test | PASS (carry r5) |
| E9 | AC-9 | script | PASS |
| E10 | AC-3 | judgment | hội đồng đề xuất FAIL, chờ người (T3) |
| E11 | AC-9 | suite pipeline_a | PASS |
| E12 | AC-9 | suite pipeline_b | PASS |
| E13 | AC-9 | suite pipeline_that | PASS |

## Evidence

- eval: E1
  run_id: bang-noi-ma-du-an-E1-20261205T134940-m5
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bang-noi-ma-du-an/probes/bo-chuyen.sh
  verified_at: 2026-12-05T13:50:02Z
  output: |
    carry từ vòng 5 (cb5331105): ℹ tests 10 · pass 10 · fail 0; DB thử dựng từ oneinvest_may_thu

- eval: E2
  run_id: minted-bang-noi-ma-du-an-E2-r4
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bang-noi-ma-du-an/probes/xep-nga.sh
  verified_at: 2026-11-29T00:10:00Z
  output: |
    carry từ vòng 4 (paths không chạm phần đổi)

- eval: E3
  run_id: bang-noi-ma-du-an-E3-20261206T215352-m5r6
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bang-noi-ma-du-an/probes/the.sh
  verified_at: 2026-12-06T21:54:03Z
  output: |
    ℹ tests 4 · pass 4 · fail 0; DB thử oneinvest_suite_da3_e3_* dựng từ oneinvest_may_thu
    nhật ký: evidence/cham-r6/E3-20261206T215352.txt

- eval: E4
  run_id: bang-noi-ma-du-an-E4-20261206T215403-m5r6
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bang-noi-ma-du-an/probes/ap.sh
  verified_at: 2026-12-06T21:54:43Z
  output: |
    ℹ tests 8 · pass 8 · fail 0 (ba ca BN-AC-4, ca nối sẵn của hàng khác)
    nhật ký: evidence/cham-r6/E4-E5-20261206T215403.txt

- eval: E5
  run_id: bang-noi-ma-du-an-E5-20261206T215403-m5r6
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bang-noi-ma-du-an/probes/ap.sh
  verified_at: 2026-12-06T21:54:43Z
  output: |
    cùng lượt ap.sh với E4; bốn ca BN-AC-5 đạt, có ca mới «dao-du-luat-sau-hai-luot-ap-nghi-het-bi-danh-DA3» (hai lượt áp ở hai
    giao dịch rồi đảo đủ luật). Đối chứng của người chấm: cùng ca trên mã nối vòng 5 đỏ đúng chỗ, «đảo đủ luật nghỉ bí danh lượt
    một» còn 1 bí danh sống (evidence/cham-r6/doi-chung-ac5-ma-r5.txt).

- eval: E6
  run_id: bang-noi-ma-du-an-E6-20261206T215444-m5r6
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bang-noi-ma-du-an/probes/noi-san.sh
  verified_at: 2026-12-06T21:54:58Z
  output: |
    ℹ tests 2 · pass 2 · fail 0, rồi ℹ tests 1 · pass 1 · fail 0
    nhật ký: evidence/cham-r6/E6-20261206T215444.txt

- eval: E7
  run_id: bang-noi-ma-du-an-E7-20261206T215458-m5r6
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bang-noi-ma-du-an/probes/ben-doc.sh
  verified_at: 2026-12-06T21:56:42Z
  output: |
    bên đọc thật ba mốc khớp; chiều đỏ phần 1 (cấy bí danh S09 dạng toà) đỏ đúng phép so; chiều đỏ phần 2 (nghỉ một bí danh toà
    S09 dung() đang dùng) làm đầu ra bên đọc đổi
    nhật ký: evidence/cham-r6/E7-20261206T215458.txt

- eval: E8
  run_id: bang-noi-ma-du-an-E8-20261205T140657-m5
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bang-noi-ma-du-an/probes/o-man.sh
  verified_at: 2026-12-05T14:07:30Z
  output: |
    carry từ vòng 5 (cb5331105): ℹ tests 10 · pass 10 · fail 0

- eval: E9
  run_id: bang-noi-ma-du-an-E9-20261206T215642-m5r6
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bang-noi-ma-du-an/probes/dau-cuoi.sh
  verified_at: 2026-12-06T21:57:04Z
  output: |
    ✔ BN-AC-9 dau-cuoi tren ban chep: nga bang bo do S1, o tach hai hieu ung, dao ve cot doi pham vi
    ℹ tests 1 · pass 1 · fail 0. Phép so đã cộng ca «nhiều nút tại K4» của bộ đo S1 (lỗi thước vòng 5). Lượt này không làm đổi
    evidence/dau-cuoi.md hay evidence/the-S07.md trong cây hồ sơ.
    nhật ký: evidence/cham-r6/E9-20261206T215642.txt

### Judgment

- eval: E10
  judged_by: hội đồng ba lăng kính chấm lại ở vòng 6 (06/12 ~07:20Z), ba tác tử chỉ đọc, ngữ cảnh mới, giao bởi M5.chấm-2
  panel_proposal: FAIL
  votes:
    - domain-correctness: FAIL — 347 cặp: 342 đúng, 1 sai, 4 không chắc (#107, #293, #175, #63). Cặp sai #58: S07 «Ocean Park»
      nối căn cứ T vào nút đã xác minh «Vinhomes Ocean Park 1», khác quận, khác chủ đầu tư. Kiểu sai: T vào nút đã xác minh khi
      S07 không có xã; đề xuất siết bằng quận/huyện cũ tách từ địa chỉ hoặc chủ đầu tư, không đòi xã.
    - operational-feasibility: FAIL — 342 đúng, 1 sai (#58), 4 không chắc (#107, #293, #175, #273). Đảo chỉ theo cả luật: giữ
      #58 thì lùi phải đảo cả 257 dòng T. Thẻ thiếu chủ đầu tư và địa chỉ nên người duyệt không thấy #58.
    - spec-alignment: FAIL — the-S07.md (K2 26, K3 64, T 257) lệch e10-cap-noi-S07.md và hợp đồng (T 274, K3 62, K2 11): ít nhất
      17 cặp đổi căn cứ; khoảng 245/347 dòng phía nút trống. Mẫu 104 thẻ: 101 đúng, 1 sai, 2 không chắc.
  rationale: |
    Ba lăng kính cùng thấy một cặp sai đã xác minh (#58) nằm trong ô T · đã xác minh, và hai tệp đầu vào lệch nhau về số theo căn
    cứ. Ba yêu cầu của vòng 3: #58 chưa giải; luật hay cổng cho T gặp nút đã xác minh chưa có; #107, #293 mới chuyển sang K2,
    chưa có ghi chú xác minh. P3 đưa ba cặp này lên thẻ Cổng Bằng chứng để Mạnh quyết.
  required_evidence:
    - Quyết của người cho #58: gỡ, chuyển chờ duyệt, hay chấp nhận có tên kèm luật siết căn cứ T gặp nút đã xác minh.
    - Ghi chú xác minh cho #107 The Heritage Láng Hạ và #293 Sunshine River Park, hoặc gỡ khỏi thẻ.
    - Sinh lại evidence/e10-cap-noi-S07.md cho khớp the-S07.md trước khi áp lên DB máy thu.
  human_override: Mạnh 2026-12-08 — Chưa đạt vì #58 nối «Ocean Park» vào «Vinhomes Ocean Park 1» (khác quận, khác chủ đầu tư); gỡ #58 khỏi lượt áp, siết luật nhóm trùng tên khi gặp dự án đã xác minh (đòi thêm quận hoặc chủ đầu tư), ghi chú hoặc gỡ #107, #293, sinh lại tệp cặp nối trước khi áp

### Suite

- eval: E11
  run_id: bang-noi-ma-du-an-E11-20261206T215704-m5r6
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.pipeline_a
  verified_at: 2026-12-06T22:01:28Z
  output: |
    nửa a: tests 518 · pass 497 · fail 0 (21 bỏ qua theo tệp); 264 s. Nhật ký có tên nguồn thật trong ca test nên không chép vào
    evidence, chỉ ghi số.

- eval: E12
  run_id: bang-noi-ma-du-an-E12-20261206T220128-m5r6
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.pipeline_b
  verified_at: 2026-12-06T22:03:33Z
  output: |
    nửa b: tests 962 · pass 960 · fail 0 (2 bỏ qua); 125 s. Nhật ký có tên nguồn thật trong ca test nên không chép vào evidence.

- eval: E13
  run_id: bang-noi-ma-du-an-E13-20261206T220333-m5r6
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-06T22:39:05Z
  output: |
    ℹ tests 37 · pass 37 · fail 0; 2132 s, chạy một mình, tải lúc khởi 1.21. Nhật ký có một chuỗi kết nối DB nên không chép
    vào evidence.

## Review

Soát của người chấm ở vòng này: hai mục «Trong hợp đồng» của vòng 5 đã sửa và có chốt máy (xem `review-findings.md`, mục Vòng 6).
Ca mới của AC-5 được đối chứng trên mã nối vòng 5 và đỏ đúng chỗ. Không soát độc lập mới ngoài phần đổi cb5331105 → 8f456844a.

## Known limits

- E10 là judgment của hàng T3: hội đồng đề xuất FAIL, người quyết ở Cổng Bằng chứng.
- Nhật ký E11, E12, E13 không vào evidence (tên nguồn thật, chuỗi kết nối); chỉ ghi số ca.

## Ngoài hợp đồng

Xem `review-findings.md` mục «Ngoài hợp đồng — người quyết ở Gate 2» (một mục mức thấp từ vòng 5, giữ nguyên).

## Iterations

Round 1 đến 3: chi tiết ở run-log.jsonl và các bản review trước; panel E10 từ round 3.
Round 4: E4, E5, E7, E8 đỏ (trigger `danh_ba_chi_them()` chặn nghỉ bí danh lần hai; ca BN-AC-8 bắt mã S10 nối ở bảng tay). Trả về.
Round 5 (làn tay trên M5, M5.CG7): E1, E3–E8 đạt; E9 đỏ do phép so đếm thiếu ca «nhiều nút tại K4»; soát độc lập tái hiện hồi
quy AC-5 (90 bí danh sống sau khi đảo đủ luật). REJECT.
Round 6 (lời Mạnh 06/12, làn tay trên M5, M5.chấm-2): mọi eval máy đạt, gồm ba suite pipeline; AC-5 có ca hai giao dịch và đối
chứng đỏ trên mã cũ; E9 sửa thước. Hội đồng E10 chấm lại, ba phiếu FAIL → PENDING-JUDGMENT, chờ Mạnh ở Cổng Bằng chứng.
