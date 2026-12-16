# Review findings: danh-ba-len-cloud (round 3)

## Trong hợp đồng

- **Hình dạng 5 (tuyên quét lớp mà không có danh sách viết trước) + 3 (lời hứa quan hệ): E11 lấy danh sách lệch được phép từ chính view đang chấm, không khai trước, không so số**
  file: `pipeline/scripts/so-route-danh-ba.mjs:95`
  severity: medium
  AC: AC-6
  source: measurement
  detail: E11 hứa «danh sách lệch được phép khai trong tệp trước khi chạy: … 173 toà đổi nút vùng, 25 toà L4 vắng». Nhưng ở dòng 95 tập miễn L4 được tính lúc chạy bằng `SELECT building_key FROM v_toa_l4`, mà v_toa_l4 là view do migration 173 tạo, tức là chính vật đang chấm. Tập doiNut cũng tính lúc chạy. Không có tệp nào khai trước, và không có assert nào ghim số phep_l4 = 25 hay phep_doi_nut = 173; các số này chỉ được in ra. Nếu v_toa_l4 nhận nhầm một toà thường là L4, route mới trả 404 cho toà đó và hàm `xet` lặng lẽ tính vào phep_l4, nên phép so vẫn xanh. Thêm nữa, ngoại lệ `suaCity` ở dòng 46 (city null → có tên) áp cho MỌI toà chứ không riêng toà trong một danh sách khai trước, và chú thích ghi nó được thêm ở vòng 2. Kết quả là phép đo chỉ assert soChan = 0, không kiểm được quan hệ «lệch thực tế = đúng danh sách đã khai».
  rationale: AC-6 đòi lệch chỉ được ở danh sách khai trước (173 toà đổi nút vùng, 25 toà L4 vắng) nhưng phép đo tính danh sách từ chính view đang chấm.

- **Hình dạng 5 (tuyên quét lớp nhưng tập không phủ trọn): E14 quét «toàn bộ mã nguồn sống» với dạng còn tiền tố du_an/, nên bỏ sót mã dự án trần**
  file: `pipeline/scripts/dem-danh-ba-cloud.mjs:90`
  severity: medium
  AC: AC-2
  source: measurement
  detail: Hàm quetMa dựng tập mã sống bằng `SELECT DISTINCT upper(btrim(value)) FROM registry_aliases WHERE kind='ma_nguon'`. Mã của nút dự án lưu dạng `du_an/<mã>`, nên tập chỉ có `DU_AN/XYZ`. Cùng tệp đó, sqlDem.registry_code_hashes (và migration 174) coi mã sống của nút là phần sau tiền tố (`regexp_replace(... '^du_an/', '', 'i')`), và E7 chặn đúng chuỗi trần ấy bằng 400. Vì vậy một cột chữ của bản chiếu chứa mã dự án trần `XYZ` sẽ không bao giờ trùng `DU_AN/XYZ`, phép quét báo «0 trùng» cho cả một lớp mã. Chiều đỏ `--cay` chỉ cấy mã của toà (không có tiền tố), nên không lộ ra khoảng hở này.
  rationale: AC-2 đòi 0 giá trị nào của các view trùng mã nguồn sống trong 424.324 mã, mà phép quét bỏ sót cả lớp mã dự án trần.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **docker-compose và .env.example nói sai về khoá danh bạ; bản mẫu chạy compose giờ trả 503 ở /v1/properties**
  Người dùng thấy gì: Người dùng kho công khai làm theo hướng dẫn khởi động nhanh sẽ gặp lỗi «danh bạ chưa sẵn sàng» ở phần tra dự án và toà. Chú thích trong tệp cấu hình nói sai về giá trị khoá phải đặt.
  Căn cứ: Chỉ ảnh hưởng người thử bản mẫu, không mất hay lộ dữ liệu; người dùng tự gỡ được khi đọc README, sửa sau rẻ.
  file: `data-api/docker-compose.yml`
  severity: medium
  Đề xuất: known-limits

- **data-api/src/lib/ten-toa.ts thành mã chết, mà test vẫn coi nó là luật tên toà của route**
  Người dùng thấy gì: Còn một đoạn mã cũ không dùng nữa nằm trong kho công khai, và một bài kiểm tra vẫn mô tả sai nó là luật hiện hành. Khách hàng không thấy khác biệt nào.
  Căn cứ: Không ảnh hưởng dữ liệu hay kết quả trả cho khách; chỉ gây hiểu nhầm cho người đọc mã, dọn sau rẻ.
  file: `data-api/src/lib/ten-toa.ts`
  severity: low
  Đề xuất: known-limits

- **docker-compose and .env.example say any DANH_BA_HMAC_KEY works with the sample DB, but only the public sample key does; any other value makes lookup and the source-code check fail silently**
  Người dùng thấy gì: Nếu người thử bản mẫu đặt một khoá tuỳ ý, việc tra căn luôn trả rỗng và việc chặn mã nguồn không hoạt động, mà không có báo lỗi nào.
  Căn cứ: Chỉ xảy ra ở bản mẫu thử, không đụng dữ liệu thật; người dùng tự sửa được khi đặt đúng khoá mẫu như README ghi.
  file: `data-api/docker-compose.yml`
  severity: low
  Đề xuất: known-limits

- **E11 'dung' falls back silently to a stale origin/main when git fetch fails, and after merge it compares the new route with itself**
  Người dùng thấy gì: Nếu chạy lại phép so sánh sau khi gộp, nó sẽ so bản mới với chính nó và luôn xanh, nên không còn phát hiện được lệch.
  Căn cứ: Không ảnh hưởng khách hay dữ liệu; chỉ làm phép đo lại sau gộp vô nghĩa, ghi chú là đủ.
  file: `pipeline/scripts/danh-ba-cloud-db.sh`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 2 (lệch cấy viết tay thay vì sinh từ writer): chiều đỏ của E11 sửa JSON trả lời, không dùng bản sao view hỏng như eval khai**
  Người dùng thấy gì: Phép thử «cố ý làm sai để xem có bị bắt không» chỉ chứng minh bắt được một lệch đã cấy sẵn, chưa chứng minh bắt được lỗi thật của cách chọn tên toà.
  Căn cứ: Không làm sai dữ liệu khách nhận; chỉ làm bằng chứng kiểm thử yếu hơn lời khai, bổ sung sau được.
  file: `pipeline/scripts/so-route-danh-ba.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 (fixture viết tay đúng khuôn bên đọc): ca l4-sync ghi đè v_toa_l4 bằng một toà thường, không cấy toà L4 thật**
  Người dùng thấy gì: Phép thử soát toà thấp tầng dùng dữ liệu dựng tay nên nếu cách nhận diện toà thấp tầng sai thì phép thử này vẫn xanh.
  Căn cứ: Không tác động trực tiếp lên khách; các ca khác đã phủ luật này, củng cố sau rẻ.
  file: `pipeline/sync-cloud-danh-ba.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 (câu route viết tay đúng khuôn, không rút từ route): ca chi-muc EXPLAIN tám câu SQL tự viết**
  Người dùng thấy gì: Phép kiểm tốc độ tra cứu dùng câu hỏi chép tay nên nếu câu thật của hệ thống đổi, phép kiểm vẫn xanh và tra cứu có thể chậm đi mà không ai biết.
  Căn cứ: Hiện chưa có bằng chứng chậm thật; nếu có thì chỉ chậm chứ không mất hay lộ dữ liệu, sửa sau rẻ.
  file: `pipeline/tests/danh-ba-len-cloud-ddl.itest.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 3 (assert chuỗi có mặt trong khi lời hứa là quan hệ): ca ten-nguon kiểm mã S0x có mặt ở đâu đó trong JSON**
  Người dùng thấy gì: Phép thử việc thay tên nguồn thật bằng mã chỉ kiểm mã có xuất hiện đâu đó, chưa kiểm đúng ô tên toà đã được thay.
  Căn cứ: Không làm lộ tên nguồn ra khách; chỉ làm bằng chứng kiểm thử lỏng, siết lại sau rẻ.
  file: `pipeline/sync-cloud-danh-ba.test.mjs`
  severity: low
  Đề xuất: known-limits

⚠ Cụm ngoài vùng phủ: 2/10 lỗi rơi vào file không bộ đo nào phủ (data-api/docker-compose.yml) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
