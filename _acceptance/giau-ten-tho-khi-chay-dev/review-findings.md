# Review findings: giau-ten-tho-khi-chay-dev (round 3)

## Trong hợp đồng

Không có mục nào ở vòng này.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Ca HT94-AC-3 chép cây app/src sống mà không bỏ tệp ẩn, nên có thể đỏ ENOENT ngẫu nhiên khi chạy song song với test khác**
  Người dùng thấy gì: Bộ kiểm tự động thỉnh thoảng có thể báo đỏ dù ứng dụng không sai, làm người gộp phải chạy lại. Người dùng ứng dụng không thấy gì khác.
  Căn cứ: Không lộ tên nguồn hay mất dữ liệu, chạy lại là qua và sửa rất rẻ; ghi nhận để người quyết cân nhắc sửa sớm vì nó làm chậm việc gộp.
  file: `app/tests/giau-ten-tho-dev.test.tsx`
  severity: medium
  Đề xuất: known-limits

- **Đối chứng đỏ của bản sản xuất đổi một vụ rò thật (mã 1) thành «phép đo rỗng» (mã 3)**
  Người dùng thấy gì: Khi có rò tên nguồn thật ở bản chính thức, phép đo vẫn báo trượt nhưng có thể giải thích sai là phép đo bị hỏng, khiến người đọc đi tìm nhầm chỗ.
  Căn cứ: Vụ rò không bị che vì phép đo vẫn đỏ; hậu quả chỉ là mất thêm thời gian đọc kết quả.
  file: `_acceptance/giau-ten-tho-khi-chay-dev/rang/luong.mjs`
  severity: medium
  Đề xuất: known-limits

- **Lời đáp không đọc được thân bị nuốt: chỉ in ra, lượt đo vẫn kết luận «sạch» và thoát 0**
  Người dùng thấy gì: Nếu về sau có phần dữ liệu trả về mà phép đo không đọc được, nó vẫn báo sạch dù phần đó chưa được soi tên nguồn.
  Căn cứ: Kết quả lần này không bị ảnh hưởng vì không phần nào bị hụt, nhưng chỗ hở liên quan tới lộ tên nguồn nên cần ghi rõ để lần đo sau để ý.
  file: `_acceptance/giau-ten-tho-khi-chay-dev/rang/luong.mjs`
  severity: medium
  Đề xuất: known-limits

- **«0 lỗi console mới» là hiệu hai số đếm và bỏ lỗi của các lần mở lại, nên lỗi mới có thể lọt**
  Người dùng thấy gì: Phép đo có thể bỏ sót một lỗi mới trên trang nếu cùng lúc một lỗi cũ biến mất, hoặc lỗi chỉ xuất hiện khi mở lại trang.
  Căn cứ: Lần đo này không có lỗi nào ở cả hai bản nên kết quả không đổi, và việc này không làm lộ hay mất dữ liệu.
  file: `_acceptance/giau-ten-tho-khi-chay-dev/rang/luat-do.mjs`
  severity: low
  Đề xuất: known-limits

- **Dấu trên màn của lượt «lenh-may-chu» hiện cả khi lệnh máy chủ chưa trả hoặc lỗi**
  Người dùng thấy gì: Ở lượt bấm xem căn cùng tiêu chí, phép đo không xác nhận được kết quả đã thật sự hiện lên màn.
  Căn cứ: Việc soi tên nguồn trên dữ liệu máy chủ trả về vẫn có, nên rủi ro còn lại nhỏ và không ảnh hưởng người dùng.
  file: `_acceptance/giau-ten-tho-khi-chay-dev/rang/luot.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình): bốn trong năm nơi nhận không có đối chứng dương, gom rỗng vẫn kết luận «sạch» và ĐẠT**
  Người dùng thấy gì: Nếu về sau phép đo không thu được dữ liệu ở một nơi nào đó, nó vẫn có thể báo đạt, khiến một chỗ lộ tên nguồn không được phát hiện.
  Căn cứ: Đây là độ tin cậy của phép đo chỉ chạy khi chấm, chưa có dấu hiệu lần đo này bị rỗng; liên quan tới lộ tên nguồn nên người quyết cần biết.
  file: `_acceptance/giau-ten-tho-khi-chay-dev/rang/luat-do.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 3 (chuỗi có mặt thay cho quan hệ): dấu «1 căn cùng tiêu chí» của lượt lenh-may-chu lấy từ props trang mở đầu, hiện cả khi lệnh máy chủ lỗi**
  Người dùng thấy gì: Phép đo có thể coi lượt bấm xem căn cùng tiêu chí là thành công dù màn đang chờ hoặc báo không tải được.
  Căn cứ: Máy chủ trả lời vẫn được kiểm riêng nên việc soi tên nguồn không hỏng; người dùng không gặp gì.
  file: `_acceptance/giau-ten-tho-khi-chay-dev/rang/luot.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 3 (đo số đếm thay cho quan hệ): «0 lỗi console mới» chỉ là hiệu hai số lượng lỗi**
  Người dùng thấy gì: Một lỗi mới trên trang có thể không bị phát hiện nếu tổng số lỗi không tăng.
  Căn cứ: Không lộ hay mất dữ liệu và lần đo này không có lỗi nào, nên ghi lại là đủ.
  file: `_acceptance/giau-ten-tho-khi-chay-dev/rang/luat-do.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 3 (tập chuỗi có mặt thay cho quan hệ khoá với giá trị): so lời đáp bản sản xuất không thấy giá trị đổi chỗ**
  Người dùng thấy gì: Nếu bản chính thức vô tình đổi chỗ thông tin giữa hai người trong dữ liệu trả về mà không hiện lên trang, phép so trước sau sẽ không thấy.
  Căn cứ: Trường hợp này khó xảy ra với thay đổi của vòng này, và thay đổi hiện lên trang vẫn bị bắt.
  file: `_acceptance/giau-ten-tho-khi-chay-dev/rang/luat-do.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 3 (so dạng đã xoá giá trị): cây HTML bản sản xuất bị thay mọi khoảng thời gian bằng ⏱, không giới hạn số chỗ và không khai**
  Người dùng thấy gì: Phép so bản chính thức trước và sau bỏ qua mọi chữ chỉ thời gian, nên một thay đổi sai về tuổi tin hay giờ giấc có thể không bị phát hiện.
  Căn cứ: Vòng này không nhằm đổi cách hiện thời gian nên rủi ro thấp, và không liên quan tới lộ tên nguồn.
  file: `_acceptance/giau-ten-tho-khi-chay-dev/rang/luat-do.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét lớp nhưng chỉ có điểm-case): luật «lượt có bấm» thiếu ca đỏ cho nhiều vế, sửa hỏng luật mà E3 vẫn xanh**
  Người dùng thấy gì: Nếu ai đó sau này làm hỏng cách phép đo chấm các lượt có bấm, bộ kiểm của phép đo có thể không báo.
  Căn cứ: Chỉ ảnh hưởng công cụ chấm của riêng hồ sơ này, không tới người dùng và không lộ dữ liệu.
  file: `_acceptance/giau-ten-tho-khi-chay-dev/rang/luat-do.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 (fixture viết tay đúng khuôn bên đọc): ca HT94-AC-6 thay toàn bộ câu đọc bằng dòng giả, đường SĐT và party_contacts không được đo ở đâu khác**
  Người dùng thấy gì: Phần hiện số điện thoại và nút gọi ở hồ sơ người chỉ được kiểm bằng dữ liệu dựng tay, nên nếu dữ liệu thật đổi dạng, bộ kiểm có thể không báo.
  Căn cứ: Đây là khoảng hở của bộ kiểm chứ chưa phải lỗi người dùng gặp, bổ sung sau được khi đụng tới phần liên hệ.
  file: `app/tests/giau-ten-tho-dev.test.tsx`
  severity: low
  Đề xuất: known-limits

- **Dấu riêng trên màn của lượt «lenh-may-chu» vẫn do trang mở đầu cấp, không do lệnh máy chủ (r2)**
  Người dùng thấy gì: Ở lượt bấm xem căn cùng tiêu chí, phép kiểm chưa chứng minh kết quả đã thật sự hiện lên màn, chỉ chứng minh máy chủ đã trả lời. Nếu bảng kết quả không hiện, phép kiểm vẫn có thể báo đạt.
  Căn cứ: Đây là khoảng hở của phép kiểm ở một lượt mở, đã được chặn phần lớn nhờ đòi có lời đáp, chưa thấy tên nguồn thật bị lộ, nên ghi hạn chế đã biết là đủ.
  file: `_acceptance/giau-ten-tho-khi-chay-dev/rang/luot.mjs`
  severity: medium
  Đề xuất: known-limits

- **Ca đỏ của «lượt có bấm» không kiểm tên lượt, trái với luật ở đầu tệp và ở E3 (r2)**
  Người dùng thấy gì: Nếu sau này phép đo báo nhầm tên lượt bị trượt ở các lượt có bấm, bộ kiểm không phát hiện. Người xử lý có thể phải mất công tìm sai chỗ.
  Căn cứ: Hiện phép đo vẫn đúng và người dùng cuối không bị ảnh hưởng, không lộ dữ liệu; chỉ là lưới bảo vệ cho lần sửa sau còn thưa, sửa sau rẻ.
  file: `_acceptance/giau-ten-tho-khi-chay-dev/rang/luat-do.test.mjs`
  severity: low
  Đề xuất: known-limits

- **E7 và chú thích đầu luot.mjs còn mô tả dấu riêng theo cách cũ, lệch với lượt «lenh-may-chu» mới (r2)**
  Người dùng thấy gì: Lời mô tả cách kiểm trong hồ sơ không còn khớp với cách kiểm đang chạy. Người duyệt đối chiếu có thể hiểu sai điều đã được chứng minh.
  Căn cứ: Không ảnh hưởng sản phẩm hay dữ liệu, chỉ ảnh hưởng người đọc hồ sơ; ghi lại để biết và chỉnh chữ khi có dịp là rẻ.
  file: `_acceptance/giau-ten-tho-khi-chay-dev/evals.yaml`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét lớp nhưng chỉ có điểm-case): luật mới cho lượt có bấm thiếu ca đỏ ở phần lớn các vế, sửa hỏng luật mà E3 vẫn xanh (r2)**
  Người dùng thấy gì: Nếu sau này ai đó làm yếu luật đánh giá của các lượt có bấm, bộ kiểm vẫn báo đạt. Khi đó một lần lộ tên nguồn ở các lượt này có thể không bị phát hiện.
  Căn cứ: Hiện luật vẫn đúng và chưa có dữ liệu nào bị lộ; rủi ro chỉ đến khi có người sửa phép đo, và bổ sung ca kiểm sau này không đắt.
  file: `_acceptance/giau-ten-tho-khi-chay-dev/rang/luat-do.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (assertion không ghim thông điệp): ca đỏ của lượt có bấm không ghim tên lượt, còn «b» khớp ở đâu cũng đạt (r2)**
  Người dùng thấy gì: Bộ kiểm không phát hiện được nếu phép đo gọi nhầm tên lượt bị trượt ở các lượt có bấm. Người xử lý có thể đi tìm lỗi sai chỗ.
  Căn cứ: Không ảnh hưởng người dùng cuối và không lộ dữ liệu, trùng nội dung với ghi nhận về tên lượt ở trên, sửa sau rẻ.
  file: `_acceptance/giau-ten-tho-khi-chay-dev/rang/luat-do.test.mjs`
  severity: low
  Đề xuất: known-limits

- **E8 không khai bảng ca chung và nguồn hạt giống tên trong paths, nên bằng chứng AC-7 không bị coi là cũ khi chúng đổi (r1)**
  Người dùng thấy gì: Về sau nếu danh sách ca che tên thay đổi, hồ sơ nghiệm thu vẫn có thể coi bằng chứng cũ là còn mới. Bộ kiểm chung của app vẫn chạy lại phần này.
  Căn cứ: Người dùng không thấy gì khác và không lộ dữ liệu ngay, vì đã có lớp kiểm chung chạy lại, nên ghi nhận hạn chế là đủ.
  file: `_acceptance/giau-ten-tho-khi-chay-dev/evals.yaml`
  severity: low
  Đề xuất: known-limits

- **Đối chứng đỏ của bản sản xuất báo nhầm «phép đo rỗng» (mã 3) khi có rò thật ở lượt khác lượt đầu (r1)**
  Người dùng thấy gì: Khi có tên bị lộ thật ở bản sản xuất, phép kiểm vẫn báo trượt nhưng có thể nói nhầm rằng công cụ đo bị hỏng, khiến người đọc mất thời gian tìm sai chỗ.
  Căn cứ: Không che mất vụ lộ nào và người dùng cuối không bị ảnh hưởng; chỉ lời giải thích bị sai trong một tình huống hiếm.
  file: `_acceptance/giau-ten-tho-khi-chay-dev/rang/luong.mjs`
  severity: medium
  Đề xuất: wont-fix

- **Lời đáp không đọc được thân (`hut`) chỉ in ra, không làm lệnh đo trượt (r1)**
  Người dùng thấy gì: Nếu một lần đo sau này không đọc được vài phản hồi của trang, phép kiểm vẫn báo sạch dù chưa xem hết dữ liệu gửi xuống.
  Căn cứ: Các lần đo hiện tại không thiếu phản hồi nào nên kết quả lần này không bị ảnh hưởng; chỉ cần nhớ giới hạn khi đo lại.
  file: `_acceptance/giau-ten-tho-khi-chay-dev/rang/luong.mjs`
  severity: low
  Đề xuất: known-limits

- **Phép so lỗi console bỏ sót lỗi mới: chỉ so số lượng và vứt lỗi của các lần mở lại (r1)**
  Người dùng thấy gì: Nếu thay đổi này hay lần sau làm trang phát sinh một lỗi mới ở lần mở lại hoặc thay chỗ một lỗi cũ, phép kiểm có thể không báo.
  Căn cứ: Chưa thấy lỗi nào trên số đo hiện có và chỉ liên quan bản chạy khi phát triển, không lộ hay mất dữ liệu.
  file: `_acceptance/giau-ten-tho-khi-chay-dev/rang/luat-do.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 3 (đo số lượng trong khi lời hứa là quan hệ): «0 lỗi console mới» chỉ là hiệu hai số đếm (r1)**
  Người dùng thấy gì: Một lỗi mới thế chỗ một lỗi cũ trên trang sẽ không bị phép kiểm phát hiện, dù báo cáo ghi là không có lỗi mới.
  Căn cứ: Chỉ xảy ra khi số lỗi cũ và mới bù nhau, chưa thấy trên số đo hiện có, và không lộ hay mất dữ liệu.
  file: `_acceptance/giau-ten-tho-khi-chay-dev/rang/luat-do.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình): lời đáp không đọc được thân vẫn được kết luận «sạch» (r1)**
  Người dùng thấy gì: Phép kiểm có thể báo không lộ tên ngay cả khi chưa đọc được nội dung trang gửi xuống, nếu sự cố đó xảy ra ở lần đo sau.
  Căn cứ: Lần đo hiện tại đọc đủ nên chưa che mất điều gì; rủi ro chỉ ở các lần đo sau.
  file: `_acceptance/giau-ten-tho-khi-chay-dev/rang/luong.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 3 (đo chuỗi có mặt thay cho quan hệ khoá với giá trị): so lời đáp bản sản xuất không thấy giá trị đổi chỗ (r1)**
  Người dùng thấy gì: Nếu dữ liệu bản sản xuất bị đổi chỗ giữa các dòng mà phần hiển thị ban đầu không đổi, phép so trước và sau có thể không nhận ra.
  Căn cứ: Khác biệt hiện ngay trên trang vẫn bị bắt, chỉ còn một khe hẹp và chưa thấy trường hợp thật nào.
  file: `_acceptance/giau-ten-tho-khi-chay-dev/rang/luat-do.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 2 (fixture viết tay đúng khuôn bên đọc): ca HT94-AC-6 của trang một người thay toàn bộ DB bằng dòng giả (r1)**
  Người dùng thấy gì: Phần số điện thoại ở trang hồ sơ một người mới chỉ được thử bằng dữ liệu dựng tay, nên nếu hiển thị sai với dữ liệu thật thì có thể chưa bị phát hiện.
  Căn cứ: Chưa thấy lỗi hiển thị nào và không có dấu hiệu lộ dữ liệu; đây là thiếu độ phủ của phép thử, bổ sung sau được.
  file: `app/tests/giau-ten-tho-dev.test.tsx`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).

