# Review findings: danh-ba-nguoi-len-cloud (round 1)

## Trong hợp đồng

- **Chế độ --hai-phia (E9): dung sai rơi về toàn bộ số người khi bảng parties trên cloud rỗng, và cùng một dung sai áp cho mọi ô đếm** — `pipeline/scripts/do-danh-ba-nguoi-cloud.mjs:348` · low · AC: AC-8
  `moc ?? 0` biến max(created_at) bằng NULL (cloud parties rỗng) thành mốc 1970. Khi đó `moi` = mọi người ở máy thu, và dungSai = moi + chenh được dùng chung cho mọi khoá của soBang: số người theo nguồn × trạng thái, bí danh theo kind, tài khoản theo nguồn, liên hệ. Ví dụ với số E7: bí danh ten 46.638 và liên hệ 880 đều nhỏ hơn 62.622 người, nên cloud bằng 0 ở các ô ấy vẫn được tính là khớp; chỉ ô vai (210k) còn bắt được lệch. Kể cả khi cloud có dữ liệu, dung sai «người mới» cũng được cộng vào cả ô bí danh, vai, liên hệ, vốn không cùng đơn vị. Lệnh kiểm sau của bước 4 vì vậy có thể xanh dù một bảng không lên. Nên: cloud rỗng thì báo lỗi thay vì lấy mốc 0, và tính dung sai riêng cho từng loại ô.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Sáu bảng Người lên cloud mà không áp bộ lọc tin S03 đọc từ ảnh (GT9 IMAGE_ONLY_ROWS)**
  Người dùng thấy gì: Người chỉ có tin rao đọc từ ảnh vẫn hiện trên bản cloud, kèm tên và số điện thoại, dù luật hiện hành giữ nhóm tin này ở máy thu.
  Căn cứ: Đây là câu hỏi luật dữ liệu cần Mạnh quyết (lọc theo luật cũ hay duyệt ngoại lệ), nên tách thành việc riêng để không lẫn vào lượt này; dữ liệu đã lên thì khó thu hồi.
  file: `pipeline/sync-cloud.mjs`
  severity: medium
  Đề xuất: new-contract

- **Đường sync sáu bảng Người không lọc tin S03 đọc từ ảnh như luật GT9 đang áp cho sellers**
  Người dùng thấy gì: Một số người bán chỉ có tin đọc từ ảnh sẽ có hồ sơ trên cloud, trong khi bảng người bán cố ý giữ họ ở máy thu.
  Căn cứ: Cùng gốc với mục trên: cần Mạnh quyết lọc hay duyệt ngoại lệ; nên xử lý một lần cho cả hai, trước lượt ghi dữ liệu đầu tiên lên cloud.
  file: `pipeline/sync-cloud.mjs`
  severity: medium
  Đề xuất: new-contract

- **Tờ áp: bước 3 và bước 4 không thật sự tách được, khoảng hở giữa bước 2 và 3 làm hỏng cả lượt sync**
  Người dùng thấy gì: Nếu áp lệnh không đúng thứ tự, lượt đồng bộ tự động có thể lỗi toàn bộ hoặc đẩy dữ liệu thật lên cloud trước khi Mạnh cho phép.
  Căn cứ: Người áp có tờ hướng dẫn và làm theo thứ tự liền nhau thì tránh được; lượt đồng bộ lỗi sẽ tự chạy lại, nên hậu quả nhẹ nếu ghi rõ lưu ý.
  file: `_acceptance/danh-ba-nguoi-len-cloud/ap.md`
  severity: medium
  Đề xuất: known-limits

- **Trên cloud, bí danh tên đã bị che (NULL) che khuất tên hợp lệ cũ hơn**
  Người dùng thấy gì: Trên bản cloud, một số người có thể hiện «chưa biết» ở cột Tên dù còn tên khác hợp lệ.
  Căn cứ: Chỉ là hiển thị thiếu tên cho một số ít người, không mất hay lộ dữ liệu, và sửa sau vẫn rẻ.
  file: `app/src/lib/ops/people-loc.ts`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (một assertion phủ định đứng một mình): HS-AC-7 với VERCEL=1 chỉ kiểm rằng chữ «Chỉ ở máy thu» không có mặt**
  Người dùng thấy gì: Bài thử hồ sơ một người trên cloud có thể báo xanh dù trang hiện rỗng hay lỗi.
  Căn cứ: Không ảnh hưởng người dùng trực tiếp; các ca anh em và phép đo sau áp vẫn bắt được trang hồng, nên chỉ cần ghi lại.
  file: `app/tests/ho-so-360-nguoi.test.tsx`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên phủ một lớp nhưng chỉ đo vài điểm): E1 hứa băm nội dung «mọi bảng có sẵn», test chỉ băm bốn bảng danh bạ**
  Người dùng thấy gì: Bài thử việc nâng cấp dữ liệu chỉ chứng minh bốn bảng không bị đổi nội dung, chưa phủ mọi bảng như mô tả.
  Căn cứ: Rủi ro thấp vì nâng cấp chỉ tạo bảng mới và đã có kiểm văn bản bù; sửa lúc nào cũng rẻ.
  file: `pipeline/tests/danh-ba-nguoi-len-cloud.itest.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (một assertion phủ định đứng một mình): NG5-AC-5/quyen kiểm has_table_privilege = false nhưng không có đối chứng dương nào cho thấy thiếu REVOKE thì kết quả là true**
  Người dùng thấy gì: Bài thử quyền truy cập có thể xanh dù thiếu câu thu hồi quyền, nên khó tin tuyệt đối.
  Căn cứ: Quyền thật trên cloud còn được đo lại sau áp; sai sót này nếu có sẽ lộ ở bước kiểm sau nên chỉ cần ghi lại.
  file: `pipeline/tests/danh-ba-nguoi-ddl.itest.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 1 (đo văn bản chỉ dẫn thay vì đầu ra): NG5-AC-6/ten-bang grep chuỗi registry_aliases trong ba tệp, còn câu đọc bảng ấy đã chuyển sang people-nguon.ts**
  Người dùng thấy gì: Một bài thử chỉ tìm chữ trong mã nên không chứng minh trực tiếp cloud không đọc bảng cũ.
  Căn cứ: Hành vi thật đã được hai ca khác kiểm, người dùng không thấy khác biệt, sửa sau rẻ.
  file: `app/tests/danh-ba-nguoi-len-cloud.test.tsx`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
