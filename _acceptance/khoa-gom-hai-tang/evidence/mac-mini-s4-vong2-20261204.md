# GT5 E9, E10 trên Mac mini dưới s4 — vòng 2 (04/12)

Máy: Mac mini (máy thu) · sha nhánh lúc chạy: 76d1f6a0b33da0f1643b6e5e892a1b830c7647d1 · khoá s4 ghi tên U1 21:17:06Z (khoa/s4/chu.json), nhả 22:23:52Z (lệnh `nha`).
Lệnh chạy nguyên văn theo evals.yaml, BỎ tiền tố `GT5_NGUON=oneinvest_may_thu` (DB đó chỉ có ở M5); trên máy thu `dung_thu` chép từ `oneinvest`. Bọc `giu-nhip.mjs`.

## Kết quả từng lệnh (ket-qua.jsonl, nguyên văn)
```
{"eval":"E9","cmd":"bash _acceptance/khoa-gom-hai-tang/probes/thuoc.sh","may":"Mac-mini","bat_dau":"2026-12-04T21:17:27Z","ket_thuc":"2026-12-04T21:37:45Z","giay":1218,"exit_code":1,"tai_truoc":"{ 6.25 6.59 6.56 }"}
{"eval":"E10","cmd":"bash _acceptance/khoa-gom-hai-tang/probes/chay-thu.sh","may":"Mac-mini","bat_dau":"2026-12-04T21:37:45Z","ket_thuc":"2026-12-04T22:23:05Z","giay":2720,"exit_code":0,"tai_truoc":"{ 5.17 6.44 6.38 }"}
```

## E9 — exit 1: lượt chính đỏ ở bước quét tên nguồn của payload mẫu giữ riêng
```
quét payload: 354 bản chữ · tên nguồn thật 6
ĐỎ: payload còn tên nguồn thật ở T02-a, T11-a, T11-b, T77-b, T85-b
== chiều đỏ 1: sửa một số trong bản sao báo cáo
quét payload: 354 bản chữ · tên nguồn thật 6
ĐỎ: payload còn tên nguồn thật ở T02-a, T11-a, T11-b, T77-b, T85-b
ĐỎ: chiều đỏ 1 sai thông điệp
== chiều đỏ 2: bớt một nhãn
quét payload: 354 bản chữ · tên nguồn thật 6
ĐỎ: payload còn tên nguồn thật ở T02-a, T11-a, T11-b, T77-b, T85-b
ĐỎ: chiều đỏ 2 sai thông điệp
== chiều đỏ 3: cấy tên nguồn vào bản sao payload
đạt: tên nguồn cấy bị bắt ở T01-a
ĐỎ: thuoc
```
- Thước quét đọc 17 tên từ `source_registry` của DB máy thu. Bảy chỗ khớp ở sáu bản chữ (T02-a ×2, T11-a, T11-b, T77-b, T85-b, T85-c), **mọi chỗ khớp đều là mã S16**, mỗi chỗ dài 8 ký tự. Tên thật không chép vào đây (tầng A).
- Payload dựng 2026-11-19T18:15:56Z (mtime). S16 vào danh bạ từ #490, #491 (18–19/11), nên lúc dựng mẫu bộ che có thể chưa có S16; lượt M5 vòng 1 không đỏ ở bước này (DB bản chép M5 có thể khác registry). Chưa xác định: chỗ khớp là tên nguồn thật hay chữ thường trùng.
- Chiều đỏ 1, 2 «sai thông điệp» là hệ quả: lượt chấm dừng ở bước quét trước khi so số. Chiều đỏ 3 (bản sửa vòng 2) đạt: tên cấy bị bắt ở T01-a.
- Đây không do bản sửa vòng 2 (thuoc.sh chỉ đổi chiều đỏ 3); bước quét ở gt5-thuoc.mjs không đổi.

## E10 — exit 0, XANH (2720 s)
```
so sánh: 13055 tin → 13055 tin · offer_id lệch 0 · thành phần lệch 0
đạt: thành phần tin giống hệt
đạt: post thử bị gạt như nhau (gạt 1265)
== phát lại theo lát ngày (7 ngày cuối)
phát lại 13055 tin · một lượt 13055 tin · thành phần lệch 0
đạt: phát lại theo ngày ra cùng thành phần
đạt (đột biến bị bắt): thành phần tin khác đường chuẩn, offer_id lệch: offer_002dbcba436699fe, offer_0039e00988823177, offer_007496a67da69699, offer_00c890919f082a31, offer_00de0d9258db7013
đạt: không tệp snapshot cũ nào đổi (575731 tệp)
XANH: chay-thu
```
