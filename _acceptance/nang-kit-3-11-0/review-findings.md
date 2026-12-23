# Review findings: nang-kit-3-11-0 (round 1)

## Trong hợp đồng

- **Lệnh `lui` kẹt vĩnh viễn khi `nang` đứt giữa lúc đặt lại gói: thư mục `3.11.0.tam-<pid>` nằm lại trong bộ đệm và được bộ dò chọn** — `_acceptance/nang-kit-3-11-0/may/kit-may.py:49` · medium · AC: AC-6
  `dat()` chép gói vào `<bộ đệm>/<gói>/3.11.0.tam-<pid>`, tức ngay trong thư mục mà `resolve-plugin.mjs` quét, rồi mới đổi tên. Nếu tiến trình đứt giữa `copytree` (ssh tới M5 rớt, Ctrl-C, đĩa đầy), thư mục tạm chép dở nằm lại. Lượt chạy lại dùng pid khác nên không dọn nó. `cao_hon('3.11.0.tam-55')` gặp ValueError ở `int('tam-55')` và trả False (dòng 24-26), nên vòng dời ở dòng 118 của `lui` im lặng bỏ qua thư mục này. Bộ dò của kit thì đọc nó là 3.11.0 và xếp trên 3.10.0.  Đã tái hiện trong CLAUDE_CONFIG_DIR tạm bằng cách dựng tay trạng thái sau khi đứt: sao lưu, đổi tên `dispatch/3.11.0` thành `dispatch/3.11.0.tam-55`, rồi chạy `lui` hai lần. Cả hai lần in `bộ dò chọn dispatch 3.11.0.tam-55` và `DỪNG: chưa đúng bản 3.10.0: 1 chỗ`, thoát 1; thư mục tạm vẫn còn.  Hệ quả: sổ cài đã về 3.10.0 nhưng lệnh dùng bộ dò vẫn có thể nạp một gói 3.11.0 chép dở, và chạy lại không gỡ được. Điều này trái lời hứa ở đầu tệp («Mọi lệnh chạy lại được sau khi đứt giữa chừng») và AC-6. Nếu sau khi đứt mà chạy lại `nang` thì `kiem` báo ĐẠT, vì bản 3.11.0 đủ được xếp trên bản tạm; lỗi chỉ lộ ra lúc lùi.  Phạm vi: `dat()` chỉ chạy trong `nang` khi thư mục 3.11.0 thiếu hoặc lệch chợ. E6 không có ca đứt trong lúc `dat()` đang chép. Hướng sửa: đặt thư mục tạm ngoài `<bộ đệm>/<gói>/` (ví dụ dưới thư mục sao lưu, cùng ổ đĩa), hoặc cho `lui` và `nang` dọn mọi mục `*.tam-*`.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **PR đảo luật nâng kit đã chốt ở ROADMAP §3 mục 80 và đổi bản kit của kho, nhưng không cập nhật docs/ROADMAP.md**
  Người dùng thấy gì: Sổ quyết định chung của dự án vẫn ghi bộ công cụ bản cũ và luật không nâng giữa đợt, trái với những gì thật sự đã làm. Người hay trợ lý đọc sổ đó trước khi đề xuất việc sẽ làm theo luật cũ.
  Căn cứ: Không mất hay lộ dữ liệu và người dùng sản phẩm không bị ảnh hưởng; chỉ là sổ ghi lệch, bổ sung sau rất rẻ nhưng nên ghi sớm để khỏi hiểu nhầm.
  file: `docs/plan/nang-kit-3-11-0.md`
  severity: medium
  Đề xuất: known-limits

- **Phụ thuộc bắt buộc vào HT72 chỉ ghi bằng văn xuôi, dung_tren của HT79 để rỗng**
  Người dùng thấy gì: Trang lộ trình hiển thị việc nâng công cụ như không phải chờ việc nào, dù thực tế phải đợi một việc khác gộp xong. Người xem lộ trình có thể chọn làm nó sớm.
  Căn cứ: Điều kiện chờ vẫn được viết rõ bằng chữ trong kế hoạch nâng, không đụng dữ liệu, sửa sau rất rẻ.
  file: `docs/plan/lo-trinh.json`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét lớp, chỉ có điểm-case): E6 hứa «mỗi vế của lệnh kiểm có một ca hỏng riêng» nhưng vế «thiếu thư mục» không có ca nào**
  Người dùng thấy gì: Bộ kiểm công cụ nâng có một trường hợp hỏng chưa được thử riêng, nên nếu sau này phần báo lỗi đó bị mất thì không ai biết. Công cụ hiện vẫn chạy đúng.
  Căn cứ: Hậu quả nhẹ vì một phần kiểm khác thường vẫn báo cùng tình huống; không đụng dữ liệu và công cụ chỉ dùng trong lượt nâng này.
  file: `_acceptance/nang-kit-3-11-0/rang/do.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét lớp, chỉ có điểm-case): đối chứng «nhà chỉ có gói 3.10.0» cộng gộp ba tệp test, che một tệp vẫn xanh trọn**
  Người dùng thấy gì: Phép đối chứng hứa cả ba bộ kiểm đều phản ứng khi máy chỉ có bản cũ, nhưng thật ra một bộ không phân biệt được hai bản mà kết quả vẫn báo đạt. Người đọc bằng chứng có thể tin độ phủ rộng hơn thực tế.
  Căn cứ: Không ảnh hưởng người dùng hay dữ liệu; chỉ là lời hứa đo rộng hơn cái đo được, ghi lại làm hạn chế đã biết là đủ.
  file: `_acceptance/nang-kit-3-11-0/rang/do.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (assertion không có đối chứng dương): ca lùi «bản sao lưu hỏng mà bản trong bộ đệm lành» bỏ qua kết quả lượt nâng đứng trước, xanh cả khi không có gì để lùi**
  Người dùng thấy gì: Một bài thử lùi bản không kiểm bước nâng đứng trước có chạy thành công hay không, nên có thể báo đạt dù chẳng có gì để lùi. Hiện tại kết quả vẫn đúng.
  Căn cứ: Chưa có kết quả sai nào, không đụng dữ liệu, và bài thử này chỉ phục vụ một lượt nâng nên rủi ro về sau thấp.
  file: `_acceptance/nang-kit-3-11-0/rang/do.mjs`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
