---
slug: soat-dong-bo-cloud-xanh-lai
at: 2026-12-27T07:15:58Z
verdict: findings
p0: 1
p1: 4
p2: 0
---
## Findings
| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | evals, decisions, contract | Hỏi-1 hứa mỗi ca có bản phá, nhưng mục chấm chỉ có chiều đỏ cho hai trong 12 ca bộ soát đồng bộ; công tắc mặc định đổi không có mục đo [giau-ten-tho-khi-chay-dev#F1] | Bước chép làm rơi bảng hay sáu bảng Người vẫn tắt, ca soát trên tập rỗng mà vẫn xanh | Ma trận 23 ca, mỗi ca một bản cấy lỗi và câu lỗi; in số dòng của sáu bảng Người | fixed: đọc lại tệp, 10 trong 12 ca đã có đối chứng đỏ sẵn; thêm cho fail, overlap, so-ghep; ma trận ở design §5b, mục chấm E3b, bảng Người 0 dòng là đỏ |
| P1 | contract, decisions | Không có nhánh cho ca hoá ra là lỗi thật | Hàng không đạt được mà cũng không được sửa đường đẩy, người làm bị đẩy tới sửa thước cho xanh | Ca lỗi thật phải đỏ đúng câu, mang mã hàng sửa, đếm riêng | fixed: vế mới ở AC-9 và E9b; gặp thì dừng và hỏi lại, ghi ở Notes |
| P1 | design | Hai dòng ghi «không nới» mà thật ra nới: mọi trigger tự bị bỏ, khoá ngoại bị bỏ không có trong bảng | Trigger chặn dữ liệu riêng tư mới bị bỏ mà bộ soát vẫn xanh | Danh sách viết trước, tên ngoài danh sách thì đỏ | fixed: danh sách viết trước cho cả hai, AC-2 đổi, test nhanh bắt trigger lạ; dòng trigger ghi «có nới» vì danh sách dài từ 3 lên 18 |
| P1 | contract, evals, design | Lời «giữ nguyên ngưỡng» chọi với bảng; không có cách ghép chỗ đổi với bảng [che-ten-nguon-trong-chu-bai#F1] | Một phép so đổi từ «đúng bằng» sang «chứa» mà vẫn qua | Bảng máy đọc được, cây phá thứ năm | fixed: probes/bang-truoc-sau.json, số chỗ đổi bằng số dòng khai, cây phá thứ năm ở E10; các dòng nới ghi «có nới» và nêu ở Hỏi-1 |
| P1 | evals, contract, design | 16 bảng thêm sau chỉ đo bằng chữ có mặt trong tệp lệnh | Thu quyền nhầm bảng hay cấp lại sau khi thu thì vẫn xanh | Chạy tệp lệnh trên cụm dùng một lần rồi hỏi quyền từng bảng | fixed: AC-5 và E5b đo quyền thật của hai vai công khai, thêm hai ca đỏ; ghi rõ phép này không chứng cloud thật |

Ngoài trần năm phát hiện, người phản biện nêu ba chỗ hở nhỏ, đều đã sửa: lý do loại hướng hai (dòng sổ 10), 60 giây không kể lúc dựng cụm (AC-8), DB dùng chung không bị ghi chưa có phép đo (AC-6, E6).
