---
schema_version: 2
feature_slug: bieu-do-chuan-dau-ra-theo-ngay
verdict: REJECT
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 887103517eab7abe86d6f40ae9e27ca676cf0d8f
human_signoff:
---

# Evidence Report: bieu-do-chuan-dau-ra-theo-ngay

Cả mười eval đạt. Kết luận vẫn là REJECT vì hai lệnh suite hồi quy (bộ test `agent` và bộ test `app`) đỏ, xem mục «Lệnh suite (hồi quy)».

Giờ `verified_at` trong báo cáo lấy theo mốc ghi trong run_id của lượt ui-check (20261229121527); kết quả máy không ghi giờ riêng cho từng eval.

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
| E9 | AC-9 | ui-check | PASS |
| E10 | AC-10 | script | PASS |

## Vì sao vòng 1 không đạt

Phiên giữ hồ sơ thêm mục này sau lượt chấm, từ đầu ra hai lệnh đỏ.

- Bộ `app`: ca `ON12-AC-1` đỏ vì bốn tệp `so-thu-*.tsx` chưa có trong danh sách tệp quét nhãn Ops (`app/tests/ops-nhan/visible-strings.ts`). Lỗi của vòng này. Đầu ra chỉ giữ 40 dòng cuối nên chưa biết còn ca nào khác đỏ.
- Bộ `agent`: 588 trên 590 đạt, một ca bỏ qua, một ca đỏ (`goi-model.test.ts`, tra tên miền không có thật chạm trần 5 giây trên M5). Vòng này không đổi tệp nào trong `agent/`; nguyên nhân mạng của máy là suy luận, xét lại ở vòng 2.
- Một phát hiện trong hợp đồng (AC-7): S02 tạm dừng mà hình không mất.

## Evidence

- eval: E1
  run_id: minted-bieu-do-chuan-dau-ra-theo-ngay-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bieu-do-chuan-dau-ra-theo-ngay/rang/chay.sh
  verified_at: 2026-12-29T12:15:27Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

- eval: E2
  run_id: minted-bieu-do-chuan-dau-ra-theo-ngay-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bieu-do-chuan-dau-ra-theo-ngay/rang/chay.sh
  verified_at: 2026-12-29T12:15:27Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

- eval: E3
  run_id: minted-bieu-do-chuan-dau-ra-theo-ngay-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bieu-do-chuan-dau-ra-theo-ngay/rang/chay.sh
  verified_at: 2026-12-29T12:15:27Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

- eval: E4
  run_id: minted-bieu-do-chuan-dau-ra-theo-ngay-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bieu-do-chuan-dau-ra-theo-ngay/rang/chay.sh
  verified_at: 2026-12-29T12:15:27Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

- eval: E5
  run_id: minted-bieu-do-chuan-dau-ra-theo-ngay-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bieu-do-chuan-dau-ra-theo-ngay/rang/chay.sh
  verified_at: 2026-12-29T12:15:27Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

- eval: E6
  run_id: minted-bieu-do-chuan-dau-ra-theo-ngay-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bieu-do-chuan-dau-ra-theo-ngay/rang/chay.sh
  verified_at: 2026-12-29T12:15:27Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

- eval: E7
  run_id: minted-bieu-do-chuan-dau-ra-theo-ngay-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bieu-do-chuan-dau-ra-theo-ngay/rang/chay.sh
  verified_at: 2026-12-29T12:15:27Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

- eval: E8
  run_id: minted-bieu-do-chuan-dau-ra-theo-ngay-E8-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bieu-do-chuan-dau-ra-theo-ngay/rang/chay.sh
  verified_at: 2026-12-29T12:15:27Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

- eval: E9
  run_id: 20261229121527
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bieu-do-chuan-dau-ra-theo-ngay/rang/chay.sh
  verified_at: 2026-12-29T12:15:27Z
  screenshot: .acceptance-runs/bieu-do-chuan-dau-ra-theo-ngay/s4-ui/20261229121527/E9-step1-1280-sang.png
  observed: |
    E9-step1-1280-sang: khoi "Số thu theo ngày" 6 nguon dang thu, nut 60 ngay dang chon; S01, S03, S06, S08, S09, S10 (S10 bi cat o day anh) moi nguon hai hinh: cot xanh + 4 hang cham (Đúng khuôn, Tươi, Đủ, Nhịp trần) va duong tim co net dut kem chu "mức từ ..."; S01/S06 co "trần ..."; S03 co 3 dau X o Tươi/Đủ, cot thap va duong rot duoi muc 200; S06 co "?" va mot X o Đúng khuôn.
    E9-step1-1280-toi: cung noi dung tren nen toi, chu va duong muc doc duoc, mau cot/duong sang hon.
    E9-step1-375-sang: the so xep doc, nut 14/30/60 xuong dong, hai hinh moi nguon xep doc (thay S01, S03, S06), khong tran ngang, nhan ngay 14/11 29/11 14/12 29/12 khong de nhau.
    E9-step1-375-toi: nhu tren o giao dien toi.
    E9-step2-khoang-14: nut 14 ngay dam, hinh S01/S03 con 14 ngay (17/12..29/12), S03 3 ngay X ro, duong muc co chu.
    E9-step2-khoang-30: nut 30 ngay, truc 05/12..29/12, S03 ho hai ngay khong do (ca dau va duong).
    E9-step2-khoang-60: nut 60 ngay, tro lai truc 14/11..29/12, S01 cot day truoc 25/11 roi hang tuan.
    E9-step3-re-ngay-lech: nhan "S03 · 24/12" voi so thu 120 bai 90 luot, so do 140 muc tu 200, bon chuan kem so (Tươi lech, Đủ lech).
    E9-step4-phim: dung phim tren hinh duong S03, nhan "S03 · 02/11", so thu 1.007 bai, "không có số", "Bốn chuẩn: chưa đo ngày này".
    E9-step4-re-375: nhan "S03 · 23/12" day du bon chuan, nam tron trong khung 375.
    E9-step4-chat-luong: trang Chat luong 1280, khoi Số thu theo ngày chi co S02 voi hai hinh, ben duoi la cac khoi cu o trang thai trong.
    E9-step5-quality: khoi S02 · Hiệu chuẩn: cot so muc voi "trần 600", 4 hang cham xanh, duong "Thị trường cập nhật trong 8 ngày" voi "mức từ 36".
    E9-zoom-nhan-truc: chu "0" va "Đúng khuôn" tach nhau, khong de net.
    Khong thay mau thuan voi Expected; bo cuc khop huong A cua ban mau.
  network_observed: clean
  output: |
    FRAMES: E9-step1-1280-sang.png, E9-step1-1280-toi.png, E9-step1-375-sang.png, E9-step1-375-toi.png, E9-step2-khoang-14.png, E9-step2-khoang-30.png, E9-step2-khoang-60.png, E9-step3-re-ngay-lech.png, E9-step4-phim.png, E9-step4-re-375.png, E9-step4-chat-luong.png, E9-step5-quality.png, E9-zoom-nhan-truc.png; E9-network.txt, chay.log, may-chu.log.

- eval: E10
  run_id: minted-bieu-do-chuan-dau-ra-theo-ngay-E10-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bieu-do-chuan-dau-ra-theo-ngay/rang/chay.sh
  verified_at: 2026-12-29T12:15:27Z
  output: |
    E10 đạt

    __EXIT=0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-bieu-do-chuan-dau-ra-theo-ngay-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 1
  verified_at: 2026-12-29T12:15:27Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-bieu-do-chuan-dau-ra-theo-ngay-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-29T12:15:27Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-bieu-do-chuan-dau-ra-theo-ngay-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 1
  verified_at: 2026-12-29T12:15:27Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-bieu-do-chuan-dau-ra-theo-ngay-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-29T12:15:27Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-bieu-do-chuan-dau-ra-theo-ngay-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-29T12:15:27Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: r1-l15-1-20261229121527
  exit_code: 0
  verified_at: 2026-12-29T12:15:27Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-bieu-do-chuan-dau-ra-theo-ngay-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-29T12:15:27Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-bieu-do-chuan-dau-ra-theo-ngay-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-29T12:15:27Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-bieu-do-chuan-dau-ra-theo-ngay-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2026-12-29T12:15:27Z

Hai lệnh đỏ không gắn eval nào:

1. Bộ test `app`. Đoạn cuối đầu ra có một phép so danh sách tệp không khớp: phía thực tế gồm `so-thu-dau.tsx`, `so-thu-hinh.tsx`, `so-thu-nguon.tsx`, `so-thu-theo-ngay.tsx` (đều mới của hàng này) cùng tệp được mong đợi là `review-content.tsx`. Đọc mã cho thấy đây là ca «ON12-AC-1 danh sách tệp quét» trong `app/tests/ops-nhan-theo-context.test.tsx`, và danh sách `SCAN_FILES` ở `app/tests/ops-nhan/visible-strings.ts` chưa kê bốn tệp mới. Vậy lỗi này do thay đổi của hàng này gây ra. Đầu ra bị cắt nên chưa biết còn ca nào khác đỏ.
2. Bộ test `agent`: 588 đạt, 1 đỏ, 1 bỏ qua trên 590. Ca đỏ là «chưa nối được: nhận cổng đóng và tên miền không có…» ở `agent/tests/goi-model.test.ts` dòng 78, dòng kiểm một tên miền không tồn tại. Có thể do phân giải tên miền của máy chấm, chưa kiểm chứng.

  Trích đầu ra bộ `app`:

      actual: [ 'src/components/ops/collections/so-thu-dau.tsx', 'src/components/ops/collections/so-thu-hinh.tsx', 'src/components/ops/collections/so-thu-nguon.tsx', 'src/components/ops/collections/so-thu-theo-ngay.tsx', 'src/components/ops/r…
      expected: [ 'src/components/ops/review-content.tsx' ]
      may-phu-xuat-xu: M5-2 phu-2

  Trích đầu ra bộ `agent`:

      ✖ chưa nối được: nhận cổng đóng và tên miền không có; đứt sau khi gửi hay quá giờ thì không
        AssertionError [ERR_ASSERTION]: false !== true
      may-phu-xuat-xu: M5-2 phu-2

## Known limits

## Ngoài hợp đồng

## Analyst

none — không eval nào xanh trên cả HEAD lẫn baseline. Baseline không đo được cho eval nào, nên vòng này chưa chứng minh được eval nào phân biệt code mới với code cũ.

### Baseline khong do

- bash _acceptance/bieu-do-chuan-dau-ra-theo-ngay/rang/chay.sh E1: bo qua baseline: tep _acceptance/bieu-do-chuan-dau-ra-theo-ngay/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 9f5b40e429f99a1cb8fd898f82bb9fa45f6d933b — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bieu-do-chuan-dau-ra-theo-ngay/rang/chay.sh E2: bo qua baseline: tep _acceptance/bieu-do-chuan-dau-ra-theo-ngay/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 9f5b40e429f99a1cb8fd898f82bb9fa45f6d933b — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bieu-do-chuan-dau-ra-theo-ngay/rang/chay.sh E3: bo qua baseline: tep _acceptance/bieu-do-chuan-dau-ra-theo-ngay/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 9f5b40e429f99a1cb8fd898f82bb9fa45f6d933b — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bieu-do-chuan-dau-ra-theo-ngay/rang/chay.sh E4: bo qua baseline: tep _acceptance/bieu-do-chuan-dau-ra-theo-ngay/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 9f5b40e429f99a1cb8fd898f82bb9fa45f6d933b — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bieu-do-chuan-dau-ra-theo-ngay/rang/chay.sh E5: bo qua baseline: tep _acceptance/bieu-do-chuan-dau-ra-theo-ngay/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 9f5b40e429f99a1cb8fd898f82bb9fa45f6d933b — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bieu-do-chuan-dau-ra-theo-ngay/rang/chay.sh E6: bo qua baseline: tep _acceptance/bieu-do-chuan-dau-ra-theo-ngay/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 9f5b40e429f99a1cb8fd898f82bb9fa45f6d933b — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bieu-do-chuan-dau-ra-theo-ngay/rang/chay.sh E7: bo qua baseline: tep _acceptance/bieu-do-chuan-dau-ra-theo-ngay/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 9f5b40e429f99a1cb8fd898f82bb9fa45f6d933b — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bieu-do-chuan-dau-ra-theo-ngay/rang/chay.sh E8: bo qua baseline: tep _acceptance/bieu-do-chuan-dau-ra-theo-ngay/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 9f5b40e429f99a1cb8fd898f82bb9fa45f6d933b — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bieu-do-chuan-dau-ra-theo-ngay/rang/chay.sh E10: bo qua baseline: tep _acceptance/bieu-do-chuan-dau-ra-theo-ngay/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 9f5b40e429f99a1cb8fd898f82bb9fa45f6d933b — eval moi, chay tren code cu khong phan biet gi

## Variance

none — mọi eval chạy một lượt, không có kết quả lẫn lộn.

## Iterations

Round 1: lượt đầu bị giám sát dừng trước khi có phán quyết (phép đo E10 đặt lại mật khẩu tài khoản ops thử trên DB máy thu; phép đo đã sửa, kết quả E10 của lượt đó không dùng làm bằng chứng). Chạy lại: E1–E10 đạt; hai lệnh suite hồi quy (`agent`, `app`) đỏ. Trả về khâu viết mã.
