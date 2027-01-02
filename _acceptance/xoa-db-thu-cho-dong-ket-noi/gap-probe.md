---
slug: xoa-db-thu-cho-dong-ket-noi
at: 2027-01-02T04:05:03Z
verdict: findings
p0: 0
p1: 3
p2: 2
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | evals E4 | Không đếm DB sót; số ca chỉ so mốc | Bước xoá bị nuốt lỗi, hoặc ca tự bỏ qua, mà E4 vẫn xanh | Liệt kê DB cuối lượt, mỗi tệp phải thấy DB thử của nó | fixed: bon-tep.sh đếm DB sót, đối chứng phép liệt kê, mỗi tệp thấy ít nhất một DB |
| P1 | evals E5, design | Phải sửa máy chủ giả của hồ sơ khác; nhánh đọc lỗi không có phép đo; đọc và xoá chung một kết nối | Kết nối đứt lúc đọc thì DB sót | Ca lỗi khác, ca qua dong() | fixed: đổi sang cách không đọc số phiên, hai câu hai kết nối, hồ sơ cũ không sửa dòng nào; E6 có ca lỗi khác và ca dong() |
| P1 | AC-2, E2 | Hạn mặc định không được đo; nhiều DB cùng kẹt không xét | Ba DB quên đóng, tiến trình thoát giữa chừng thì sót | Đo hạn mặc định, ca ba DB | fixed: E2 đo đúng hạn thật 4,5 tới 7 giây, E6 có ca ba DB, design ghi giá 5 giây mỗi DB và vì sao không hạn nào cắt ngang |
| P2 | evals E1, E2, E3 | Mẫu tên ca khớp 0 ca vẫn thoát 0 | Đổi tên ca thì đạt mà chưa đo gì | Ép số phép viết trước | fixed: that.mjs đòi đúng số phép, in dòng đếm |
| P2 | decisions, design | Không nêu lối để Postgres tự chờ | Duyệt xong mới có người chỉ ra, phải mở lại thiết kế | Thêm lối ấy vào bảng | fixed: kiểm mã nguồn Postgres 17 rồi chọn chính lối này |
