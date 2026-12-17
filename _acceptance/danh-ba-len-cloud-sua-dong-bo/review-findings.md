## Trong hợp đồng

Không có finding nào map được vào AC.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Bước làm tươi bản chiếu không lùi sau khi hỏng: mỗi lượt cloud-sync lại dựng trọn ~14 phút**
  Người dùng thấy gì: Nếu bước làm tươi bản chiếu cứ hỏng, mỗi lượt đồng bộ danh bạ lại tốn thêm 14 đến 30 phút làm lại từ đầu. Việc đồng bộ chậm dần và nhịp báo sống giãn ra cho tới khi lỗi được gỡ.
  Căn cứ: Chỉ xảy ra khi làm tươi hỏng kéo dài, có cảnh báo hiện ra, không mất hay lộ dữ liệu, và gỡ lỗi là hết; sửa thêm dấu lần thử là việc nhỏ có thể làm sau.
  file: `scripts/cloud-sync.sh`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 2 (fixture không đi qua bên ghi): ma trận và luật thắng trên «bảng chiếu sau làm tươi» được điền bằng hàm phụ của test, không bằng lam_tuoi_ban_chieu()**
  Người dùng thấy gì: Một số bài thử về luật thắng và ma trận số đếm của danh bạ chạy trên bản sao dựng bằng hàm phụ, không qua đường làm tươi thật. Nếu đường làm tươi thật sai ở các ca hiếm, bài thử có thể vẫn xanh.
  Căn cứ: Đường làm tươi thật vẫn được so khớp với bản tính lại ở bài thử khác, nên rủi ro là sót lỗi ca hiếm chứ không phải số sai chắc chắn; không ảnh hưởng người dùng cho tới khi có lỗi thật.
  file: `pipeline/tests/danh-ba-len-cloud.itest.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 2 (fixture viết tay đúng khuôn bên đọc): «tám lượt thật» chép tay từ log, test chỉ soát khuôn**
  Người dùng thấy gì: Số liệu tám lượt đồng bộ thật để ước thời gian được chép tay vào một tệp, chưa có bước đối chiếu với log gốc. Nếu chép sai, ước tính thời gian đồng bộ có thể lệch mà không ai thấy.
  Căn cứ: Chỉ làm lệch con số ước thời gian trong hồ sơ nghiệm thu chứ không đụng dữ liệu người dùng; người ký có thể đối chiếu lại log bất cứ lúc nào.
  file: `pipeline/scripts/do-sync-ban-chieu.test.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên lớp, đo một điểm): «in số dòng bốn bảng» nhưng regex chỉ ghim registry_units**
  Người dùng thấy gì: Bài thử chỉ kiểm dòng báo số dòng của một trong bốn bảng danh bạ. Nếu dòng báo thiếu ba bảng còn lại thì người vận hành chỉ thấy báo cáo kém đầy đủ.
  Căn cứ: Hậu quả chỉ là dòng báo cáo nội bộ thiếu thông tin, không ảnh hưởng dữ liệu hay người dùng, và chi phí chặt lại bài thử rất nhỏ nên ghi vết là đủ.
  file: `pipeline/lam-tuoi-ban-chieu.test.mjs`
  severity: low
  Đề xuất: wont-fix

- **Hình dạng 5 (tuyên lớp, đo một điểm): «bốn bảng giữ bản cũ» nhưng chỉ soát oid của registry_units**
  Người dùng thấy gì: Bài thử về việc làm tươi hỏng giữa chừng chỉ kiểm một trong bốn bảng danh bạ còn giữ bản cũ. Nếu ba bảng kia bị đổi dở dang khi lỗi, bài thử sẽ không phát hiện.
  Căn cứ: Việc đổi tên bốn bảng nằm trong một giao dịch nên lỗi một phần ít xảy ra, và nếu có thì chạy lại làm tươi là khôi phục; rủi ro là sót lỗi chứ không mất dữ liệu.
  file: `pipeline/tests/ban-chieu-tinh-san.itest.mjs`
  severity: low
  Đề xuất: known-limits

- **COMMENT của bốn bảng chiếu mất sau lần làm tươi đầu tiên (mang từ vòng 1, bằng chứng 2aa648a7; review vòng 2 không tìm lại, giám sát giao giữ trước người ký)**
  Người dùng thấy gì: Chú thích mô tả bốn bảng danh bạ trong cơ sở dữ liệu sẽ biến mất sau lần làm tươi đầu tiên. Người dùng cuối không thấy gì, chỉ người vận hành đọc cơ sở dữ liệu mới thiếu mô tả.
  Căn cứ: Hậu quả rất nhẹ: không mất dữ liệu, không ảnh hưởng người dùng cuối, và ghi mô tả ở chỗ khác là việc rẻ.
  file: `db/migrations/175_ban_chieu_tinh_san.sql`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
