---
slug: db-thu-nguon
at: 2026-12-04T19:19:01Z
verdict: findings
p0: 0
p1: 4
p2: 1
---
## Findings
| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | evals | Không ghim rằng test docker giả không đọc tệp vai máy thật | Sau khi GS thêm dòng nguồn vào hai-may.env của M5, ca DN-AC-1 và DT- đọc tệp thật và đỏ giả trên máy chấm | Ca HOME có tệp vai máy mang oneinvest_khac, log docker không có nó; đối chứng bỏ HAI_MAY_ENV tạm thì đọc | fixed: ca DN-AC-1 «test không đọc tệp vai máy thật» kèm đối chứng; E1 expected ghim |
| P1 | design | Trục nguồn gộp «tệp vắng» với «tệp có mà không có dòng» | Đọc tệp vắng dưới set -e thoát khác 0, mọi db-thu trên CI gãy | Ca HAI_MAY_ENV trỏ tệp không tồn tại: exit 0, dump đọc oneinvest, stderr không «No such file» | fixed: ô «tệp vắng» vào bảng phủ ca, lời AC-1 và ca DN-AC-1 |
| P1 | contract | Không chặn đích trùng nguồn | db-thu.sh oneinvest_may_thu trên M5 dropdb chính bản chép máy thu | Đích trùng nguồn (cả --xoa) thoát 2 trước mọi lệnh docker; đối chứng đích khác có gọi docker | fixed: db-thu.sh chặn đích trùng nguồn; AC-3, E3 và ca DN-AC-3 |
| P1 | evals | E5 không ghim đối chứng chỉ đi đường một DB và không ghim dọn bản chép | Bản mẫu dùng chung mang dấu đúng mà thiếu thống kê, hoặc đĩa M5 giữ bản chép sót | Đếm DB tiền tố probe sau lượt bằng 0; đối chứng chỉ gọi đường một DB | fixed: that.sh đếm sót ở cuối, đối chứng chỉ đường một DB (chú thích ghim); AC-5, E5 expected |
| P2 | evals | Fixture tệp vai máy không theo khuôn shell env thật | GS ghi giá trị trong nháy hay có export, db-thu thoát 2 hoặc đọc nhầm dòng chú thích | Tệp có VAI=, dòng chú thích, nháy kép; export với nháy đơn và CRLF đều đọc oneinvest_may_thu | fixed: script nhận export và bỏ CR; ca DN-AC-2 khuôn shell env |
