---
schema_version: 2
feature_slug: bang-noi-ma-du-an
verdict: PASS
failed_evals: []
verified_by: M5.chấm-2 (phiên chấm trên máy M5, làn tay, run-log ghi lúc chạy)
enforcement_mode: strict
bypass_used: false
verified_commit: a3143fa5ddac936fef78c1aa4908e5e455512218
human_signoff: Mạnh 2026-12-08
---

# Evidence — bang-noi-ma-du-an, vòng 8 (S4-r8, GS 08/12 sau khi P3 sửa thước E9)

Chấm tại `aa5f54f6a2b5bb46f7c8b46daba7711d717bf432` trên M5, 2026-12-08 08:21Z, làn tay (dòng run-log ghi ngay lúc lệnh xong). Cổng
tải trước lệnh: tải 1′ 1.69 (< 9), 0 làn, không app_ui, không cờ khe app_ui chung.

Vòng delta so với vòng 7 (`52460a60c`): ngoài `_acceptance/` chỉ đổi `app/probes/da3-dau-cuoi.test.tsx`; trong hồ sơ đổi bộ đo S1
`probes/s1/do.mjs` (thêm ngả `t_xac_minh`), hợp đồng, sổ quyết định, evals.yaml (chữ expected của E9), hồ sơ áp, script lùi, ghi
chú xác minh E10. Mã sản phẩm (`pipeline/`, `app/src/`) không đổi, nên không `paths` của eval nào trong `evals.yaml` bị chạm.
Chạy lại E9 vì thước và probe của nó đổi (lời GS). Mang sang từ vòng 7: E2–E7, E11–E13 (`52460a60c`); từ vòng 5: E1, E8.

E10 mang sang theo lời GS, sau khi soát băm hai đầu vào sinh từ DB (giống hệt bản hội đồng vòng 7 đã chấm, commit `76d0056e`):
- `evidence/the-S07.md` sha256 `c047f95951ba78754e155b2573140d1eb5eb35c66c9610a42cbd03c192327415`, băm thẻ trong tệp
  `4cfc8a8abce31e2b40e7eab3207820e2f41c29673eff8731734100290e4b9230`;
- `evidence/e10-cap-noi-S07.md` sha256 `a7122648bfbd147c941e696a100456087f3162dff9b0fae487e71fe0e0ec3a01`.
Đầu vào thứ ba `evidence/ghi-chu-xac-minh-e10.md` có thêm mục «Ba cặp để Mạnh xem ở Cổng Bằng chứng» (P3 chép lại phiếu hội đồng
vòng 7 về #58, #114, #172; sha256 `b708c4dc…` thay `34527609…`); không thêm căn cứ mới nào cho cặp nối.

Cột Verdict chỉ ghi PASS để thẻ đọc được; E1, E8 mang sang từ vòng 5, E2–E7 và E11–E13 từ vòng 7 (khối Evidence của từng eval ghi
nguồn mang sang).

| Eval | AC | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | script | PASS |
| E7 | AC-7 | script | PASS |
| E8 | AC-8 | test | PASS |
| E9 | AC-9 | script | PASS |
| E10 | AC-3 | judgment | hội đồng vòng 7 đề xuất PASS (3/3), mang sang theo băm; chờ người (T3) |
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
  run_id: bang-noi-ma-du-an-E9-20261208T082121-m5r8
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bang-noi-ma-du-an/probes/dau-cuoi.sh
  verified_at: 2026-12-08T08:21:50Z
  output: |
    ✔ BN-AC-9 dau-cuoi tren ban chep: nga bang bo do S1, o tach hai hieu ung, dao ve cot doi pham vi
    ℹ tests 1 · pass 1 · fail 0. Bộ đo S1 nay có ngả t_xac_minh: S07 T 254 / 254, t_xac_minh 3 / 3; S16 T 1 / 1, t_xac_minh 1 / 1;
    mọi ngả hiệu 0, không mục «Lệch». Ô «Mã nguồn chưa nối»: 6161 → 5808 sau nối → 6161 sau đảo (S07 5730/6074, S16 11/20).
    Chiều đỏ: chính lượt E9 vòng 7 trên thước cũ (đỏ đúng bốn ngả này, evidence/cham-r7/E9-20261208T065643.txt).
    Probe báo «dau-cuoi.md của lượt khác bản trong evidence/»: evidence/dau-cuoi.md trên nhánh là bản lượt cũ (S07 T 257, S08 K2 150,
    ô 5804); bản của lượt này ở evidence/cham-r8/dau-cuoi-luot-E9.md. Không báo khác cho the-S07.md (cùng băm 4cfc8a8a…).
    nhật ký: evidence/cham-r8/E9-20261208T082121.txt

### Judgment

- eval: E10
  judged_by: hội đồng ba lăng kính chấm ở vòng 7 (08/12 ~07:30Z), ba tác tử chỉ đọc, ngữ cảnh mới, giao bởi M5.chấm-2; mang sang vòng 8
    vì the-S07.md và e10-cap-noi-S07.md cùng băm với bản đã chấm (lời GS)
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
    của máy; người quyết ở Cổng Bằng chứng.
  required_evidence:
    - Người xem lại #58 Palm City và #114 The Reflection West Lake trước khi áp.
    - Mạnh phê số S07 mới trong hợp đồng (344 cặp, sổ d-…-84, d-…-85, mục «Treo»).
  human_override: Mạnh 2026-12-08 — Đạt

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

## Treo — chờ Mạnh phê ở Cổng Bằng chứng

- Dòng sổ `d-20261208T074658Z-84` (revisit, «Treo — chờ Mạnh phê»): số AC-9 trong hợp đồng đổi theo số đo E9 vòng 7 — S07 K2 26,
  K3 64, T 254, thiếu căn cứ 3 (bản 27/11: K2 11, K3 62, T 274; nối 344 thay 347); S16 T 1, thiếu căn cứ 1; S10 120; ô 6.161 → 5.808.
- Dòng sổ `d-20261208T082025Z-85` (revisit, S4-r7): số S07 của dòng `d-20261128T112856Z-62` (347 cặp) nay là 344 cặp theo thẻ băm
  4cfc8a8a; hồ sơ áp mục 2, 4, 5 và hợp đồng ghi số 08/12 cạnh số 27/11–28/11, gồm ngưỡng sống «nối thêm S07»; chú thích mục 5 sửa
  thành thẻ sau áp giống hệt thẻ trước áp.
- Ba cặp cho Cổng Bằng chứng (phiếu «không chắc» hay «nên xem lại» của hội đồng E10 vòng 7; máy không gỡ cặp nào):
  - #58 T · ứng viên S08 — Palm City: chủ đầu tư hai phía khác, địa chỉ khớp (An Phú Quận 2 cũ → Bình Trưng).
  - #114 T · ứng viên S08 — The Reflection West Lake: tên riêng, cùng quận cũ, địa chỉ hai phía khác.
  - #172 K2 · ứng viên S08 — The President Park: Đại Mỗ và Mễ Trì, hai điểm cách ≤ 300 m.
  Chi tiết hai phía ở `evidence/ghi-chu-xac-minh-e10.md` mục «Ba cặp để Mạnh xem».
- Chạy thử đường lùi trên M5 (08:16:45Z–08:17:11Z, `3268c1aa`, DB thử từ oneinvest_may_thu): LUI XANH, 10 luật đảo, 353 dòng nối về
  chua_noi; số ghi ở `ho-so-ap.md` mục 4, 5.

## Review

Soát của người chấm ở vòng 8: phần đổi `52460a60c` → `aa5f54f6a` chỉ là thước E9, probe đầu–cuối và hồ sơ; E9 đạt với bộ đo có
ngả t_xac_minh. Vòng 7: lời sửa 52460a60c đúng với yêu cầu của Mạnh ở Cổng Bằng chứng vòng 6 (#58 ra khỏi lượt áp; T vào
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
Round 8 (GS 08/12, làn tay trên M5, M5.chấm-2): P3 thêm ngả t_xac_minh vào bộ đo S1 và sửa số hợp đồng (Treo, sổ 84, 85); E9 đạt;
mã sản phẩm không đổi nên các eval khác mang sang; E10 mang sang theo băm đầu vào. PENDING-JUDGMENT, chờ Mạnh ở Cổng Bằng chứng.

### Re-pin lần 1 — 2026-12-08, do lấy main sau chữ ký
run_id: repin-20261208T182540Z-21679
sha: cd78c0554e0253c3c49331da9b6e2d7961c53e2a · suites: 9 lệnh exit 0 · evals: 12/12 eval máy đạt kỳ vọng · ngoài làn máy: E10 (E10 không khai paths)

### Re-pin lần 2 — 2026-12-08, do lấy main có ZC28, GT9
run_id: repin-20261208T195644Z-34781
sha: a3143fa5ddac936fef78c1aa4908e5e455512218 · suites: 9 lệnh exit 0 · evals: 12/12 eval máy đạt kỳ vọng · ngoài làn máy: E10 (E10 không khai paths)
