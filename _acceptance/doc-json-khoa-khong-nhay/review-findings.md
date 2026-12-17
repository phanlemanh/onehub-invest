## Trong hợp đồng

- **docJson vẫn mở cổng khi khối mang tên khoá khuôn (backtick, khoá số) không tìm được ngoặc đóng: trả object mẫu ảnh sạch, ra cong_khai**
  AC: AC-3
  file: `agent/src/agents/cong-anh.ts:64`
  severity: medium
  source: bugs
  detail: Phép kiểm TEN_KHOA_KHUON (giay_to|lo_nguon) chỉ chạy ở nhánh `catch` của JSON.parse, tức là chỉ khi dongNgoac đã trả j >= 0. Khi dongNgoac trả -1, dòng `if (j < 0) { if (dangJson) return null; continue; }` bỏ qua khối mà không xét tên khoá. dongNgoac chỉ theo dõi chuỗi nháy kép, nên trả -1 trong hai trường hợp: khối chưa đóng ngoặc, hoặc khối đã đóng nhưng có một dấu `"` lẻ làm lệch cách đếm. Hệ quả là ca AC-3 (khoá backtick, khoá số đứng đầu, cờ true) lọt qua, và object mẫu ảnh sạch đứng cạnh được trả về, nên ảnh ra cong_khai thay vì loi_model. Đã chạy thật bằng tsx trên HEAD, cả ba lời trả dưới đây đều cho {giay_to:false, lo_nguon:false, quote:""} chứ không phải null: (1) `<mẫu sạch> {`giay_to`: true, `lo_nguon`: false, `quote`: "cmnd"` (khối backtick thiếu `}`); (2) `<mẫu sạch> {1: 2, "giay_to": true,` (khối khoá số đứng đầu thiếu `}`); (3) ``{`giay_to`: true, `lo_nguon`: false, `quote`: `chữ "Sổ đỏ`} <mẫu sạch>``. Ca (3) là khối ĐÃ đóng ngoặc, đúng dạng AC-3 yêu cầu phải ra null, nhưng dấu `"` lẻ trong giá trị backtick làm dongNgoac trả -1. Ca (1) và (2) không có finishReason length nên không bị chặn ở nhánh het_token_ra. Cách sửa gợi ý: ở nhánh j < 0, đóng luôn khi `TEN_KHOA_KHUON.test(raw.slice(i))`. Với ca (3) cần xét tên khoá trên đoạn từ i tới hết chuỗi, hoặc không dựa vào dongNgoac cho khối không có dạng JSON.
  rationale: Ca (3) là khối đã đóng ngoặc, khoá bọc backtick, chứa giay_to, cạnh object sạch, mà bộ đọc trả object sạch thay vì null, đúng điều AC-3 yêu cầu phải đóng.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **docJson vẫn để cổng mở khi khối chưa đóng ngoặc mang tên khoá của khuôn nhưng không mở bằng dạng khoá (khoá backtick, khoá số đứng đầu)**
  Người dùng thấy gì: Nếu model trả về một khối bị cắt dở có đánh dấu ảnh là giấy tờ, kèm một mẫu ảnh sạch bên cạnh, ảnh giấy tờ đó vẫn có thể bị đưa ra công khai. Trường hợp này hiếm vì phải đúng dạng viết lạ và bị cụt giữa chừng.
  Căn cứ: Hậu quả có thể nặng nếu xảy ra (ảnh giấy tờ lộ ra công khai), nhưng cần model trả lời sai dạng hiếm và cụt giữa chừng; sửa sau không đắt và có thể gỡ ảnh khỏi cổng khi phát hiện.
  file: `agent/src/agents/cong-anh.ts`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 — fixture viết tay đúng khuôn bên đọc: mẫu ảnh sạch của AC5-AC-2 không rút từ câu hỏi (bên viết)**
  Người dùng thấy gì: Nếu sau này ai đó đổi cách câu hỏi dạy model trả lời mà quên đổi bộ đọc, bài kiểm tra vẫn báo xanh. Người dùng chưa bị ảnh hưởng ngay, chỉ là lưới an toàn khi sửa đổi lỏng hơn.
  Căn cứ: Không ảnh hưởng người dùng hiện tại, chỉ làm lưới kiểm tra yếu hơn khi có thay đổi sau; đã được ghi là giới hạn biết trước ở hợp đồng trước.
  file: `pipeline/lib/anh-cong-khai-khuon.test.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 5 — ma trận viết trước không ghim số ô; evals khai «bảy ô» trong khi MA_TRAN có tám ô**
  Người dùng thấy gì: Hồ sơ nghiệm thu ghi số ô kiểm tra lệch một so với thực tế. Người dùng không thấy gì, chỉ là sổ sách chưa khớp.
  Căn cứ: Chỉ là lệch con số trong hồ sơ, không gây mất hay lộ dữ liệu và không ảnh hưởng người dùng; sửa không mang lại giá trị đáng kể.
  file: `_acceptance/khuon-tra-loi-cong-anh/evals.yaml`
  severity: low
  Đề xuất: wont-fix

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
