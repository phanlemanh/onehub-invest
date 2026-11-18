# GT10 `doc-gia-che-va-tts`: ghi chú S1 (19/11/2026, gác lại sau GT8)

GS đảo thứ tự ngày 19/11: GT8 làm trước, GT10 quay lại sau. Tệp này giữ số đo để lúc quay lại không phải đo lại. Chưa có hợp đồng.

## Số đo trên bản chép DB máy thu

Chạy `runTransformZalo` thật hai lượt bằng bộ đọc hiện tại (hai lượt cho kết quả y hệt), rồi một lượt bằng nguyên mẫu đủ năm dạng chữ.

| Chỉ số | Số |
|---|---|
| Tin S03 | 7.294 → 7.387 (+93 tin còn sống, mất 0) |
| Tin mới gần đây | 54 tin trên 14 ngày có tin mới gần nhất, khoảng 4 tin/ngày |
| Tin đổi `offer_id` hoặc nghỉ | 0 |
| Tin giữ mã nhưng đổi nội dung | 13 đổi giá, 4 đổi loại, 2 đổi số phòng |
| Hai khu PL20 (Ocean Park 1, Grand Park) | +62 tin mới (GP 52, OP1 10), 5 đổi giá (GP 3, OP1 2), 0 đổi `offer_id` |

Đo theo bài, chỉ đọc, 14 ngày, 94.251 bài, hai luật chữ trang trí và «TTS:»: thêm 245 bài, mất 0. 70 bài có nhãn model đều là tin rao, 175 bài chưa có nhãn. Ước 15–18 tin/ngày của bản soát đếm theo bài, không phải theo tin.

## Kết luận

- **Phải áp sau khi PL20 chấm xong.** 62 tin mới lớn hơn phần dư 30 tin của phép đo độ phủ PL20 (50,46%).
- **Thiết kế: luật mới chỉ điền ô đang trống.** Bộ đọc cũ chạy trước, luật mới chỉ điền giá, số phòng, dấu hiệu khi ô còn rỗng. Mục tiêu 13 đổi giá, 4 đổi loại, 2 đổi số phòng về 0, đúng điều kiện «số đã đọc không đổi» của GC1G. Chưa đo lại với thiết kế này.

## GS đã chốt (19/11)

1. GT10 gánh luôn GC1G `doc-gia-chu-kieu-unicode`, nhận nguyên điều kiện `bat_khi`: số đã đọc không đổi, đo thước giá và gom tin trước khi gộp.
2. Sửa SV1 AC-4, AC-6 chỉ theo lối mở hẹp: «TTS:» có dấu hai chấm là nhãn giá; số che trần chỉ nhận dạng thập phân «3.5xx», không nhận «36xx». Các ca «Bán căn tts 800tr», «Bán căn 36xx», «Tầng 36xx bán 2PN» giữ ra null. Đây là MỘT câu hỏi cho Mạnh trên thẻ Cổng Phạm vi, chưa được phép.
3. Lưu số sàn như SV1, không làm giá khoảng (phần của PL13). Ghi giới hạn đã biết kèm con số ước: giá sàn hiện như giá thường trên cổng.

## Nguyên mẫu

- `nguyen-mau.patch`: phần khác của nguyên mẫu so với `pipeline/transform-zalo.mjs` tại `31f48fafd`. Đây là bản đo, không phải mã để gộp; dòng `import` trong patch trỏ đường tuyệt đối của lượt đo.
- `do-ban-chep.mjs`: lệnh đo trên bản chép, chỉ in số. Thay `<goc-kho>` và `<thu-muc-nguyen-mau>` trước khi chạy. Bản chép `oneinvest_u1_gt10` đã xoá; lệnh tự dựng lại bằng `db/db-thu.sh`.
