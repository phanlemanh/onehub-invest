---
slug: job-step-gio-dong-ho
at: 2026-12-17T10:30:00Z
verdict: findings
p0: 1
p1: 3
p2: 1
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | contract | Dòng sổ d-20261217T084549Z-6 ghi «mot-loi», nhưng lối khác (viết tên trơn, kê vào sổ TEP_NHAC, nâng số đếm 17 lên 18) không chết, chỉ tốn thêm một sửa. Ghép tên job lúc chạy là đi vòng quanh rào đã ký PL34-AC-4. Cùng lớp với [data-api-day-cong-khai-tu-main#F1] và [cong-anh-khong-giu-du-lieu#F2]. | Mạnh duyệt mà không biết có một rào đã ký bị né; sau này tệp bọc đổi, bộ đếm không kéo bộ test mới chạy lại; E7 ghim đúng con số của việc né. | Thay d-6 bằng dòng sổ mới, hoặc bỏ ghép tên và kê vào sổ. | fixed: bỏ ghép tên, kê scripts/job-step-gio-doc.test.mjs vào TEP_NHAC, số đếm 17 → 18 theo lệ (GT0 16 → 17); dòng sổ d-20261217T085208Z-7 thay d-6 với căn cứ là chú thích sổ TEP_NHAC; E7 và AC-6 sửa theo |
| P1 | evals | E1 không nói giờ khởi làm tròn xuống giây, mà luc chỉ có độ phân giải giây. | Giờ khởi 10:00:00.700, bước xong 10:00:02.750, luc 10:00:02 nhỏ hơn giờ khởi + 2 nếu so không làm tròn; ca đỏ khi mã đúng. | Ghi rõ floor giờ khởi; chạy 20 lần liên tiếp. | fixed: mã đã floor giờ khởi, ceil giờ xong; E1 ghi rõ; 20 lần chạy liên tiếp 17/12 đều xanh |
| P1 | contract | Không eval nào chứng mọi dòng ghim của lượt nhanh (kể cả nhánh đụng khoá của buoc_nhanh) mang luc; lệnh kiểm sau không phân biệt lượt mới với lượt cũ. | buoc_nhanh ghi dòng ghim theo đường khác dòng echo đã sửa; log lượt nhanh thiếu luc mà mọi eval vẫn xanh; kiểm sau báo đạt khi bộ đo chấm nhầm lượt cũ. | Ca chạy tệp bọc thật ở lượt nhanh khẳng định đuôi luc; kiểm sau so luc với giờ kéo main. | fixed: thêm ca JSG-AC-1 «một bộ ghi» (đúng một dòng mã in dòng ghim, ở job_step_ghi; buoc_nhanh, truoc-lan-claude, doc-gop-hang-ngay đều gọi nó) có chiều đỏ; E2 nêu JST-AC-7 và JST-AC-9 chạy tệp bọc thật ở lượt nhanh gồm nhánh đụng khoá; design doc §3 kiểm sau so luc với giờ kéo main và so số bước bộ đo in với số dòng đếm bằng awk |
| P1 | evals | E10 so với đỉnh origin/main thay vì mốc tách nhánh; paths của E6 và E10 quá rộng nên mọi lần main dịch lên đều làm hai ô cũ. | Chấm trên M5 sau khi main có PR khác: E10 đỏ, liệt tệp của main là ngoài danh sách; mất một lượt ghim. | So với git merge-base origin/main HEAD; thu hẹp paths. | fixed: JSG-AC-6 so với merge-base; paths E10 thu về scripts/, pipeline/cron/, ap-may-thu của s03-tran-thoi-gian-luot-nap, evals.yaml của job-step-ghi-thoi-luong; paths E6 thu về sáu vùng chứa bộ đọc dòng ghim. Thứ tự sau ký giữ: sửa E5 cũ rồi mới ghim lại |
| P2 | evals | Lưới AC-4 không bắt bộ đọc tách cột theo token ($NF, at(-1), endsWith) và nhóm nhanh (\d+)$. | Một bộ đọc lấy $NF làm cột nhanh đọc phải chuỗi ISO, đếm sai, lưới vẫn xanh. | Thêm họ token và nhóm \d vào lưới, mỗi họ có mẫu đỏ và mẫu đúng. | fixed: thêm họ token (trên dòng nói về dòng ghim) và mẫu nhanh (\d+)$; ma trận tám mẫu đỏ, năm mẫu đúng (gồm biến nhánh git tên nhanh); design doc §2.2 kê cách lấy cột nhanh của các bộ đọc |
