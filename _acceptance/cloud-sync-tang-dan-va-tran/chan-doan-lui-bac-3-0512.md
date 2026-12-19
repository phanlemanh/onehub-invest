# HT10 — chẩn đoán lần lùi bậc 3 ngày 05/12

GS giao 05/12 (sau lần lùi lúc 08:09:22Z). Chỉ đọc nhật ký `pipeline/logs/cloud-sync.log`, sổ băm `cloud_sync_ledger` trên máy
thu và sự kiện cấp khoá của đợt. Không giữ s4, không chạy probe. Số TRƯỚC HT59. Bậc 3 đang ở trạng thái LÙI. Muốn bật lại phải có
lời Mạnh.

## Sáu lượt tăng dần

Giây theo dòng `sync xong` của từng lượt. «Tới COMMIT» là tổng catalog, gate-pre, read, so, che, scan, stage, swap; gate (chốt rò rỉ)
chạy sau COMMIT.

| Lượt (Z) | Dòng sổ còn mang run_id | Dòng con gửi lại | catalog | read | so | stage | swap | tráo | Tới COMMIT | Tổng | Tải máy | s4 | E11 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 06:23:25 | 123 (đếm ngay sau lượt: 4.325) | — | 7,1 | 12,2 | 8,0 | 3,3 | 2,1 | 1,3 | 38,5 | 67,7 | không ghi được | P2 (HT10) | không |
| 06:43:19 | 41 | — | 8,6 | 13,3 | 8,4 | 2,6 | 1,2 | 0,4 | 38,5 | 67,6 | 3,6 lúc probe mở (probe P2 chạy chồng) | P2 (HT10) | không |
| 07:03:35 | 23 | — | 6,3 | 27,2 | 22,4 | 2,8 | 1,2 | 0,5 | 64,2 | 92,7 | không ghi được | LL (lich-nguon-kho) | không (E11 mở 07:06:25) |
| 07:24:10 | 936 | — | 7,0 | 14,1 | 8,2 | 3,4 | 2,3 | 1,4 | 39,7 | 69,2 | 9,1 | LL | có |
| 07:44:17 | 1.999 | — | 8,8 | 14,7 | 12,9 | 3,9 | 3,4 | 2,5 | 48,9 | 78,3 | 8,4 | LL | có |
| 08:07:10 | 93.321 | 1.233 | 11,6 | 15,6 | 11,2 | 22,7 | 23,5 | 22,7 | **96,2** | 126,6 | 10,6 | N1 (nhip-song-tach-slo) | có |

- **Cột «Dòng sổ còn mang run_id»:** số dòng của `cloud_sync_ledger` đếm lúc 08:12Z.
  - Đây là cận dưới của số dòng lượt ấy gửi: dòng nào đổi lại ở lượt sau thì sổ ghi run_id của lượt sau.
  - Lượt 08:07Z là lượt cuối, nên số của nó đúng bằng số dòng nó gửi.
  - Nhật ký lượt thật không in số dòng gửi theo bảng.
- **Tải máy:** loadavg 1 phút lúc lượt xong.
- **Cột s4:** theo `su-kien.jsonl` của đợt (cấp 05:33Z P2, 06:46Z LL, 08:02Z N1).

## Lượt 08:07Z gửi gì

| Bảng | Dòng |
|---|---|
| offer_price_rank | 86.184 |
| property_offers | 2.610 |
| sale_offers | 2.311 |
| properties | 1.426 |
| sellers | 687 |
| offer_registry_link | 76 |
| dq_check_results | 27 |
| **Cộng** | **93.321** |

`offer_price_rank` chiếm 92%: khoảng nửa bảng xếp hạng giá (180.609 dòng) đổi hạng sau một lượt nạp. Số dòng cả lượt tăng từ 1.228.004
lên 1.231.972.

## Đọc

Stage và swap đi theo số dòng gửi:
- dưới 2 nghìn dòng: stage 2,6–3,9 s, swap 1,2–3,4 s;
- 93 nghìn dòng: stage 22,7 s, swap 23,5 s.

Lượt 07:24Z và 07:44Z cũng chạy chồng E11 (khoảng 31 câu/s qua pooler) mà stage/swap vẫn 3–4 s. Vì thế số này nghiêng về tập đổi
lớn, không về pooler bận; nhưng chưa tách được, vì lượt 08:07Z vừa có tập lớn vừa có E11.

Read/so phình một lần ở lượt 07:03Z (27,2/22,4 s), khi LL giữ s4 và chưa có E11. Ba lượt sau read về 14–16 s, so 8–13 s.

Phép tách nguyên nhân (tập đổi lớn hay pooler bận) làm sau khi E11 xong, trong khoá s4 khoảng 45′ GS hẹn cho hai số chồng.

## Số để so

| Kiểu lượt | Tới COMMIT | Tổng | Nguồn |
|---|---|---|---|
| Trọn (05:56Z) | — | 493,0 (stage 256,9 · swap 101,0) | lượt thật bậc 2 |
| Tăng dần, tập nhỏ | 38,5–48,9 | 67,6–78,3 | năm lượt trên |
| Tăng dần, 93 nghìn dòng | 96,2 | 126,6 | lượt 08:07Z |

Kể cả khi tập đổi lớn, lượt tăng dần vẫn ngắn hơn lượt trọn khoảng bốn lần. Lùi về trọn làm mọi lượt sau dài thêm.
