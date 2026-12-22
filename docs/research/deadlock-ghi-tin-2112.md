# Deadlock khi ghi căn và ghi tin: số đo nhật ký máy thu (21/12/2026)

Căn cứ của việc hoãn hàng VH7 `khoa-ghi-properties` (giám sát phán 21/12). Đo chỉ đọc trên nhật ký `pipeline/logs` của máy thu:
`chotot.log`, `s03-nap-15phut.log`, `cloud-sync.log`. Số dòng ghi dưới đây là số dòng của các tệp ấy ngày 21/12; tệp không nằm
trong kho và có thể bị xoay.

## 1. Bước resolve-properties (ghi `properties`)

- **Hỏng lượt đúng một lần: lượt thu 30/10 22h UTC.** Bên kia chờ `AccessExclusiveLock`, khoá độc quyền cả bảng, tức dáng của một
  lệnh DDL, không phải một job khác ghi `properties`. Design `2026-10-31-resolve-thu-lai-deadlock` kết luận như vậy.
- Từ khi có bộ thử lại (31/10): 116 lần thử lại trong 9 lượt, lượt cuối 05/11 07h UTC; không lượt nào hỏng.
- Sau đó 92 lượt liền không có deadlock. Lúc hết trùng với lúc bộ test chuyển sang DB riêng của lượt (05/11); nhân quả chưa chứng minh.
- Lượt nạp nhanh S03 không gọi resolve-properties. Bước này mất 9–11 giây, hai lượt mỗi ngày.

Đích cũ của hàng («14 đêm: 0 deadlock trong nhật ký job đêm S06») vì vậy đã đạt trước khi viết mã.

## 2. Deadlock còn xảy ra, ở bảng tin rao `sale_offer_records`

| Giờ (UTC) | Bước bị huỷ | Bằng chứng |
|---|---|---|
| 10/12 ~11:17 | `transform-zalo` (lượt nạp nhanh S03) | `s03-nap-15phut.log:226457` |
| 11/12 ~03:17 | `trang-thai-chao` (cloud-sync) | `cloud-sync.log:169727` |
| 12/12 ~15:02 | `transform-zalo` (lượt nạp nhanh S03) | `s03-nap-15phut.log:260767` |

- Cả ba lần hai bước này chạy chồng giờ. Cặp suy từ mốc giờ; nhật ký chỉ có PID của bên kia, không có tên lệnh. Chưa tái hiện.
- `trang-thai-chao` cập nhật mọi tin trong một giao dịch dưới khoá tư vấn 56056. `transform-zalo` ghi từng tin trong một giao dịch dài
  và không giữ khoá ấy.
- Tần suất: 2 lượt S03 hỏng vì deadlock trên 893 lượt từ 07/12 tới 21/12. Từ 13/12 tới 21/12: 0.

## 3. Hướng làm khi mở lại

Mở lại khi `transform-zalo` hoặc `trang-thai-chao` hỏng vì deadlock từ một lần trở lên trong 14 ngày. Hướng: hai bước dùng chung một khoá
tư vấn, bên đến sau chờ có hạn, quá hạn thì bỏ lượt có ghi dòng. Vùng dự kiến: `pipeline/transform-zalo.mjs`,
`pipeline/trang-thai-chao.mjs`, `pipeline/lib/write-offers.mjs`. GT6 `doi-gia-cung-can` cũng sửa `transform-zalo.mjs`, nên làm sau khi
GT6 gộp. Khoá riêng cho `resolve-properties` không có số đo nào đòi.

Lệnh xét điều kiện, chạy ở checkout chính (nhật ký không ghi giờ trên dòng lỗi, nên đọc kèm mốc giờ gần nhất phía trên dòng khớp):

```bash
/usr/bin/grep -n 'deadlock detected' pipeline/logs/s03-nap-15phut.log pipeline/logs/cloud-sync.log
```
