---
schema_version: 1
feature: Mỗi nhãn đánh giá ghi ai bấm Lưu, model, phiên bản lời nhắc, nấc và giờ duyệt; nhãn máy nộp nằm ở lớp chờ tới khi người chấp thuận
slug: xuat-xu-nhan-lop-cho
owner: phanlemanh@gmail.com
risk_tier: T3
surfaces: [api, cli]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-27
design_doc: docs/superpowers/specs/2026-12-26-xuat-xu-nhan-lop-cho-design.md
---

# Acceptance Contract: xuat-xu-nhan-lop-cho

## Context

Kho nhãn chỉ ghi một tên cho mỗi nhãn, nên nhãn trợ lý lưu và nhãn Mạnh lưu trông như nhau, và số đo độ đúng của model trộn cả hai. Hàng này thêm
xuất xứ cho từng nhãn và một lớp chờ cho nhãn máy nộp. Ba hàng đứng chờ nó: NB6 danh tính riêng cho trợ lý, NB7 bảng lô và thẻ cài lỗi, BT10
bảng việc của agent. Hàng nền: không ô nào trên màn đổi, miễn số trên màn.

Source input: hàng NB2 trong `docs/plan/lo-trinh.json`; ROADMAP §3 mục 61.

## Criteria

- AC-1: Given người có quyền gắn nhãn, When lưu một thẻ ở trang Gắn nhãn, Then mọi dòng nhãn của thẻ ghi người lưu là người, giờ duyệt bằng giờ lưu; thẻ có nháp gửi ra màn thì ghi nấc 1 và nguồn nháp, kèm model và phiên bản lời nhắc khi khoá nháp có mang; thẻ không có nháp thì ghi nấc 0 và ba ô ấy rỗng; nháp đổi giữa lúc mở thẻ và lúc lưu thì không ghi gì và thẻ được tải lại. (cross-layer)
- AC-2: Given một lô máy nộp ở máy thu, When lô nằm chờ, Then bảng nhãn không thêm dòng nào và mọi chỗ đọc nhãn cho đúng số như trước khi nộp; lô thiếu mã lô, model, phiên bản lời nhắc hay nấc, có nấc khác 2, có ô chưa được ký lên nấc 2, có một thẻ sai, hoặc có thẻ đang nằm ở lô chờ khác thì bị từ chối trọn; nộp lại cùng mã cùng nội dung không nhân dòng, cùng mã khác nội dung bị từ chối.
- AC-3: Given một lô đang chờ, When người đăng nhập Ops có quyền gắn nhãn chấp thuận, Then cả lô thành nhãn trong một giao dịch, ghi người lưu là máy, cùng model, phiên bản, nấc, mã lô, người duyệt và giờ duyệt, người gắn là người chấp thuận; thẻ đã đủ người gắn hay chính người ấy đã gắn thì giữ nhãn đang có và kết quả nêu mã thẻ bị bỏ qua; lời gọi bằng mã máy bị từ chối; hai lần chấp thuận cùng lúc chỉ một lần có hiệu lực; lỗi giữa chừng thì không dòng nào ở lại. (cross-layer)
- AC-4: Given một lô đang chờ hay đã chấp thuận, When người trả lô chờ hoặc rút lô đã chấp thuận, Then lô bị trả không bao giờ thành nhãn; rút thì đúng các dòng của lô rời bảng nhãn, nhãn người và nhãn lô khác không đổi, còn dấu vết ai rút và lúc nào, và bản chờ đủ để dựng lại từng dòng đã rời; tệp đóng băng đã sinh giữ nguyên từng byte; ai không chấp thuận được thì cũng không trả hay rút được. (cross-layer)
- AC-5: Given lệnh ghi thẳng vào bảng nhãn, không qua ứng dụng, When dòng ghi người lưu là máy hay người mà thiếu giờ duyệt hoặc người duyệt, Then DB từ chối, trừ nhãn máy ghi lại theo sổ được thiếu giờ duyệt; lệnh không khai người lưu thì dòng ra «không rõ», không ra «người».
- AC-6: Given một lát có nhãn gắn mù, nhãn lưu sau nháp, nhãn máy đã duyệt lô, nhãn không rõ và một lô còn chờ, When chạy lệnh đóng băng, Then tệp có đủ bốn nhóm đầu, kể cả nhãn cũ không có giờ duyệt, và không có thẻ của lô chờ; mỗi dòng ghi một trong bốn xuất xứ kèm model; hai người trùng nhãn mà khác xuất xứ thì ghi xuất xứ yếu hơn; tệp đời trước vẫn đọc được, băm không đổi, xuất xứ đọc ra «không rõ».
- AC-7: Given nhãn đủ bốn xuất xứ, When chạy bộ chấm độ đúng cách đọc và phép đo giữ nháp, Then mỗi số in thêm từng nhóm xuất xứ kèm số thẻ, tổng các nhóm bằng số chung, và số chung bằng số của mã trước hàng này trên cùng dữ liệu.
- AC-8: Given nhãn cũ và bốn sổ tạm của các phiên gắn nhãn, When ghi xuất xứ cho nhãn cũ, Then thẻ có sổ ghi đúng theo sổ, thẻ không có sổ ghi «không rõ», nấc và mã lô để rỗng; thẻ người lưu sau nháp mang nguồn nháp và không bao giờ ra «gắn mù»; sổ không có giờ duyệt thì ô giờ duyệt để rỗng; ô, giá trị, căn cứ, người gắn và giờ lưu của mọi dòng cũ không đổi; chạy lại cho cùng kết quả; sổ sai băm hay mã thẻ không khớp thì dừng và không ghi gì.
- AC-9: Given migration đã áp trên DB có nhãn cũ, When lùi, Then lược đồ và mọi dòng nhãn cũ về như trước, và lệnh lùi dừng, nêu số khi còn lô chờ hay còn nhãn sinh từ lô; bốn bảng nhãn không nằm trong danh sách lên cloud và bộ soát đỏ khi cấy tên một bảng; đường chấp thuận trên cloud trả 503.

## Coverage

- Trục người lưu: người gắn mù | người lưu sau nháp | máy, người duyệt lô | không rõ [thước CE: khung §4.5 và bốn sổ tạm]
- Trục trạng thái lô: chờ | chấp thuận | trả | rút [thước CE: §2.3 thiết kế]
- Trục đường ghi: trang Gắn nhãn | nộp lô | ghi nhãn cũ | ghi thẳng DB [thước CE: quét mọi chỗ ghi `eval_labels` trong kho, 26/12]
- Trục chỗ đọc: đóng băng | bộ chấm cách đọc | giữ nháp | hàng thẻ và tiến độ của màn | khớp hai người | báo cáo ngày | lát ghép tin và gắn căn | tác tử đọc gộp [thước CE: 23 tệp ở §3 thiết kế, cùng phép quét]
- Trục va chạm: người gắn trong lúc chờ | người chấp thuận đã gắn | nháp đổi khi thẻ đang mở | hai lần chấp thuận | một thẻ hai lô | nộp lại [thước CE: §2.3 thiết kế]
- Trục thời gian: nhãn trước migration | nhãn sau migration | sau khi lùi [thước CE: đường áp của migration trong kho]
- Bảng phủ ca kèm số ở §3 tài liệu thiết kế.

## Đường đo

- Thước: thẻ có người lưu ghi rõ, từ 0 lên 698 trên 750 · số từ: đếm `saved_by` theo thẻ trong `eval_labels` sau khi áp, kỳ vọng máy 564, người 134, không rõ 52 · bảo đảm bởi: AC-8

## Out of scope

- Màn bảng lô, thẻ cài lỗi, hệ số bắt lỗi: NB7. Trước NB7 không có màn để bấm chấp thuận.
- Danh tính riêng cho trợ lý và thu hồi khoá: NB6. Trước NB6, trợ lý bấm Lưu qua phiên Ops của Mạnh thì DB vẫn ghi «người», và gọi chấp thuận thì DB vẫn ghi Mạnh duyệt. Danh sách ô nấc 2 còn rỗng nên chưa có lô thật nào.
- Bốn điều ấy trên bảng thẻ `review_queue`: NB5. Bảng việc và nhật ký quyết định của model: BT10.
- Chấp thuận một phần lô; nâng nấc cho bất kỳ ô nào; nộp lô ở nấc khác 2.
- Đưa nhãn hay xuất xứ lên cloud; đổi quy ước gắn nhãn; gắn thêm nhãn mới.
- Tách theo xuất xứ ở phép đo khớp hai người, gắn đúng theo mức, làm giàu và báo cáo ngày: các số ấy giữ như hôm nay.

## Notes

- Mạnh chọn «Ghi theo sổ» cho nhãn cũ lúc 08:13 26/12 (01:13:56Z), theo tin giám sát chuyển; câu này không hỏi lại ở cổng.
- Migration số 188, giám sát cấp. Nấc của nhãn cũ rỗng, thẻ gắn mù nấc 0: giám sát phán 26/12.
- Bốn sổ tạm có chữ bài nên không vào kho; hồ sơ chỉ giữ băm và số đếm. Kiểm 26/12: băm khớp bản nháp.
- Chữ ký Cổng Bằng chứng phủ việc áp migration và ghi xuất xứ nhãn cũ lên DB máy thu khi hồ sơ có đủ năm thứ của ROADMAP §3 mục 50.
- Hàng gộp sau HT95 che tên nguồn trong chữ bài.
- Known limits — chọn ở Cổng Bằng chứng 2026-12-28:
  - Ngoài-1: phép kiểm mới cần phần agent mà job app của CI chưa cài; Mạnh đồng ý thêm một dòng cài đặt trước khi mở PR (Xin-2).
  - Ngoài-2: tệp lô ghi số ở chỗ cần chữ thì lô bị từ chối nhưng lỗi in ra không nêu thẻ, ô nào.
  - Ngoài-3: cùng ca ấy, lỗi của các thẻ còn lại trong lô không được liệt kê.
  - Ngoài-4: ba số chạy thử 9492, 105, 459 trong hồ sơ áp không có phép đo so tự động; đã so tay với nhật ký lượt chấm 1, khớp.
  - Ngoài-5: số khớp hai người khi lô còn chờ chưa được thử trên dữ liệu có hai người gắn thật.
  - Ngoài-6: phần in giữ nháp theo xuất xứ trong báo cáo ngày chưa có ca nào chạy tới.
  - Ngoài-7: phép kiểm chưa đọc nháp đang hiện trên màn để so với nháp được ghi kèm khi lưu.
  - Ngoài-8: ba chỗ đọc nhãn mới thêm chưa được canh chuyện đọc nhầm nhãn còn chờ.
  - Xin-3 (trong hợp đồng, AC-2): lát có khai ô nhận giá trị sai kiểu thay vì từ chối thẻ; phải sửa trước khi ký ô nấc 2 đầu tiên. Hôm nay danh sách ô nấc 2 rỗng nên mọi lô đều bị từ chối.
