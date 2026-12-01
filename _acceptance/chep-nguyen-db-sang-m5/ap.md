# Hồ sơ áp: chep-nguyen-db-sang-m5 (HT32)

Bước áp cài bước nhận của kho lên M5 rồi chạy lượt chép thật đầu tiên vào `oneinvest_may_thu`. Chỉ chạy sau khi PR gộp, từ
`main`, khi dòng «Ký:» cuối tệp có tên và ngày của chữ ký Cổng Bằng chứng. `chep-db-sang-m5-kiem.mjs cai` từ chối khi dòng đó trống.

## lenh-ap

```bash
node scripts/chep-db-sang-m5-kiem.mjs cai
node scripts/chep-db-sang-m5.mjs
```

`cai` đọc dòng khoá đẩy trong `authorized_keys` của M5 (phải đúng một dòng, có `restrict` và `command=`), sao lưu tệp mà
`command=` trỏ tới, chép `scripts/chep-db-sang-m5-nhan.sh` đè lên đúng đường đó, rồi so sha256 `authorized_keys` trước = sau. Không
tạo khoá, không sửa `authorized_keys`. Lệnh thứ hai là lượt chép thật đầu tiên vào `oneinvest_may_thu`.

## so-chay-thu

Lượt thật ở đường tạm (E7, `chep-db-sang-m5-kiem.mjs that`, đích thử `oneinvest_may_thu_thu`) 30/11 21:49Z, lượt
`cdm-20261130T214951Z-2856`: ĐẠT 9/9. Dump 47 giây, 776 MB, 104 bảng; gửi + nhận 67 giây (nạp 58); tổng 120 giây. sha256 hai
đầu bằng nhau, đếm khớp 104 bảng, 0 phiên chờ khoá quá 30 giây, tải 1 phút cao nhất 4,49/12 nhân; đối chứng sửa một byte bị từ
chối; DB `oneinvest` của M5 giữ oid, 29 DB trước = sau. Số đo: `.acceptance-runs/chep-nguyen-db-sang-m5/that-cdm-20261130T214951Z-2856.json`.
Phép kiểm khoá (E6) trên M5 30/11: ĐẠT 19/19.

## sao-luu

`cai` tự sao lưu bước nhận đang cài thành `<đường command=>.bak-cdm-<mã lượt>` trên M5 và in đường sao lưu. Lượt chép thật đầu
tiên tạo `oneinvest_may_thu` mới; DB `oneinvest` và mọi DB khác trên M5 không bị chạm.

## cach-lui

```bash
node scripts/chep-db-sang-m5-kiem.mjs lui-nhan
```

Chép bản sao lưu mới nhất của bước nhận về đường `command=`. Lùi dữ liệu: `node scripts/chep-db-sang-m5.mjs --lui` đổi bản cũ thành
đích; bỏ hẳn bản chép thì xoá `oneinvest_may_thu` trên M5 (xoá dữ liệu: cần lời riêng của Mạnh).

## kiem-sau

```bash
node scripts/chep-db-sang-m5-kiem.mjs khoa
node scripts/chep-db-sang-m5.mjs --trang-thai
```

`khoa` phải ĐẠT (sha256 bước nhận ở đường `command=` giờ là bản của kho; `authorized_keys` không đổi). `--trang-thai` in
`oneinvest_may_thu` với `chep_luc` của lượt vừa chép và sha256 bằng sha256 lệnh đẩy in.

Ký: Mạnh 2026-11-30 (Cổng Bằng chứng HT32)
