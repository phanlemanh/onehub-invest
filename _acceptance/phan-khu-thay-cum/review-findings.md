# Review findings: phan-khu-thay-cum (round 1)

## Trong hợp đồng

Không có.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **mappings.yaml không cập nhật khi subzoneCount đổi nguồn và đổi điều kiện null (AGENTS.md luật 3, ADR-0011)**
  Người dùng thấy gì: Người dùng cổng và đối tác API không thấy gì khác, nhưng tài liệu nội bộ vẫn tả số phân khu theo cách tính cũ, người làm sau có thể hiểu sai.
  Căn cứ: Không ảnh hưởng số liệu người dùng thấy và không mất hay lộ dữ liệu; sửa sau chỉ là cập nhật vài dòng mô tả.
  file: `pipeline/mappings.yaml`
  severity: medium
  Đề xuất: known-limits

- **Phép giữ ba bản chép của luật phan-khu-tra-ra khớp nhau chỉ nằm trong _acceptance, không bộ test nào của CI chạy**
  Người dùng thấy gì: Về sau nếu ai đó sửa luật chọn phân khu ở một nơi mà quên hai nơi còn lại, trang dự án, số phân khu và API có thể nói khác nhau mà không bị chặn ngay.
  Căn cứ: Hôm nay ba nơi chưa được báo là lệch, rủi ro chỉ đến khi có lần sửa sau; bổ sung phép canh thường trực là việc nhỏ.
  file: `app/src/lib/phan-khu-tra-ra.ts`
  severity: medium
  Đề xuất: known-limits

- **Trang dự án gom phân khu của cả dự án con, sổ dự án thì dừng ở dự án gần nhất, nên subzoneCount có thể khác số tên trên trang**
  Người dùng thấy gì: Khi sau này có dự án con mang phân khu riêng, trang dự án cha có thể liệt kê nhiều tên hơn con số phân khu trả cho đối tác.
  Căn cứ: Chưa xảy ra với dữ liệu hiện có và không mất hay lộ dữ liệu; chỉ cần xử lý trước khi danh bạ có dự án lồng nhau mang phân khu.
  file: `app/src/lib/projects-public.ts`
  severity: low
  Đề xuất: known-limits

- **Trang dự án đi xuống cả dự án con, còn sổ dự án và data-api dừng ở dự án con: số phân khu lệch nhau khi có dự án lồng nhau**
  Người dùng thấy gì: Nếu sau này có dự án lớn chứa dự án con, số phân khu và danh sách tên trên trang có thể không khớp, thậm chí đếm cả tên cụm hay loại công trình.
  Căn cứ: Hôm nay chưa dự án nào lồng nhau nên người dùng chưa gặp; cần ghi nhớ để sửa trước khi nạp dự án lồng nhau.
  file: `app/src/lib/projects-public.ts`
  severity: low
  Đề xuất: known-limits

- **E4 ghi chiều đỏ phải in 24 cho Grand Park, nhưng bộ đo in và khẳng định 23**
  Người dùng thấy gì: Người dùng không bị ảnh hưởng; chỉ là hồ sơ nghiệm thu ghi số cũ của Grand Park lệch một đơn vị so với số đo được, người chấm có thể bối rối.
  Căn cứ: Chỉ là chữ trong hồ sơ, đã có ghi chú giải thích chỗ lệch và không đổi điều người dùng thấy.
  file: `_acceptance/phan-khu-thay-cum/evals.yaml`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình, không đối chứng): «dòng Toà y như trước» so mã mới với bản sao của chính mã mới**
  Người dùng thấy gì: Lời hứa dòng Toà trên trang tin không đổi chưa được kiểm trên dữ liệu thật, nên nếu có sai lệch thì người xem tin mới là người phát hiện.
  Căn cứ: Chưa có dấu hiệu dòng Toà bị sai và còn một ca thử nhỏ che một phần; nếu sai thì chỉ là chữ hiển thị, sửa được mà không mất dữ liệu.
  file: `_acceptance/phan-khu-thay-cum/rang/tin-that.mts`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét lớp, chỉ có điểm-case): phép soát «chỉ một chỗ đọc subzone_count của hồ sơ» mù với mọi tệp .sql**
  Người dùng thấy gì: Phép soát có thể không phát hiện nếu một chỗ khác vẫn lấy số phân khu cũ, khi đó người dùng hoặc đối tác có thể thấy con số chưa lọc cụm.
  Căn cứ: Chưa phát hiện chỗ nào thật sự đọc số cũ; hậu quả nếu có chỉ là một con số sai, không lộ hay mất dữ liệu.
  file: `_acceptance/phan-khu-thay-cum/rang/that.mts`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (đối chứng đỏ rỗng): chiều đỏ «ra tên cụm» của PB42 bị đổi thành so một câu SQL với chính nó, không còn qua route**
  Người dùng thấy gì: Một phép thử cũ về việc API không trả tên cụm nay không còn chứng minh được là nó biết báo lỗi, nên lỗi tái phát ở API có thể lọt.
  Căn cứ: Người dùng chưa gặp sai lệch nào; đây là độ tin của phép thử, có thể làm chặt lại sau với chi phí nhỏ.
  file: `data-api/test/toa-treo-sau-that.test.ts`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính không đối chứng): bộ lọc «danh sách đóng» của E11 bỏ qua mọi dòng có chữ chayLuatCu/tenSubzoneGan, kể cả dòng đổi giá trị kỳ vọng**
  Người dùng thấy gì: Phép kiểm chống đổi kết quả mong đợi của các phép thử cũ có kẽ hở, nên một thay đổi kỳ vọng ở vài dòng có thể không bị phát hiện.
  Căn cứ: Không tác động trực tiếp tới người dùng hay dữ liệu; người duyệt vẫn xem được thay đổi của các phép thử khi gộp.
  file: `_acceptance/phan-khu-thay-cum/rang/chay.sh`
  severity: medium
  Đề xuất: known-limits

⚠ Cụm ngoài vùng phủ: 6/9 lỗi rơi vào file không bộ đo nào phủ (pipeline/mappings.yaml, _acceptance/phan-khu-thay-cum/evals.yaml, _acceptance/phan-khu-thay-cum/rang/tin-that.mts, _acceptance/phan-khu-thay-cum/rang/that.mts, data-api/test/toa-treo-sau-that.test.ts, _acceptance/phan-khu-thay-cum/rang/chay.sh) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
