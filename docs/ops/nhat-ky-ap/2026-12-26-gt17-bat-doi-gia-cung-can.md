# 26/12/2026 — áp GT17 bật đổi giá cùng căn lên máy thu

Hồ sơ `_acceptance/bat-doi-gia-cung-can` (lệnh, ngưỡng, cách lùi: `ho-so-ap.md`). Lời cho phép: chữ ký Cổng Bằng chứng 24/12 và «Cho phép cả ba»
của Mạnh lúc 07:00:33 ngày 26/12 (ngưỡng Căn giá tốt 3%, tạm dừng đẩy cloud, `docker exec` và ghi DB `oneinvest` tối 26/12). Mã `main` `39f0e333a`.

| Lúc (giờ VN) | Việc | Kết quả |
|---|---|---|
| 21:30:00–21:34:18 | sao lưu, chép phát biểu | mã 0, bản `20261226T143000Z` |
| 21:39:13 | lịch đẩy cloud tắt thật (ZV) | không còn lịch, không tiến trình đẩy |
| 22:08:29 | đo lúc chưa bật, sau lượt nạp 22:00 | ba `BATBIEN` = 0 |
| 22:08:44–22:17:36 | chặng một: 176, gom hai tầng, nạp 521 giây, kiểm | `kiem-luot.sh` XANH, ba `BATBIEN` = 0 |
| 22:17:53–22:26:45 | chặng hai: đổi giá, nạp 526 giây, kiểm | `kiem-luot.sh` XANH, ba `BATBIEN` = 0 |
| 22:26:58–22:29:49 | `sau-ap.sh` trên bản chép | XANH, bản chép đã xoá |
| 22:33:38–22:51:09 | lượt đẩy cloud đầu tiên sau khi ZV bật lại lịch | mã 0, 2.318.816 dòng, 32 bảng, 1.051 giây; bước tráo 188 giây, như các lượt trước khi áp trong ngày (178–214 giây) |

| Số | Chưa bật | Chặng một: thật / mong đợi | Chặng hai: thật / mong đợi |
|---|---|---|---|
| tin S03 sống | 18.404 | 23.192 / 23.156 (+0,16%) | 22.925 / 22.895 (+0,13%) |
| tin từ hai bài trở lên | 13.633 | 16.641 / 16.590 (+0,31%) | 16.464 / 16.415 (+0,30%) |
| tin bán S03 trên Căn giá tốt | 681 | 731 / 719 (+1,69%, ngưỡng 3%) | 718 / 708 (+1,43%, ngưỡng 3%) |
| tin S03 thấy được trên cổng Invest | không đo | không đo | 6.237 / 6.334 (−1,53%) |
| tin có đổi giá trong lịch sử | 0 | 0 | 175 |
| dòng lịch sử giá | 229 | 229 | 480 |
| cặp tin chỉ khác giá | không đo | không đo | 0 |

- **Sự cố nhỏ:** script bọc của phiên áp hỏng cú pháp ngay sau lượt nạp chặng một, nên mã thoát chung của lượt nạp ấy không ghi được. Cả sáu bước trong nhật ký đều mã 0 và `kiem-luot.sh` ra XANH;
  hai lệnh kiểm chạy tiếp ngay sau đó. Dữ liệu không bị chạm.
- **Bước tráo chậm không do GT17:** 11 lượt đẩy liền trước buổi áp, cùng ngày, đều mất 178–214 giây ở bước này, khi hai công tắc còn tắt; lượt sau khi áp 188 giây. Cả hai phía đều quá ngưỡng cảnh báo 75 giây.
- **Tắt khi cần:** mục 2 và 3 của `ho-so-ap.md` (tắt `doi-gia` trước, rồi `hai-tang`, một lượt nạp).
