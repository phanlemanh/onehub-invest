# HT98 dò xã cũ nhanh hơn: kế hoạch thi công

**Mục tiêu:** bước dựng tin S03 bớt ít nhất 60 giây một lượt trên M5, kết quả không đổi một ô.
**Thiết kế:** `docs/superpowers/specs/2026-12-25-do-xa-cu-nhanh-design.md` · **Hợp đồng:** `_acceptance/do-xa-cu-nhanh/contract.md` (duyệt 25/12). Hạng T2, không có Cổng 1.5.
**Cách làm:** viết tuần tự trong phiên này; việc sau cần việc trước.

- [x] Việc 1: phép kiểm `pipeline/lib/do-xa-cu.test.mjs`. Hàm cũ chép nguyên văn kèm băm, từng luật có giá trị viết trước, mọi tên xã cũ thật nhân 25 khuôn, sáu bản hỏng (AC-3). Phải đỏ trước khi thay hàm.
- [x] Việc 2: thay `matchXaCuCoTienTo` trong `pipeline/lib/dvhc.mjs`, giữ nguyên chữ ký. Phép kiểm của việc 1 xanh.
- [x] Việc 3: thước trên bản chép DB máy thu (`probes/may-thu.sh`, `probes/px1-do.sh`), lệnh kiểm sau khi gộp (`probes/sau-gop.mjs`) (AC-1, AC-2, AC-4, AC-5, AC-6, AC-7).
- [x] Việc 4: chạy các thước trên M5, ghi `ap.md` bằng số vừa đo, phép kiểm `probes/tai-lieu.sh` (AC-7).
- [ ] Việc 5: lấy main khi giám sát gọi, chấm, trình Cổng Bằng chứng. Gộp sau buổi áp GT17.

## Điều dễ sai

- Bài gọi hai tên: tên dài nhất trên cả bài thắng, không phải tên đứng trước. Khuôn ghép hai tên và bản hỏng «dừng ở chỗ đầu tiên» giữ điều này.
- Hai tên cùng độ dài trỏ hai xã thì để trống, kể cả khi bài còn nêu một tên ngắn hơn.
- Chữ kiểu Unicode đứng sát tên được tính là chữ.
- Bộ nạp dùng mã ở `main` ngay lượt kế: gộp là áp, nên chụp khu vực trước khi kéo main.
