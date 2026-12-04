# Lỗi cấy VH2 @31d41bcb726c57fa8cd89069dbabdf67ae4409fc — 2026-12-04T13:13:38.946Z — chỉ bài không DB

| Mã | Eval | Lỗi cấy | Kết | Xanh/đỏ | Bài đỏ |
|---|---|---|---|---|---|
| đối chứng | — | `^VH2-AC-1  scripts/nhip-song.test.mjs` | XANH | 2/0 | — |
| đối chứng | — | `^VH2-AC-2  scripts/nhip-song.test.mjs` | XANH | 1/0 | — |
| đối chứng | — | `^VH2-AC-3  scripts/nhip-song.test.mjs` | XANH | 3/0 | — |
| đối chứng | — | `^VH2-AC-5  scripts/nhip-song.test.mjs` | XANH | 2/0 | — |
| E1at | E1 | biên ngày tới hết 22 giờ | BẮT | 1/1 | VH2-AC-1 ma trận 12 ô |
| E1bt | E1 | so bằng > thay >= | BẮT | 1/1 | VH2-AC-1 ma trận 12 ô |
| E1ct | E1 | khung ngày tới 23 giờ | BẮT | 1/1 | VH2-AC-1 ma trận 12 ô |
| E1dt | E1 | ngưỡng đêm 60 phút | BẮT | 1/1 | VH2-AC-1 ma trận 12 ô |
| E1et | E1 | lấy giờ địa phương của máy | BẮT | 1/1 | VH2-AC-1 cùng kết quả khi máy chạy giờ UTC, New York, Hà Nội |
| E2at | E2 | luật giữ đỏ dùng > | BẮT | 0/1 | VH2-AC-2 ma trận 15 ô |
| E2bt | E2 | bỏ luật giữ đỏ | BẮT | 0/1 | VH2-AC-2 ma trận 15 ô |
| E2ct | E2 | lấy 22:00 hôm nay khi đã sau 0 giờ | BẮT | 0/1 | VH2-AC-2 ma trận 15 ô |
| E3at | E3 | ngưỡng ngày 1801 giây | BẮT | 2/1 | VH2-AC-3 song_a_snapshot thật và xetNhip cùng kết luận ban ngày trên 153 ô |
| E3bt | E3 | đọc cả tệp | BẮT | 2/1 | VH2-AC-3 lệnh tìm thư mục thật của watchdog và docBanThuMoiNhat cùng giờ mới nhất |
| E3ct | E3 | chỉ đọc tầng 1 | BẮT | 2/1 | VH2-AC-3 lệnh tìm thư mục thật của watchdog và docBanThuMoiNhat cùng giờ mới nhất |
| E5t | E5 | nuốt lỗi thành tuổi 0 | BẮT | 1/1 | VH2-AC-5 không có thư mục, không đọc được, rỗng, chỉ nguồn khác: khong-do-duoc kèm lý do, không đường dẫn |

Mọi lỗi cấy bị bắt, đối chứng xanh.
