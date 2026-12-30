# Review findings: va-goc-bo-hen-khoi-dong-lai (vòng 3)

## Trong hợp đồng

Vòng này không có lỗi nào trong hợp đồng.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **lui.sh hỏng sau khi đã thay dist thì thoát im lặng, lệch với khuôn báo lỗi của cai.sh**
  Người dùng thấy gì: Nếu bước lùi bản vá hỏng giữa chừng, người vận hành không được báo bản cài đã đổi hay chưa. Họ có thể tưởng chưa đụng gì trong khi kênh S03 đang ở trạng thái dở dang.
  Căn cứ: Chỉ xảy ra khi đang xử sự cố và bước lùi gặp thêm lỗi; hậu quả có thể là kênh S03 dừng cho tới khi người vận hành tự kiểm, bản sao lưu vẫn còn và không lộ dữ liệu.
  file: `_acceptance/va-goc-bo-hen-khoi-dong-lai/lui.sh`
  severity: low
  Đề xuất: known-limits

- **Lệnh lùi mà cai.sh in ra không chạy được từ thư mục mà ap.md bảo đứng**
  Người dùng thấy gì: Lúc cài hỏng, lệnh lùi hiện trên màn nếu chép nguyên văn sẽ không chạy được. Người vận hành mất thêm thời gian tìm lệnh đúng trong hồ sơ.
  Căn cứ: Gây chậm và nhầm đúng lúc sự cố nhưng không mất đường lùi vì hồ sơ áp có lệnh đúng; không mất hay lộ dữ liệu, sửa sau rẻ.
  file: `_acceptance/va-goc-bo-hen-khoi-dong-lai/cai.sh`
  severity: low
  Đề xuất: known-limits

- **lui.sh hỏng sau khi đã thay dist thì thoát mà không nói dist đã đổi**
  Người dùng thấy gì: Khi lùi bản vá mà gặp lỗi giữa chừng, người vận hành không biết đã lùi xong hay chưa và hồ sơ cũng không nói bước kế tiếp.
  Căn cứ: Ca hiếm, cùng một chỗ yếu với phát hiện về bước lùi thoát im lặng; bản sao lưu còn nguyên nên khôi phục tay được, không lộ dữ liệu.
  file: `_acceptance/va-goc-bo-hen-khoi-dong-lai/lui.sh`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét lớp nhưng ô rỗng): bảng 246 ô có khoảng 56 ô mà «việc xen vào» ghi trên nhãn không hề xảy ra**
  Người dùng thấy gì: Số ca đã kiểm công bố cao hơn số tình huống thật sự được thử, khoảng 56 trong 246 ô. Người ký có thể tin rằng việc nối lại kênh được thử kỹ hơn thực tế.
  Căn cứ: Người dùng không gặp lỗi trực tiếp từ việc này, nhưng con số bằng chứng bị nói quá trên một thay đổi chạm an toàn S03 nên người ký cần biết; không mất hay lộ dữ liệu.
  file: `collector/openclaw/tests/hoi-phien/bang.ts`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình, assert luôn đúng): ca R của test đơn vị hứa «không đăng nhập thêm» nhưng hai phép đếm không thể thấy lần đăng nhập thứ ba**
  Người dùng thấy gì: Một phép thử hứa rằng không có lần đăng nhập thừa nhưng không thể phát hiện nếu có. Nếu về sau phát sinh đăng nhập thừa, phép thử này vẫn báo đạt.
  Căn cứ: Chưa thấy lỗi nào ở hành vi hiện tại, chỉ là lưới kiểm yếu ở một ca; sửa sau rẻ và không ảnh hưởng người dùng ngay.
  file: `collector/openclaw/hoi-phien-s03-extension.patch`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính không đối chứng dương): vế «dòng mới không trùng chữ bộ canh dò» chưa từng được chứng là đỏ được**
  Người dùng thấy gì: Chưa có bằng chứng rằng phép kiểm sẽ phát hiện được nếu dòng nhật ký mới làm bộ canh báo động nhầm. Hiện chưa thấy dòng nào như vậy.
  Căn cứ: Chỉ là độ tin của một phép kiểm, không có lỗi hành vi được chỉ ra, không mất hay lộ dữ liệu và bổ sung sau rẻ.
  file: `collector/openclaw/tests/hoi-phien/nhat-ky.test.ts`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
