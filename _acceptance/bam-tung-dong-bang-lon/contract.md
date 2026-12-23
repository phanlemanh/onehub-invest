---
schema_version: 1
feature: "Test so trọn bảng lớn trên bản chép DB máy thu băm từng dòng rồi mới gộp, nên không đỏ khi chữ của bảng vượt 1 GB"
slug: bam-tung-dong-bang-lon
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-22
---

# Acceptance Contract: bam-tung-dong-bang-lon

## Context

Hàng HT80, đợt `msd-nam-vong`. Ngày 22/12 lượt chấm HT79 đỏ một ca agent không do HT79: ca ấy ghép chữ của cả bảng `field_assertions`
thành một chuỗi rồi mới băm, và bảng đã dài 1,027 GiB, quá mức 1 GiB của một chuỗi Postgres. Mọi hàng chạy bộ agent trên bản chép mới đều
đỏ theo. Căn cứ: tin giao của GS 22/12; số đo ở `bang-co.md`.

## Criteria

- AC-1: Given bản chép mới của DB máy thu, When chạy ca AC-5 của `cham-bong-bo-sung-tin.test.ts` và câu băm của cả ba tệp sửa trên `field_assertions`, Then ca xanh và ba câu đều trả băm, không lỗi «out of memory».
- AC-2: Given một bảng mẫu, When đổi một ô, thêm một dòng, bớt một dòng trùng, hay hoán giá trị giữa hai dòng, Then băm mới khác băm cũ; chỉ đổi thứ tự dòng thì băm giữ nguyên.
- AC-3: Given diff của nhánh so với `main`, When liệt kê tệp đổi trong cả kho, Then ngoài hồ sơ và lộ trình chỉ có ba tệp test, mỗi tệp đúng một câu băm; ca, ngưỡng, mã chạy thật và cấu hình giữ nguyên.
- AC-4: Given mọi tệp mã còn băm trọn chữ của một bảng, liệt bằng quét mã, When đo trên bản chép, Then không bảng nào quá 80% mức 1 GiB; tệp không phải đo thì có lý do ghi sẵn.

## Coverage

Trục là mọi tệp mã ghép trọn chữ của cả dòng rồi mới băm (`t::text`, `to_jsonb`, `row_to_json`, `(t.*)`): 34 tệp, E4 tự quét lại mỗi
lần chấm. Tệp mới xuất hiện mà chưa xét thì E4 đỏ. Bảng cỡ và nơi chạy của từng tệp: `bang-co.md`.

## Out of scope

- `gom-mu-s03-db.itest.ts` và `kho-thuoc-tinh-du-an.test.mjs`: cũng băm bảng lớn, nhưng chạy trên DB trống dựng từ migration.
- Hai thước chạy thật `check-cloud-sync.mjs` và `kiem-tin-rao-gan-khu-vuc.mjs`: chỉ báo cỡ; bảng lớn nhất chúng băm ở 61% và 46%.
- Bốn script `dau-van-tay.sh` trong bốn hồ sơ đã ký cũng băm trọn `field_assertions`, và nuốt lỗi truy vấn nên có thể báo «trùng» nhầm. Sửa
  chúng là sửa hồ sơ đã ký: hàng riêng HT81, chi tiết ở `bang-co.md`.
- Tăng tốc bộ agent, và cảnh báo sớm khi bảng khác gần trần.

## Known limits

- So băm từng dòng dựa vào md5 của mỗi dòng, như bản cũ dựa vào md5 của cả bảng. Hai dòng khác nhau trùng md5 thì không phân biệt được.

## Notes

- Known limits — chọn ở Cổng Bằng chứng 2026-12-23:
  - Ngoài-1: phép đo phạm vi E3 so với `main` ở thời điểm chạy, nên chạy lại sau lượt chấm hay sau khi gộp thì đỏ oan; đừng ghim lại E3. HT81 sửa.
  - Ngoài-2: phép quét E4 chỉ nhận bí danh bảng dài một, hai chữ; bài kiểm viết cách khác có thể lọt. HT81 sửa.
  - AC-4: phép quét E4 không thấy câu băm viết qua truy vấn con hay xuống dòng, và kho đang có một tệp như vậy (`noi-du-an-s06-quyet.itest.mjs`, chạy trên DB trống nên chưa vỡ). HT81 sửa.
  - AC-4: bảng đem đo là danh sách gõ tay, còn thiếu bảng của `check-cloud-sync.mjs` và `dien-tich-suy-ra-db.sh`. Đo bù 22/12: bảng thật lớn nhất bị sót ở 11% trần; bảy view chưa đo. HT81 sửa.

