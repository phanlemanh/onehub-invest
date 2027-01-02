---
schema_version: 1
feature: Kênh S03 đứt vì lỗi mạng thì tự nối lại; chỉ báo mất phiên khi máy chủ từ chối thật
slug: va-goc-bo-hen-khoi-dong-lai
owner: phanlemanh@gmail.com
risk_tier: T3
surfaces: [cli, config]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-29
design_doc: docs/superpowers/specs/2026-12-29-va-goc-bo-hen-khoi-dong-lai-design.md
---

# Acceptance Contract: va-goc-bo-hen-khoi-dong-lai

## Context

Gateway hỏi plugin kênh S03 «phiên còn dùng được không» ở hai chỗ: trước mỗi lần mở kênh, và mỗi phút một lần khi tự kiểm sức khoẻ. Plugin trả
«mất phiên» cho mọi lỗi: phiên chết, rớt mạng, máy chủ bận, quá 12 giây, kho phiên bận. Hỏng theo hai bước:

1. Lượt hỏi mỗi phút gặp lỗi thì plugin tắt luôn kết nối đang nghe tin, dù kết nối ấy còn sống.
2. Năm giây sau gateway mở lại kênh, hỏi lại, vẫn lỗi. Gateway nghe «mất phiên» thì bỏ qua kênh, không ghi nhật ký, không mở lại nữa.

Trên bản giả dùng mã lõi gateway thật: mạng chớp 20 giây đúng lúc hỏi là kênh chết hẳn, một giờ sau vẫn chưa lên. Trả «chưa hỏi được» thay cho
«mất phiên», và không tắt kết nối đang sống vì lỗi mạng, thì cùng ca ấy kênh không đứt lần nào.

Lộ trình ghi gốc là «bộ hẹn khởi động lại không chạy». Đo ngày 28/12 cho thấy bộ hẹn có chạy, rồi bỏ qua kênh im lặng.

Hàng nền: không con số nào trên màn đổi. Từ 25/11 tới trưa 29/12 kết nối đóng 13 lần: 11 lần tự nối lại trong 6 tới 8 giây, một lần (27/12) mất phiên
thật, một lần (29/12) phiên còn sống mà kênh nằm chết. Ca 29/12 là lỗi này trên máy thật: mạng máy thu hỏng từ khoảng 07:04 tới 11:30; mạng lành rồi,
gateway tự hỏi thấy phiên còn, kênh vẫn không lên (`evidence/ca-may-that-2912.md`).

Ngày 23 và 24/11 là đợt chuyển máy, hai nơi cùng đăng nhập nên kết nối bị đóng hàng trăm lần; không tính. Mười trong 13 lần mang mã đóng trùng với mã
plugin dùng khi tự tắt; máy chủ cũng có thể dùng mã ấy, nên chưa chứng minh plugin tự tắt. Ca 09/11 giống lỗi này nhưng nhật ký cũ không còn, nên
cũng chưa chứng minh.

**Không cứu được ca 27/12.** Phiên bị máy chủ đẩy ra thì chỉ có quét QR.

Source input: giám sát giao ngày 28/12/2026, bổ sung ca 29/12; bản soát S03 đứt 27/12 trong thư mục ghi chú chung của đợt.

## Criteria

- AC-1: Given lượt hỏi phiên gặp rớt mạng, quá 12 giây, máy chủ báo 503 hay 429, trang lạ, bước hai của đăng nhập hỏng hoặc kho phiên đọc lỗi, When
  kết nối đang sống, Then lỗi mạng hay lỗi máy chủ không làm plugin tắt kết nối ấy; And When kết nối vừa đóng hoặc gateway vừa khởi động, Then kênh tự
  nối lại chậm nhất 15 phút sau khi hết lỗi, dù lỗi kéo dài 2 phút hay 3 giờ, không cần người và không khởi động lại gateway.
- AC-2: Given máy chủ trả lời mà không cho đăng nhập, hoặc kho đọc được mà không có phiên, When gateway hỏi phiên, Then kênh báo «mất phiên» và đứng
  yên; số lần đăng nhập không nhiều hơn bản đang chạy; And When có phiên mới từ quét QR, Then kênh nối lại. Không có kết nối đang sống mà phiên trong
  bộ nhớ bị từ chối thì thử đăng nhập đúng một lần bằng phiên lưu, ngay trong lượt hỏi ấy, rồi mới kết luận.
- AC-3: Given một lượt hỏi phiên không ra «còn phiên», When lượt ấy xong, Then nhật ký gateway có đúng một dòng ghi giờ, «mất phiên» hay «chưa hỏi được
  phiên» và loại lỗi; vì vậy lần bỏ qua kênh nào cũng có dòng. Dòng không mang cookie, khoá, mã máy, tên tài khoản hay chữ mà bộ canh đang dò, và không
  chen vào đầu ra máy đọc của lệnh trạng thái.
- AC-4: Given năm chỗ khác cũng hỏi phiên (nhắn người đã ghép, công cụ của agent, hai bước quét QR, bước cài đặt), When kết quả là bất kỳ trạng thái
  nào, Then chúng trả lời đúng như trước vòng và đường gửi không mở thêm ca nào.
- AC-5: Given bản vá, When so với bản đang cài, Then mã gửi tin, mã cổng nhóm, mã nhận tin và tệp khai báo của plugin không đổi; bộ canh chạy trên bản
  dựng mới cho cùng kết quả ở bảy lớp khoá gửi tin nhóm; cấu hình gateway thật không đổi một byte.
- AC-6: Given bản dựng từ tệp vá trong kho, When diễn tập cài rồi lùi ở thư mục thử, Then bản mới nạp được trên bản gateway đang dùng, lùi xong giống
  hệt bản sao lưu, mã album của S03 còn nguyên, gateway thật không bị chạm; và hồ sơ áp có đủ lệnh áp, số chạy thử, sao lưu trước, cách lùi,
  lệnh kiểm sau.

## Coverage

Hai trục: hỏi phiên ra gì × lúc nào hỏi. Số lần đếm từ nhật ký gateway, 25/11 tới 29/12, theo dòng «listener closed». Dạng lỗi đếm bằng cách cho thư viện kênh thật (2.2.0) chạy trên mạng giả.

| Ô | Số lần thật | Ca kiểm |
|---|---|---|
| Còn phiên × kết nối vừa đóng | 11 | AC-1: vẫn nối lại như trước |
| Lỗi mạng, lỗi máy chủ × kết nối đang sống | không ghi nhật ký nên không đếm được; 10 lần đóng mang mã trùng | AC-1: không tắt kết nối |
| Lỗi mạng, lỗi máy chủ × kết nối vừa đóng | 1 (29/12); 07/11 và 09/11 cùng dấu vết, chưa chứng minh | AC-1 |
| Cùng các lỗi ấy × gateway vừa khởi động | 0 | AC-1 |
| Bước hai của đăng nhập hỏng | 0 | AC-1 |
| Bước một bị từ chối và bước hai cũng hỏng | 0 | AC-2: lượt này «chưa hỏi được», lượt sau bước hai lành thì «mất phiên» |
| Kho phiên đọc lỗi | 0 | AC-1 |
| Máy chủ không cho đăng nhập × kết nối vừa đóng | 1 (27/12); 13/11 cùng kiểu | AC-2 |
| Máy chủ từ chối phiên × kết nối đang sống | 0 | AC-2 |
| Kho không có phiên | 0 | AC-2 |
| Phiên trong bộ nhớ bị từ chối, phiên lưu còn dùng được | 0 | AC-2, AC-4 |
| Máy chủ bận nhưng trả lời y như từ chối | không đo được | ngoài phạm vi: thư viện bỏ mã lỗi, hai ca ra cùng một câu; kênh đứng chờ người như hiện nay |
| Kênh treo mà kết nối không đóng | 0 | ngoài phạm vi: bộ tự kiểm có sẵn đã xử |

Ai đọc kết quả hỏi phiên phía sau: bước mở kênh, vòng sức khoẻ mỗi phút, bộ tự kiểm 5 phút và trạng thái sẵn sàng của gateway; lệnh trạng thái, lệnh liệt kê kênh và agent; bộ canh 5 phút; năm chỗ ở AC-4. Khi «chưa hỏi được», trạng thái sẵn sàng của gateway chuyển sang «chưa sẵn sàng», đúng sự thật hơn hiện nay.

## Out of scope

- Khôi phục phiên đã bị máy chủ đẩy ra; việc này chỉ có quét QR.
- Cài lên máy thu và khởi động lại gateway: lời riêng của Mạnh, ngay lúc làm; chữ ký Cổng Bằng chứng không phủ.
- Sửa lõi gateway, đổi cấu hình gateway, đổi nhịp hỏi mỗi phút hay nhịp tự kiểm 5 phút.
- Bộ canh tự khởi động lại gateway (VHZ2), và câu «bộ hẹn treo» trong cảnh báo của bộ canh.
- Thu bù bài lỡ trong lúc đứt.
- Gateway ghi phiên cũ đè lên phiên vừa quét QR ở Ops, khi quét xong đúng lúc gateway đang đăng nhập bằng phiên cũ mà máy chủ còn nhận: phải quét lại. Dấu hiệu là Ops còn báo mất phiên sau khi quét. Bản đang chạy cũng vậy; hàng VHZ5 phiên cũ đè phiên vừa quét.

## Notes

- Mức nghiêm: chạm an toàn S03. Mọi phép đo chạy trên bản chép và mạng giả, không gọi máy chủ thật, không đọc khoá phiên thật, không gọi lệnh ghi
  nào của gateway thật.
- Bản vá là một tệp `.patch` thứ hai trong `collector/openclaw/`, chồng lên bản vá mã album; mã nguồn gateway nằm ngoài kho này.
- Phép đo chỉ chạy được ở Mac mini vì M5 không có mã nguồn gateway; không chạm DB.
- Giá của nhịp có sẵn: hết lỗi rồi kênh vẫn có thể chờ tới 15 phút, tức lỡ khoảng 16 bản thu vào giờ đông.
- Khi mất phiên, gateway đang tự đăng nhập lại mỗi phút (182 lần trong 3 giờ trên bản giả). Vòng này không tăng và cũng không giảm số ấy. Đăng nhập lại
  có đẩy phiên khác ra hay không thì chưa đo.
- Khi đứt, nhật ký có thêm khoảng 60 dòng mỗi giờ, vì gateway hỏi mỗi phút và plugin không biết ai đang hỏi.
- Cảnh báo tới người khi «chưa hỏi được»: xem bảng dưới. Yếu nhất là gateway khởi động ban đêm lúc mất mạng.

| Ca | Ban ngày 7–22 giờ | Ban đêm |
|---|---|---|
| Kết nối vừa đóng | sau 2 phút, sau 30 phút, và nhịp 15 phút | sau 2 phút và nhịp 15 phút |
| Gateway vừa khởi động | sau 30 phút và nhịp 15 phút | chỉ nhịp 15 phút |

- Máy chủ đổi cách trả lời khi từ chối, ví dụ trả trang lạ, thì kênh sẽ thử lại mỗi 15 phút thay vì báo «mất phiên». Bảng cảnh báo trên vẫn đúng.
- Đo sau cài, 14 ngày: mỗi lần kết nối đóng phải có «kênh lên» hoặc dòng «mất phiên»/«chưa hỏi được phiên» trong 2 phút. Đếm riêng số lần đóng mang mã
  1000, so với 10 lần của 35 ngày trước.
- Làn thi công theo lộ trình: ZV viết mã, LL soát.
- Known limits — chọn ở Cổng Bằng chứng 2027-01-02:
  - Trong-1 và Trong-2 (cùng một lỗi): hồ sơ áp từng gán kết quả 221 tình huống cho lượt đo 30/12 vốn đo 246 tình huống; đã đo lại và sửa giờ, giám khảo máy chưa chấm lại bản đã sửa.
  - Ngoài-1: Bộ thử nói mọi tình huống đều đã được chứng minh là bắt được lỗi, nhưng với một phần tình huống phiên đã chết thì chưa chứng minh được là sẽ bắt được việc kênh báo nhầm còn đăng nhập. Chưa thấy người dùng bị ảnh hưởng ngay.
  - Ngoài-2: Một số tình huống quét lại mã đăng nhập được đếm là đã thử đủ, nhưng có vài tình huống thực ra không diễn ra đúng như tên gọi. Người dùng có thể tin kênh đã được thử kỹ hơn thực tế.
