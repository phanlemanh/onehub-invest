---
schema_version: 1
feature: "Bộ test pipeline trên CI được chạy tối đa 45 phút thay vì 30, để PR không đỏ chỉ vì gặp máy GitHub chậm"
slug: tran-gio-bo-test-pipeline-ci
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli]
status: signed-off
veto_state: mo
veto_opened_at: 2027-01-01T22:43:41Z
approved_by:
approved_at:
---

# Acceptance Contract: tran-gio-bo-test-pipeline-ci

## Context

Hàng HT119 (giám sát giao 30/12). Job `pipeline` của `.github/workflows/ci-test.yml` bị GitHub cắt ở 30 phút. Từ 19:57 ngày 28/12 tới 07:50 ngày 30/12 có 37 lượt: 34 xanh,
3 bị cắt, cả ba mang dòng «exceeded the maximum execution time of 30m0s». Lượt cắt sáng 30/12 (PR 913) còn 136 trong 2.435 ca, thêm khoảng 2 phút là xong, chưa ca nào đỏ.
Ngày 01/01 và rạng sáng 02/01 job này bị cắt thêm hai lần ở 30 phút: lượt 53080188475 trên `main` và lượt 53180435652 của một PR.

Cùng bộ test ấy, máy nhanh chạy 18,8 phút, máy chậm 26,6 phút. Cả job xanh mất 19,8 tới 29,9 phút, giữa 23,7; 12 trong 34 lượt trên 27 phút.

Source input: lời giao của phiên giám sát 30/12 và `docs/plan/lo-trinh.json` hàng HT119. Hàng nền, miễn số trên màn.

## Criteria

- **AC-1** Given tệp `.github/workflows/ci-test.yml`, Then job `pipeline` có `timeout-minutes: 45`, cùng dòng có chú thích số đo và ngày; so với bản trước khi đổi, tệp chỉ khác
  đúng dòng ấy: trần của năm job kia, mọi bước, mọi lệnh test giữ nguyên, và danh sách ca bỏ qua không đổi.
- **AC-2** Given PR mang đúng bản tệp ấy, When GitHub chạy xong `ci-test`, Then cả sáu job xanh.

## Coverage

Bỏ quét không gian tiêu chí: hàng đổi đúng một số trong một tệp, xem dòng «bỏ coverage-scan» trong sổ quyết định.

## Out of scope

- Làm bộ test chạy nhanh hơn: HT120 rút ngắn năm tệp test giá. Năm tệp ấy chiếm 66 tới 73% giờ test của job.
- Đổi trần của năm job kia: job dài nhất trong số đó mất 12,7 phút.
- Thêm luật ghim số 45 vào `scripts/check-ci-test.mjs`: tệp ấy chỉ ghim trần của job data-api.

## Notes

- 45 là số bị cắt (30) nhân 1,5, theo luật đặt trần của hồ sơ `tran-ca-test-theo-so-do`. Luật ấy viết cho trần của ca test; ở đây dùng cho trần của job.
- Ca treo thật trong job này sẽ bị báo muộn thêm 15 phút.
- CI xanh dưới 30 phút chưa chứng được trần mới có hiệu lực; lượt đầu tiên dài hơn 30 phút mới chứng.
- PR chạm `.github/workflows/` nên Mạnh tự bấm gộp. Có hiệu lực từ lượt CI kế của mỗi nhánh đã có `main` mới; không có bước áp trên máy thu.
- Mười hồ sơ đã ký hay máy thông trên `main` có `paths` chạm tệp này sẽ thành cũ tới đợt ghim lại ở mốc; chúng không chặn PR nào.
- Mốc so khi HT83 và HT120 vào `main`, phút ở lượt chậm 01:05 30/12 và lượt nhanh 07:18 30/12: `khoang-gia-suy-ra` 6,1 và 3,9; `gia-tot-du-an` 4,1 và 2,6; `gia-tot-toa` 3,3 và 2,1;
  `hang-gia` 3,2 và 2,1; `do-lech-s03-s06` 2,6 và 1,7. HT83 gần như không rút ngắn job này: ca nặng của `test-posts` không chạy trên CI, tệp KDM nằm ở job `scripts`.
- Ngoài-1 (máy định tuyến 2027-01-01, đề xuất S4 known-limits): Nếu sau lần đo còn ai sửa thêm cấu hình chạy kiểm tự động trong cùng yêu cầu gộp, hai phép kiểm vẫn báo đạt dựa trên bản cũ. Người duyệt có thể tưởng bản sắp gộp đã được chứng minh trong khi chưa. — `_acceptance/tran-gio-bo-test-pipeline-ci/probes/ci-that.mjs`
- Ngoài-2 (máy định tuyến 2027-01-01, đề xuất S4 known-limits): Một ca tự thử của phép kiểm ghi là đã thử đổi giới hạn giờ của phần trợ lý, nhưng thực ra đổi của phần ứng dụng. Bằng chứng vì thế nói đã thử một tình huống mà thật ra chưa thử. — `_acceptance/tran-gio-bo-test-pipeline-ci/probes/mot-so.mjs`
- Known limits — chọn ở Cổng Bằng chứng 2027-01-02:
  - Ngoài-1: Nếu có commit sau sửa tiếp tệp cấu hình CI, hai phép kiểm vẫn báo đạt theo bản đã đo.
  - Ngoài-2: Một ca tự thử ghi là đổi trần của job agent nhưng thực ra đổi job app, nên tình huống job agent chưa được thử.
- Giới hạn lộ ra sau chữ ký (2027-01-02, giám sát quyết ghi lại, Mạnh được báo trước khi bấm gộp): phép đo E3 báo đỏ khi chạy lại vì danh sách tệp được phép đổi thiếu `_acceptance/so-gioi-han.tsv`, tệp kit tự ghi sau khi chấm đạt. Phải sửa ở việc riêng trước lượt ghim lại đầu tiên.
