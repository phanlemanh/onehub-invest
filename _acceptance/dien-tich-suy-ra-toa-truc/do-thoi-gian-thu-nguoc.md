# Đo thời gian câu thử ngược trong bước lượt nạp S03 (GS xin, vòng 3)

- Nhánh: 17dabb99e42cc3949e24e6e91cb38e79781e6d75 · máy M5 · 2026-12-02 khoảng 13:00Z
- DB: bản chép dùng một lần của `oneinvest_may_thu` (pg_dump → `oneinvest_p2_gc2_do`, ANALYZE, áp 154), xoá sau khi đo
- Tải máy: load1 8,74 trước đo, 9,66 sau đo (18 nhân) — số dưới là trần trên, máy rỗi sẽ nhanh hơn

| Phép đo | Thời gian |
|---|---|
| `dien-tich-suy-ra.mjs --thu-nguoc` lần 1 / 2 / 3 | 7,88 s / 8,98 s / 7,80 s (trung vị 7,88 s) |
| `--write` lần 1 (đúng bước `buocDienTichSuyRa` của lượt nạp: thử ngược + dựng dải + ghi; chèn 27 714) | 17,71 s |
| `--write` lần 2 (idempotent: chèn 0, rút 0) | 17,26 s |

Ghi chú: lượt đo này in «không ô nào bị chặn», còn lượt S4 vòng 3 (11:22Z) chặn rent_lt·toa 92/116. Hai lượt chép từ cùng
`oneinvest_may_thu` nhưng ở hai thời điểm khác nhau; dữ liệu nguồn có thể đã đổi giữa hai lượt. Chưa điều tra thêm.
