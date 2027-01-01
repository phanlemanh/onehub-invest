---
slug: them-buoc-cuoi-khong-hong-luot-cu
at: 2026-12-27T09:44:03Z
verdict: findings
p0: 0
p1: 5
p2: 0
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | design §3, E5 | Luật suy dạng ngắn phủ cả dạng bốn bước của Đồng bộ máy chủ, vốn là đoạn đầu của chuỗi đủ | Thêm bước cuối vào cả hai dạng; lượt chết sau bước bốn hiện «Xong» khi lượt sau mở | hai cách khai × có dấu, không dấu | fixed: §3 giữ luật dòng dấu cho dạng là đoạn đầu của dạng khác; E5 thử cả hai cách và có bản phá |
| P1 | E2, design §4 | Không phép đo nào cho bước mới tới sau khi lượt đã được cho kết | Bước mới chạy 130 phút rồi hỏng; nó tách thành lượt riêng, lượt trước giữ «Xong» | tới ở phút 60 hay 130 × mã 0 hay 7 × hai cách nạp | fixed: §3 nói cho kết không cắt lượt; AC-2 và E2 thêm tám ô và bản phá |
| P1 | AC-1, E1 | Không ghim lượt sau đã chạy bước mới hay chưa | Hai lượt nằm trong một lần nạp, lượt sau chạy bước mới; mã xét cả lần nạp thì lượt trước thành dở vĩnh viễn | thêm chiều «lượt sau đã chạy tới bước mới» | fixed: AC-1 ghi «trước lượt đang xét»; E1 thành 30 ô, có bản phá và danh sách ô đỏ viết trước |
| P1 | E2 | Đường quá 100 phút không thử với S02 dạng ngắn và nhật ký đã cắt | Nhật ký bị xoay trước phút 100, lần nạp sau không có dòng nào, lượt hiện «Dừng giữa chừng» tới hôm sau | hai dạng × hai nhật ký × hai lúc vào sổ | fixed: AC-2 nêu hai ca; E2 thêm tám ô và bản phá |
| P1 | AC-2, AC-4, AC-5, design §5, decisions | Nói tám hồ sơ được chạy lại ca thử mà chỉ kể năm; AC-2 thiếu điều kiện bước mới chưa từng chạy; AC-4 nói mọi mục trong khi bản chép có bảy | Ca của hồ sơ không được kể đỏ mà E5 vẫn xanh; AC-2 và AC-3 đòi hai kết quả ngược nhau cho cùng một lượt | dò tệp thử nhập mã sổ, so danh sách | fixed: E5 chạy cả 12 tệp dò được; AC-2 thêm điều kiện; AC-4 ghi rõ bảy mục, bốn mục còn lại đo trên nhật ký máy thu |
