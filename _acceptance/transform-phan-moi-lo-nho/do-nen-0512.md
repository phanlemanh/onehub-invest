# TT3 — đo lại nền các chặng của bài S03 (05/12)

Ghi chú đo, không phải bằng chứng lượt chấm. Lệnh: `node _acceptance/transform-phan-moi-lo-nho/probes/uoc-vao-bang-nap.mjs 2026-12-01 2026-12-02
2026-12-03 2026-12-04` trên DB máy thu, giao dịch chỉ-đọc (`default_transaction_read_only=on`, `statement_timeout`). Lần chạy: bắt đầu
2026-12-05T06:51:20.571Z, xong 2026-12-05T06:51:23.618Z (giờ script in ra). Bài vào bảng nạp trong 07–22h giờ VN. Đơn vị: phút, p50 / p90.

| Ngày (VN) | n (S03) | đăng → tệp snapshot | tệp snapshot → vào bảng nạp | vào bảng nạp → thành tin | tệp → thành tin | mốc xid | số âm |
|---|---|---|---|---|---|---|---|
| 2026-12-01 | 4272 | 0,5 / 0,9 (loại 0) | 19,6 / 34,0 | 3,0 / 17,4 | 24,6 / 41,7 | 436 | 0 |
| 2026-12-02 | 4490 | 0,5 / 0,9 (loại 0) | 24,1 / 40,3 | 2,3 / 7,2 | 27,8 / 43,4 | 401 | 0 |
| 2026-12-03 | 3844 | 0,5 / 0,9 (loại 0) | 19,2 / 33,0 | 2,5 / 10,0 | 23,3 / 38,6 | 416 | 0 |
| 2026-12-04 | 3264 | 0,6 / 0,9 (loại 0) | 22,4 / 70,0 | 1,6 / 13,1 | 25,9 / 78,8 | 402 | 0 |

## Cách đo từng mốc

- **đăng** = `stg_zalo_posts.posted_at`; bài có giờ đăng sau tệp hay trước tệp quá 24 giờ thì loại khỏi cột đầu (cột «loại», hôm nay 0).
- **tệp snapshot** = `stg_zalo_posts.captured_at`. Cột này bằng đúng `airbnb_snapshots.collected_at` và `manifest.finishedAt` của snapshot chứa
  bài (10.261/10.261 bài ngày 02/12), tức giờ ghi xong tệp.
- **vào bảng nạp**: bảng nạp không có cột giờ vào. Ước bằng nội suy `xmin` của bài (bằng `xmin` dòng `airbnb_snapshots` cùng lượt nạp,
  10.261/10.261 — bài không bị ghi lại sau khi nạp) giữa các mốc (`xmin` → `min(created_at)`) của giao dịch ghi `field_assertions`; khoảng 400
  mốc mỗi ngày.
- **thành tin** = `min(field_assertions.created_at)` (`clock_timestamp()`) của `S03:<post_id>`, `method_version` bắt đầu `transform-`.
- Kiểm chéo: «tệp → thành tin» không cần nội suy, ra 23–28 / 39–79 phút, khớp bảng số đo của ô cơ hội (S03 thu → thành tin 02/12: 29 / 50).

## Tách chặng nạp

- «thu xong → tệp snapshot»: **không tách được**, vì bảng nạp chỉ giữ một giờ thu mỗi bài và giờ ấy chính là giờ tệp ghi xong; giờ nhận từng bài
  trước khi gom vào tệp không được lưu. Thay bằng «đăng → tệp» (cột ba): dưới 1 phút.
- «tệp snapshot → vào bảng nạp» là chặng nạp (làn ZV): 19–24 / 33–70 phút. **Không tách tiếp được** (tệp chờ tới lượt nạp → đọc tệp → ghi
  bảng), vì log lượt nạp (`s03-nap-15phut.log`) chỉ ghi thời lượng bước, không ghi giờ đồng hồ, và bảng nạp không ghi giờ vào.

## Đọc

- Chặng của TT3 («vào bảng nạp → thành tin») hôm nay đã p50 1,6–3,0 phút, p90 7,2–17,4 phút.
- Số nền 19 / 32 phút trong hợp đồng (ghi «ước») gần với chặng nạp, không phải chặng của TT3. AC-7 (mô phỏng lịch hôm nay khớp 19 / 32 ±20%)
  vì thế không đạt được.
- Phần lớn độ trễ «thu → thành tin» là chặng nạp. TT3 chỉ cắt được đuôi p90 của chặng nó, không dời được mốc «S03 trung vị ≤ 15′».
- GS phán 05/12: TT3 dừng trước S3, không sửa AC-7; xét lại giá trị là lời của Mạnh. Chặng nạp chuyển LL.

Giới hạn: giờ vào bảng nạp có sai số cỡ một khoảng giữa hai mốc xid (trung bình khoảng 3,5 phút).
