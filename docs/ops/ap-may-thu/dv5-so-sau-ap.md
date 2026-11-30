# DV5 — số đo sau áp 143 + 145 lên DB máy thu (30/11)

Thuộc hồ sơ `phuong-khong-trai-du-an`; đặt ngoài hồ sơ vì E8 không khai paths làm mọi PR chạm hồ sơ bị xét stale — xem hàng
DV-paths (gộp vào DV8).

Áp theo `_acceptance/phuong-khong-trai-du-an/ap-may-thu/README.md`, sau khi tàu B (#631, squash `d8a680be2`) vào main. Người chạy: dãy N1, dưới khoá `s4`
của đợt (cấp 22:20:49Z, nhả sau lệnh kiểm), từ checkout chính ở main `bedc80c6e` (≥ `d8a680be2`).

## Giờ và lệnh

| Bước | Giờ (UTC) | Kết quả |
|---|---|---|
| Đếm chỉ đọc trước áp (`ap-may-thu/dem.sql`) | trước 22:20 | trái tỉnh 32 · có khu vực 10.148 · Định vị 10.044 · tin S03 10.616 · hàm 143 chưa có |
| 1. Sao lưu (`sao-luu.sh`) | 22:21:08 | xem mục Sao lưu |
| 2. `canh.sh` | 22:21:34 | trống (phút mod 15 = 6) |
| 2. Áp `143_phuong_khong_trai_du_an.sql` rồi `145_giu_nhan_trai_tinh.sql` (`-1`, `ON_ERROR_STOP`) | 22:21:34 | cả hai OK |
| 2. `resolve_offer_fields` toàn S03 | 22:21:34–22:22:15 | 11.287 bản ghi, 431 đổi, 32 giây |
| 2. `pipeline/sql/450_dq_checks.sql` | 22:22:15 | OK |
| 5. Lệnh kiểm sau (`dem.sql` + dòng dq) | 22:22 | đạt — bảng dưới |

## Số thật cạnh số chạy thử

| Chỉ số | Chạy thử (`chay-thu.md`, bản chép 30/11 sáng) | Trước áp | Sau áp | Đích | Kết |
|---|---|---|---|---|---|
| Tin S03 trái tỉnh dự án | 28 → 0 | 32 | **0** | 0 | đạt |
| Đổi sang phường suy ra từ dự án | 20 | 0 | 25 | — | (tổng xử 32 = trái tỉnh trước áp) |
| Về tỉnh của dự án | 8 | 0 | 7 | — | |
| Để trống | 0 | 0 | 0 | — | |
| Tin S03 có khu vực | 9.708 = 9.708 | 10.148 | 10.148 | không đổi | đạt |
| Ô Định vị (một dự án) | 9.605 = 9.605 | 10.044 | 10.044 | không đổi | đạt |
| Kiểm `s03-phuong-trai-du-an` | — | — | `pass` `{"con_trai_tinh":0,"da_xu":{"doi_phuong":25,"ve_tinh":7,"de_trong":0}}` | pass | đạt |
| `resolve_offer_fields` gọi hàm mới | — | không | có | có | đạt |

- Trái tỉnh 32 so với 28 lúc chạy thử: tin S03 mới vào giữa lúc chép DB (sáng 30/11) và lúc áp — đúng biên hồ sơ cho phép; số
  32 đã đếm chỉ đọc trước áp.
- 431 bản ghi đổi ở lượt phân xử gồm phần phân xử còn đợi của tin nạp sau lượt phân xử cuối (chạy thử thấy 349 trên bản chép)
  cộng các tin trái tỉnh; vì phần đợi ấy, 32 giây không so được với số giây của chạy thử.
- Hồ sơ áp không ghi `reassign-areas` hay 300/400 nên không chạy. Cột `area_id` lên cloud theo sync thường, không DDL cloud.

## Sao lưu

Ngoài cây kho, tại máy thu (không rời máy):

| Tệp | Byte | sha256 |
|---|---|---|
| `~/onehub-backups/db/truoc-143-bang-20261130T222108Z.dump` (dữ liệu `sale_offer_records`) | 37.031.177 | `e641c0d0187c9de1d637d29ec32f2f76a5a2acf7a844418b36287ecc99a499a5` |
| `~/onehub-backups/db/truoc-143-luoc-do-20261130T222108Z.dump` (lược đồ, thân `resolve_offer_fields` trước áp) | 770.451 | `f6752228c455d189bdab50e288ea9fedcbf640f5f5ef2ebf94a79bcc7c1cfa3b` |

## Cách lùi còn hiệu lực tới khi nào

- **Đường lùi chính** (`_acceptance/phuong-khong-trai-du-an/ap-may-thu/README.md` bước 4: `canh.sh`, `145-lui.sql` rồi `143-lui.sql`, rồi 450): còn dùng được chừng nào chưa
  có migration nào sau 145 định nghĩa lại `resolve_offer_fields` — `145-lui.sql` trả thân hàm về bản sau 143, `143-lui.sql` gỡ
  lời gọi hàm mới rồi trả cột của tin mang nhãn `du-an-trai-tinh` về `goc` của nhãn (goc đã bị dọn khỏi `areas` thì cột để
  trống thay vì vỡ khoá ngoại). Migration kế chạm `resolve_offer_fields` phải viết lại hai tệp lùi này, hoặc khai đường lùi đã hết.
- **Bản sao lưu dữ liệu** chỉ là đường cuối và chỉ đúng trong khung ngắn sau áp: lượt nạp S03 15′ kế tiếp đã ghi tin mới vào
  `sale_offer_records`, nên khôi phục bảng từ bản 22:21Z sẽ xoá các ghi ấy. Sau lượt nạp đầu tiên, dùng đường lùi chính.
- Chiều tiến còn một giới hạn đã biết: khu vực `goc` của nhãn bị dọn khỏi `areas` làm lượt `resolve_offer_fields` kế vỡ khoá
  ngoại — hàng DV8 (Ngoài-3 của Cổng Bằng chứng) vá bằng migration mới.
