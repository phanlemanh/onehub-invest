# 27/12/2026 — áp GT19 căn giá tốt không lặp căn lên máy thu

Hồ sơ `_acceptance/gia-tot-khong-lap-can` (lệnh, ngưỡng, cách lùi: `ho-so-ap.md`). Lời cho phép: chữ ký Cổng Bằng chứng 27/12 và «Cho phép áp GT19»
của Mạnh tối 27/12, sau khi chế độ tự động chặn lần chạy đầu trước khi lệnh nào tới DB. Mã `main` `c350477e5`.

| Lúc (giờ VN) | Việc | Kết quả |
|---|---|---|
| 20:55:50 | giám sát cấp khoá máy thu | khe chính |
| 20:56:08–20:56:11 | soát, sao lưu `offer_price_rank` | không lượt nào đang chạy; 261.831 dòng trong tệp, bằng số dòng của bảng trước và sau khi chép |
| 20:56:21 | migration 189 | thêm một cột trống |
| 20:56:21–20:57:06 | `xep-hang-gia.mjs` | mã 0, 44,6 giây, phần nhóm cùng căn 8,1 giây |
| 20:57:06 | câu kiểm mục 4 | 75,9%, lệch 0,3 điểm so với bản chép (ngưỡng 3 điểm) |
| 20:57:12 | nhả khoá máy thu | |
| 20:57:43–20:58:48 | chạy mã trang `/ops/deals` trên DB thật, phiên chỉ đọc | 91/91 nhóm liệt kê đủ số tin |
| 21:00–21:09:29 | lượt nạp S03 đầu tiên sau khi áp | mọi bước mã 0; «nhóm cùng căn: 308/873 tin bán S03 vào 108 nhóm (4887 ms)», không cảnh báo |
| 21:09:42–21:09:56 | đo từng phần của bước gom, chỉ đọc, hai lượt | 4,5–4,7 giây |
| 21:07:18–21:21:31 | lượt đẩy cloud đầu tiên sau khi áp | mã 0, 2.328.360 dòng, 32 bảng; in một dòng nhắc cloud thiếu cột `offer_price_rank.same_home_group`, đúng dự kiến |

| Số | Bản chép 27/12 | Sau khi áp |
|---|---|---|
| tin bán S03 trên màn | 716 | 701 |
| dòng bán S03 trên màn | 541 | 532 |
| dòng / tin | 75,6% | 75,9% |
| nhóm từ hai tin trên màn | 95 | 91 |
| nhóm trong bảng hạng | 111, gồm 314 tin | 108, gồm 308 tin |

- **Số tin không đổi vì lượt áp:** ngay trước khi áp màn có 701 tin, sau khi áp vẫn 701.
- **Màn ở máy thu chưa mở bằng trình duyệt:** tài khoản ops thử trên máy thu lệch mật khẩu và không app nào đang chạy ở cổng 3456. Bước kiểm trang gọi chính các hàm trang dùng
  (`getDeals`, `getTinCungCan`, `trangCuaCan`), không kiểm phần hiển thị.
- **Tệp sao lưu:** `~/onehub-backups/gt19-offer-price-rank-truoc-ap-20261227T205608.sql`. Tệp `gt19-offer-price-rank-truoc.sql` là bản 18:25 của lần bị chặn.
- **Phần tốn nhất của bước gom:** đọc chữ 16.748 bài 1,9–2,0 giây, view `offer_unit` 1,5 giây, view `offer_project` 0,9–1,0 giây, so cặp 0,07 giây. Ngưỡng 10 giây chỉ có ở phép
  kiểm lúc chấm; mã chạy thật bỏ mã nhóm khi một câu SQL quá 60 giây, hạng giá vẫn ghi.
- **Lùi khi cần:** mục 5 của `ho-so-ap.md`.

## Cột trên cloud (Supabase)

Lời riêng của Mạnh ở phiên giữ việc, tối 27/12: «Cho phép thêm cột». Chỉ chạy tệp `docs/ops/cloud-schema-catchup-2026-12-27-ma-nhom-cung-can.sql` (sha256 đầu `5fbe20a82e14`), qua
Management API, một giao dịch, `lock_timeout` 5 giây, giữa hai lượt đẩy.

| Lúc (giờ VN) | Việc | Kết quả |
|---|---|---|
| 21:45:36 | đo trước, chỉ đọc | 19 cột, chưa có `same_home_group`; `anon` không đọc được bảng |
| 21:58:26–21:58:27 | thêm cột | không lỗi |
| 21:58:27 | đo sau | 20 cột, cột mới kiểu `text`; `anon` vẫn không đọc được bảng |
| 22:13:16–22:28:05 | lượt đẩy kế | mã 0, soát rò đạt |
| 22:28:06 | so mã nhóm | cloud và máy thu cùng 308 tin, 108 nhóm, cùng mã băm |
| khoảng 22:30 | mở `/ops/deals` cloud bằng trình duyệt, một trang 50 dòng | 7 dòng S03 ghi từ hai tin; mở một dòng ghi 3 tin, mục «Tin cùng căn» có đủ 3 tin |

- Kiểm màn bằng cách đọc nội dung trang; không chụp được ảnh.
- Lùi: `ALTER TABLE offer_price_rank DROP COLUMN IF EXISTS same_home_group;` trên cloud, cần lời riêng của Mạnh.
