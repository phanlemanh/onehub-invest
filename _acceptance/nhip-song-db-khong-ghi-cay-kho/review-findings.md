# Review findings: nhip-song-db-khong-ghi-cay-kho (round 4)

## Trong hợp đồng

- **Hình dạng 3: AC-4 hứa quan hệ «readRecords24h không mốc bằng getSourceFeedHealth().items24h của app», nhưng E5 chỉ so chuỗi SQL với hằng xuất từ chính module đang kiểm** — `_acceptance/nhip-song-db-khong-ghi-cay-kho/evals.yaml:54` · low · AC: AC-4
  AC-4 trong contract ghi: lời gọi không mốc gửi đúng câu cũ, và «readRecords24h không mốc vẫn bằng getSourceFeedHealth().items24h của app». Đây là quan hệ giữa hai con số.  E5 đo vế này ở pipeline/lib/ops-facts-moc.test.mjs dòng 87-89: client giả trả rows rỗng, rồi `assert.equal(goi[1].sql, RECORDS_24H_SQL)` và `params === undefined`. RECORDS_24H_SQL được import từ chính scripts/lib/ops-local.mjs. Nếu nội dung hằng đổi thì cả hai vế cùng đổi, nên assert vẫn xanh. Nó chỉ chứng minh hàm chọn đúng nhánh, không chứng minh «câu cũ» hay «bằng số của app». Không eval nào của hồ sơ (E1-E5) chạy nhánh không mốc trên Postgres rồi so với items24h.  Ca duy nhất so với app là ON22-AC-3 ở app/tests/ops-facts-so-tong-hop.test.tsx. Ca này đi qua push-ops-facts, và sau thay đổi của HT68 push-ops-facts luôn gọi `readRecords24h(client, now)`, tức nhánh có mốc. Nhánh không mốc vì thế không còn phép đo nào so với app.  Hậu quả thấp, vì hai lẽ. Trong kho không còn nơi sản phẩm nào gọi nhánh không mốc. RECORDS_24H_SQL_MOC dựng từ cùng hằng, nên phần lớn lệch vẫn lộ gián tiếp qua ON22-AC-3.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Đổi phép đo của hồ sơ T3 đã ký s03-len-cong (SL1-AC-8) nhưng lời xin duyệt chỉ nêu SD-AC-6, và hợp đồng HT68 không khai ba tệp app mới**
  Người dùng thấy gì: Một bài kiểm tra của tính năng đã được ký trước đó bị sửa cách chạy, nhưng người duyệt không được báo rõ tính năng đó bị chạm. Kết quả hiện vẫn đúng, chỉ thiếu minh bạch khi ký.
  Căn cứ: Nhẹ: hành vi sản phẩm không đổi và kết quả tương đương, chỉ cần ghi chú thêm vào sổ duyệt, sửa sau rất rẻ.
  file: `app/tests/s03-len-cong.test.tsx`
  severity: medium
  Đề xuất: known-limits

- **E5 expected ghi sai: đột biến readAiCalls ở ca ba không trùng dòng gọi ở 0788c675c**
  Người dùng thấy gì: Một câu mô tả trong hồ sơ nghiệm thu nói hơi quá về việc bài kiểm tra từng đỏ ở phiên bản cũ. Người dùng sản phẩm không bị ảnh hưởng.
  Căn cứ: Rất nhẹ: chỉ là lời ghi chú trong hồ sơ, không ảnh hưởng dữ liệu hay người dùng, sửa lại bất cứ lúc nào.
  file: `_acceptance/nhip-song-db-khong-ghi-cay-kho/evals.yaml`
  severity: low
  Đề xuất: known-limits

- **E3 không khai scripts/lib/ops-local.mjs trong paths, nên kết quả xanh của AC-3 có thể được mang sang khi đúng tệp từng làm nó đỏ bị đổi**
  Người dùng thấy gì: Sau này nếu có người sửa lại đúng chỗ từng gây lỗi đếm số liệu vận hành, phép kiểm chạy chồng có thể không được chạy lại và vẫn báo xanh theo kết quả cũ. Lỗi cũ có thể lọt mà không ai thấy ngay.
  Căn cứ: Mức vừa: không mất dữ liệu và còn một phép kiểm khác bắt được phần lớn lỗi đó, nhưng có thể che hồi quy; thêm đường dẫn vào danh sách kích hoạt rất rẻ.
  file: `_acceptance/nhip-song-db-khong-ghi-cay-kho/evals.yaml`
  severity: medium
  Đề xuất: known-limits

- **E5 chạm DB lượt (db-thu.sh) nhưng không khai chay_rieng: true, trái luật đợt MSD (r4 · tệp đã đổi)**
  Người dùng thấy gì: Phép đo cuối của hàng này có thể chạy trên máy chính mà không xin khoá dùng chung, nên có thể chạy chồng với các phép đo khác trên cùng một cơ sở dữ liệu thử. Số đo có thể nhiễu hoặc đỏ giả, nhưng không làm sai dữ liệu thật.
  Căn cứ: Chỉ ảnh hưởng độ tin cậy của lượt chấm, không động tới dữ liệu hay người dùng, và chạy lại là hết; sửa sau rẻ nên ghi nhận rồi tiếp tục.
  file: `_acceptance/nhip-song-db-khong-ghi-cay-kho/evals.yaml`
  severity: high
  Đề xuất: known-limits

- **do-truoc-sua.sh ghi đè tệp đã theo dõi trong cây kho và dùng git checkout HEAD làm mất sửa chưa commit (r4)**
  Người dùng thấy gì: Công cụ đo đối chứng có thể xoá lặng lẽ các sửa chưa lưu của người làm nếu chạy lúc họ đang sửa hai tệp mã liên quan. Người chấm có thể mất công việc dở dang.
  Căn cứ: Chỉ ảnh hưởng người vận hành khi chạy tay đúng lúc đang sửa dở, không chạm người dùng cuối; có thể tránh bằng cách chỉ chạy trên cây sạch nên ghi vào hạn chế đã biết.
  file: `_acceptance/nhip-song-db-khong-ghi-cay-kho/rang/do-truoc-sua.sh`
  severity: medium
  Đề xuất: known-limits

- **Lượt đẩy thật luôn đi bản có mốc, nên records24h có thêm đầu trên `<= mốc` mà getSourceFeedHealth của app không có (r4)**
  Người dùng thấy gì: Trong trường hợp hiếm đồng hồ máy lệch hoặc bản thu ghi đúng lúc đo, số bản thu 24 giờ trên cloud có thể lệch một ít so với trang vận hành trên máy. Chỉ là con số thống kê vận hành, không phải dữ liệu khách.
  Căn cứ: Lệch nhỏ, hiếm, chỉ ở số liệu vận hành nội bộ và tự khớp lại ở lượt đo sau; không mất hay lộ dữ liệu.
  file: `scripts/lib/ops-local.mjs`
  severity: low
  Đề xuất: known-limits

- **do-truoc-sua.sh xoá không báo các sửa chưa commit của hai tệp mã thật (r4)**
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

⚠ Cụm ngoài vùng phủ: 4/4 lỗi rơi vào file không bộ đo nào phủ (app/tests/s03-len-cong.test.tsx, _acceptance/nhip-song-db-khong-ghi-cay-kho/evals.yaml) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
