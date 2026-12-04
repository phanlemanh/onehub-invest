# Bảng ký gom 30/11 — 23 hồ sơ máy-thông xanh-sạch

Câu 7 của bản lập lại lộ trình (Mạnh 30/11 08:21Z «Theo khuyến nghị»): ký gom các hàng đã máy-thông, xem trên một bảng.
Bảng dựng 30/11 trên `origin/main` 14a852d3f. Số đo lấy từ `bash scripts/pre-merge-check.sh --base origin/main --recheck-all`:
cả 23 hồ sơ ra dòng «xanh-sạch — máy đi tiếp, KHÔNG mời ký», nghĩa là:

- verdict PASS;
- 0 UNCERTAIN;
- không bypass;
- Known limits rỗng;
- mục ngoài hợp đồng đã được người định tuyến qua sổ.

## Ba điều phải biết trước khi ký

1. **Lộ trình không đổi số khi ký.** Kit đã xếp 23 hàng này vào ô «Đã giao», trạng thái `da-giao-may-thong-xanh-sach`. Chữ ký
   chỉ đóng cửa veto (`veto_state: mo` → đóng). Bản đề xuất ghi «đóng 12% số hàng mở» là sai: bản đó tính máy-thông như chưa
   xong.
2. **PL39 và PL41 không có trong bảng.** Hai hồ sơ này đã có chữ ký của Mạnh: `street-raw-khong-mang-ten-nguon` ngày 26/11,
   `street-raw-tran-dem-tren-phat-bieu-song` ngày 27/11. Cả hai đã nằm ở ô «Đã giao».
   - Verdict BLOCKED được giữ nguyên theo luật kit: ký trên cạnh gãy thì «không nâng thành PASS».
   - Lượt ghim lại 26/11 và 27/11 đã ghi ở mục Iterations của từng báo cáo.
   - Vì vậy không có bằng chứng nào phải viết lại.
3. **Kit 2.37.0 không có lệnh ký nhiều hồ sơ một lần.**
   - `/acceptance-gate:signoff` khi không có slug sẽ liệt các hồ sơ chờ ký thành bảng rồi hỏi từng hồ sơ.
   - Có slug thì nhận một câu gộp do người gõ (ngữ pháp `GATE-ONESHOT-GRAMMAR`).
   - Máy không được tự ghi `human_signoff`.
   - Ký gom vì vậy là 23 lượt gõ, mỗi lượt `/acceptance-gate:signoff <slug>` rồi «Ký». Hoặc để nguyên: cửa veto mở không chặn
     gì trên lộ trình.

## Bảng

| # | Mã | Slug | PR | Verdict | sha hồ sơ (commit cuối chạm thư mục) | verified_commit | Giới hạn đã biết |
|---|---|---|---|---|---|---|---|
| 1 | HD2 | `judge-luat-loai-tru-dac-trung` | #235 | PASS · máy-thông xanh-sạch | `b8d959d74baca761b5ef4a6354b3aea0d4803e9b` | `efd3537ba` | Known limits rỗng; ngoài hợp đồng 1 mục, đã định tuyến |
| 2 | DA36 | `danh-ba-toa-theo-phan-khu-hieu-luc` | #484 | PASS · máy-thông xanh-sạch | `a194e08e7d8362d74475261adc93b1e41a1e487d` | `08e9d61a0` | Known limits rỗng; ngoài hợp đồng 7 mục, đã định tuyến |
| 3 | DA48 | `thuoc-tinh-can-s16-rut-khi-mo-ho` | #510 | PASS · máy-thông xanh-sạch | `db971b8c541fb60364909e299dfe87d305329ee9` | `99727213e` | Known limits rỗng; ngoài hợp đồng 4 mục, đã định tuyến |
| 4 | CG17 | `can-cung-tieu-chi-toan-tap` | #501 | PASS · máy-thông xanh-sạch | `8e01a548ca6641fd7cba3d7a59c923a07db0b100` | `2fe88a6de` | Known limits rỗng; ngoài hợp đồng 10 mục, đã định tuyến |
| 5 | HT12 | `doc-gop-dong-ho-rieng-trong-luot-dem` | #536 | PASS · máy-thông xanh-sạch | `47855904dffd12387862756b7352929e320acac9` | `f91b5231f` | Known limits rỗng; ngoài hợp đồng rỗng |
| 6 | DA53 | `gop-nut-trung-ma-can-s16` | #518 | PASS · máy-thông xanh-sạch | `9a8c06a16d99f0d420874522f389cbf22a947ac6` | `b33d222b0` | Known limits rỗng; ngoài hợp đồng 7 mục, đã định tuyến |
| 7 | DA64 | `probe-danh-ba-dem-theo-luat-nghi` | #577 | PASS · máy-thông xanh-sạch | `75f32bd55c15442e5ab0d258b1f998e70aa2072b` | `44490d74b` | Known limits rỗng; ngoài hợp đồng 3 mục, đã định tuyến |
| 8 | DA67 | `danh-ba-ops-gop-cau-s16-va-nhan` | #569 | PASS · máy-thông xanh-sạch | `e83b5a91d26717038a3d1b53e45f3f062aaf317b` | `2ab1a3364` | Known limits rỗng; ngoài hợp đồng rỗng |
| 9 | DA72 | `giu-tuoi-vat-the-khu-thieu-tinh` | #582 | PASS · máy-thông xanh-sạch | `5013d45c031eccd5b417afe39aad0030c88a796e` | `a87eb1393` | Known limits rỗng; ngoài hợp đồng 3 mục, đã định tuyến |
| 10 | DA73 | `ca-du-lieu-that-danh-ba-vat-the` | #582 | PASS · máy-thông xanh-sạch | `5013d45c031eccd5b417afe39aad0030c88a796e` | `d927e73a1` | Known limits rỗng; ngoài hợp đồng 4 mục, đã định tuyến |
| 11 | HT13 | `tran-tong-luot-dem-va-tran-doc-gop` | #533 | PASS · máy-thông xanh-sạch | `be765e6a527738d8afbeaf2e88e9e63210bc49f2` | `7f7225ea7` | Known limits rỗng; ngoài hợp đồng 3 mục, đã định tuyến |
| 12 | HT2 | `zl-ac-3-doi-chung-dung-tren-main` | #520 | PASS · máy-thông xanh-sạch | `b28bdbd3dcaa8e08f37d8edcccced67a3426cc6c` | `7c7bebe76` | Known limits rỗng; ngoài hợp đồng 4 mục, đã định tuyến |
| 13 | HT21 | `lat-hai-khu-truc-khai-o` | #538 | PASS · máy-thông xanh-sạch | `8aae9497c771760a47f0681735e13b30e02f85c1` | `429d384cd` | Known limits rỗng; ngoài hợp đồng 4 mục, đã định tuyến |
| 14 | HT28 | `api-markets-doi-chung-tren-db` | #548 | PASS · máy-thông xanh-sạch | `0d4d8116360d51ac7e0619f8ff495233f09fe312` | `fb40a54dc` | Known limits rỗng; ngoài hợp đồng 1 mục, đã định tuyến |
| 15 | HT3 | `hai-ca-app-dung-tren-du-lieu-may` | #525 | PASS · máy-thông xanh-sạch | `f962afade8ce5122a9f0b5975dba28db7c31eeb1` | `077d5d9d6` | Known limits rỗng; ngoài hợp đồng 6 mục, đã định tuyến |
| 16 | HT31 | `do1-ac9-xanh-lai-sau-so-nguon-122` | #547 | PASS · máy-thông xanh-sạch | `ebf8784c4089a0939feab87489dde313c1d78580` | `594fb4d1e` | Known limits rỗng; ngoài hợp đồng 4 mục, đã định tuyến |
| 17 | HT33 | `pipeline-that-ca-may-thu-co-ten-tren-may-phat-trien` | #552 | PASS · máy-thông xanh-sạch | `a45a0dd7dd880ad26196d6b8763babec533d76fd` | `cd42505f1` | Known limits rỗng; ngoài hợp đồng 7 mục, đã định tuyến |
| 18 | ON25 | `ops-hien-dung-chang-s03` | #594 | PASS · máy-thông xanh-sạch | `d982fd923e34788b2f274537776320e03ba91572` | `2f63e1a3e` | Known limits rỗng; ngoài hợp đồng 2 mục, đã định tuyến |
| 19 | PB8 | `data-api-schema-mau-du-bang-property` | #584 | PASS · máy-thông xanh-sạch | `0dcc9780a902b46e5872ac1ad7549c2ead08a5e8` | `cb243b955` | Known limits rỗng; ngoài hợp đồng 1 mục, đã định tuyến |
| 20 | PB9 | `data-api-price-stats-so-nen-co-dinh` | #580 | PASS · máy-thông xanh-sạch | `c60c50f7444cf96a1cb473c424f6b20e7c0a9258` | `3684948e6` | Known limits rỗng; ngoài hợp đồng 1 mục, đã định tuyến |
| 21 | ZC15 | `s03-media-r2-allowlist` | #541 | PASS · máy-thông xanh-sạch | `de57dc80657f33ec180a3ddc30272abd4bbc8c97` | `1e81de151` | Known limits rỗng; ngoài hợp đồng 9 mục, đã định tuyến |
| 22 | ZC16 | `s03-jpg-path-fallback` | #541 | PASS · máy-thông xanh-sạch | `de57dc80657f33ec180a3ddc30272abd4bbc8c97` | `51aed4d16` | Known limits rỗng; ngoài hợp đồng 9 mục, đã định tuyến |
| 23 | ZC19 | `s08-test-cach-ly-token` | #550 | PASS · máy-thông xanh-sạch | `4ead8677541172707b62351fe54414b9c9d19593` | `b7539d389` | Known limits rỗng; ngoài hợp đồng 2 mục, đã định tuyến |

Ghi chú thêm từ lượt kiểm lại:

- **DA36** `danh-ba-toa-theo-phan-khu-hieu-luc`: khai mặt người nhìn (ui/web) nhưng không có eval ui-check. Bằng chứng ở lớp
  mã, không ở lớp nhìn thấy.
- **HT21** `lat-hai-khu-truc-khai-o`: cũng không có eval ui-check, nhưng đã bỏ có tên theo sổ `d-20261124T144920Z-5`.
