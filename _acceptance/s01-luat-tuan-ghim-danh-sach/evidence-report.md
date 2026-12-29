---
schema_version: 2
feature_slug: s01-luat-tuan-ghim-danh-sach
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 1376a1503f1b002547b3a4c0b24cc4f685e9bde4
human_signoff: Mạnh 2026-12-21
---

# Evidence Report: s01-luat-tuan-ghim-danh-sach

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | test | PASS |
| E8 | AC-8 | test | PASS |
| E9 | AC-9 | script | PASS |
| E10 | AC-10 | script | PASS |
| E11 | AC-11 | script | PASS |
| E12 | AC-11 | test | PASS |

## Evidence

- eval: E1
  run_id: minted-s01-luat-tuan-ghim-danh-sach-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.s01_ghim_test
  verified_at: 2026-12-21T12:58:44.724Z
  output: |
    ✔ pickDiscoveryDir: không ghim → bản mới nhất theo tên, như trước (0.417416ms)
    ✔ pickDiscoveryDir: ghim → đúng bản được ghim dù có bản xếp sau (hình 20/12: bản tuần trước, bản thử sau) (0.051666ms)
    ✔ pickDiscoveryDir: ghim tên không có trong thư mục thì ném lỗi — không lặng lẽ rơi về bản mới nhất (0.157083ms)
    ✔ collect (hàng đợi cũ): ghim tên không có thì ném lỗi, không mở trình duyệt, không gọi trang nào (1.486375ms)
    ℹ tests 14
    ℹ pass 14
    ℹ fail 0

- eval: E2
  run_id: minted-s01-luat-tuan-ghim-danh-sach-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.s01_ghim_test
  verified_at: 2026-12-21T12:58:44.724Z
  output: |
    ✔ collect (hàng đợi cũ) — dựng lại 20/12: ghim bản tuần thì còn 110 căn, lô đầu 25 căn, còn 85 căn cho lần sau (10.131208ms)
    ✔ collect (hàng đợi cũ) — dựng lại 20/12: không ghim thì còn 7 căn (như lượt thật ngày ấy), lô 7/7 (2.058041ms)
    ℹ tests 14
    ℹ pass 14
    ℹ fail 0

- eval: E3
  run_id: minted-s01-luat-tuan-ghim-danh-sach-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.s01_ghim_do_lai
  verified_at: 2026-12-21T12:58:37.092Z
  output: |
    hình 2026-12-20: bản tuần 246 căn · bản thử 18 căn · checkpoint đã thu lúc đó 806 (bỏ 7 căn của các lô ghi sau)
    đạt: không ghim: lô đầu lấy bản thử và còn đúng 7 căn (bằng số lượt thật ngày ấy đã ghi) — discovery=18 (bản thử), đã fetch=806, còn=7 · lô 7 item
    đạt: ghim bản tuần: lô đầu lấy bản tuần, còn 117 căn đều thuộc bản tuần (246 − 129), đủ 7 căn của bản thử ở vế không ghim — discovery=246 (bản tuần), đã fetch=806, còn=117 (tính tay 117) · lô 25 item
    đạt: ghim tên không có: dừng bằng lỗi «bản danh sách được ghim không có», 0 trình duyệt, 0 trang — lỗi «bản danh sách được ghim không có trong thư mục» · trình duyệt 0 · trang 0
    đạt: chỉ đọc: checkpoint thật và thư mục snapshot không đổi sau phép đo — checkpoint 25309 byte · 60678 bản trong thư mục
    DO-LAI-20-12 OK

- eval: E4
  run_id: minted-s01-luat-tuan-ghim-danh-sach-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.s01_ghim_test
  verified_at: 2026-12-21T12:58:44.724Z
  output: |
    ✔ collect (tệp ID): có biến ghim vẫn theo tệp ID — thứ tự ưu tiên như trước (2.268833ms)
    ℹ tests 14
    ℹ pass 14
    ℹ fail 0

- eval: E5
  run_id: minted-s01-luat-tuan-ghim-danh-sach-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.s01_ghim_test
  verified_at: 2026-12-21T12:58:44.724Z
  output: |
    ✔ script tuần: lô ra 0 item thì dừng ngay, không chạy lô kế, finalize vẫn chạy một lần (163.500708ms)
    ✔ script tuần: lô đầu đã 0 item thì chạy đúng một lô (lượt 20/12 lẽ ra 1 bản rỗng thay vì 19) (96.014459ms)
    ✔ script tuần: lô bị bỏ qua (không có dòng done) thì cũng dừng vòng lô (164.334375ms)
    ℹ tests 14
    ℹ pass 14
    ℹ fail 0

- eval: E6
  run_id: minted-s01-luat-tuan-ghim-danh-sach-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.s01_ghim_test
  verified_at: 2026-12-21T12:58:44.724Z
  output: |
    ✔ script tuần: mọi lô đều có item thì vẫn chạy đủ 20 lô — không đổi số lô (520.3605ms)
    ℹ tests 14
    ℹ pass 14
    ℹ fail 0

- eval: E7
  run_id: minted-s01-luat-tuan-ghim-danh-sach-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.s01_ghim_test
  verified_at: 2026-12-21T12:58:44.724Z
  output: |
    ✔ script tuần: ghim tên bản discovery vừa ghi cho mọi lô — bản thử 20:00 không đè được (206.77925ms)
    ℹ tests 14
    ℹ pass 14
    ℹ fail 0

- eval: E8
  run_id: minted-s01-luat-tuan-ghim-danh-sach-E8-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.s01_ghim_test
  verified_at: 2026-12-21T12:58:44.724Z
  output: |
    ✔ script tuần: discovery không in tên bản thì bỏ qua vòng lô chi tiết, vẫn chạy finalize (81.832708ms)
    ✔ script tuần: discovery lỗi thì dừng, không chạy lô, không chạy finalize (như trước) (60.479459ms)
    ℹ tests 14
    ℹ pass 14
    ℹ fail 0

- eval: E9
  run_id: minted-s01-luat-tuan-ghim-danh-sach-E9-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.s01_ghim_dot_bien
  verified_at: 2026-12-21T12:58:30.021Z
  output: |
    bản thật: 14/14 xanh
    BẮT bo-ghim: đỏ đúng ca «còn 110 căn» (4 ca đỏ)
    BẮT roi-ve-moi-nhat: đỏ đúng ca «ném lỗi, không mở trình duyệt» (2 ca đỏ)
    BẮT tep-id-mat-uu-tien: đỏ đúng ca «vẫn theo tệp ID» (1 ca đỏ)
    BẮT khong-dung-o-lo-0: đỏ đúng ca «lô ra 0 item thì dừng ngay» (3 ca đỏ)
    BẮT khong-dung-o-lo-khong-dong: đỏ đúng ca «lô bị bỏ qua» (1 ca đỏ)
    BẮT tang-so-lo: đỏ đúng ca «vẫn chạy đủ 20 lô» (1 ca đỏ)
    BẮT khong-xuat-bien-ghim: đỏ đúng ca «ghim tên bản discovery vừa ghi» (1 ca đỏ)
    BẮT van-chay-khi-discovery-loi: đỏ đúng ca «discovery lỗi thì dừng» (1 ca đỏ)
    BẮT bo-dong-bao-khong-lay-ten: đỏ đúng ca «discovery không in tên bản» (1 ca đỏ)
    DOT-BIEN-GHIM OK

- eval: E10
  run_id: minted-s01-luat-tuan-ghim-danh-sach-E10-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.s01_ghim_do_truoc
  verified_at: 2026-12-21T12:57:57.380Z
  output: |
    mã cũ lấy tại điểm chung 69343d2d6
    đạt: mã cũ: đúng 10 ca đỏ, mỗi ca đỏ là một ca của hành vi mới — 10 ca đỏ
    đạt: mã cũ: đúng 4 ca xanh, đều là ca giữ hành vi cũ — 4 ca xanh: ✔ collect (hàng đợi cũ) — dựng lại 20/12: không  · ✔ collect (tệp ID): có biến ghim vẫn theo tệp ID · ✔ script tuần: mọi lô đều có item thì vẫn chạy đ · ✔ script tuần: discovery lỗi thì dừng, không chạ
    đạt: mã mới: 14/14 xanh — 14 xanh, 0 đỏ
    DO-TRUOC OK

- eval: E11
  run_id: minted-s01-luat-tuan-ghim-danh-sach-E11-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.s01_ghim_pham_vi
  verified_at: 2026-12-21T14:04:01.932Z
  output: |
    ok docs/plan/lo-trinh.json
    ok LO-TRINH.html
    ok PRODUCT-MAP.md
    ok collector/src/collectors/airbnb-listing.ts
    ok collector/src/test/s01-ghim-danh-sach.test.ts
    ok pipeline/scripts/weekly-collect.sh
    _acceptance/config.yaml: chỉ thêm 6 dòng executor s01_ghim_*
    lộ trình: chỉ thêm một hàng mang slug hồ sơ, hạng T2, 11 tiêu chí bằng hợp đồng
    script tuần giữ số đợt (seq 1 20), giờ ngủ (sleep 3) và lời gọi finalize
    tệp test chỉ ghi tên nguồn ở đường dẫn import và tên đối tượng bộ thu; tên bản suy từ id bộ thu
    script tuần không thêm tên nguồn (3 chỗ, bằng bản cũ)
    tự kiểm: 4 tệp giả ngoài ranh giới → đều bị từ chối (đúng)
    PHAM-VI OK

- eval: E12
  run_id: minted-s01-luat-tuan-ghim-danh-sach-E12-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.s01_ghim_collector
  verified_at: 2026-12-21T13:01:45.952Z
  output: |
    ✔ 1711-1(a): bộ thu S02 còn dòng AUTH FAIL [S02] khi xác thực hỏng (CA-ĐỎ tĩnh) (1.953958ms)
    ✔ 2510-8: đang ghi chỉ có '.partial'; finalize rename ra tên thật trọn vẹn (items + media + manifest) (4.79025ms)
    ✔ 2510-32: lượt chạy THẬT vẫn ghi snapshot trọn vẹn (writer dời chỗ không gãy luồng) (33.28875ms)
    ℹ tests 305
    ℹ suites 0
    ℹ pass 305
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0

## Known limits

Các ca collect() và phép đo E3 dùng trình duyệt giả (thay chromium.launch, checkpoint chép vào bộ nhớ) — bằng chứng phủ việc chọn đúng bản danh sách làm hàng đợi và bảo vệ checkpoint/snapshot thật, không chứng việc nạp trang thật trên nguồn sống; hợp đồng ghi rõ giới hạn này ở Notes AC-3 và phép đo E3 chỉ chạy được ở máy thu.

## Ngoài hợp đồng

## Analyst

none — không có eval nào thuộc loại xanh trên cả hai bản; phép phân biệt hành vi mới được chứng bằng E10 (mã cũ tại điểm chung 69343d2d6: đúng 10 ca đỏ của hành vi mới, 4 ca xanh giữ hành vi cũ; mã mới 14/14 xanh) và E9 (chín bản phá đều đỏ đúng ca).

### Baseline khong do

Không đo ở làn gốc — đường VERIFY độc lập, vắng làn baseline; phép đỏ-trước nằm ở E10.

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: cả 12 eval đạt ở lượt đầu — không trả lại phần triển khai.
Round 2: hồ sơ chưa nối hàng lộ trình — thêm hàng nối vào docs/plan/lo-trinh.json (kèm LO-TRINH.html, PRODUCT-MAP.md máy sinh), đổi lời AC-11 và expected của E11, sửa phép đo pham-vi.mjs; git xác nhận không tệp nào dưới collector/ hay pipeline/ đổi từ sha vòng 1 nên chỉ chạy lại E11 (vòng 2, đạt mọi vế expected mới) — E1–E10 và E12 chạy trên cùng cây mã, bằng chứng vòng 1 vẫn giá trị.
Round 3: hàng lộ trình đổi mã thành ZC31 theo lời giám sát, vẽ lại hai bản đồ — tệp lộ trình nằm trong phép phạm vi nên chạy lại E11 (vòng 3, đạt); không tệp nào dưới collector/ hay pipeline/ đổi từ sha vòng 1, bằng chứng E1–E10 và E12 giữ nguyên.

### Re-pin lần 1 — 2026-12-29, do HT99 sửa phép đo cũ đỏ sẵn
run_id: repin-20261229T080828Z-78700
sha: 1376a1503f1b002547b3a4c0b24cc4f685e9bde4 · suites: 9 lệnh exit 0 · evals: 12/12 eval máy đạt kỳ vọng · chạy lại theo phần đổi: E1 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/s01-luat-tuan-ghim-danh-sach/probes/cay-tam.mjs), E2 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/s01-luat-tuan-ghim-danh-sach/probes/cay-tam.mjs), E3 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/s01-luat-tuan-ghim-danh-sach/probes/cay-tam.mjs), E4 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/s01-luat-tuan-ghim-danh-sach/probes/cay-tam.mjs), E5 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/s01-luat-tuan-ghim-danh-sach/probes/cay-tam.mjs), E6 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/s01-luat-tuan-ghim-danh-sach/probes/cay-tam.mjs), E7 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/s01-luat-tuan-ghim-danh-sach/probes/cay-tam.mjs), E8 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/s01-luat-tuan-ghim-danh-sach/probes/cay-tam.mjs), E9 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/s01-luat-tuan-ghim-danh-sach/probes/cay-tam.mjs), E10 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/s01-luat-tuan-ghim-danh-sach/probes/cay-tam.mjs), E11 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/s01-luat-tuan-ghim-danh-sach/probes/cay-tam.mjs), E12 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/s01-luat-tuan-ghim-danh-sach/probes/cay-tam.mjs)
