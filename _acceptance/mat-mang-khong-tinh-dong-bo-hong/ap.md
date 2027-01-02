# Tờ áp — HT115 mất mạng không tính đồng bộ hỏng

Chạy trên Mac mini, ở checkout chính, SAU khi PR gộp. Giám sát làm; lệch thì dừng và báo, không tự sửa cho khớp. Không migration, không dòng nào bị sửa hay
xoá tay, không khởi động lại gì.

**Gộp vào main rồi kéo về máy thu là có hiệu lực ở lượt kế**: không có công tắc nào phải bật. Lịch đồng bộ vẫn chạy bình thường, không dừng.
Không kéo cùng ngày với lượt đẩy danh bạ Người đầu tiên lên cloud (NG5).

## Lệnh áp

1. Chờ một lượt đồng bộ vừa xong và chưa có lượt mới mở. Dòng cuối phải là dòng kết của bước `sync-cloud`, không phải «sync bắt đầu»:

```bash
grep -E '^sync bắt đầu|^JOB STEP \[cloud-sync\] bước sync-cloud' pipeline/logs/cloud-sync.log | tail -2
```

2. Đẩy riêng tin S03 đang chạy thì chờ nó xong. Lệnh sau không in gì là không có lượt nào đang chạy:

```bash
pgrep -fl 'pipeline/(sync-cloud|lan-nhanh-s03)\.mjs'
```

3. Kéo main về checkout chính:

```bash
git -C ~/dev/onehub-invest pull --ff-only origin main
```

## Số chạy thử

Đo trên nhật ký thật, 3.462 lượt tới 29/12, và trên cụm DB dùng một lần.

| Việc | Trước | Sau |
|---|---|---|
| Sáng 29/12, 14 lượt liền không tới được cloud: thước đỏ tới lúc nào | 11:06 ngày 30/12 | 11:58 ngày 29/12 |
| 05–07/12: các khoảng thước đỏ | như cũ | không đổi một phút |
| Nhiều nhất bao nhiêu đợt đứt trong 24 giờ, toàn bộ nhật ký tới 29/12 | không đếm | 1 đợt; mức đỏ là 3 |
| Lượt đầu tiên sau khi có mạng lại | chép trọn, 898 giây | chỉ gửi phần đổi; lượt thường khoảng 80 giây |
| Ghi xong rồi hỏng chỉ vì cổng soát không được trả lời | 3 lượt | soát lại tối đa ba lần trong 45 giây |

Lượt không gặp lỗi: cùng những câu, cùng số lời gọi cloud như trước. Lượt có lỗi ở cổng soát dài thêm tối đa 45 giây.

## Sao lưu trước

Không dữ liệu nào đổi nên không có bản sao lưu. Ghi lại trạng thái sổ trước khi kéo để so sau đó:

```bash
node scripts/cloud-sync-kieu.mjs xem
```

Cần: kiểu đặt tăng dần, sổ tốt, không bảng nào bị chặn, lượt gần nhất mã 0. Chưa đủ thì chưa kéo.

## Cách lùi

Hoàn lại commit gộp bằng một PR rồi kéo main như bước 3 của «Lệnh áp». Sổ và cloud không cần sửa: lượt kế đọc sổ như cũ. Nghi cloud lệch thì cho lượt kế
chép trọn một lần:

```bash
node scripts/cloud-sync-kieu.mjs ep-tron
```

Lùi ngay khi gặp một trong hai:
- một lượt có vi phạm ở cổng soát mà dòng hỏng không nêu tên bảng hay cột;
- số dòng cloud khác sổ ở lượt ngay sau một lượt «chưa gửi gì» hay «đã ghi, chưa soát được».

## Lệnh kiểm sau

**Ba lượt đầu, xem đủ ba thứ ở mỗi lượt:** kiểu lượt (tăng dần, trừ lượt đầu sau 03:00), mã thoát 0, dòng thước.

```bash
grep -E 'kiểu lượt|đổi kiểu|sync xong|SYNC FAIL|cổng soát lần' pipeline/logs/cloud-sync.log | tail -9
```

```bash
node scripts/check-freshness.mjs --chi-cloud-sync
```

Dòng người trực sẽ gặp, và việc phải làm:

| Dòng | Nghĩa | Việc |
|---|---|---|
| `SYNC FAIL [catalog]` hay `[gate]`, kết bằng «chưa gửi gì» | không tới được cloud, cloud còn nguyên | xem mạng; lượt kế tự chỉ gửi phần đổi |
| `SYNC FAIL [gate]`, «đã ghi, chưa soát được» | số đã lên cloud, chưa soát lại được | lượt kế soát lại toàn cloud; hai lượt như thế trong 24 giờ thì thước đỏ |
| `cổng soát lần 1/3 không được trả lời` | soát lại, lượt vẫn chạy | không làm gì |
| thước ghi «lượt không tới được cloud trước khi gửi trong 24 giờ, 3 đợt» | mạng chập chờn | tìm vì sao mạng đứt; tự hết đỏ khi 24 giờ gần nhất còn dưới ba đợt |
| `SYNC FAIL [gate]`, «LEAK GATE FAIL» | có thứ không được ở trên cloud | dừng, báo giám sát ngay |
