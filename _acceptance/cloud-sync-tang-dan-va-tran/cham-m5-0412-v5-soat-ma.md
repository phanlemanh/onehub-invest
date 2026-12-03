# HT10 vòng 5 — soát mã và tổng hợp (M5.chấm-2, 04/12/2026)

## Verdict: REJECT — phần máy đạt, nhưng mã trái lời AC-6 ở hai chỗ

| Phần | Kết quả |
|---|---|
| Máy (không chạy lại) | 12/12 eval, 7/7 suite thoát 0 ở `7264009dd` — `cham-m5-0212-v5.md`, chép từ `5e915059b` |
| Bản chốt | `87850be2f`: khác `7264009dd` đúng 5 tệp trong hồ sơ này; mã sản phẩm không đổi |
| Soát mã | 2 phát hiện trái AC-6 (đã thử lại bằng tay), 3 điểm khác (không chặn) |

**Cách soát:** một người đọc diff từ `157814a02` tới `7264009dd` (`pipeline/sync-cloud.mjs`, `che-nguoi-ban.mjs`, `so-bam-cloud.mjs`,
migration 153, `cloud-sync.sh`, `do-nhip-cloud-sync.mjs`) và đối chiếu ca thử AC-6, AC-9. KHÔNG chạy bộ soát của kit, không có lượt phản bác độc lập
(GS: không Workflow, không tác tử). Chưa đọc kỹ: `dong-json.mjs`, các ca thử khác. Không sửa mã.

## Phát hiện trái AC-6

**F1 — Giao dịch tráo vẫn COMMIT khi tổng thời gian vượt trần.** `buildSwapSql`, `buildDeltaSwapSql`.
Trần của Postgres tính riêng cho từng câu. Khối `DO` gom phần thân, nhưng còn bốn câu đứng ngoài: chờ khoá trước khối, và sau khối là ghi `swaps`, xoá
`swaps` cũ, xoá dòng staging của lượt (lượt trọn khoảng 1,19 triệu dòng). Mỗi câu ngoài được dùng lại trọn phần trần còn lại. Thời gian mở
kết nối (tối đa 15 s) cũng không trừ, vì hạn tính trước khi nối.
- Lời AC-6: tổng vượt trần thì lùi trọn.
- Thử trên Postgres máy M5, không ghi gì: trần 2 s, khối `DO` 1,5 s rồi một câu ngoài 1,5 s → **COMMIT** (tổng 3 s). Đối chứng: một
  khối `DO` 3 s → bị huỷ, đúng.
- Ca E6 không bắt: ca này chỉ kéo dài phần trong khối. Chính ca đó dùng «câu ngoài khối thì COMMIT» làm chiều đỏ, mà mã thật vẫn có câu ngoài khối.
- Hậu quả: lượt vượt trần vẫn lên cloud. Dữ liệu vẫn nguyên vẹn (một giao dịch). Mức vượt thật chưa đo.

**F2 — Đọc DB quá trần thì báo sai pha và không ghi `qua-tran`.** `syncOnce`, nhánh bắt lỗi của pha đọc.
Câu đọc bị Postgres huỷ vì hết hạn (mã 57014) bị gói thành lỗi `read`.
- Lời AC-6: in `SYNC FAIL [tran]`, ghi `cloud-sync-swap.json` kết cục `qua-tran`.
- Thử bằng mã thật với DB giả trả 57014: in **`SYNC FAIL [read]`**, thoát 1, tệp trạng thái **không được ghi**.
- Ca E6 (a) không bắt: ca đặt trần 0,001 s nên dừng trước câu đọc đầu tiên.
- Hậu quả: lượt dừng đúng, nhưng tệp trạng thái giữ kết cục cũ. `ap.md` lại lấy «`SYNC FAIL [tran]` dù một lần» làm cớ lùi, nên lượt quá trần kiểu
  này không kích hoạt bước lùi.

## Điểm khác, không chặn (đọc mã, chưa thử)

- **G1 — Bước phụ giãn thành khoảng 30′ khi nhịp launchd còn 15′.** Dấu giờ ghi sau `sync-cloud`, nên lượt kế (900 s sau giờ BẮT ĐẦU) thấy dấu
  chưa đủ 900 s và bỏ bước phụ. Lời chú trong `cloud-sync.sh` «mọi lượt đều chạy đủ» là sai. Lời AC-9 vẫn đúng. Ảnh hưởng từ lúc gộp tới lúc
  đổi nhịp 2′.
- **G2 — Tiến trình bị giết giữa COMMIT và ghi sổ** thì sổ không có cờ hỏng. Phần lớn tự sửa ở lượt kế; còn sót ca dòng vừa lên cloud rồi nghỉ ở máy
  thu, nằm lại tới lượt trọn 03:00. Nằm trong mức lệch 24 giờ Mạnh đã chọn (Hỏi-4).
- **G3 — Biến môi trường không phải số** (`CLOUD_SYNC_TRAN_GIAY`, `CLOUD_SYNC_TRON_GIO`): `NaN` làm kiểm trần không bao giờ đúng ở phía JS, hay lượt đối
  soát ngày không bao giờ tới.

## Còn chờ người

- Sổ `d-20261202T155007Z-32` (bảng không khoá tráo trọn riêng): phán của GS, chờ Mạnh phê ở Cổng Bằng chứng.
- Chưa ai đo được: lượt tăng dần thật lên cloud, và lượt đo chồng cloud-sync (`ap.md` đã ghi).

Vì verdict là REJECT nên chưa dựng `evidence-report.md`; contract giữ `implemented`.
