# Review findings: danh-ba-len-cloud (round 1)

## Trong hợp đồng

- **registry_code_hashes không chứa mã nguồn của nút dự án và trục, nên chặn SOURCE_CODE_NOT_ACCEPTED âm thầm mất ở ?project= và ?q=**
  file: `db/migrations/173_danh_ba_len_cloud.sql:76`
  severity: medium
  AC: AC-7
  source: bugs
  detail: View registry_code_hashes chỉ UNION hai nhánh: mã của toà (JOIN registry_buildings) và mã của căn active (JOIN registry_units). Mã ma_nguon của nút dự án (object_key 'node:…', đếm trên DB local: S06 341, S08 159, S09 170) và của trục (stk_: S08 412, S16 3.051) không vào bảng này. laMaNguon cũ trong data-api/src/routes/properties.ts dò registry_aliases cho MỌI vật thể. laMaNguon mới chỉ tra `registry_code_hashes WHERE code_hmac = ANY($1)`, nên gửi mã dự án của nguồn vào /v1/properties?project=, /v1/properties/lookup?project= hay /v1/projects?q= giờ nhận 200 (rỗng) thay vì 400. Như vậy là trái AC-7, AC-11 và trái chính bảng mã lỗi vừa sửa trong src/docs/tham-chieu.ts (nêu cả `q`, `projectId`). Docstring của laMaNguon vẫn ghi «mọi loại vật thể». Test data-api/test/projects.test.ts:76 tự chèn tay một dòng `prj_…` vào registry_code_hashes, mà view thật không bao giờ sinh ra dòng như vậy, nên test xanh và che chỗ hổng. Cách sửa: thêm nhánh mã nút dự án (và mã trục) vào view, hoặc dựng một bảng băm riêng cho mã dự án.
  rationale: AC-7 đòi gửi project trùng mã nguồn sống thì trả 400 SOURCE_CODE_NOT_ACCEPTED (AC-11 cũng vậy), mà mã nút dự án không có trong bảng băm.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Tệp test mới pipeline/scripts/do-danh-ba-cloud.test.mjs chưa được xếp vào test-nua.json, nên CN-1 của bộ test pipeline đỏ**
  Người dùng thấy gì: Bộ kiểm tra tự động của phần xử lý dữ liệu báo đỏ vì một tệp kiểm tra mới chưa được xếp vào nhóm chạy. Người dùng cuối không thấy gì, nhưng kiểm tra tự động trước khi gộp sẽ bị chặn.
  Căn cứ: Chỉ làm đỏ kiểm tra nội bộ, không ảnh hưởng dữ liệu hay người dùng, và sửa rất rẻ bằng cách xếp tệp vào một nhóm.
  file: `pipeline/scripts/do-danh-ba-cloud.test.mjs`
  severity: high
  Đề xuất: known-limits

- **/v1/projects lọc phường theo region_type='submarket', còn /v1/properties (vừa viết lại cho bản chiếu) vẫn lọc 'ward' — loại không có trong areas, nên city luôn null trên dữ liệu thật**
  Người dùng thấy gì: Khi tra toà hay căn, tên phường luôn để trống, còn khi tìm dự án thì lại có tên phường. Đối tác thấy hai đường của cùng một danh bạ cho thông tin lệch nhau.
  Căn cứ: Thiếu một thông tin hiển thị chứ không sai số liệu, đối tác vẫn tra được toà và căn; sửa sau không mất dữ liệu.
  file: `data-api/src/routes/properties.ts`
  severity: medium
  Đề xuất: new-contract

- **Toà gộp không còn trả 404 MERGED, nhưng tài liệu công khai vẫn hứa «Toà hoặc căn đã gộp → MERGED + mergedInto»**
  Người dùng thấy gì: Tài liệu công khai nói toà đã gộp sẽ trả thông báo «đã gộp» kèm nơi gộp tới, nhưng thực tế nay chỉ báo không tìm thấy. Hiện chưa có toà gộp nào nên chưa ai gặp.
  Căn cứ: Hiện không có toà gộp nào nên chưa ai bị ảnh hưởng, chỉ là chữ trong tài liệu lệch và sửa sau rẻ.
  file: `data-api/src/docs/tham-chieu.ts`
  severity: low
  Đề xuất: known-limits

- **docker-compose bắt buộc DANH_BA_HMAC_KEY bằng `:?` nhưng chú thích, README và .env.example nói vắng biến thì chỉ trả 503**
  Người dùng thấy gì: Ai chạy bản mẫu công khai theo hướng dẫn nhanh sẽ bị dừng ngay vì thiếu một khoá cấu hình, dù tài liệu nói thiếu khoá thì chỉ hai đường danh bạ báo chưa sẵn sàng.
  Căn cứ: Người dùng bản mẫu tự gỡ được bằng cách đặt khoá, không mất dữ liệu; chỉ gây vấp lúc khởi động lần đầu.
  file: `data-api/docker-compose.yml`
  severity: low
  Đề xuất: known-limits

- **do-danh-ba-cloud.mjs thoát 0 khi lời gọi hỏng mà không phải 503 (401, 404, 500, không tìm ra dự án, thiếu DATABASE_URL)**
  Người dùng thấy gì: Lệnh kiểm sau khi triển khai có thể báo thành công dù đường truy cập thật trên mạng đang lỗi, nên người vận hành phải tự đọc số in ra.
  Căn cứ: Người kiểm vẫn thấy mã lỗi in trên màn nên không bị che khuất, chỉ thiếu tín hiệu tự động; sửa sau rẻ.
  file: `pipeline/scripts/do-danh-ba-cloud.mjs`
  severity: medium
  Đề xuất: known-limits

- **city của toà luôn null vì lọc areas.region_type = 'ward', giá trị này không tồn tại; /v1/projects lại lọc 'submarket'**
  Người dùng thấy gì: Tên phường của mọi toà và căn trả về luôn trống, trong khi tìm theo dự án lại có tên phường. Đối tác thấy thông tin thiếu và lệch giữa hai đường.
  Căn cứ: Chỉ thiếu thông tin hiển thị, không sai số liệu hay lộ dữ liệu; sửa sau không mất gì.
  file: `data-api/src/routes/properties.ts`
  severity: low
  Đề xuất: new-contract

- **View registry_code_hashes không bảo đảm duy nhất theo khoá chính cloud (code_hmac, object_key); trùng một dòng là hỏng cả lượt sync**
  Người dùng thấy gì: Nếu sau này dữ liệu có hai mã trùng nhau cho cùng một căn, lượt đồng bộ lên cloud sẽ dừng giữa chừng. Hôm nay chưa có trường hợp nào như vậy.
  Căn cứ: Chưa xảy ra với dữ liệu thật, khi xảy ra thì lượt đồng bộ dừng chứ không ghi sai, và chạy lại sau khi sửa là xong.
  file: `db/migrations/173_danh_ba_len_cloud.sql`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét lớp nhưng chỉ cần một điểm): ca HMAC bỏ qua mọi dòng lệch, chỉ đòi khop > 0**
  Người dùng thấy gì: Phép kiểm tra mã đã băm chỉ cần một dòng đúng là qua, nên nếu băm sai ở phần còn lại thì kiểm tra vẫn xanh. Người dùng có thể tra nhầm căn mà không ai phát hiện sớm.
  Căn cứ: Rủi ro chỉ xuất hiện nếu băm sai thật, và có thể phát hiện khi đo trên dữ liệu thật; siết bài kiểm sau rẻ.
  file: `pipeline/tests/danh-ba-len-cloud.itest.mjs`
  severity: high
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên ma trận nhưng chỉ có tổng gộp): E1 khai ma trận chín ô và ca 'luat-thang', test chỉ so năm tổng với bản chép luật**
  Người dùng thấy gì: Bài kiểm chỉ so tổng số, không thử từng tình huống mâu thuẫn, nên một lỗi chọn sai thuộc tính căn có thể lọt qua. Người dùng có thể thấy diện tích hay số phòng sai ở một số căn.
  Căn cứ: Lỗi nếu có chỉ ở thuộc tính một số căn và sửa lại bằng cách tính lại bản chiếu; không mất dữ liệu gốc.
  file: `pipeline/tests/danh-ba-len-cloud.itest.mjs`
  severity: high
  Đề xuất: known-limits

- **Hình dạng 3 (assert «có mặt» thay cho quan hệ): E4 hứa số dòng cloud = số view, test chỉ assert staged.length > 0**
  Người dùng thấy gì: Bài kiểm đồng bộ chỉ xác nhận có dữ liệu được chuẩn bị, không xác nhận số dòng trên cloud bằng số dòng ở máy thu. Nếu thiếu dòng thì phải đo lại sau khi đồng bộ thật.
  Căn cứ: Đo số dòng thật sau lượt đồng bộ đầu sẽ lộ ngay chênh lệch, và đồng bộ chạy lại được nên không mất dữ liệu.
  file: `pipeline/sync-cloud-danh-ba.test.mjs`
  severity: high
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên lớp, chỉ có một điểm và hằng số viết tay): E10 khai ba ca âm có đối chứng và số rút từ view, test chỉ có một ca so với hằng 1**
  Người dùng thấy gì: Số tin đang rao của mỗi toà chỉ được thử trên một trường hợp, nên tin gắn mức dự án hay tin chưa gắn có thể bị đếm nhầm mà không ai phát hiện. Đối tác có thể thấy số tin lệch.
  Căn cứ: Chỉ làm lệch một con số hiển thị, tự đúng lại khi tính lại; sửa sau rẻ.
  file: `data-api/test/properties-ban-chieu.test.ts`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 (fixture viết tay đúng khuôn bên đọc): ca L4 của sync tự dựng bảng v_toa_l4 thay vì cấy một toà L4 thật**
  Người dùng thấy gì: Bài kiểm chặn toà nhà thấp tầng dùng dữ liệu dựng sẵn thay vì toà thấp tầng thật, nên nếu cách nhận diện toà thấp tầng hỏng thì bài kiểm vẫn xanh. Toà thấp tầng có thể lên cloud nhầm.
  Căn cứ: Hiện chỉ có 25 toà như vậy và đã đếm được trước khi gửi, nên lộ ra khi đo số toà trên cloud; gỡ bỏ được ở lượt sau.
  file: `pipeline/sync-cloud-danh-ba.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 (fixture viết tay đúng khuôn bên đọc): ca may-thu-chua-ap giả client trả sẵn danh sách bảng vắng**
  Người dùng thấy gì: Bài kiểm trường hợp máy thu chưa áp bảng mới dùng dữ liệu giả, nên không chứng minh việc nhận ra bảng vắng chạy đúng thật. Nếu sai, lượt đồng bộ sẽ báo lỗi chứ không ghi sai.
  Căn cứ: Hậu quả nhẹ vì lỗi chỉ làm lượt đồng bộ dừng hay bỏ qua và chạy lại được; chi phí dựng bài kiểm thật cao hơn nhiều.
  file: `pipeline/sync-cloud-danh-ba.test.mjs`
  severity: low
  Đề xuất: wont-fix

⚠ Cụm ngoài vùng phủ: 2/14 lỗi rơi vào file không bộ đo nào phủ (data-api/src/docs/tham-chieu.ts, data-api/docker-compose.yml) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
