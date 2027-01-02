# Tờ áp: LC3 kiểm luật cấu trúc hằng đêm

Người áp giữ khoá `s4` trên máy thu. Không migration, không đổi launchd, không khởi động lại dịch vụ nào.

## 1. Lệnh áp

Gộp PR vào `main` là áp:

```bash
git -C ~/dev/onehub-invest pull --ff-only origin main
```

Lượt đo mỗi giờ kế tiếp sau 06:00 giờ Việt Nam tự ghi tám dòng của ngày ấy vào `dq_check_results`. Muốn có số ngay thì chạy tay một lần:

```bash
cd ~/dev/onehub-invest/pipeline && node do-luat-danh-ba.mjs --ghi-lai
```

## 2. Số chạy thử

Bản chép DB máy thu lấy lúc: 2026-12-30T06:27:58.666Z
Mã ở commit: fea65e1d4c2638e60d160556b85032797f240d08

| Luật | Ngày 30/12 | Chạy thử | Tăng so với 30/12 ở đâu |
|---|---|---|---|
| L1 | 3 | 3 | |
| L2 | 26 | 27 | Cặp «The Sóng»: hai dự án gốc trùng tên, một tên lưu kiểu dấu rời nên câu đếm ngày 30/12 bỏ sót. Danh bạ không thêm vi phạm. |
| L3 | 4 | 4 | |
| L4 | 41 | 41 | |
| L5 | 5 | 5 | |
| L6 | 19 | 19 | |
| L7 | 5 | 5 | |
| L8 | 0 | 0 | |

Số trên máy thu đếm ở lúc khác nên có thể khác số chạy thử. Phép kiểm ở mục 5 so với câu đếm chạy ngay sau đó, không so với bảng này. L8 khác 0, hay có tin trỏ nút
đã nghỉ, thì báo đỏ ngay đêm đầu; các luật còn lại báo vàng.

## 3. Sao lưu trước

Việc áp chỉ thêm dòng vào một bảng. Chép bảng ấy ra trước:

```bash
docker exec one-invest-db pg_dump -U oneinvest -d oneinvest -Fc -t dq_check_results > ~/.local/share/onehub/sao-luu-lc3-dq_check_results.dump
```

## 4. Cách lùi

1. Hoàn commit gộp bằng một PR rồi kéo `main`: từ lượt đo kế không còn dòng mới, khối trên trang Chất lượng biến mất.
2. Các dòng đã ghi vô hại, nhưng bảng «Kiểm chất lượng» sẽ hiện chúng tới khi quá bảy ngày. Muốn mất ngay thì xoá trên máy thu. Đây là xoá dữ liệu, cần lời riêng của Mạnh:

```sql
DELETE FROM dq_check_results WHERE entity = 'danh-ba' AND check_name LIKE 'luat-danh-ba:%';
```

## 5. Lệnh kiểm sau

Chạy trên máy thu sau lượt đo đầu, trong lúc còn giữ khoá:

```bash
bash _acceptance/kiem-luat-cau-truc-hang-dem/probes/may-thu.sh
```

Đạt khi đủ tám dòng của hôm nay, không dòng nào không đo được, và số bằng câu đếm độc lập. Lệch thì dừng và báo, không sửa cho khớp. Sau lượt đồng bộ kế, mở
`/ops/quality` trên máy chủ: khối «Luật cấu trúc danh bạ» có đúng tám số ấy.
