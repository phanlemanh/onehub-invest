---
schema_version: 2
feature_slug: bieu-do-vong-phut
verdict: REJECT
failed_evals: ["E9"]
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: e40769c486d16b99fbc90255c6d4276db9c63c75
human_signoff:
---

# Evidence Report: bieu-do-vong-phut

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
| E9 | AC-9 | ui-check | FAIL |
| E10 | AC-10 | script | PASS |
| E11 | AC-11 | test | PASS |

## Evidence

- eval: E1
  run_id: minted-bieu-do-vong-phut-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bieu-do-vong-phut/rang/chay.sh
  verified_at: 2027-01-02T11:28:52Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

- eval: E2
  run_id: minted-bieu-do-vong-phut-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bieu-do-vong-phut/rang/chay.sh
  verified_at: 2027-01-02T11:28:52Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

- eval: E3
  run_id: minted-bieu-do-vong-phut-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bieu-do-vong-phut/rang/chay.sh
  verified_at: 2027-01-02T11:28:52Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

- eval: E4
  run_id: minted-bieu-do-vong-phut-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bieu-do-vong-phut/rang/chay.sh
  verified_at: 2027-01-02T11:28:52Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

- eval: E5
  run_id: minted-bieu-do-vong-phut-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bieu-do-vong-phut/rang/chay.sh
  verified_at: 2027-01-02T11:28:52Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

- eval: E6
  run_id: minted-bieu-do-vong-phut-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bieu-do-vong-phut/rang/chay.sh
  verified_at: 2027-01-02T11:28:52Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

- eval: E7
  run_id: minted-bieu-do-vong-phut-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bieu-do-vong-phut/rang/chay.sh
  verified_at: 2027-01-02T11:28:52Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

- eval: E8
  run_id: minted-bieu-do-vong-phut-E8-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bieu-do-vong-phut/rang/chay.sh
  verified_at: 2027-01-02T11:28:52Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

- eval: E9
  run_id: 20270102112852
  exit_code: 1
  baseline: n-a
  verifier: config:executors.design.ui_check
  verified_at: 2027-01-02T11:28:52Z
  screenshot: evidence/E9-step1-1280-sang.png
  observed: |
    Đã mở từng frame bằng Read.
    - step1-1280-sang: hai ô «Một nửa» (9 phút / 17 phút) và «90%» (26 / 52 phút) đọc được; đích 10′ và 30′ là nét đứt đậm; 2 dải xám «đứt», «thiếu bài»; 3 vạch công tắc chấm chấm có nhãn; dấu ✕ đỏ; tam giác «chưa tới» ở ô 90%; dải tin muộn 30 ô, ô từ 10% tô nền và đậm; không cuộn ngang.
    - step1-1280-toi: cùng nội dung trên nền tối, đọc được.
    - step1-375-sang và 375-toi: hai ô xếp dọc, không cuộn ngang, nhãn công tắc nằm 3 hàng không đè chữ nhau. Một lỗi nhỏ: vạch công tắc chấm chấm chạy xuyên qua chữ «bài» của nhãn dải «thiếu bài».
    - step1-chua-anh-1280 và chua-anh-375: tên khối thêm «tới lúc hiện chữ», đủ ảnh ghi «— chưa đo», chỉ có đường chữ hiện, ô thứ tư «—».
    - Bản đổi xám của ô 90% (crop trong thư mục -chay): ✕, nét đứt, dải xám, vạch công tắc, tam giác vẫn nhận ra; hai đường khác nhau ở độ đậm và bề dày.
    - step2, 3, 4 (14, 30, 60 ngày): hình đổi tại chỗ (dải muộn 14, 30, 60 ô; không tải lại trang).
    - step5: có vòng tiêu điểm quanh hình «Một nửa»; nhãn ngày là 03/11, tức ngày CŨ NHẤT của khổ 60.
    - step6, 7, 8 (trái lần 1, 2, 3): cả ba giống hệt step5, nhãn vẫn «Ngày đăng 03/11». Mâu thuẫn Expected «phím mũi tên đổi nhãn ngày» theo đúng bước đã ghi.
    - step9: sau khi bấm phải 4 lần rồi trái 3 lần, nhãn là 04/12 (phím trái chỉ chạy khi đã đi sang phải).
    - step10: bấm chuột gần ngày mới nhất rồi bấm trái 3 lần, nhãn vẫn đứng ở 01/01.
  network_observed: clean
  output: |
    chay.sh E9 chạy đủ: 6/6 ảnh ĐẠT (375: khung = vùng cuộn = nội dung = 375; 1280: 1040 = 1040), dòng cuối «E9 đạt», __EXIT=0 sau khi tạo tệp dừng. Exit của kịch bản KHÔNG phủ phần người chấm. Bản chạy của rig ở http://localhost:3471 trên cụm DB dùng một lần (không dùng server :3456). Bấm bằng ego-browser, đăng nhập bằng tài khoản của riêng cụm.

    Assertion:
    1. PASS: 6 ảnh có hai khổ, sáng/tối và 2 ảnh chưa đo đường đủ ảnh.
    2. PASS: không cuộn ngang; ở 1280 tương tác, scrollWidth 1280 = innerWidth, vùng cuộn 982/982.
    3. PASS (có ghi chú): chữ không đè chữ; ✕, nét đứt, dải xám, ô tô đậm, vạch công tắc phân biệt được khi bỏ màu. Ghi chú: ở 375, vạch công tắc gạch qua chữ «thiếu bài» (nhãn dải trong vong-phut-hinh.tsx không có viền nền VIEN_NEN và được vẽ trước vạch).
    4. PASS: bấm 14, 30, 60 đổi hình tại chỗ; số ô dải muộn 14/30/60; số điểm p50 18/34/64; biến window giữ nguyên, URL không đổi.
    5. PASS: Tab vào hình có vòng tiêu điểm (box-shadow 3px, :focus-visible).
    6. FAIL: đưa tiêu điểm vào hình rồi bấm trái 3 lần, nhãn ngày KHÔNG đổi. Khổ 60: 03/11 → 03/11 ×3. Khổ 30 (Tab từ nút 60 ngày): 03/12 → 03/12 ×3. Bấm chuột gần ngày mới nhất rồi trái 3 lần: 01/01 → 01/01 ×3. Nguyên nhân quan sát được: tiêu điểm bàn phím bắt đầu ở ngày cũ nhất nên phím trái không đi đâu được. Phím phải đổi nhãn (03/12 → 07/12), sau đó phím trái cũng đổi (07/12 → 04/12), nên phím mũi tên không hỏng hẳn. Nếu người ra đề chỉ đòi «phím mũi tên bất kỳ đổi nhãn» thì đây là chỗ cần sửa câu bước 3 hoặc cho tiêu điểm bắt đầu ở ngày mới nhất.

    Network: 55 request, không cái nào lỗi hay >= 400; trong phạm vi app có Document 200; console và exception rỗng. Dump: E9-network.txt.

    Dọn: đã tạo tệp dừng, rig thoát, cổng 3471 không còn listener, cụm DB tạm đã gỡ, e9-tai-khoan.json đã xoá, task space ego đã đóng, cây git sạch.

    Frame (trong /Users/manhphan/dev/onehub-invest/.claude/worktrees/bt34-bieu-do-so-thu/_acceptance/bieu-do-vong-phut/evidence/): E9-step1-1280-sang.png, E9-step1-1280-toi.png, E9-step1-375-sang.png, E9-step1-375-toi.png, E9-step1-chua-anh-1280.png, E9-step1-chua-anh-375.png, E9-step2-14-ngay.png, E9-step3-30-ngay.png, E9-step4-60-ngay.png, E9-step5-tieu-diem.png, E9-step6-trai-1.png, E9-step7-trai-2.png, E9-step8-trai-3.png, E9-step9-phim-sau-khi-sang-phai.png, E9-step10-bam-roi-trai.png

- eval: E10
  run_id: minted-bieu-do-vong-phut-E10-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bieu-do-vong-phut/rang/chay.sh
  verified_at: 2027-01-02T11:28:52Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

- eval: E11
  run_id: minted-bieu-do-vong-phut-E11-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bieu-do-vong-phut/rang/chay.sh
  verified_at: 2027-01-02T11:28:52Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-bieu-do-vong-phut-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2027-01-02T11:28:52Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-bieu-do-vong-phut-SUITE-lint-r1
  exit_code: 0
  verified_at: 2027-01-02T11:28:52Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-bieu-do-vong-phut-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2027-01-02T11:28:52Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-bieu-do-vong-phut-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2027-01-02T11:28:52Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-bieu-do-vong-phut-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2027-01-02T11:28:52Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-bieu-do-vong-phut-SUITE-test_that-r1
  exit_code: 0
  verified_at: 2027-01-02T11:28:52Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-bieu-do-vong-phut-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2027-01-02T11:28:52Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-bieu-do-vong-phut-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2027-01-02T11:28:52Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-bieu-do-vong-phut-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2027-01-02T11:28:52Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — không eval nào được ghi là xanh trên cả nhánh lẫn baseline. Baseline không đo được eval nào, nên lượt này chưa chứng minh được eval nào phân biệt mã mới với mã cũ.

Baseline khong do

- bash _acceptance/bieu-do-vong-phut/rang/chay.sh E1: bo qua baseline: tep _acceptance/bieu-do-vong-phut/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 6a11d10e054694298d6930dd0222024a47955141 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bieu-do-vong-phut/rang/chay.sh E2: bo qua baseline: tep _acceptance/bieu-do-vong-phut/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 6a11d10e054694298d6930dd0222024a47955141 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bieu-do-vong-phut/rang/chay.sh E3: bo qua baseline: tep _acceptance/bieu-do-vong-phut/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 6a11d10e054694298d6930dd0222024a47955141 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bieu-do-vong-phut/rang/chay.sh E4: bo qua baseline: tep _acceptance/bieu-do-vong-phut/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 6a11d10e054694298d6930dd0222024a47955141 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bieu-do-vong-phut/rang/chay.sh E5: bo qua baseline: tep _acceptance/bieu-do-vong-phut/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 6a11d10e054694298d6930dd0222024a47955141 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bieu-do-vong-phut/rang/chay.sh E6: bo qua baseline: tep _acceptance/bieu-do-vong-phut/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 6a11d10e054694298d6930dd0222024a47955141 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bieu-do-vong-phut/rang/chay.sh E7: bo qua baseline: tep _acceptance/bieu-do-vong-phut/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 6a11d10e054694298d6930dd0222024a47955141 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bieu-do-vong-phut/rang/chay.sh E8: bo qua baseline: tep _acceptance/bieu-do-vong-phut/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 6a11d10e054694298d6930dd0222024a47955141 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bieu-do-vong-phut/rang/chay.sh E10: bo qua baseline: tep _acceptance/bieu-do-vong-phut/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 6a11d10e054694298d6930dd0222024a47955141 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bieu-do-vong-phut/rang/chay.sh E11: bo qua baseline: tep _acceptance/bieu-do-vong-phut/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 6a11d10e054694298d6930dd0222024a47955141 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: E9 failed — phím mũi tên trái không đổi nhãn ngày vì tiêu điểm bàn phím bắt đầu ở ngày cũ nhất (phím phải vẫn đổi). Returned to implementation.

Ghi chú giờ: kết quả máy không trả giờ riêng cho từng lệnh; các dòng verified_at lấy theo mốc trong mã lượt chấm E9 (20270102112852), không kèm múi giờ.
