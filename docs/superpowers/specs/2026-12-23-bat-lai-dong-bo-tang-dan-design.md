# HT85 bật lại đồng bộ tăng dần: thiết kế (nháp, chờ số đo)

Trạng thái: nháp 23/12. Giám sát chốt hướng 23/12: bật lại đường tăng dần của HT10 thay vì viết mã bỏ qua bảng không đổi. Bật thật trên cloud
và ngưỡng lùi mới là lời riêng của Mạnh. Ô ghi «chờ đo» chỉ điền từ số đo, không ước thay.

## Vì sao làm

Lượt đồng bộ chép lại trọn 31 bảng, khoảng 2,25 triệu dòng, mất 784–794 giây (ba lượt đêm 23/12), trong đó gửi và ghi khoảng 610 giây.
So sổ băm lúc 01:17 và 02:30 giờ VN, cách nhau hai lượt: 66 dòng phải gửi, 43 dòng phải xoá, ở 4 trên 31 bảng. Đây mới là một cặp ban đêm.

HT10 (`_acceptance/cloud-sync-tang-dan-va-tran`) đã có đường chỉ gửi dòng đổi, đã ký, đang tắt bằng công tắc.

## Điều đã biết về lần bật 05/12

| Lượt xong (Z) | Tới COMMIT | Gửi + ghi | Ghi chú |
|---|---:|---:|---|
| 07:25 | 40 s | 6 s | |
| 07:45 | 49 s | 7 s | |
| 08:09 | 96 s | 46 s | gửi lại 1.233 dòng con; vượt ngưỡng 70 s của Mạnh nên lùi |
| 14:52 | 89 s | 29 s | gửi lại 382 dòng con |

- Bảy lượt tăng dần xong trong ngày đều qua bộ soát rò.
- **Chưa tách được vì sao lượt 08:09 chậm.** Lúc đó tập đổi lớn hơn và một phép đo dài đang đọc cloud. Không ghi là đã giải thích xong.
- Bốn lượt hỏng lúc 09:00–10:33Z là lượt trọn, sau khi đã lùi. Ghi chép 06/12 quy cho cloud cạn hạn mức đọc đĩa; mỗi lượt trọn hỏng tiêu thêm hạn mức.

## Thời gian một lượt tăng dần hôm nay (ước, chưa đo trên 31 bảng)

catalog 8 + gate-pre 3 + read 25 + so 21 + gửi, ghi vài giây = khoảng 60 giây, cộng thời gian nạp sổ 2,25 triệu dòng (chờ đo trên M5). Ngưỡng lùi 70 giây và
trần 100 giây đặt lúc 1,2 triệu dòng, nay gần như không còn dư cho lượt có dòng đổi.

## Việc phải viết mã

**(a) Đổi lớn thì chính lượt ấy chép trọn.** Sau bước so sổ, trước `keoCon`, đếm dòng phải gửi cộng khoá phải xoá. Quá N thì đổi `kieu` sang `tron`, trần sang trần
lượt trọn, dùng dòng vừa đọc, không đọc lại. Đếm lại sau `keoCon` vì dòng con kéo theo có thể vượt N. Nhật ký in lý do «đổi <số> dòng, quá <N>».

- N: chờ đo. Hai nguồn: phân bố số dòng đổi giữa các cặp chụp, và giá gửi mỗi nghìn dòng. Giá ở lượt trọn khoảng 27 giây mỗi 100 nghìn dòng; lượt 08:09 ngày
  05/12 đắt hơn thế nhiều lần nên không lấy giá lượt trọn làm giá tăng dần.
- Kéo theo: lượt đẩy đầu của NG5 (khoảng 600 nghìn dòng chưa có trong sổ) tự thành lượt trọn.
- Ca đỏ: bỏ nhánh chuyển thì lượt đổi N+1 dòng phải hỏng vì quá trần; đúng N dòng thì vẫn tăng dần.

**(b) Lượt tăng dần hỏng thì không lặp lỗi tới 03:00.** Giám sát phán: hỏng thì lượt kế chạy trọn. Đề nghị xét theo loại lỗi, vì lượt trọn khi cloud đang nghẽn làm
nghẽn nặng thêm:

| Lượt tăng dần hỏng ở | Lượt kế |
|---|---|
| Ghi vào cloud (`swap`), quá trần (`tran`), so sổ (`read` do cột giờ hay khoá ngoại) | chép trọn |
| Không rõ đã COMMIT chưa | chép trọn (đã có) |
| Lỗi mạng hay API khi gửi (429, 5xx), `catalog` | tăng dần lại; ba lượt liền thì chép trọn |
| Bộ soát rò, tên nguồn, bảng co bất thường | như cũ: dừng, báo; chép trọn cũng sẽ dừng ở cùng bộ soát |

Căn cứ: từ 07/12, 49 lượt trọn hỏng trên 769; 26 lượt là lỗi mạng hay API lúc gửi. Lượt tăng dần gửi ít hơn nên chắc cũng ít gặp hơn, chưa đo.
Lượt trọn ép vì lỗi mà cũng hỏng thì in một dòng riêng để báo, không im.

**(c) Ngưỡng lùi mới.** Xin Mạnh kèm số đo tới COMMIT trên 31 bảng. Con số: chờ đo.

**(d) Lùi bằng một lệnh.** Hôm nay phải sửa tay `~/.oneinvest/cloud.env`. Làm lệnh `bat`, `tat`, `xem` sửa đúng một dòng, giữ quyền 600, in trạng thái, không in nội dung
tệp. Tắt có hiệu lực từ lượt kế; lượt đang chạy không bị ngắt.

**(e) Đo tới COMMIT trên đủ 31 bảng, không ghi cloud thật.** DB lượt trên M5: đo đọc, nạp sổ, so, gửi, ghi vào một DB đóng vai cloud. Độ trễ mạng và tốc độ đĩa của cloud
không đo được ở đây; ghi rõ là ước tới lượt bật đầu. Cần bản chép DB máy thu trên M5 đủ 31 bảng; thiếu thì hỏi giám sát, không tự đẩy.

**(f) Tách hằng cột cấm** (`MAU_COT_CAM_RE`) khỏi `sync-cloud.mjs` ra tệp riêng, để phép đo số dòng NG5 không phải nạp tệp đồng bộ. Giám sát giao trong hàng này.

## Bảng phủ ca (số trong ô: chờ đo)

| Ca | Phải xảy ra |
|---|---|
| Dòng đổi mà băm báo không đổi | Băm lấy trọn dòng trừ các cột giờ chung đã khai; ca đỏ khi một cột không khai bị bỏ khỏi băm |
| Ghi tay ngoài lịch vào bảng nguồn | Băm bắt được ở lượt kế. Con số «94% lượt bảy bảng đứng yên» là suy từ lịch, không thấy lần ghi tay |
| Lượt trước hỏng giữa chừng | Sổ không đổi khi giao dịch lùi; không rõ thì đánh dấu hỏng, chép trọn |
| Đổi cấu trúc bảng (thêm cột ở máy thu hay cloud, đổi danh sách cột gửi) | Băm tính trên đúng các cột sẽ gửi (cột chung hai đầu), nên thêm cột ở phía nào cũng làm băm mọi dòng của bảng đổi; quá N thì chép trọn. Lời 3 của NG5 (thêm cột mã tin gốc vào `sale_offers`, khoảng 240 nghìn tin) là ca này; cần ca thử riêng |
| Bảng cloud bị sửa ngoài luồng | Lượt tăng dần không thấy; lượt trọn sau 03:00 kéo về |
| Số dòng dấu vết của bộ soát rò | Bộ soát trước khi gửi chỉ thấy dòng sắp gửi; bộ soát trên cloud sau khi ghi vẫn chạy mỗi lượt |
| Công tắc NG5 bật, tắt, bật lại | Bật: quá N nên chép trọn. Tắt rồi lượt trọn xoá sổ của sáu bảng; bật lại thì chép trọn, dòng cũ trên cloud bị thay |
| Từ điển tên nguồn đổi | Chép trọn (đã có) |

## Không giảm được

- Mỗi ngày vẫn có ít nhất một lượt trọn, và mỗi đợt đổi quá N thêm một lượt.
- Lượt trọn không nhẹ đi: NG5 vẫn làm nó nặng thêm, ước 950 giây, xấu nhất khoảng 1.310. Mức dừng của NG5 là 1.200 giây.

## Số còn chờ

1. Cặp ban ngày (06:00, 10:00, 14:00) và cặp quanh 19 giờ (18:35, 21:00) ngày 23/12. ref_calib, danh bạ hay nights đổi nội dung thật ở phần lớn các ngày thì nhắn giám
   sát trước khi viết hợp đồng.
2. Thời gian nạp sổ, so sổ và ghi theo số dòng đổi, đo trên M5.
