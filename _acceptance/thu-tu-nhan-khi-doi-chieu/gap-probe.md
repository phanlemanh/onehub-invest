---
slug: thu-tu-nhan-khi-doi-chieu
at: 2027-01-01T15:08:18Z
verdict: findings
p0: 0
p1: 3
p2: 2
---

# Phản biện ngữ cảnh sạch

Người đọc: một tác tử con chỉ đọc thiết kế, hợp đồng nháp, phép đo, sổ quyết định và bài học hồ sơ trước. Giờ ở đầu tệp là lúc ghi tệp này.

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | evals E4 | Không đòi hai bên thật sự khác thứ tự trước khi so màn | Hai bên trùng thứ tự nên HTML giống nhau là đương nhiên | Ép khác thứ tự rồi mới so | fixed: E4 đỏ khi hai dãy trùng thứ tự |
| P1 | design, evals E1 | Công tắc của Postgres không chọn được giữa hai chỉ mục; chưa nói chạy trên kết nối nào | Ca đỏ mãi rồi bị nới, hoặc công tắc đặt ở kết nối khác nên không đo gì | Hạ xuống hai cách đọc, dùng chung kết nối, bản bỏ thứ tự phải khác ngay trong lượt | fixed: E1, E2 và thiết kế mục 5 |
| P1 | evals E3 | So với main là mốc di động, số 13 ca ghim cứng [chin-phep-do-cu-do-san#F1] | Gộp xong thì phép so rỗng; hồ sơ khác thêm ca thì đỏ oan | Ghi mã băm lúc chấm; số ca từ 13 trở lên | fixed: E3 |
| P2 | evals E3 | Không khoá thống kê tự động lúc chứng | Lệnh ép không đổi cách đọc, phép đo thỉnh thoảng đỏ | Tắt thống kê tự động trong DB lượt, in kế hoạch | fixed: E3 |
| P2 | decisions, design | Nói «đã liệt hết» trong khi mới đọc một thư mục [sua-phep-do-e11#F2] | Người duyệt tin đã quét hết | Đọc nốt, ghi đúng phạm vi | fixed: lần đọc đầu còn sót `docThe`, lượt đo 01/01 23:52 bắt được; nay liệt theo đúng 16 tệp ca NB2-AC-2 đọc, thiết kế mục 2 và 4 |
