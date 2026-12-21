## Trong hợp đồng

- **Hình dạng 2 (fixture viết tay đúng khuôn bên đọc, không round-trip): ca AC-4 chỉ kiểm chữ SQL gửi cho client giả, không lần nào chạy bản có mốc trên Postgres, cũng không kiểm push-ops-facts có truyền mốc** — `pipeline/lib/ai-calls.test.mjs:64` · medium · AC: AC-4
  `clientGhi` (dòng 64) là client viết tay: ghi lại `{sql, params}` rồi luôn trả `{ rows: [] }`. Cả ba ca HT68 (dòng 65–85) chỉ so chuỗi: `sql === AI_CALLS_SQL_MOC`, regex `c\.at >= \$2::timestamptz ...`, và params `[30, ISO]`. Không ca nào cho `AI_CALLS_SQL_MOC` chạy qua Postgres rồi đọc lại bằng `dongNhom`/`tomTat`. Vậy chưa có phép đo nào chứng minh câu có mốc chạy được (ép kiểu `$2::timestamptz` cùng với `$1::int`) và cửa sổ (mốc − 30 ngày, mốc] lọc đúng dòng. Đường gián tiếp cũng không bù được chỗ hở này. VH2-AC-5 (scripts/nhip-song-db.test.mjs, chạy qua E2/E3) so `deepEqual(boGio(khac), boGio(khacDc))`. Nếu câu có mốc lỗi trên DB, `measure()` của push-ops-facts.mjs (dòng 157–164) bắt lỗi và cả hai lần chụp cùng ra khối `aiCalls` `{error: "không đo được: …"}`, nên phép so bằng nhau vẫn xanh. Vế «push-ops-facts.mjs truyền mốc now của lượt» của AC-4 (contract) cũng không có assert nào. E4 khai `pipeline/push-ops-facts.mjs` trong `paths` nhưng chỉ chạy `node --test pipeline/lib/ai-calls.test.mjs`, tệp này không import push-ops-facts. Nếu sửa ngược dòng 243 về `readAiCalls(client, 30)` thì E4 vẫn xanh. Chỉ E3 có thể bắt việc đó, và chỉ theo xác suất: chập chờn gốc khoảng 2/10, nên 10 lượt vẫn xanh hết với xác suất khoảng 0,8^10 ≈ 11%.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **E2 expected tả bản phá dựng bằng sed nhưng probe dùng grep -vF (r3 · tệp đã đổi)**
  Người dùng thấy gì: Lời mô tả cách kiểm trong hồ sơ nghiệm thu nói một đằng, cách kiểm thật làm một nẻo, dù kết quả giống nhau. Người đọc hồ sơ có thể thấy lệch, nhưng sản phẩm không bị ảnh hưởng.
  Căn cứ: Hậu quả nhẹ: chỉ là chữ trong hồ sơ, không mất dữ liệu, người dùng không gặp lỗi; sửa sau rất rẻ khi có lượt chấm kế.
  file: `_acceptance/nhip-song-db-khong-ghi-cay-kho/evals.yaml`
  severity: low
  Đề xuất: known-limits

- **Chốt kiểm bản có mốc dời từ lúc nạp module vào lúc gọi; giờ chỉ còn một tệp test không nằm trong CI hay npm test canh nó (r3 · tệp đã đổi)**
  Người dùng thấy gì: Nếu sau này có người sửa câu đếm lời gọi AI ở một nơi mà quên nơi kia, số liệu lời gọi AI trên trang vận hành trên cloud có thể lặng lẽ báo «không đo được» mà không có cảnh báo nào đỏ.
  Căn cứ: Hậu quả nhẹ: chỉ một ô số liệu vận hành ở trang nội bộ mất giá trị, không mất dữ liệu, và chạy lại bộ test là thấy ngay; chi phí đưa vào CI rẻ nhưng chưa có ai chạm vào đoạn này.
  file: `pipeline/lib/ai-calls.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 3 (kèm 1): AC-4 hứa quan hệ «hai lần chụp cùng mốc ra cùng số» qua push-ops-facts, nhưng E4 chỉ kiểm chuỗi SQL của hàm thư viện; dây nối ở push-ops-facts.mjs không phép đo nào bắt tất định (r3 · tệp đã đổi)**
  Người dùng thấy gì: Nếu ai đó vô tình bỏ việc truyền mốc giờ khi đẩy số liệu vận hành lên cloud, số lời gọi AI giữa hai lần chụp có thể lệch nhau vài đơn vị mà bộ kiểm chính không bắt ngay.
  Căn cứ: Hậu quả nhẹ: chỉ lệch nhẹ một con số nội bộ, không mất dữ liệu; bài kiểm chập chờn ở nơi khác vẫn bắt được theo xác suất.
  file: `pipeline/lib/ai-calls.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2: client giả viết tay nhận mọi câu SQL; bản có mốc AI_CALLS_SQL_MOC chưa từng chạy qua Postgres, và E3 cũng không bắt được nếu câu hỏng (r3 · tệp đã đổi)**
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
