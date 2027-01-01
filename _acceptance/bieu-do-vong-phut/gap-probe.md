---
slug: bieu-do-vong-phut
at: 2027-01-01T02:09:00Z
verdict: findings
p0: 1
p1: 4
p2: 0
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | decisions, contract | Hình đặt số chữ hiện cạnh đích vốn tính tới lúc đủ ảnh; câu mô tả hứa cả hai số | Chữ hiện còn 8 phút, ảnh vẫn 3 giờ, người xem tưởng đã đạt đích | E7 thêm câu về đích và chiều đỏ bỏ câu ấy | fixed: đổi câu mô tả, AC-7, E7, chú giải trên bản mẫu. Việc làm đường chữ trước giữ là cách làm theo phán của giám sát 30/12, nêu ở mục «sẽ KHÔNG» của thẻ; người phản biện chấm P0 vì cho rằng phải hỏi người |
| P0 | contract, evals | E10 chỉ đạt được sau khi áp, mà áp sau chữ ký; bước hằng ngày tự ghi ngay khi mã vào main | Hồ sơ tới Cổng Bằng chứng không có số thật, hoặc DB máy thu đổi mà chưa có lời áp | E10 chạy trên bản chép trước cổng; E4 ca chưa dựng lại thì 0 dòng | fixed: E10 dời sang bản chép ở M5, thêm bước sau-ap; bước hằng ngày đứng yên tới khi lệnh dựng lại chạy |
| P1 | design, evals | Dòng tạm tính có thể kẹt mãi khi bước đo đứng lâu; việc chốt số không có phép đo | Đứng mười ngày thì ngày cuối giữ mãi số đẹp giả; gỡ 20 tin thì số đã chốt đổi mà không phép nào đỏ | E4 ca đứng 3 và 10 ngày; E1 ca gỡ 20 tin | fixed: lượt kế tiếp bù mọi ngày thiếu hay chưa chốt; thêm ca và chiều đỏ |
| P1 | evals | Số thiếu bài và vạch công tắc thử trên dữ liệu viết tay | Lệnh tính trung vị sai hay khoá công tắc thật khác mà phép đo vẫn xanh | E1 đo số bài bằng lệnh thật; E6 dùng hàm đổi công tắc thật | fixed: viết lại E1, E3, E6; công tắc ảnh công khai chưa có trong main nên dời cùng số đủ ảnh |
| P1 | design, contract, evals | 10% không có mẫu số; tuổi đếm tin muộn khác nhau giữa ngày dựng lại và ngày đo thường | Người viết mã và phép đo hiểu khác nhau; dấu ở ngày cũ dày hơn ngày mới một cách giả tạo | E1 đẳng thức bốn nhóm; E3 ba bộ ba biên | fixed: định nghĩa bốn nhóm, công thức ở AC-3, sau phán của giám sát 01/01 tin muộn đếm tới 28 ngày tuổi cho cả hai loại ngày, số và tỉ lệ hiện sẵn nên bỏ vòng rỗng |
