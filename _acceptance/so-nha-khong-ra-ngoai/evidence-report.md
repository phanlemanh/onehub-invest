---
schema_version: 2
feature_slug: so-nha-khong-ra-ngoai
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 00b6da53e56ba60c691ace3dbf0a9e1676b7e32a
human_signoff: Mạnh 2026-12-24
---

# Evidence Report: so-nha-khong-ra-ngoai

còn 3 mục trong hợp đồng chưa định đoạt — người quyết ở Cổng Bằng chứng

Vòng 3 (vòng cuối). Mọi eval máy đạt, nhưng lượt soát của chính vòng này còn nêu **ba lỗi trong hợp đồng, mức vừa, chưa sửa** tại commit được chấm. Eval đạt không phủ ba lỗi này, người quyết ở Cổng Bằng chứng. Chi tiết ở `review-findings.md`, mục «Trong hợp đồng».

1. Số nhà dính liền tên có tiếng đầu hai chữ cái làm mất luôn tiếng đầu của tên đường («45Lê Lợi» ra «Lợi»). Thuộc AC-1, cũng trái vế giữ đủ từ của AC-7.
2. Phép đo E7 không thấy kiểu mất chữ ấy, nên con số «mất chữ của tên đường: 0» chưa chứng minh được vế đó của AC-7.
3. Số nhà, số hẻm đứng trước «Tháng N», «Tháng Tám» được giữ và ra ngoài («45 Tháng 8», «Hẻm 86 Tháng Tám»). Thuộc AC-1, AC-3; bộ dò của E7 cũng không đếm các ô này.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | script | PASS |
| E8 | AC-8 | test | PASS |
| E9 | AC-9 | ui-check | PASS |
| E10 | AC-10 | test | PASS |
| E11 | AC-10 | script | PASS |

Giờ ở `verified_at` là giờ khởi lượt chấm vòng 3 (`invokedAt` trong `s4-args.json`), không phải giờ xong của từng lệnh.

## Evidence

- eval: E1
  run_id: minted-so-nha-khong-ra-ngoai-E1-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/so-nha-khong-ra-ngoai/rang/chay.sh
  verified_at: 2026-12-23T20:17:47Z
  output: |
    ℹ duration_ms 12478.451292

    __EXIT=0

- eval: E2
  run_id: minted-so-nha-khong-ra-ngoai-E2-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/so-nha-khong-ra-ngoai/rang/chay.sh
  verified_at: 2026-12-23T20:17:47Z
  output: |
    ℹ duration_ms 12478.451292

    __EXIT=0

- eval: E3
  run_id: minted-so-nha-khong-ra-ngoai-E3-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/so-nha-khong-ra-ngoai/rang/chay.sh
  verified_at: 2026-12-23T20:17:47Z
  output: |
    ℹ duration_ms 12478.451292

    __EXIT=0

- eval: E4
  run_id: minted-so-nha-khong-ra-ngoai-E4-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/so-nha-khong-ra-ngoai/rang/chay.sh
  verified_at: 2026-12-23T20:17:47Z
  output: |
    may-phu-xuat-xu: M5 phu

    __EXIT=0

- eval: E5
  run_id: minted-so-nha-khong-ra-ngoai-E5-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/so-nha-khong-ra-ngoai/rang/chay.sh
  verified_at: 2026-12-23T20:17:47Z
  output: |
    may-phu-xuat-xu: M5 phu

    __EXIT=0

- eval: E6
  run_id: minted-so-nha-khong-ra-ngoai-E6-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/so-nha-khong-ra-ngoai/rang/chay.sh
  verified_at: 2026-12-23T20:17:47Z
  output: |
    ℹ duration_ms 81.5645

    __EXIT=0

- eval: E7
  run_id: minted-so-nha-khong-ra-ngoai-E7-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/so-nha-khong-ra-ngoai/probes/doc-ban-chep.mjs (tệp chính: probes/so-that.mts)
  verified_at: 2026-12-23T20:17:47Z
  output: |
    may-phu-xuat-xu: M5 phu

    __EXIT=0

- eval: E8
  run_id: minted-so-nha-khong-ra-ngoai-E8-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/so-nha-khong-ra-ngoai/rang/chay.sh
  verified_at: 2026-12-23T20:17:47Z
  output: |
    ℹ duration_ms 205.552584

    __EXIT=0

- eval: E9
  run_id: minted-so-nha-khong-ra-ngoai-E9-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.design.ui_check
  verified_at: 2026-12-23T20:17:47Z
  screenshot: evidence/E9-step1.png
  observed: |
    Chạy `dev-chi-doc.sh kiem` trước khi chụp, các dòng PHIEN nguyên văn:
    "PHIEN pid 49234 db oneinvest default_transaction_read_only=on transaction_read_only=on"
    "PHIEN pid 49235 db oneinvest default_transaction_read_only=on transaction_read_only=on"
    "PHIEN pid 49236 db oneinvest default_transaction_read_only=on transaction_read_only=on"
    "PHIEN CHI DOC PASS"
    Kiểm chính server ở 3471: bốn dòng "MAY CHU pid 49240 / 49237 / 49239 / 49238 idle đang ghi: false" và "MAY CHU CHI DOC PASS". Không trang nào báo lỗi vì chỉ đọc.

    E9-step1 (tin A, 1280 sáng): trang "Phòng · 15 m²", 2,7 tr/tháng (tin cho thuê), ô Thông số có "Đường" = "Hẻm Cách mạng tháng 8": có chữ Hẻm và tên đường, không có số hẻm (số 8 là phần của tên đường). Phường Hòa Hưng. Sáu thẻ "Tin cùng tiêu chí" có phần vị trí dạng "Hẻm Nguyễn Giản Thanh", "Hẻm Đường Cách Mạng Tháng 8", "Đường Tô Hiến Thành", không số nhà. Chỉ có tên người đăng (tầng C), không email, không tên nguồn.

    E9-step2 (tin B, 1280 sáng): "Căn hộ · 70 m² · 2 PN", ô "Đường" = "Đường Phan Văn Hớn, Phường Tân Thới Nhất, Quận 12, TP. HCM": chỉ tên đường và phần phường, quận, không còn "Số ...". Dự án Topaz Home. Không email, không tên nguồn.

    E9-step3 (tin C, 390 px tối): nền tối, một cột; "Nhà riêng · 70 m² · 3 tầng", ô "Đường" = "Đường 3 Tháng 2", tên có số được giữ nguyên. Thẻ bên dưới có "Đường Ba Tháng Hai", "Đường 3 Tháng 2", "Đường Nguyễn Tri Phương". Nút tròn "N" của Next dev che một phần chữ "Mặt tiền". Không email, không tên nguồn.

    E9-step4 (danh sách bán TP.HCM, lọc Loại hình = Nhà riêng, 1280 sáng): lưới thẻ; dòng vị trí của ba thẻ đầu có tên đường:
    (1) "Hòa Hưng, Hồ Chí Minh · Cách Mạng Tháng Tám"
    (2) "Xuân Thới Sơn, Hồ Chí Minh · Đường Xuân Thới Sơn 12, Xã Xuân Thới Đông,…" (bị cắt trên màn)
    (3) "Hạnh Thông, Hồ Chí Minh · Đường Nguyễn Văn Công"
    Cả ba mở đầu bằng tên phường, phần đường không mở đầu bằng số nhà. Các thẻ còn lại cũng vậy ("Đường số 23" là tên đường). Không email, không tên nguồn.

    Khớp Expected ở cả bốn khung.
  network_observed: n-a (driver)

- eval: E10
  run_id: minted-so-nha-khong-ra-ngoai-E10-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dapi_tvt_all
  verified_at: 2026-12-23T20:17:47Z
  output: |
    may-phu-xuat-xu: M5 phu

    __EXIT=0

- eval: E11
  run_id: minted-so-nha-khong-ra-ngoai-E11-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/so-nha-khong-ra-ngoai/probes/pham-vi.mjs
  verified_at: 2026-12-23T20:17:47Z
  output: |
    PHAM VI PASS

    __EXIT=0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-so-nha-khong-ra-ngoai-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r3
  exit_code: 0
  verified_at: 2026-12-23T20:17:47Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-so-nha-khong-ra-ngoai-SUITE-lint-r3
  exit_code: 0
  verified_at: 2026-12-23T20:17:47Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-so-nha-khong-ra-ngoai-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r3
  exit_code: 0
  verified_at: 2026-12-23T20:17:47Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-so-nha-khong-ra-ngoai-SUITE-test_a-r3
  exit_code: 0
  verified_at: 2026-12-23T20:17:47Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-so-nha-khong-ra-ngoai-SUITE-test_b-r3
  exit_code: 0
  verified_at: 2026-12-23T20:17:47Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-so-nha-khong-ra-ngoai-SUITE-test_that-r3
  exit_code: 0
  verified_at: 2026-12-23T20:17:47Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-so-nha-khong-ra-ngoai-SUITE-test_lint_rules-r3
  exit_code: 0
  verified_at: 2026-12-23T20:17:47Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-so-nha-khong-ra-ngoai-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r3
  exit_code: 0
  verified_at: 2026-12-23T20:17:47Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-so-nha-khong-ra-ngoai-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r3
  exit_code: 0
  verified_at: 2026-12-23T20:17:47Z

## Known limits

- Số trần ở cuối tên đường (như «An Thượng 2») được giữ theo phạm vi đã duyệt; hợp đồng ước nhiều nhất 817 tin API và 336 tin trang tin có thể là số nhà.
- Số nhà trong ô toà, chữ bài và ảnh không thuộc hàng này. Ô đường trên Ops và cloud giữ nguyên chữ gốc.
- Bản API mới chưa triển khai lên `vnre.io`; cần lời riêng của Mạnh, và theo `ap.md` phải ghi nhật ký thay đổi của `streetName` trước.
- Theo `luot-cham-2.md`: còn ca hiếm và vài dạng giữ số có chủ ý (như «Đường 84 Cao Lỗ»); 4 tin mang «19/5B», «29/3» ngoài danh sách ngày của AC-2 ra tên cụt.
- E9 chụp trên Mac mini, đọc DB máy thu bằng phiên chỉ đọc, thay cho bản chép trên M5 như lời duyệt ở Cổng Phạm vi (quyết định d-20261223T165626Z-13 của giám sát đợt).
- Đầu ra được lưu của E7 ở vòng này không có các con số «còn lộ», nên báo cáo không chép số của vòng 3.

## Ngoài hợp đồng

- Đổi ý nghĩa `streetName` nhưng chưa tăng `API_VERSION`, chưa ghi nhật ký thay đổi.
- `paths` của E6 và E7 thiếu chính tệp đo.
- Bộ sinh ô chấm đúng cho đầu ra còn mẩu số nhà.
- Ba phép dò của E7 (trái bất biến, mất phường/quận, bỏ số của tên) không có đối chứng biết đỏ.
- Bộ sinh ô chỉ đòi cận dưới 90.000 trong khi ma trận có 111.468 ô.
- Phép «khoá khác không đổi» của E4 so bản mới với chính bản mới.

## Analyst

Eval không phân biệt (xanh ở cả nhánh lẫn baseline): none. Lưu ý: baseline không đo được eval nào (đều n-a), nên chưa có bằng chứng A/B rằng các eval feature đỏ trên code cũ. Chiều đỏ, nếu có, chỉ đến từ đối chứng nằm trong chính từng phép đo.

Baseline không đo:

- bash _acceptance/so-nha-khong-ra-ngoai/rang/chay.sh thuan: bo qua baseline: tep _acceptance/so-nha-khong-ra-ngoai/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 8faba5ded42a3e12c638acef8ce65d7fc039e524 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/so-nha-khong-ra-ngoai/rang/chay.sh api: bo qua baseline: tep _acceptance/so-nha-khong-ra-ngoai/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 8faba5ded42a3e12c638acef8ce65d7fc039e524 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/so-nha-khong-ra-ngoai/rang/chay.sh app: bo qua baseline: tep _acceptance/so-nha-khong-ra-ngoai/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 8faba5ded42a3e12c638acef8ce65d7fc039e524 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/so-nha-khong-ra-ngoai/rang/chay.sh hai-ban: bo qua baseline: tep _acceptance/so-nha-khong-ra-ngoai/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 8faba5ded42a3e12c638acef8ce65d7fc039e524 — eval moi, chay tren code cu khong phan biet gi
- node --import ./data-api/node_modules/tsx/dist/esm/index.mjs _acceptance/so-nha-khong-ra-ngoai/probes/so-that.mts: bo qua baseline: tep _acceptance/so-nha-khong-ra-ngoai/probes/so-that.mts co o cay dang kiem nhung chua co o merge-base 8faba5ded42a3e12c638acef8ce65d7fc039e524 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/so-nha-khong-ra-ngoai/rang/chay.sh hop-dong: bo qua baseline: tep _acceptance/so-nha-khong-ra-ngoai/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 8faba5ded42a3e12c638acef8ce65d7fc039e524 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_dapi_tvtall --chay sh -c 'cd data-api && npm run typecheck && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/*.test.ts': baseline vuot tran 180 giay/lenh — da dung ca cay tien trinh; BLOCKED ha tang, khong phai ket qua cua code cu
- node _acceptance/so-nha-khong-ra-ngoai/probes/pham-vi.mjs: bo qua baseline: tep _acceptance/so-nha-khong-ra-ngoai/probes/pham-vi.mjs co o cay dang kiem nhung chua co o merge-base 8faba5ded42a3e12c638acef8ce65d7fc039e524 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — không eval nào chạy nhiều lần.

## Iterations

Round 1: dừng giữa chừng trên commit e45b06787 — số nhà, số ngõ sau phường, tổ, ấp còn lộ và bộ dò bỏ qua đúng các đoạn ấy. Trả về sửa (`luot-cham-1.md`).
Round 2: dừng giữa chừng trên commit 5ef0322dd — «số N» giữa đoạn còn lộ, tên đường là ngày bị mất khi sau nó có số trần. Trả về sửa (`luot-cham-2.md`).
Round 3: eval máy đạt trên commit 14c9ddc80; còn ba lỗi trong hợp đồng do lượt soát nêu. Đã hết ba vòng, chuyển người quyết.

### Re-pin lần 1 — 2026-12-24, do lấy main dd32358ba sau khi ký, PB42 đổi data-api
run_id: repin-20261224T081318Z-82448
sha: 00b6da53e56ba60c691ace3dbf0a9e1676b7e32a · suites: 9 lệnh exit 0 · evals: 10/10 eval máy đạt kỳ vọng · ngoài làn máy: E9 · AC không có chốt máy: AC-9 · chạy lại theo phần đổi: E1 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/so-nha-khong-ra-ngoai/probes/pham-vi.mjs), E2 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/so-nha-khong-ra-ngoai/probes/pham-vi.mjs), E3 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/so-nha-khong-ra-ngoai/probes/pham-vi.mjs), E4 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/so-nha-khong-ra-ngoai/probes/pham-vi.mjs), E5 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/so-nha-khong-ra-ngoai/probes/pham-vi.mjs), E6 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/so-nha-khong-ra-ngoai/probes/pham-vi.mjs), E7 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/so-nha-khong-ra-ngoai/probes/pham-vi.mjs), E8 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/so-nha-khong-ra-ngoai/probes/pham-vi.mjs), E10 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/so-nha-khong-ra-ngoai/probes/pham-vi.mjs), E11 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/so-nha-khong-ra-ngoai/probes/pham-vi.mjs)
