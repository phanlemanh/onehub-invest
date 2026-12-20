# Review findings: nhip-song-db-khong-ghi-cay-kho (round 3)

## Trong hợp đồng

- **E4 nhắc tới chiều đỏ của AC-4 nhưng lệnh của nó không chạy chiều đỏ, chỉ ghi là «đã chạy tay»** — `_acceptance/nhip-song-db-khong-ghi-cay-kho/evals.yaml:33` · medium · AC: AC-4
  Vế Then của AC-4 trong contract.md đòi hai đột biến (bỏ qua mốc, bỏ đầu trên) làm ca đỏ đúng thông điệp đã ghim. Nhưng lệnh của E4 chỉ là `node --test pipeline/lib/ai-calls.test.mjs`, tức chỉ chạy chiều xanh 9/9. Chiều đỏ chỉ được kể trong expected («đã chạy tay ở lượt sửa S4-r2»), nên người chấm không có lệnh nào để chạy lại. Trong cùng hồ sơ, E1 và E2 đều tự chạy chiều đỏ bằng probe trong rang/: E1 rút bản cũ bằng git show, E2 phá bằng sed trên chuỗi đã ghim, rồi in hoặc thoát theo kết quả. E4 lệch khỏi khuôn đó, nên vế đột biến của AC-4 không có bằng chứng do máy tạo ra. Cách sửa hợp khuôn: thêm một probe rang/ cho E4, chép ai-calls.mjs vào thư mục tạm, áp hai đột biến bằng sed (sed không đổi gì thì đỏ «không phá được»), rồi kiểm từng đột biến làm test đỏ đúng thông điệp.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Chốt kiểm bản có mốc dời từ lúc nạp module vào lúc gọi; giờ chỉ còn một tệp test không nằm trong CI hay npm test canh nó**
  Người dùng thấy gì: Nếu sau này có người sửa câu đếm lời gọi AI ở một nơi mà quên nơi kia, số liệu lời gọi AI trên trang vận hành trên cloud có thể lặng lẽ báo «không đo được» mà không có cảnh báo nào đỏ.
  Căn cứ: Hậu quả nhẹ: chỉ một ô số liệu vận hành ở trang nội bộ mất giá trị, không mất dữ liệu, và chạy lại bộ test là thấy ngay; chi phí đưa vào CI rẻ nhưng chưa có ai chạm vào đoạn này.
  file: `pipeline/lib/ai-calls.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 3 (kèm 1): AC-4 hứa quan hệ «hai lần chụp cùng mốc ra cùng số» qua push-ops-facts, nhưng E4 chỉ kiểm chuỗi SQL của hàm thư viện; dây nối ở push-ops-facts.mjs không phép đo nào bắt tất định**
  Người dùng thấy gì: Nếu ai đó vô tình bỏ việc truyền mốc giờ khi đẩy số liệu vận hành lên cloud, số lời gọi AI giữa hai lần chụp có thể lệch nhau vài đơn vị mà bộ kiểm chính không bắt ngay.
  Căn cứ: Hậu quả nhẹ: chỉ lệch nhẹ một con số nội bộ, không mất dữ liệu; bài kiểm chập chờn ở nơi khác vẫn bắt được theo xác suất.
  file: `pipeline/lib/ai-calls.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2: client giả viết tay nhận mọi câu SQL; bản có mốc AI_CALLS_SQL_MOC chưa từng chạy qua Postgres, và E3 cũng không bắt được nếu câu hỏng**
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

- **Chốt kiểm ném lỗi ngay khi nạp module ai-calls.mjs: một lỗi ở khối aiCalls làm chết cả lượt push-ops-facts thay vì chỉ khối ấy ghi error (r2 · tệp đã đổi)**
  Người dùng thấy gì: Nếu sau này ai đó sửa câu truy vấn lệch bản chép, toàn bộ lượt đẩy số liệu lên trang vận hành sẽ dừng thay vì chỉ một khối báo «không đo được».
  Căn cứ: Hiện chưa xảy ra và test bắt được; nếu xảy ra thì trang vận hành chỉ cũ đi tạm thời, không mất dữ liệu, và sửa sau rất rẻ.
  file: `pipeline/lib/ai-calls.mjs`
  severity: low
  Đề xuất: known-limits

- **Bản có mốc của AI_CALLS_SQL chỉ chặn đầu dưới cửa sổ, không chặn đầu trên ở mốc (r2 · tệp đã đổi)**
  Người dùng thấy gì: Khi chụp số liệu cuộc gọi AI theo một mốc giờ cố định, số có thể còn tính cả cuộc gọi xảy ra sau mốc, nên hai lần chụp cùng mốc có thể lệch nhau chút ít.
  Căn cứ: Chỉ ảnh hưởng độ chính xác của phép chụp theo mốc trên máy có agent ghi liên tục, không mất dữ liệu; vận hành thường ngày dùng giờ hiện tại nên không bị ảnh hưởng.
  file: `pipeline/lib/ai-calls.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (thông điệp đỏ không được ghim): chiều đỏ của E4 hứa thông điệp «bản có mốc không được còn now()» nhưng thứ tự assert làm thông điệp đó không bao giờ hiện (r2 · tệp đã đổi)**
  Người dùng thấy gì: Khi bài kiểm tra này đỏ, dòng báo lỗi sẽ chung chung hơn lời mô tả trong hồ sơ, nhưng bài kiểm tra vẫn đỏ đúng lúc.
  Căn cứ: Chỉ làm người đọc lỗi mất thêm chút thời gian chẩn đoán, không ảnh hưởng người dùng hay dữ liệu, nên không đáng mở việc.
  file: `pipeline/lib/ai-calls.test.mjs`
  severity: low
  Đề xuất: wont-fix

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
