# Đường nền hạ tầng — PB37 đổi không gian tên mã nhà

Máy: M5 (soat-m5, lệnh `soat-m5 soat 694024f0a616d8f43d80e536b97ceb3827b30eae`). Mã lượt `694024f0a-20261214T103430`. Bắt đầu 2026-12-14T10:34:30+0700, xong undefined. Sha `694024f0a616d8f43d80e536b97ceb3827b30eae` là cây trước mọi tệp mã của vòng (chỉ hồ sơ S1 và thẻ). Nguồn số: JSON kết quả `soat-m5 ket-qua`, không chép tay.

| Job | Đạt | Đỏ | Bỏ qua | Giây |
|---|---|---|---|---|
| app | 1473 | 0 | 21 | 283 |
| pipeline | 1467 | 0 | 34 | 744 |
| agent | 427 | 0 | 1 | 252 |
| data-api | 132 | 0 | 7 | 196 |
| scripts | 855 | 44 | 18 | 336 |

## Dòng đỏ (đỏ sẵn trên nền, không phải lỗi của vòng)

Job scripts đỏ 44 ca ở bước `test`, trên cây chưa có mã PB37. Không ca nào chạm mã nhà, bộ đúc, data-api hay migration: các ca là test shell của job thu nạp (zalo-import-daily, apify-facebook-daily, chotot), dãy bước đêm, rào chuỗi kết nối. Ca đỏ:

- CKNG-1 cây làm việc không có chuỗi kết nối nào có tài khoản viết thẳng ngoài phạm vi miễn
- EC-AC-6 dãy bước: lành → sáu bước (pl34-lich-dem-sau-buoc AC-1), enrich cuối, trong agent/, LIMIT 50; ENRICH_LIMIT ghi đè; nạp hỏng thì không enrich
- PL34-AC-2 ma trận bốn tổ hợp doc-gop-hang-ngay hỏng: một dòng JOB FAIL, enrich-run vẫn chạy, mã bước hỏng đầu
- AC-2 apify-facebook-daily
- AC-3 ma trận năm job × hai trạng thái DB
- JST-AC-8 bước truoc-lan-claude: đứng trước mọi bước transform, giây đo thật
- nap-argmax: vượt ARG_MAX vẫn liệt kê đủ, đúng thứ tự mốc; bỏ .partial và mốc sai
- apify-facebook-daily.sh: 6 số / 9 số / '-1' nạp đúng thứ tự; __TEST, __e2e bỏ có log
- apify-facebook-daily.sh: state 6 số cũ không cản snapshot mili-giây mới
- apify-facebook-daily.sh: dir '.<id>.partial' ẩn bỏ không nạp, snapshot thường vẫn nạp
- zalo-import-daily.sh: 6 số / 9 số / '-1' nạp đúng thứ tự; __TEST, __e2e bỏ có log
- zalo-import-daily.sh: state 6 số cũ không cản snapshot mili-giây mới
- zalo-import-daily.sh: dir '.<id>.partial' ẩn bỏ không nạp, snapshot thường vẫn nạp
- NN-1 lượt nhanh lành: nạp → transform → media → refresh, BỎ đọc gộp + enrich, mã 0, state tiến, nhả khoá
- NN-2 lượt 00:00 (không cờ) giữ nguyên: đủ sáu bước, S03_LUOT_NHANH=0, mã 0
- NN-5 lượt nhanh gặp khoá của PID đã chết: dọn khoá rồi chạy lượt bình thường
- NN-6 lượt nhanh: transform hỏng → mã ≠0 + JOB FAIL, refresh vẫn chạy, vẫn KHÔNG đọc gộp + enrich
- NN-7 lượt nhanh: nạp hỏng → mã 1, state giữ, không bước sau nào chạy
- NN-8 hai lượt nhanh chồng nhau: lượt sau bỏ lượt (mã 0, không bước nào), lượt trước chạy trọn; lượt kế sau đó chạy bình thường
- ZL-AC-2 nhánh ZCode sửa phần nạp → tệp test job Zalo hiện tại thoát 0
- SN-AC-1 lượt nhanh: ba bước transform có lock_timeout, bước nạp và lượt 00:00 không (kèm chiều đỏ)
- SN-AC-2 bỏ lượt khi đụng khoá: ma trận 2 lượt × 3 kết cục, đếm liền 0→1, 6→7, 7→8 thoát 75, đặt lại (kèm chiều đỏ)
- ZJ-AC-1 mọi bước lành → mã 0, đúng thứ tự sáu bước (NH-AC-10, pl34-lich-dem-sau-buoc AC-1), không JOB FAIL
- NH-AC-10 zalo-import-daily: transform-media hỏng → ≠0, dòng ghim, bước sau vẫn chạy
- ZJ-AC-3 nạp hỏng (lỗi thường · DB chưa lên) → mã 1, không transform/refresh, không JOB FAIL, state giữ mốc cũ
- PL34-AC-1 thứ tự: doc-gop-hang-ngay đứng giữa refresh-bait-gap và enrich-run; bỏ dòng hay dời sau enrich-run thì đỏ
- PL34-AC-1 không mới: state đã ở snapshot mới nhất → mã 0, không nạp, năm bước sau vẫn chạy kể cả doc-gop-hang-ngay
- replay state 0: gốc 21/11 tên muộn nạp TRƯỚC, cả 5 snapshot bù phase cuối; state = mốc lớn nhất
- lượt thường (LAST có mốc): thứ tự tên nguyên bản, KHÔNG đi nhánh replay
- 1711-4 (1): phần nạp chạm trần (SECONDS ≥ TRAN_NAP) → dừng chuỗi giữ state, thoát 124
- 1711-4 lần 4 (a): trần tổng cắt giữa chuỗi vẫn TIẾN state (ghi tăng dần) — hai lượt không nạp lại cùng đoạn
- 1911-2 bổ sung (MỞ LẠI): thoát khi khoá đã ĐỔI CHỦ (pid file là PID khác) → trap KHÔNG xoá khoá của người khác
- AC-1 (a) vòng tin: TRAN_NAP=0 → TIMEOUT nêu snapshot, 124, state giữ, không transform
- AC-9 khứ hồi: lượt cắt ở vòng tin (thoát trước truoc-lan-claude) → bộ đo chấm lượt mới «ĐẠT (cắt trần)»
- AC-9 chiều đỏ: bộ đo bỏ hai luật phần nạp → đỏ ghim «AC-9 chấm nhầm lượt cũ» ở cả hai vòng
- AC-2 (a) cắt bởi trần nạp sau snapshot đầu → lượt sau nạp nốt, state tới snapshot cuối
- AC-2 (a) chiều đỏ: bản sao đánh dấu snapshot bị cắt là đã nạp → đỏ ghim «AC-2 lượt sau bỏ sót snapshot»
- AC-2 (b) cắt bởi trần tổng giữa lúc nạp T1 → state dưới T1, lượt sau lấy khoá ngay, nạp lại T1 rồi T2
- AC-2 (b) chiều đỏ: bản sao ghi state trước khi nạp → đỏ ghim «AC-2 state vượt snapshot chưa nạp xong»
- AC-4 (c) 00:00 lỗi nạp: script thoát thì nhóm của lượt không còn đồng hồ
- AC-2 apify-facebook-daily: mọi bước lành → 0, nhật ký lời gọi khớp dãy viết trước
- AC-2 apify-facebook-daily: transform-fb hỏng → ≠0, dòng ghim, bước sau vẫn chạy
- AC-2 apify-facebook-daily: refresh-bait-gap hỏng → ≠0, dòng ghim, bước sau vẫn chạy
- AC-2 apify-facebook-daily: xep-hang-gia hỏng → ≠0, dòng ghim, bước sau vẫn chạy
- AC-3 apify-facebook-daily · lành
- AC-3 ma trận đủ 10 ca

Quyết: chấp nhận có tên — S4 đối chứng job scripts với đúng danh sách này (đỏ sẵn trên nền), không gỡ trong PB37.
