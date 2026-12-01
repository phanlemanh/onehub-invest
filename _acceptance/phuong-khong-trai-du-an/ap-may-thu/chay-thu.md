# Số chạy thử — DV5, áp 143 trong một giao dịch lùi trên BẢN CHÉP DB máy thu

Đo lúc 2026-11-30T03:36:15Z, dưới khoá s4 của đợt (N1, cấp 03:35:32Z) · tải 1 phút 4.48 · lệnh
`bash db/db-thu.sh oneinvest_suite_pkt --chay bash _acceptance/phuong-khong-trai-du-an/ap-may-thu/chay-thu.sh` · bản chép
`oneinvest_suite_pkt_59796` chép từ `oneinvest` (GS 30/11: không chạy trên DB sống, kể cả ROLLBACK). Mã 143 là bản trên
nhánh lúc đo (lối B). Sau ROLLBACK bản chép không còn lời gọi hàm mới: `db_khong_doi = t`. Bản chép xoá khi lệnh dừng.

Bản ghi tin S03 (`sale_offer_records`): 10.739; tin sống (`sale_offers`): 10.133.

| Bước | Trái tỉnh | Tin có khu vực | Ô Định vị (một dự án) | Đổi phường | Về tỉnh | Để trống |
|---|---|---|---|---|---|---|
| Trước | 28 | 9.708 | 9.605 | 0 | 0 | 0 |
| Sau phân xử luật hiện hành | 28 | 9.708 | 9.605 | 0 | 0 | 0 |
| Sau 143 | **0** | 9.708 | 9.605 | 20 | 8 | 0 |
| Sau lùi | 28 | 9.708 | 9.605 | 0 | 0 | 0 |

Thời gian phân xử toàn S03 (`resolve_offer_fields` trên 10.739 bản ghi S03, **đo trên bản chép**):

| Lượt | ms | Bản ghi đổi |
|---|---|---|
| Luật hiện hành (trước) | 23.037 | 349 |
| 143 | 25.280 | 29 |
| 143 lần hai | 25.520 | 0 |

- Sau ≤ trước + 25%: 25.280 ≤ 28.796 (tăng 9,7%) → đạt; lần hai 25.520 (tăng 10,8%) → đạt.
- 349 bản ghi đổi ở lượt luật hiện hành là phần phân xử còn đợi trên bản chép (tin nạp sau lượt phân xử cuối), không do 143.
- 143 đổi 29 bản ghi: 28 tin sống trái tỉnh (bảng trên đếm trên view tin sống) + 1 bản ghi ngoài view tin sống (hàm phân xử chạy trên mọi bản ghi S03; chưa soi riêng bản ghi ấy); lần hai 0 bản ghi đổi.
- Tệp lùi trả 29 bản ghi về G và phân xử lại; số sau lùi bằng số trước.
- Ô Định vị không đổi (9.605): ô đọc dự án của tin (view 105), không đọc khu vực. Số 9.610 / 10.139 của hồ sơ lấy ngày 29/11.

## Lượt 2 — chuỗi 143 → 145 (sau soát M5 4d1ad9fc2, GS phán thêm 145)

Đo lúc 2026-11-30T04:59:16Z, dưới khoá s4 (N1, cấp 04:58:47Z) · tải 1 phút 6.17 · cùng lệnh, bản chép `oneinvest_suite_pkt_77001`,
mã nhánh 87bf8d17c. Sau ROLLBACK bản chép không còn lời gọi hàm mới: `db_khong_doi = t`.

| Bước | Trái tỉnh | Tin có khu vực | Ô Định vị | Đổi phường | Về tỉnh | Để trống |
|---|---|---|---|---|---|---|
| Trước | 28 | 9.708 | 9.605 | 0 | 0 | 0 |
| Sau phân xử luật hiện hành | 28 | 9.708 | 9.605 | 0 | 0 | 0 |
| Sau 143 + 145 | **0** | 9.708 | 9.605 | 20 | 8 | 0 |
| Sau lùi 145 rồi 143 | 28 | 9.708 | 9.605 | 0 | 0 | 0 |

| Lượt (đo trên bản chép) | ms | Bản ghi đổi |
|---|---|---|
| Luật hiện hành | 22.670 | 349 |
| 143 + 145 | 25.538 | 29 |
| 143 + 145 lần hai | 25.629 | 0 |

- Sau ≤ trước + 25%: 25.538 ≤ 28.338 (tăng 12,7%) → đạt; lần hai tăng 13,1% → đạt. Lượt 1 (143 đơn): tăng 9,7%.
- Số đếm trùng lượt 1 từng ô; lùi trả đủ 29 bản ghi về G.
