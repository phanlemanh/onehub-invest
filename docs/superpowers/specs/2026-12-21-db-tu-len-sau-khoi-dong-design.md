# HT73 DB máy thu tự lên sau khởi động

Nguyên nhân và chứng cứ: `docs/research/db-khong-tu-len-1712.md`.

## 1. Lựa chọn

| Cách | Sửa tận gốc | Đụng gì | Kết luận |
|---|---|---|---|
| Nâng Lima 2.2.0 → 2.3.1 bằng Homebrew | có, bản vá của chính Lima | một gói; không đổi plist, không thêm mã | **chọn** |
| Tác vụ launchd riêng dọn tệp cũ rồi gọi lại colima | có | một plist mới, một script phải giữ mãi, trùng với bản vá có sẵn | dự phòng khi 2.3.1 không chạy được |
| Đổi `KeepAlive` thành luôn chạy lại | không: tiến trình lạ còn sống thì lỗi mãi | plist Homebrew, bị ghi đè | loại |
| Đặt `colima stop --force` trước mỗi lần khởi động | có, nhưng giết nhầm chương trình lạ | plist | loại |

## 2. Thử trước ở đâu

Trên M5, trong một máy ảo nhỏ tách hẳn (1 nhân, 2 GB, `COLIMA_HOME` và `LIMA_HOME` riêng), dùng Lima 2.3.1 giải nén vào thư mục riêng. Không nâng gói của
M5 và không khởi động lại colima của M5: ở đó đang có hơn hai mươi container của việc khác.

Phép thử dựng máy ảo bằng 2.2.0, nạp một bảng, giết đột ngột tiến trình giữ máy ảo (giống máy sập), ghi số của một tiến trình lạ vào hai tệp, rồi:

1. 2.2.0 khởi động: phải hỏng đúng dòng lỗi 17/12.
2. 2.3.1 khởi động: phải lên, bảng còn nguyên, tiến trình lạ còn sống.
3. Dừng, quay về 2.2.0: phải lên, bảng còn nguyên. Đây là đường lùi.

## 3. Áp trên Mac mini

Một script có rào, `rang/ap-mac-mini.sh`. Mặc định chỉ in kế hoạch. Các bước: tải sẵn gói khi DB còn chạy → soát rào → dừng colima → chép nhanh thư
mục máy ảo (bản sao APFS, không tốn chỗ) → nâng Lima → đặt lại dấu vết 17/12 → để launchd nạp lại tác vụ → chờ DB → so số dòng trước và sau.

Đây cũng là phép đo thật mà không phải khởi động lại máy: đường mã của Lima và launchd giống lúc đăng nhập. Khác một điểm: không có lần khởi động
máy thật, nên lần khởi động lại kế tiếp là phép chứng cuối.

Sau bước này colima do launchd giữ, nên lệnh kiểm của HT7 đo được chiều xanh.

**DB đứng bao lâu.** Colima lên mất 14–21 giây (bốn lần đo trên Mac mini). Ước cả chuỗi khoảng 2 phút, chưa đo; số thật lấy từ lần thử ở M5. Trần 10
phút: quá thì lùi.

**Lùi.** Bản 2.2.0 còn nguyên trong `/opt/homebrew/Cellar`: trỏ lại liên kết `limactl` về bản ấy, dọn hai tệp số cũ, khởi động. Đĩa hỏng thì dùng bản sao
chép ở bước trước.

## 4. Bảng phủ ca

| Trạng thái để lại | Lima | Kết quả | Tiêu chí |
|---|---|---|---|
| tệp số trỏ tiến trình lạ còn sống | 2.2.0 | hỏng (đối chứng) | AC-1 |
| như trên | 2.3.1 | lên, tiến trình lạ nguyên | AC-1, AC-4 |
| tệp số trỏ tiến trình đã chết | 2.3.1 | lên | AC-1 |
| dừng sạch | 2.3.1 → 2.2.0 | lên (đường lùi) | AC-2 |
| máy ảo đang chạy | — | script áp không đụng khi thiếu một rào | AC-3 |
| khởi động máy thật | 2.3.1 | đo ở lần kế tiếp | ngoài phạm vi, Đường đo |
