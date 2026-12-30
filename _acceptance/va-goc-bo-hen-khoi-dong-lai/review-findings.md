# Review findings: va-goc-bo-hen-khoi-dong-lai (vòng 2)

## Trong hợp đồng

- **queryZaloSession vẫn kết luận «mất phiên» sai khi lượt hỏi khác thay phiên trong lúc nó đang ở lượt hai (đã tái hiện)** — `collector/openclaw/hoi-phien-s03-extension.patch:906` · medium · AC: AC-2
  Bản sửa lần 4 và 5 chỉ chặn ca phiên bị thay ở lượt hỏi đầu (luotHoi === 0 thì continue). Khi `apiByProfile.get(profile) !== apiHoi` xảy ra ở lượt hai, mã trả ngay `not-linked` và ghi dòng «mất phiên, loại tu-choi», dù chính nhánh ấy vừa biết phiên bị từ chối không còn là phiên hiện tại.  Kịch bản: phiên api1 trong bộ nhớ bị từ chối. Lượt A bỏ api1, đăng nhập api2 rồi hỏi, câu trả lời về muộn. Lượt B hỏi trên api2, bị từ chối có mã, bỏ api2, đăng nhập api3 và ra linked. Sau đó A nhận từ chối trên api2, thấy bộ nhớ giữ api3 và đã hết vòng nên trả not-linked.  Đã tái hiện trên bản dựng tạm từ hai tệp vá, bằng một ca thêm vào zalo-js.session-query.test.ts: A = not-linked, B = linked, lượt hỏi kế tiếp C = linked, nhật ký có dòng «phiên S03: mất phiên, loại tu-choi». 19 ca có sẵn vẫn xanh vì ca R, S và nhóm «chong» chỉ thử lúc phiên bị thay ở lượt đầu.  Hậu quả: nếu A là lượt hỏi của bước mở kênh, server-channels.ts gọi skipAccount với linked=false; channel-health-policy coi linked=false là «unmanaged» nên bộ tự kiểm không mở lại, kênh nằm chết dù phiên còn dùng được. Nếu A là lượt sức khoẻ thì nhật ký báo «mất phiên» sai. Cùng loại lỗi đã bị REJECT ở lượt chấm 1 (AC-2, quyết định d-20 và d-23). Điều kiện hẹp: hai lượt hỏi chồng nhau và máy chủ từ chối cả phiên vừa đăng nhập lại. Hướng sửa: nhánh này trả `unknown` để gateway tự thử lại, hoặc hỏi lại bằng phiên hiện tại.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **ap.md bỏ bước lập tệp mốc mới sau lần lùi rồi bật lại, nên lệnh phán lùi sẽ mãi ra «lui-bat-lai»**
  Người dùng thấy gì: Sau khi đã lùi và bật lại, hướng dẫn không bảo người vận hành lập mốc theo dõi mới, nên máy sẽ tiếp tục bảo lùi dù kênh đã chạy tốt. Làm theo đúng chữ thì có thể khởi động lại kênh S03 thêm nhiều lần không cần thiết.
  Căn cứ: Chỉ xảy ra khi đã có sự cố phải lùi và không mất dữ liệu cũ, nhưng mỗi lần khởi động lại thừa làm đứt kênh một lúc; bổ sung hướng dẫn thì rẻ và nên làm trước khi cài.
  file: `_acceptance/va-goc-bo-hen-khoi-dong-lai/ap.md`
  severity: medium
  Đề xuất: known-limits

- **Runbook chỉ sang ap.md khi dist đang chạy đã có VHZ3, nhưng cai.sh luôn dừng ở đúng trường hợp ấy**
  Người dùng thấy gì: Sau lần cài đầu, nếu cần dựng và cài lại bản vá thì tài liệu chỉ tới một công cụ luôn từ chối chạy. Người làm dễ quay về cách cũ và vô tình gỡ mất bản sửa này.
  Căn cứ: Lần cài đầu không bị ảnh hưởng và công cụ dừng an toàn chứ không làm hỏng gì; chỉ cần ghi là hạn chế và xử lý khi có lần cài lại.
  file: `_acceptance/va-goc-bo-hen-khoi-dong-lai/cai.sh`
  severity: medium
  Đề xuất: known-limits

- **Điều kiện hết hiệu lực lời thường trực của Mạnh chỉ đòi «năm điều» và bỏ sót điều thứ sáu «agent vẫn 0 lượt», kèm tham chiếu tới mục không còn**
  Người dùng thấy gì: Hướng dẫn nói cài xong khi đạt năm điều trong khi có sáu, nên người làm có thể bỏ qua việc kiểm rằng trợ lý tự động không tự trả lời ai. Một chỗ còn trỏ tới mục không còn tồn tại.
  Căn cứ: Điều bị sót là phép kiểm an toàn nhắn tin nhóm, dù vẫn nằm trong danh sách kiểm; sửa chữ rất rẻ và nên làm trước khi cài.
  file: `_acceptance/va-goc-bo-hen-khoi-dong-lai/ap.md`
  severity: low
  Đề xuất: known-limits

- **ap.md không bảo lập tệp mốc mới sau khi lùi: lệnh phán lùi sẽ luôn trả «lui-bat-lai»**
  Người dùng thấy gì: Sau khi lùi, máy có thể cứ bảo lùi tiếp dù kênh đã lành, khiến người vận hành khởi động lại thêm lần nữa. Trong một số trường hợp máy còn bỏ sót việc kênh bị khởi động lại ngoài ý muốn.
  Căn cứ: Chỉ gặp trong lúc xử lý sự cố sau cài, không mất dữ liệu cũ nhưng gây đứt kênh thừa; bổ sung hướng dẫn thì rẻ.
  file: `_acceptance/va-goc-bo-hen-khoi-dong-lai/ap.md`
  severity: medium
  Đề xuất: known-limits

- **cai.sh hỏng ở bước 1.6 thì thoát mà không báo rằng dist đã bị thay**
  Người dùng thấy gì: Nếu bước kiểm cuối của việc cài bị hỏng, người cài không được báo rằng bản mới đã nằm trên máy. Họ có thể tưởng chưa đổi gì, và lần khởi động lại sau sẽ chạy bản chưa được kiểm đạt.
  Căn cứ: Hiếm gặp và vẫn lùi được bằng công cụ có sẵn, nhưng dễ gây hiểu nhầm trên máy thật; thêm một lời báo thì rẻ.
  file: `_acceptance/va-goc-bo-hen-khoi-dong-lai/cai.sh`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình, assert luôn đúng): ca S của test đơn vị không hề đo «không đăng nhập thêm»**
  Người dùng thấy gì: Một phép kiểm tự động hứa rằng hệ thống không đăng nhập thêm lần nào nhưng thực ra luôn báo đạt. Nếu sau này hành vi ấy hỏng, phép kiểm này sẽ không phát hiện.
  Căn cứ: Người dùng không gặp gì ngay và điều này vẫn được đo ở chỗ khác; sửa sau rẻ.
  file: `collector/openclaw/hoi-phien-s03-extension.patch`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 (fixture viết tay đúng khuôn bên đọc): kiem-truoc.sh chỉ được thử trên đầu ra tien-kiem do phép đo tự gõ**
  Người dùng thấy gì: Bước kiểm an toàn trước khi cài mới được thử bằng dữ liệu mẫu gõ tay. Nếu công cụ cấp dữ liệu đổi cách trình bày, bước kiểm có thể đọc sai mà phép thử vẫn báo đạt.
  Căn cứ: Hiện chưa gây sai nào, rủi ro chỉ đến khi có thay đổi về sau; bổ sung phép thử chỗ nối khá rẻ.
  file: `collector/openclaw/tests/hoi-phien/dien-tap.sh`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét lớp mà chỉ có điểm-case): «mọi điều kiện trừ điều 6» chỉ thử điều 7 và 8**
  Người dùng thấy gì: Phép thử không chứng minh rằng việc cài sẽ bị chặn khi một trong năm điều kiện an toàn đầu không đạt. Nếu bộ lọc bị nới nhầm về sau, sẽ không ai được báo.
  Căn cứ: Hiện chưa thấy bộ lọc sai, chỉ là lưới đỡ còn thưa; thêm ca thử rất rẻ.
  file: `collector/openclaw/tests/hoi-phien/dien-tap.sh`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (thiếu đối chứng dương): vế «nhịp 15 phút cùng kết luận» chỉ thấy 0/1, chưa từng chứng phép đếm nhận ra «connected»**
  Người dùng thấy gì: Phép thử chưa từng chứng tỏ rằng lượt kiểm định kỳ 15 phút nhận ra được một kênh đang nối. Nếu nó mất khả năng ấy, phép thử vẫn báo đạt.
  Căn cứ: Đây là lỗ ở phép thử chứ chưa phải lỗi người dùng gặp, và đo sau cài trên máy thật sẽ lộ sớm; sửa sau rẻ.
  file: `collector/openclaw/tests/hoi-phien/trang-thai.sh`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình): «nhật ký thật 0 dòng của lượt thử» có đối chứng soi tệp cấu hình, không soi dòng nhật ký**
  Người dùng thấy gì: Phép diễn tập chưa chứng minh chắc rằng nó sẽ phát hiện nếu lượt thử ghi nhầm vào nhật ký của hệ thống thật.
  Căn cứ: Hậu quả nếu có chỉ là vài dòng nhật ký lẫn vào, không mất hay lộ dữ liệu, không đáng mở việc riêng.
  file: `collector/openclaw/tests/hoi-phien/dien-tap.sh`
  severity: low
  Đề xuất: wont-fix

- **Hình dạng 3 (lời hứa là quan hệ thời gian, assert chỉ xem kết quả): ca Q nói «trần đúng 12 giây» mà chỉ đo cận trên**
  Người dùng thấy gì: Phép thử nói thời gian chờ đăng nhập lại là đúng 12 giây nhưng chỉ bắt được trường hợp chờ quá lâu. Nếu thời gian chờ bị rút quá ngắn, hệ thống có thể bỏ cuộc sớm mà phép thử vẫn báo đạt.
  Căn cứ: Hiện chưa gây hậu quả cho người dùng và kênh vẫn được thử lại; bổ sung phép đo rất rẻ.
  file: `collector/openclaw/hoi-phien-s03-extension.patch`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
