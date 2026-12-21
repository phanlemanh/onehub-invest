# Review findings: nhip-song-db-khong-ghi-cay-kho (round 4)

## Trong hợp đồng

(không có)

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **E5 chạm DB lượt (db-thu.sh) nhưng không khai chay_rieng: true, trái luật đợt MSD**
  Người dùng thấy gì: Phép đo cuối của hàng này có thể chạy trên máy chính mà không xin khoá dùng chung, nên có thể chạy chồng với các phép đo khác trên cùng một cơ sở dữ liệu thử. Số đo có thể nhiễu hoặc đỏ giả, nhưng không làm sai dữ liệu thật.
  Căn cứ: Chỉ ảnh hưởng độ tin cậy của lượt chấm, không động tới dữ liệu hay người dùng, và chạy lại là hết; sửa sau rẻ nên ghi nhận rồi tiếp tục.
  file: `_acceptance/nhip-song-db-khong-ghi-cay-kho/evals.yaml`
  severity: high
  Đề xuất: known-limits

- **do-truoc-sua.sh ghi đè tệp đã theo dõi trong cây kho và dùng git checkout HEAD làm mất sửa chưa commit**
  Người dùng thấy gì: Công cụ đo đối chứng có thể xoá lặng lẽ các sửa chưa lưu của người làm nếu chạy lúc họ đang sửa hai tệp mã liên quan. Người chấm có thể mất công việc dở dang.
  Căn cứ: Chỉ ảnh hưởng người vận hành khi chạy tay đúng lúc đang sửa dở, không chạm người dùng cuối; có thể tránh bằng cách chỉ chạy trên cây sạch nên ghi vào hạn chế đã biết.
  file: `_acceptance/nhip-song-db-khong-ghi-cay-kho/rang/do-truoc-sua.sh`
  severity: medium
  Đề xuất: known-limits

- **Lượt đẩy thật luôn đi bản có mốc, nên records24h có thêm đầu trên `<= mốc` mà getSourceFeedHealth của app không có**
  Người dùng thấy gì: Trong trường hợp hiếm đồng hồ máy lệch hoặc bản thu ghi đúng lúc đo, số bản thu 24 giờ trên cloud có thể lệch một ít so với trang vận hành trên máy. Chỉ là con số thống kê vận hành, không phải dữ liệu khách.
  Căn cứ: Lệch nhỏ, hiếm, chỉ ở số liệu vận hành nội bộ và tự khớp lại ở lượt đo sau; không mất hay lộ dữ liệu.
  file: `scripts/lib/ops-local.mjs`
  severity: low
  Đề xuất: known-limits

- **do-truoc-sua.sh xoá không báo các sửa chưa commit của hai tệp mã thật**
  Người dùng thấy gì: Công cụ đo đối chứng có thể xoá không báo các sửa chưa lưu trên hai tệp mã thật, hoặc ghi rỗng tệp nếu lấy bản cũ thất bại. Người làm có thể mất việc dở.
  Căn cứ: Chỉ gây mất việc dở của người vận hành khi chạy tay đúng lúc đó, không chạm người dùng cuối; tránh được bằng cách chạy trên cây sạch.
  file: `_acceptance/nhip-song-db-khong-ghi-cay-kho/rang/do-truoc-sua.sh`
  severity: low
  Đề xuất: known-limits

- **E2 expected tả bản phá dựng bằng sed nhưng probe dùng grep -vF (r3 · tệp đã đổi)**
  Người dùng thấy gì: Lời mô tả cách kiểm trong hồ sơ nghiệm thu nói một đằng, cách kiểm thật làm một nẻo, dù kết quả giống nhau. Người đọc hồ sơ có thể thấy lệch, nhưng sản phẩm không bị ảnh hưởng.
  Căn cứ: Hậu quả nhẹ: chỉ là chữ trong hồ sơ, không mất dữ liệu, người dùng không gặp lỗi; sửa sau rất rẻ khi có lượt chấm kế.
  file: `_acceptance/nhip-song-db-khong-ghi-cay-kho/evals.yaml`
  severity: low
  Đề xuất: known-limits

- **Chốt kiểm bản có mốc dời từ lúc nạp module vào lúc gọi; giờ chỉ còn một tệp test không nằm trong CI hay npm test canh nó (r3)**
  Người dùng thấy gì: Nếu sau này có người sửa câu đếm lời gọi AI ở một nơi mà quên nơi kia, số liệu lời gọi AI trên trang vận hành trên cloud có thể lặng lẽ báo «không đo được» mà không có cảnh báo nào đỏ.
  Căn cứ: Hậu quả nhẹ: chỉ một ô số liệu vận hành ở trang nội bộ mất giá trị, không mất dữ liệu, và chạy lại bộ test là thấy ngay; chi phí đưa vào CI rẻ nhưng chưa có ai chạm vào đoạn này.
  file: `pipeline/lib/ai-calls.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 3 (kèm 1): AC-4 hứa quan hệ «hai lần chụp cùng mốc ra cùng số» qua push-ops-facts, nhưng E4 chỉ kiểm chuỗi SQL của hàm thư viện; dây nối ở push-ops-facts.mjs không phép đo nào bắt tất định (r3)**
  Người dùng thấy gì: Nếu ai đó vô tình bỏ việc truyền mốc giờ khi đẩy số liệu vận hành lên cloud, số lời gọi AI giữa hai lần chụp có thể lệch nhau vài đơn vị mà bộ kiểm chính không bắt ngay.
  Căn cứ: Hậu quả nhẹ: chỉ lệch nhẹ một con số nội bộ, không mất dữ liệu; bài kiểm chập chờn ở nơi khác vẫn bắt được theo xác suất.
  file: `pipeline/lib/ai-calls.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2: client giả viết tay nhận mọi câu SQL; bản có mốc AI_CALLS_SQL_MOC chưa từng chạy qua Postgres, và E3 cũng không bắt được nếu câu hỏng (r3)**
  Người dùng thấy gì: Câu truy vấn đếm lời gọi AI theo mốc giờ mới chưa được thử trên cơ sở dữ liệu thật; nếu nó có lỗi, ô số liệu này trên cloud sẽ chỉ báo «không đo được».
  Căn cứ: Hậu quả nhẹ: chỉ một ô số liệu vận hành nội bộ báo lỗi, không mất hay lộ dữ liệu, và lượt đẩy kế tiếp sẽ lộ ra ngay khi chạy thật.
  file: `pipeline/lib/ai-calls.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Phạm vi nới sau khi hồ sơ đã niêm (gate 1) mà contract không sửa: đổi đường đẩy facts lên cloud và thêm E4 gắn vào AC-3, trong khi chữ AC-3 không nói gì về aiCalls (r2 · tệp đã đổi)**
  Người dùng thấy gì: Một thay đổi ở đường đẩy số liệu sức khoẻ lên trang vận hành nằm ngoài những gì hồ sơ đã ký nói tới, nên chữ ký có thể phủ cả phần chưa ai duyệt riêng.
  Căn cứ: Hậu quả nhẹ vì chỉ đổi cách tính mốc thời gian cho một khối số liệu và có test, ghi lại là đủ; dựng lại hồ sơ sau rẻ nhưng không đổi hành vi người dùng thấy.
  file: `_acceptance/nhip-song-db-khong-ghi-cay-kho/evals.yaml`
  severity: medium
  Đề xuất: known-limits

- **Chốt kiểm ném lỗi ngay khi nạp module ai-calls.mjs: một lỗi ở khối aiCalls làm chết cả lượt push-ops-facts thay vì chỉ khối ấy ghi error (r2)**
  Người dùng thấy gì: Nếu sau này ai đó sửa câu truy vấn lệch bản chép, toàn bộ lượt đẩy số liệu lên trang vận hành sẽ dừng thay vì chỉ một khối báo «không đo được».
  Căn cứ: Hiện chưa xảy ra và test bắt được; nếu xảy ra thì trang vận hành chỉ cũ đi tạm thời, không mất dữ liệu, và sửa sau rất rẻ.
  file: `pipeline/lib/ai-calls.mjs`
  severity: low
  Đề xuất: known-limits

- **Bản có mốc của AI_CALLS_SQL chỉ chặn đầu dưới cửa sổ, không chặn đầu trên ở mốc (r2)**
  Người dùng thấy gì: Khi chụp số liệu cuộc gọi AI theo một mốc giờ cố định, số có thể còn tính cả cuộc gọi xảy ra sau mốc, nên hai lần chụp cùng mốc có thể lệch nhau chút ít.
  Căn cứ: Chỉ ảnh hưởng độ chính xác của phép chụp theo mốc trên máy có agent ghi liên tục, không mất dữ liệu; vận hành thường ngày dùng giờ hiện tại nên không bị ảnh hưởng.
  file: `pipeline/lib/ai-calls.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (thông điệp đỏ không được ghim): chiều đỏ của E4 hứa thông điệp «bản có mốc không được còn now()» nhưng thứ tự assert làm thông điệp đó không bao giờ hiện (r2)**
  Người dùng thấy gì: Khi bài kiểm tra này đỏ, dòng báo lỗi sẽ chung chung hơn lời mô tả trong hồ sơ, nhưng bài kiểm tra vẫn đỏ đúng lúc.
  Căn cứ: Chỉ làm người đọc lỗi mất thêm chút thời gian chẩn đoán, không ảnh hưởng người dùng hay dữ liệu, nên không đáng mở việc.
  file: `pipeline/lib/ai-calls.test.mjs`
  severity: low
  Đề xuất: wont-fix

⚠ Cụm ngoài vùng phủ: 3/4 lỗi rơi vào file không bộ đo nào phủ (_acceptance/nhip-song-db-khong-ghi-cay-kho/evals.yaml, _acceptance/nhip-song-db-khong-ghi-cay-kho/rang/do-truoc-sua.sh) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
