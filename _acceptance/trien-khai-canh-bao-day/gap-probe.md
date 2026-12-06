---
slug: trien-khai-canh-bao-day
at: 2026-12-01T11:20:00Z
verdict: findings
p0: 1
p1: 1
p2: 3
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | contract | Dòng sổ d-4 để máy tự quyết go xoá tệp token Mạnh đã tạo; câu trích ô cơ hội không quyết việc xoá; xoá là không lùi được | Mạnh ký Cổng Phạm vi tưởng câu ô đã quyết; lượt go khi lùi hay diễn tập xoá token anh đã cất, cài lại phải tạo token mới; AC-2 đòi đúng hành vi xoá nên xanh | Dòng sổ mới supersedes d-4 thành Hỏi chỉ-người kho_dao true; AC-2 và bước gỡ đổi theo lối chọn | human-gate1: dòng sổ Hỏi-3 (supersedes d-20261201T105959Z-4), nháp theo khuyến nghị giữ token + --xoa-token; AC-2, E2, thiết kế đã đổi |
| P1 | evals | AC-3, E3 không đo bọc chuyển nguyên argv (--goc, --trang-thai, --thu) sang bộ đẩy dù chạy thử và diễn tập đi qua bọc với các đối số đó | Bọc bỏ argv mà mọi AC vẫn xanh; trên máy thu diễn tập đọc log thật thay bản chép cấy, 0 issue, ghi đè tệp trạng thái thật, lượt khô chạy thật | Ca bọc với --goc X --trang-thai Y --thu, argv con bằng đuôi argv bọc; chiều đỏ bỏ argv gọi «argv» | fixed: AC-3 và E3 thêm ca argv + chiều đỏ «argv»; thiết kế ghi bọc chuyển nguyên đối số |
| P2 | contract | AC-6 không buộc nhịp giả lập lấy từ plist cai vẽ ra | Test cứng nhịp 300 s; chiều đỏ qua tham số riêng không chứng plist → nhịp → độ trễ | GWT ghi nhịp = StartInterval đọc từ plist trong HOME tạm; E6 in nhịp và số phút | fixed: AC-6 và E6 đổi theo |
| P2 | evals | AC-4 không liệt trước các luật của docGoiTin | Bộ đọc workflow thiếu một luật mà bộ ca cũng sót đúng luật đó; so ngang hàng vẫn bằng | Ma trận N luật viết trước trong contract, E4 đòi N dòng có tên | fixed: AC-4 liệt mười luật đọc từ gui.mjs ở nhánh #636; E4 đòi 10 dòng có tên luật |
| P2 | design | Diễn tập mở issue s03 thật trong khi job 5′ thật vẫn chạy và đọc cùng khoá issue | Job thật thấy khoá s03 mở khi điều kiện thật xanh, đóng issue diễn tập sớm; số trên máy thu sai mà giả lập không bắt | Hồ sơ áp tạm dừng job thật hay dùng khoá riêng; AC-7 hỏi thêm | fixed: thiết kế và AC-7, E7 đòi tạm dừng job thật (bootout) trong bước (2)–(3) rồi nạp lại |
