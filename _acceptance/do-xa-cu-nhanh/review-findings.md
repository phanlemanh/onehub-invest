# Review findings: do-xa-cu-nhanh (round 3)

## Trong hợp đồng

Không có.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **`paths` của các phép đo HT98 không khai tệp mà chúng chạy thật (transform-zalo.mjs, lib/osm.mjs, job-step.sh, bản chép hàm cũ), nên bằng chứng không bị tính là cũ khi các tệp ấy đổi**
  Người dùng thấy gì: Nếu phần dựng tin liên quan bị đổi trước hoặc sau khi gộp, kết quả nghiệm thu cũ vẫn được coi là còn đúng dù đã đo trên mã khác. Người vận hành có thể gộp mà không biết cần đo lại.
  Căn cứ: Không đổi gì trên màn hay dữ liệu hôm nay, chỉ là rủi ro bằng chứng lỗi thời; bù được bằng cách chạy lại phép đo và bổ sung sau cũng rẻ.
  file: `_acceptance/do-xa-cu-nhanh/evals.yaml`
  severity: medium
  Đề xuất: known-limits

- **Lệnh kiểm sau gộp bỏ sót bài thu giữa lúc chép DB và lúc chụp ảnh, nhưng ap.md nói các bài ấy đã qua cả hai hàm**
  Người dùng thấy gì: Phép kiểm sau gộp không soi lại một số bài thu trong khoảng giữa lần chép dữ liệu thử và lúc chụp, dù tờ áp nói đã soi. Một tin bị sai phường ở nhóm bài này có thể không bị báo.
  Căn cứ: Hẹp vì chưa thấy hai cách dò cho kết quả khác nhau ở bất kỳ bài nào; nếu có sai thì dựng lại tin là sửa được, không mất hay lộ dữ liệu.
  file: `_acceptance/do-xa-cu-nhanh/probes/sau-gop.mjs`
  severity: low
  Đề xuất: known-limits

- **E2 so hai hàm trên chữ thô, không phải chữ NFKC mà bước dựng tin thật đưa vào hàm**
  Người dùng thấy gì: Với bài viết bằng kiểu chữ trang trí, phép so cũ và mới chưa thử đúng dạng chữ mà hệ thống thật sự đọc. Nếu hai cách dò lệch nhau ở các bài này thì nghiệm thu không phát hiện.
  Căn cứ: Chỉ chạm nhóm bài dùng chữ trang trí, đã có ca dựng sẵn cho kiểu chữ này ở tiêu chí khác; sai phường nếu có thì dựng lại tin là sửa được.
  file: `_acceptance/do-xa-cu-nhanh/probes/may-thu.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét lớp, chỉ có điểm-case): E11 không có ca lượt dựng tin vắt qua lúc mã mới về máy, nên bỏ phép trừ giây mà mọi ca vẫn xanh**
  Người dùng thấy gì: Phép thử chưa bảo vệ trường hợp lượt dựng tin đang chạy dở khi mã mới về máy. Nếu phần loại lượt này hỏng về sau, người áp có thể được báo đạt dựa trên lượt chạy bằng mã cũ.
  Căn cứ: Lệnh hiện tại vẫn loại đúng lượt dở, chỉ thiếu ca thử giữ cho nó đúng; lệnh này dùng cho một lần gộp và thêm ca sau cũng rẻ.
  file: `_acceptance/do-xa-cu-nhanh/probes/may-thu.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 3 (assert chuỗi có mặt, lời hứa là quan hệ): E8 không kiểm tệp `so --truoc` đọc chính là tệp `chup --out` ghi**
  Người dùng thấy gì: Nếu ai đó sửa tờ áp làm lệnh chụp và lệnh so trỏ hai tệp khác nhau, nghiệm thu không phát hiện. Hiện tờ áp đang đúng.
  Căn cứ: Tờ áp chỉ dùng một lần và đang đúng; nếu trỏ sai thì lệnh so không tìm thấy tệp nên người áp thấy ngay.
  file: `_acceptance/do-xa-cu-nhanh/probes/tai-lieu.mjs`
  severity: low
  Đề xuất: wont-fix

- **Hình dạng 5 (tuyên quét lớp, chỉ có một điểm): E11 nói lệnh không ghi gì vào DB nhưng chỉ băm một bảng quanh một lần gọi**
  Người dùng thấy gì: Nghiệm thu chỉ xác nhận một phần dữ liệu không bị lệnh kiểm sau gộp thay đổi. Nếu về sau lệnh lỡ ghi vào chỗ khác, phép thử không báo.
  Căn cứ: Lệnh hiện được đặt ở chế độ chỉ đọc nên chưa có nguy cơ mất hay đổi dữ liệu; siết phép thử sau cũng rẻ.
  file: `_acceptance/do-xa-cu-nhanh/probes/may-thu.mjs`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
