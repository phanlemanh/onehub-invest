---
slug: anh-tin-cong-khai
at: 2026-12-02T04:05:00Z
verdict: findings
p0: 1
p1: 4
p2: 0
---
## Findings
| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | design | Dòng sổ giữ sổ kiểm ảnh chỉ ở máy thu ghi nguồn mục-tiêu nhưng câu trích nói về bảng media, không quyết sổ kiểm mới; lối sync cột không lộ còn sống và chạm quyết định Ops từ xa | Mạnh ký vì tưởng luật cũ đã quyết; chạy thật Ops từ xa không thấy vì sao ảnh bị loại, đổi ý phải mở lại vòng T3 | Dòng chỉ-người supersedes thành Hỏi ở thẻ | human-gate1: Hỏi-5 (sổ dòng mới supersedes dòng sổ kiểm; design §4, contract Out of scope) |
| P1 | design | Ảnh lỗi tạm (loi_model, đẩy lỗi) bị bỏ vĩnh viễn vì luật chọn bỏ mọi ảnh đã có dòng sổ kiểm | Lỗi mạng hay hạn mức ở lượt thật làm ảnh mất im lặng, phủ tụt dưới 80% mà E4, E5 vẫn xanh | Ma trận xét lại trong E5 | fixed: design §3.2 tách kết luận và lỗi tạm; AC-5/E5 thêm ma trận xét lại (đẩy lỗi, loi_model xét lại; giay_to, lo_nguon, qua_nho không) |
| P1 | contract | Khoá công khai media_key lên cloud và API nhưng không AC nào đo nó không suy được từ khoá hay URL nguồn | Dùng lại media.media_key hay băm URL CDN; ai có URL nguồn băm ra khớp khoá trên API, lộ xuất xứ | Ma trận so khoá với media_key, băm URL, sha nội dung + chiều đỏ | fixed: AC-5/E5 thêm ma trận khoá công khai và chiều đỏ gán bằng media.media_key nêu tên cột; design §3.1 ghi 16 byte ngẫu nhiên |
| P1 | contract | Luật chọn ảnh hai nghĩa (ảnh đầu hay ảnh nhỏ nhất có tệp) và ca hai tin chung một ảnh chưa nói số dòng media_public | Mã và test cùng chọn sai vẫn khớp; tin thứ hai đếm đã xét mà không ảnh | Chốt một câu; ô hai tin chung ảnh ra hai dòng | fixed: design §1, §3.2 và AC-2 chốt: ảnh nhỏ nhất có tệp qua cổng, xét tối đa 3 ảnh mỗi tin; hai tin chung ảnh ra hai dòng một tệp một lần gọi model (AC-5/E5) |
| P1 | evals | Vế giấy tờ lọc hết dựa mắt người nhưng không eval nào ghi kết quả soát; E8 xanh với mọi tỉ lệ, không assert trang đủ 200 mục | Không ai mở trang hoặc trang chỉ có ảnh bị loại; Cổng Bằng chứng ký với vế lọc hết không có số | Eval chấm kết quả soát; E8 assert trang đủ mục | fixed: AC-8 đòi trang soát đủ 200 mục khớp số in và tệp evidence/soat-mau.md ba số (giấy tờ lọt = 0, dấu nguồn lọt = 0, loại oan); thêm E8b judgment chấm tệp đó |
