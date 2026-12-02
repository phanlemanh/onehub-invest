# Số nền: hai ngày tin S03 lên chậm (25/11, 29/11)

Tra 03/12 bằng nhật ký cloud-sync và một câu đọc nhẹ. Mốc đăng → hiện tính không chờ nhãn, p50: 25/11 290 phút, 29/11 239 phút; ngày thường
62–74 phút (24, 26–28, 30/11, 01–02/12).

| Ngày | Lượt xong | Lượt hỏng | Khoảng không có lượt nào xong (giờ VN) |
|---|---:|---|---|
| 25/11 | 17 | 18 scan, 1 stage | 701 phút, từ 05:57 |
| 29/11 | 11 | 25 swap, 2 stage | 418 phút từ 28/11 23:38; 618 phút từ 08:29 |
| để so: 26/11 | 30 | 1 stage | 75 phút |

Nguyên nhân: lượt đồng bộ cloud hỏng liên tiếp. Bước dựng tin vẫn đều: đa số giờ ban ngày dữ kiện có sau khi đăng 12–30 phút; tin đăng lúc
đó phải chờ lượt đồng bộ, tin càng đăng sớm càng chờ lâu (25/11 09h chờ trung vị 446 phút, 18h 44 phút).

Không do bước dựng tin nên không phải số nền của TT3. Ngoại lệ nhỏ: 25/11 tin đăng 00–04h chờ dữ kiện 167–422 phút (3 tin), và 21h một tin
7.200 phút; chưa tra.

Lý do hỏng trong nhật ký: 25/11 cả 18 lượt scan dừng vì bộ chặn tầng A trúng ở `sale_offers.street_raw`; 29/11 cả 25 lượt swap bị cổng quản
trị cắt (524).
