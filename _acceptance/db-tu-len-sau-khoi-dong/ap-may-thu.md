# Áp HT73 lên Mac mini

Nháp. Chỉ chạy sau khi có chữ ký Cổng Bằng chứng và lời riêng của Mạnh.

## 1. Khung giờ

Bộ nạp S03 chạy mỗi 15 phút từ 7:00 tới 22:45; nửa đêm có lượt nạp Zalo; 5:30 có lượt nạp S06. Đề xuất: 23:00–23:40 hoặc 1:30–4:30, khi `s4` rỗng và không có DB lượt nào
đang chạy trong Docker. Cổng nhận tin S03 ghi bản thô ra đĩa, không cần DB, nên không mất bài. Đồng bộ cloud và lượt thu đuôi S06 rơi vào khung thì
hỏng một lượt rồi tự chạy lại.

## 2. Lệnh áp

```bash
brew fetch lima                                                              # tải trước, DB còn chạy
bash _acceptance/db-tu-len-sau-khoi-dong/rang/ap-mac-mini.sh                 # chỉ in kế hoạch và soát điều kiện
bash _acceptance/db-tu-len-sau-khoi-dong/rang/ap-mac-mini.sh --ap            # áp thật
```

Bước bên trong: `colima stop` → chép `~/.colima/_lima` bằng `cp -cR` → `HOMEBREW_NO_INSTALL_CLEANUP=1 brew upgrade lima` → đặt dấu vết 17/12 →
`launchctl bootout` rồi `bootstrap` tác vụ `sh.brew.colima` → chờ DB → so số dòng.

## 3. Số chạy thử

Chưa có. Lấy từ E1, E2: số giây DB ngừng khi nâng và khi lùi.

## 4. Sao lưu trước

- Bản sao lưu DB hằng ngày ra SSD, dưới 24 giờ, script tự soát.
- Bản chép thư mục máy ảo lúc đã dừng. Giữ tới khi Mạnh cho xoá.

## 5. Lùi

Quá 10 phút DB chưa trả lời, hoặc số dòng lệch: dừng colima, trỏ `/opt/homebrew/bin/limactl` về `Cellar/lima/2.2.0`, chuyển `ha.pid`, `vz.pid` ra chỗ khác, khởi động lại.
Đĩa hỏng thì thay thư mục máy ảo bằng bản chép ở mục 4. Báo GS và Mạnh, không thử lần hai trong đêm.

## 6. Kiểm sau

```bash
limactl --version
launchctl list sh.brew.colima
bash scripts/check-db-autostart.sh live
node scripts/check-freshness.mjs
```

`live` còn đỏ ở nhãn colima cũ tới khi HT7 gộp.
