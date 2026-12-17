# E5 vòng 2 trên M5: tên DB tạm không còn va với bước đường nền

Vòng 2 chấm tại `ccc080c659e7644d656571e2ad7bec40a34d10b3` (khởi 16:43Z ngày 11/12). Từ bản này
`pipeline/scripts/dien-tich-suy-ra-db.sh` gắn đuôi số tiến trình vào tên DB tạm (`TEN="${TEN}_$$"`);
bản đường nền (merge-base `ad0a2338`) vẫn dùng tên cố định.

| Lượt | Lệnh | Tên DB tạm | Chạy (UTC, 11/12) | Mã thoát |
|---|---|---|---|---|
| Nhánh, E5 | `dien-tich-suy-ra-db.sh thu-nguoc` | `oneinvest_p2_gc2_tn_47037` | 16:44:17 → 16:46:27 | 0 |
| Nhánh, E8 | `dien-tich-suy-ra-db.sh dem-man` | `oneinvest_p2_ht64_dm_47100` | 16:44:17 → 16:46:04 | 0 |
| Đường nền, bước 4 | `thu-nguoc` bản merge-base | `oneinvest_p2_gc2_tn` | 16:44:51 → 16:46:57 | chiều đỏ đỏ đúng |

Nguồn: dòng «chép oneinvest_may_thu sang …» ở đầu nhật ký mỗi lượt
(`.acceptance-runs/sync-khong-ket-vi-dai/s4-lenh-dai/r2-l4-1-20261211164249.log`, `r2-l5-…`,
`s4-baseline/20261211164249/4.log`; thư mục này không commit).

Bộ ghi `pg_database` mỗi 5 giây (`datname like 'oneinvest_p2_%'`) thấy ba tên cùng sống một lúc,
ví dụ 16:46:23Z: `oneinvest_p2_gc2_tn`, `oneinvest_p2_gc2_tn_47037`. Đếm theo mẫu:

| Số mẫu | Tập tên đang có |
|---|---|
| 6 | `oneinvest_p2_gc2_tn_47037`, `oneinvest_p2_ht64_dm_47100` |
| 15 | `oneinvest_p2_gc2_tn`, `oneinvest_p2_gc2_tn_47037`, `oneinvest_p2_ht64_dm_47100` |
| 4 | `oneinvest_p2_gc2_tn`, `oneinvest_p2_gc2_tn_47037` |
| 7 | `oneinvest_p2_gc2_tn` |

Hai lượt chạy chồng giờ nhau trên ba tên khác nhau, không lượt nào xoá DB của lượt kia; E5 thoát 0
ngay lượt đầu, không phải chạy lại riêng (khác vòng 1, xem `e5-chay-lai-m5.md`).

Còn sót sau vòng (18:02Z): truy `oneinvest_p2_%` trên M5 trả rỗng. Chỉ liệt kê, không xoá gì.
