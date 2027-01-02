# GT22 tin S03 ngừng rao: thẻ Cổng 1.5, duyệt kế hoạch

Câu hỏi: duyệt kế hoạch thi công này, hay sửa chỗ nào? Khuyên duyệt.

![Thứ tự việc](figures/thu-tu-thi-cong.png)

| Người dùng thấy gì khác | Đụng đâu | Phục vụ tiêu chí |
|---|---|---|
| Tin S03 im quá 21 ngày thành ngừng rao; lúc cả kênh đứt thì không tính; tin S05 và S06 giữ nguyên | migration `192`, chỉ thay hàm | AC-1, AC-2 (luật 21 ngày) |
| Giá trung vị dùng chấm hạng thôi tính tin ngừng rao | ba câu chấm hạng `420`, `422`, `424` và câu khoảng giá `425` | AC-4 (hạng giá) |
| Tin ngừng rao rời Căn giá tốt, danh sách tin Invest và API; người bán đăng lại thì hiện ngay | `offers-public.ts`, `listings.ts`, `offers/route.ts` | AC-3, AC-5, AC-6 (nơi hiện tin) |
| Ops vẫn mở được tin, kèm lý do «Ngừng rao — quá 21 ngày không thấy đăng lại» | `deals-chi-tiet.ts`, `CONTEXT.md` | AC-7 (chữ trên màn) |
| Lượt chạy mỗi giờ không kẹt và không mất tin nào | `trang-thai-chao.mjs` | AC-8, AC-11 (không mất dữ liệu, thời gian chạy) |
| Áp bằng một lệnh, lùi bằng một lệnh, cả hai đã thử trên bản chép kho | `ap-may-thu.md`, `lui-192.sql` | AC-9, AC-10 (áp, lùi, đẩy cloud) |
| Bộ kiểm cũ của luật này vẫn chạy được sau khi áp | `bo-kiem-cu.sh` | AC-12 (bộ kiểm cũ) |

Duyệt kế hoạch chưa cho phép áp vào kho máy thu. Việc ấy đi cùng chữ ký Cổng Bằng chứng.

- Chờ GT21 gom tin thuê cùng căn vào `main` rồi mới viết mã, vì hai việc cùng chạm bước chấm hạng.
- Nền chưa đo: máy chạy đủ bộ kiểm một lượt trước dòng mã đầu tiên; đỏ thì dừng và báo.
- Hai phép đo cũ chép tay điều kiện hiện tin sẽ đếm dư tin ngừng rao. Không màn nào dùng chúng nên để nguyên.

Trả lời:

```text
Cổng 1.5 tin-s03-ngung-rao: duyệt
```

Kế hoạch đầy đủ: `docs/superpowers/plans/2027-01-02-tin-s03-ngung-rao.md`.
