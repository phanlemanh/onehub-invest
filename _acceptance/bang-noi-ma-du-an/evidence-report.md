---
schema_version: 2
feature_slug: bang-noi-ma-du-an
verdict: REJECT
failed_evals: [E9]
verified_by: M5.chấm-2 (phiên chấm trên máy M5, làn tay, run-log ghi lúc chạy)
enforcement_mode: strict
bypass_used: false
verified_commit: 52460a60c0b1f8a6399689952f03f3e169396a58
human_signoff:
---

# Evidence — bang-noi-ma-du-an, vòng 7 (S4-r7, P3 08/12 sau khi Mạnh trả vòng 6 vì #58)

Chấm tại `52460a60c0b1f8a6399689952f03f3e169396a58` trên M5, 2026-12-08 06:52Z – 08:16Z, làn tay: mỗi eval chạy nguyên lệnh của
`evals.yaml` với `DA3_NGUON=oneinvest_may_thu`, dòng run-log do bộ chạy ghi ngay lúc lệnh xong. Cổng tải trước mỗi lệnh: tải 1′
dưới 9, dưới 3 làn, không app_ui (và không cờ khe app_ui chung); E13 chạy một mình, tải dưới 6.

Vòng delta: phần đổi 8f456844a → 52460a60c chạm `pipeline/lib/khop-du-an.mjs`, `pipeline/scripts/khop-du-an.test.mjs` và hồ sơ.
Chạy lại mọi eval có `paths` chạm hai tệp đó: E2, E3, E4, E5, E6, E7, E9, E11, E12, E13. Mang sang: E1, E8 (vòng 5; paths không
chạm phần đổi). E10: theo lời Mạnh qua P3, sinh lại HAI đầu vào trên CÙNG một DB lượt dựng từ `oneinvest_may_thu`
(`evidence/the-S07.md` qua probe của E9, `evidence/e10-cap-noi-S07.md` qua `pipeline/scripts/noi-du-an-nguon-e10.mjs`), rồi hội
đồng ba lăng kính chấm lại trên ba đầu vào (thêm `evidence/ghi-chu-xac-minh-e10.md`).

Mọi probe in «DB thử … dựng từ oneinvest_may_thu» và tự xoá DB lượt.

| Eval | AC | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS (carry r5) |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | script | PASS |
| E7 | AC-7 | script | PASS |
| E8 | AC-8 | test | PASS (carry r5) |
| E9 | AC-9 | script | **FAIL** |
| E10 | AC-3 | judgment | hội đồng đề xuất PASS (3/3), chờ người (T3) |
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
  run_id: bang-noi-ma-du-an-E2-20261208T065219-m5r7
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bang-noi-ma-du-an/probes/xep-nga.sh
  verified_at: 2026-12-08T06:52:19Z
  output: |
    ℹ tests 12 · pass 12 · fail 0, gồm ca mới BN-AC-2 t-xac-minh-quan-cu (Quận 2, Quận 9 cũ khớp TP Thủ Đức),
    t-xac-minh-chi-nut-xac-minh và chiều đỏ «bỏ chốt T vào nút xác minh thì ô T-xac-minh-khac-quan-khac-cdt đỏ».
    nhật ký: evidence/cham-r7/E2-20261208T065219.txt

- eval: E3
  run_id: bang-noi-ma-du-an-E3-20261208T065219-m5r7
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bang-noi-ma-du-an/probes/the.sh
  verified_at: 2026-12-08T06:52:35Z
  output: |
    ba lượt node --test: 1/1, 1/1, 4/4 đạt; DB thử oneinvest_suite_da3_e3_* dựng từ oneinvest_may_thu
    nhật ký: evidence/cham-r7/E3-20261208T065219.txt

- eval: E4
  run_id: bang-noi-ma-du-an-E4-20261208T065236-m5r7
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bang-noi-ma-du-an/probes/ap.sh
  verified_at: 2026-12-08T06:53:38Z
  output: |
    ℹ tests 8 · pass 8 · fail 0 (ba ca BN-AC-4, ca nối sẵn của hàng khác)
    nhật ký: evidence/cham-r7/E4-E5-20261208T065236.txt

- eval: E5
  run_id: bang-noi-ma-du-an-E5-20261208T065236-m5r7
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bang-noi-ma-du-an/probes/ap.sh
  verified_at: 2026-12-08T06:53:38Z
  output: |
    cùng lượt ap.sh với E4; bốn ca BN-AC-5 đạt (kể cả hai lượt áp ở hai giao dịch rồi đảo đủ luật).

- eval: E6
  run_id: bang-noi-ma-du-an-E6-20261208T065338-m5r7
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bang-noi-ma-du-an/probes/noi-san.sh
  verified_at: 2026-12-08T06:54:01Z
  output: |
    ℹ tests 2 · pass 2 · fail 0, rồi ℹ tests 1 · pass 1 · fail 0
    nhật ký: evidence/cham-r7/E6-20261208T065338.txt

- eval: E7
  run_id: bang-noi-ma-du-an-E7-20261208T065401-m5r7
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bang-noi-ma-du-an/probes/ben-doc.sh
  verified_at: 2026-12-08T06:56:43Z
  output: |
    bên đọc thật ba mốc khớp; chiều đỏ phần 1 đỏ đúng phép so; chiều đỏ phần 2 (nghỉ một bí danh toà S09 dung() đang dùng) làm
    đầu ra bên đọc đổi
    nhật ký: evidence/cham-r7/E7-20261208T065401.txt

- eval: E8
  run_id: bang-noi-ma-du-an-E8-20261205T140657-m5
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bang-noi-ma-du-an/probes/o-man.sh
  verified_at: 2026-12-05T14:07:30Z
  output: |
    carry từ vòng 5 (cb5331105): ℹ tests 10 · pass 10 · fail 0

- eval: E9
  run_id: bang-noi-ma-du-an-E9-20261208T065643-m5r7
  exit_code: 1
  baseline: n-a
  verifier: _acceptance/bang-noi-ma-du-an/probes/dau-cuoi.sh
  verified_at: 2026-12-08T06:57:12Z
  output: |
    ✖ BN-AC-9 dau-cuoi tren ban chep: nga bang bo do S1, o tach hai hieu ung, dao ve cot doi pham vi
    AssertionError: ngả của thẻ phải bằng bộ đo S1
    lệch: 'S07 T: DA3 254, bộ đo S1 257', 'S07 la:t-xac-minh-thieu-can-cu: DA3 3, bộ đo S1 0',
          'S16 T: DA3 1, bộ đo S1 2', 'S16 la:t-xac-minh-thieu-can-cu: DA3 1, bộ đo S1 0'
    ℹ tests 1 · pass 0 · fail 1
    Đọc của người chấm: lệch đúng bằng số bản ghi mã mới chuyển từ T sang ngả `t-xac-minh-thieu-can-cu` (S07 3, S16 1). Bộ đo S1
    đóng băng (probes/s1/do.mjs) và phép so ở app/probes/da3-dau-cuoi.test.tsx chưa biết ngả mới; AC-9 (contract.md:102-107) và
    Coverage chưa khai ngả này. Người chấm không sửa thước.
    nhật ký: evidence/cham-r7/E9-20261208T065643.txt

### Judgment

- eval: E10
  judged_by: hội đồng ba lăng kính chấm lại ở vòng 7 (08/12 ~07:30Z), ba tác tử chỉ đọc, ngữ cảnh mới, giao bởi M5.chấm-2
  inputs_generated: |
    evidence/the-S07.md và evidence/e10-cap-noi-S07.md sinh lại 07:27Z trên CÙNG DB lượt oneinvest_suite_da3_e10in_* (TEMPLATE
    oneinvest_may_thu), xoá sau lượt. Hai tệp cùng số theo căn cứ, khớp số đo đọc-chỉ của P3: T 254, K3 64, K2 26 (344 cặp, 174
    tên chung chung), t-xac-minh-thieu-can-cu 3. Nhật ký: evidence/cham-r7/sinh-dau-vao-e10.txt (lần sinh đầu dừng ở bước probe
    E9 đỏ trước khi sinh tệp cặp nối: evidence/cham-r7/sinh-dau-vao-e10-lan1-dung.txt).
  panel_proposal: PASS
  votes:
    - domain-correctness: PASS — 344 cặp: 343 đúng, 0 sai, 1 không chắc (#58 Palm City → nút ứng viên S08: chủ đầu tư hai phía
      lệch, địa chỉ khớp cùng đường, An Phú Quận 2 cũ → Bình Trưng). Cặp Ocean Park của vòng 6 đã ra khỏi danh sách nối. Ba ca
      t-xac-minh-thieu-can-cu: Ocean Park đúng là khác dự án; Celadon City, Vinhomes Ocean Park 3 nhiều khả năng cùng dự án nhưng
      chờ duyệt là hướng an toàn, không nên nới luật. Không có kiểu nối sai lặp lại; dữ liệu yếu: xã nút S08 lệch địa chỉ S08
      (#17, #213, #230), nút đã xác minh thiếu xã, chưa có bí danh chủ đầu tư.
    - operational-feasibility: PASS — 344 đúng, 0 sai, 0 không chắc. Thẻ đủ min(20, số cặp) mẫu mỗi ô (20/26, 3/3, 20/49,
      12/12, 6/6, 20/196, 20/52); số thẻ = danh sách = mong đợi. Thẻ không mang địa chỉ, chủ đầu tư, xã nút nên người duyệt phải
      tra sang danh sách; phía nút S06 (245 cặp) chỉ có tỉnh · xã; danh sách không mang băm của thẻ. Lùi theo mã luật (đảo cả 254
      T), từng cặp chờ DA60.
    - spec-alignment: PASS — 344: 342 đúng, 0 sai, 2 không chắc (#114 The Reflection West Lake: địa chỉ nguồn và nút khác nhau;
      #172 The President Park: Đại Mỗ và Mễ Trì, cách ≤ 300 m, nghiêng đúng). Lời sửa vòng 7 đủ bốn yêu cầu của dòng trả lại
      (decisions.jsonl:82). Hợp đồng còn số S07 cũ: contract.md:105 (K2 11, K3 62, T 274), :111, :184 (ngưỡng sống 347),
      :194-196, decisions.jsonl:62; ngả mới chưa khai ở AC-9 và Coverage.
  rationale: |
    Ba lăng kính không thấy cặp nối sai nào trong 344 cặp; ca sai của vòng 6 đã chuyển sang ngả chờ duyệt. Không chắc gộp ba cặp
    (#58 Palm City, #114 The Reflection West Lake, #172 The President Park), mỗi cặp chỉ một phiếu nêu. Đề xuất PASS là đề xuất
    của máy; người quyết ở Cổng Bằng chứng khi vòng có E9 xanh.
  required_evidence:
    - Người xem lại #58 Palm City và #114 The Reflection West Lake trước khi áp.
    - Cập nhật số S07 ở hợp đồng (AC-9, Notes, ngưỡng sống) theo 344 cặp.
  human_override:

### Suite

- eval: E11
  run_id: bang-noi-ma-du-an-E11-20261208T065740-m5r7
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.pipeline_a
  verified_at: 2026-12-08T07:02:28Z
  output: |
    nửa a: tests 521 · pass 500 · fail 0 (21 bỏ qua theo tệp); 288 s. Nhật ký có tên nguồn thật trong ca test nên không chép vào
    evidence, chỉ ghi số.

- eval: E12
  run_id: bang-noi-ma-du-an-E12-20261208T070228-m5r7
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.pipeline_b
  verified_at: 2026-12-08T07:04:37Z
  output: |
    nửa b: tests 962 · pass 960 · fail 0 (2 bỏ qua); 129 s. Nhật ký có tên nguồn thật trong ca test nên không chép vào evidence.

- eval: E13
  run_id: bang-noi-ma-du-an-E13-20261208T073539-m5r7
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-08T08:16:12Z
  output: |
    ℹ tests 37 · pass 37 · fail 0; 2433 s, chạy một mình, tải lúc khởi 2.19. Nhật ký có chuỗi kết nối DB nên không chép vào
    evidence.

## Review

Soát của người chấm ở vòng này: lời sửa 52460a60c đúng với yêu cầu của Mạnh ở Cổng Bằng chứng vòng 6 (#58 ra khỏi lượt áp; T vào
nút đã xác minh đòi thêm quận cũ hoặc chủ đầu tư). Mã nối ra đúng số P3 đo đọc-chỉ trên DB máy thu. Chỗ đỏ duy nhất là thước E9
chưa nhận ngả mới (xem `review-findings.md`, mục Vòng 7).

## Known limits

- E10 là judgment của hàng T3: hội đồng đề xuất PASS, người quyết ở Cổng Bằng chứng.
- Nhật ký E11, E12, E13 không vào evidence (tên nguồn thật, chuỗi kết nối); chỉ ghi số ca.

## Ngoài hợp đồng

Xem `review-findings.md` mục «Ngoài hợp đồng — người quyết ở Gate 2» và mục Vòng 7.

## Iterations

Round 1 đến 3: chi tiết ở run-log.jsonl và các bản review trước; panel E10 từ round 3.
Round 4: E4, E5, E7, E8 đỏ (trigger `danh_ba_chi_them()` chặn nghỉ bí danh lần hai; ca BN-AC-8 bắt mã S10 nối ở bảng tay). Trả về.
Round 5 (làn tay trên M5, M5.CG7): E1, E3–E8 đạt; E9 đỏ do phép so đếm thiếu ca «nhiều nút tại K4»; soát độc lập tái hiện hồi
quy AC-5 (90 bí danh sống sau khi đảo đủ luật). REJECT.
Round 6 (lời Mạnh 06/12, làn tay trên M5, M5.chấm-2): mọi eval máy đạt; hội đồng E10 ba phiếu FAIL vì #58 Ocean Park →
PENDING-JUDGMENT; Mạnh 08/12 «Chưa đạt vì #58», trả về.
Round 7 (P3 08/12, làn tay trên M5, M5.chấm-2): lời sửa T vào nút đã xác minh; E2–E7, E11, E12 đạt; E9 đỏ vì bộ đo S1 chưa có
ngả t-xac-minh-thieu-can-cu; hai đầu vào E10 sinh lại trên cùng DB lượt, hội đồng ba phiếu PASS, 0 cặp sai. REJECT vì E9.
