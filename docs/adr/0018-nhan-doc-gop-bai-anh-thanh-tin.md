# ADR-0018: Nhãn đọc gộp của bài S03 chỉ có ảnh thành tin qua bộ luật xác định

Ngày: 2026-11-19 · Trạng thái: **accepted** (Mạnh chốt 18/11 22:23Z, tức 05:23 ngày 19/11 giờ VN, «Tự vào kho»; Cổng Phạm vi 19/11 «Đồng ý 3 khuyến nghị trên») ·
Sửa đổi: luật 7 `AGENTS.md`, ROADMAP §1 mục 2 · Liên quan: ROADMAP §3 mục 57, hàng GT9 `bai-anh-thanh-tin-s03`, ADR-0007 (SPL)

## Bối cảnh

Môi giới S03 hay đăng tin bằng ảnh chụp, không kèm chữ. Lượt đọc gộp hằng đêm (lời nhắc `dg3-s03-v3`) đã đọc các ảnh này và lưu
loại tin, giá, số phòng, diện tích vào `silver_labels`, nhưng chưa bước nào đưa kết quả thành tin. Ngày 12–17/11 kho bỏ lỡ 406 tin
mới S03, khoảng 34% số tin mới đang có; ngày thu bình thường bài ảnh cho thêm 71–83 tin mới (`_acceptance/bai-anh-thanh-tin-s03/phu-ca.md`).

Luật 7 (LLM-off-data-path) chỉ cho model gate, judge, extract; quyết định ghi dữ liệu đi qua người (`/ops/review`) hoặc luật xác định.
Duyệt tay vài chục tin mỗi ngày không theo kịp nhịp thu, nên đường bài ảnh cần một ngoại lệ có tên.

## Quyết định

1. **Lời Mạnh.** Lúc 22:23Z ngày 18/11 (05:23 ngày 19/11 giờ VN), được hỏi «tin đọc từ ảnh vào kho qua duyệt tay hay tự vào», Mạnh chọn **«Tự vào kho»**, sau
   khi được báo phải sửa luật 7 và chấp nhận khoảng 4% tin sai (mẫu 24 tin, đúng 23).
2. **Phạm vi ngoại lệ.** Chỉ nhãn đọc gộp đã có của bài S03 chỉ có ảnh, chưa ghép vào tin chữ, được thành tin. Đường đi: bộ luật xác
   định `pipeline/lib/bai-anh-thanh-tin.mjs` (phiên bản `bai-anh@1`) xét từng nhãn, rồi bài đi qua bước gom và đối soát như tin chữ.
   Không gọi model thêm; đổi lời nhắc hay model là hàng khác.
3. **Dấu vết.** Mỗi bài đã xét có một dòng trong `s03_image_post_reads`: mã nhãn, model, phiên bản lời nhắc, băm tệp ảnh, phiên bản
   luật, kết quả, lý do. Sổ không mang chữ bài, tên hay SĐT.
4. **Rút hàng loạt.** Công tắc `s03_image_read_switch` mặc định tắt. Tắt công tắc thì lượt nạp kế cho nghỉ mọi tin chỉ gồm bài ảnh;
   bật lại thì tin sống lại đúng mã cũ.
5. **Mức sai chấp nhận** (Cổng Phạm vi 19/11): cận trên Wilson 95% của tỉ lệ tin sai không quá 10% trên mẫu 100 tin, tức tối đa 4 tin
   sai. Đo định kỳ vượt 10% thì tắt công tắc.
6. **Nơi ở của tin** (Cổng Phạm vi 19/11): dòng tin đọc từ ảnh ở máy thu, không lên cloud hay cổng Invest, vẫn tính vào số giá và hạng
   giá.
   Dòng con và ảnh đi theo tin (HT69, Mạnh duyệt 21/12): hai bảng con `media_public` và `offer_area_band` lọc cùng luật với bốn bảng
   đã lọc từ GT9, VT1; bộ dựng ảnh công khai bỏ qua tin này, nên ảnh thu nhỏ của nó không ra thùng công khai. Luật có một chỗ
   (`IMAGE_ONLY_ROWS`, `dieuKienTinAnh` ở `pipeline/sync-cloud.mjs`); bảng con thêm sau này mà quên bộ lọc thì `npm test` đỏ. Phép quét nhận
   bảng bằng tên cột mã tin hoặc khoá ngoại, nên view mới đặt tên cột khác vẫn phải soát tay; phép quét cần DB: job `pipeline` của CI dựng một DB thử từ mọi migration cho nó (biến `LUOC_DO_DATABASE_URL`), trên CI mà thiếu DB ấy thì phép quét đỏ chứ không bỏ qua. Tin
   nhận thêm bài chữ thì hết là tin đọc từ ảnh và lên lại như tin thường.
7. **Mọi đường khác của luật 7 giữ nguyên.** Nhãn model ở chỗ khác vẫn chỉ gate, judge, extract; tin chữ không bao giờ nhận giá trị từ
   nhãn bài ảnh (bài ảnh trùng tin chữ thì không vào kho).

## Hệ quả

- Ô tin mới S03 trên `/ops/data-flow` tăng khoảng 60–95 tin mỗi ngày thu bình thường sau khi bật công tắc (đo theo khoá gom hiện hành).
- Bật công tắc và nạp bù là hai bước áp riêng trong `_acceptance/bai-anh-thanh-tin-s03/ap-may-thu.md`, mỗi bước có số chạy thử.
- Mở rộng ngoại lệ sang nguồn khác, sang bài có chữ, hay cho tin lên cloud cần lời riêng của Mạnh và sửa ADR này.
