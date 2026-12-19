# Thời gian và mã thoát — HT58 vòng 2 (M5)

Chép từ dòng `[xong]` của tệp `ket` do bộ chạy ghi (giờ máy M5, UTC). Tải = loadavg 1′/5′ lúc lệnh bắt đầu. `dc_*` là đối chứng của người chấm.

| Nhãn | Sha | Bắt đầu | Giây | Mã | Tải |
|---|---|---|---|---|---|
| ht58 | dbde24683 | 2026-12-04T23:22:24Z | 0 | 0 | 4.88/5.52 |
| ht58_ranh_gioi | dbde24683 | 2026-12-04T23:22:25Z | 0 | 0 | 4.88/5.52 |
| ht58_soat_m5 | dbde24683 | 2026-12-04T23:22:25Z | 344 | 0 | 4.88/5.52 |
| dc_main_soat_m5 | f181dc3ed | 2026-12-04T23:34:12Z | 272 | 1 | 1.88/10.04 |

Đối chứng main chờ tải sáu phút (1′ lên tới 26.97 trong lúc chờ) rồi mới chạy. Sau lượt: cây nhánh và cây main sạch, thư mục
bản sạch của ci-test-local (1,5 GB mỗi cây) đã xoá; còn một container `ci-local-pipeline-*` không thuộc lượt này (lượt chấm chỉ chạy
job `scripts`), để nguyên.
