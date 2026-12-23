# Review findings: nang-kit-3-11-0 (round 2)

## Trong hợp đồng

- **`lui` không giữ được: chỉ checkout thẻ trong thư mục chợ, nên phiên mới ở kho đang ghim v3.11.0 kéo chợ và bộ đệm về lại 3.11.0** — `_acceptance/nang-kit-3-11-0/may/kit-may.py:114` · high · AC: AC-6
  `cho_ve_cu()` chạy `git checkout v3.10.0` trong thư mục chợ. Nó không xét `extraKnownMarketplaces.delivery-loop.source.ref` trong `.claude/settings.json` của kho và `ref` trong `known_marketplaces.json`. Khi hai giá trị này lệch nhau, Claude Code tải lại chợ theo ref của kho lúc mở phiên.  Trên `origin/main` ref đang là `v3.11.0`. Tài liệu lùi vẫn giữ nguyên ref ấy (mục Lùi, bước 5: «Không cần hoàn PR ngay») và còn bảo mở lại phiên các dãy ở bước 4. Trên Mac mini, 13 cây làm việc ghim v3.11.0 và 32 cây ghim v3.10.0. Chỉ cần một phiên ở cây v3.10.0 rồi một phiên ở cây v3.11.0 là chợ quay lại 3.11.0.  Đã tái hiện bằng `claude` 2.1.354 thật, `CLAUDE_CONFIG_DIR` tạm, entrypoint desktop. Đầu vào giống ngay sau khi lùi: chợ 3.10.0, ref đã ghi v3.10.0, bộ đệm chỉ có 3.10.0. Mở một phiên ở kho ghim v3.11.0 rồi gửi `reload_plugins`: chợ thành 3.11.0, ref thành v3.11.0, bộ đệm có thêm 3.11.0. Nếu ref đã ghi sẵn là v3.11.0 thì một phiên đơn lẻ không kéo chợ về.  Hậu quả: bộ dò lấy bản cao nhất trong bộ đệm nên lại chọn 3.11.0 sau khi `lui` đã in ĐẠT. Bước «chờ 10 giây rồi kiểm lại» chạy trước khi mở lại phiên nên không bắt được.  E6 không thấy lỗi này vì `napLai` chỉ giả việc nạp lại từ chợ, không giả việc phiên tải lại chợ theo ref của kho. Câu «Chợ trên máy theo đầu nhánh của kho kit, không ghim thẻ» ở đầu tệp cũng không còn đúng: `known_marketplaces.json` trên Mac mini đang ghi ref v3.11.0.
- **`nang` và `lui` không xét `ref` của chợ trong known_marketplaces.json: ref v3.10.0 thì `nang` dừng mãi, ref v3.11.0 thì chợ vừa lùi lên lại 3.11.0 ở lần cập nhật kế** — `_acceptance/nang-kit-3-11-0/may/kit-may.py:116` · medium · AC: AC-6
  Công cụ giả định chợ theo đầu nhánh, không ghim thẻ (docstring dòng 5). `cho_ve_cu()` chỉ `git checkout v3.10.0` trong bản clone, không đụng `ref` trong ~/.claude/plugins/known_marketplaces.json. `nang()` (dòng 94-97) dựa vào `claude plugin marketplace update` để lên 3.11.0, mà lệnh ấy theo đúng `ref`.  Giả định đã hết đúng trên Mac mini: tệp ấy nay có `"ref":"v3.11.0"`, ghi lúc 16:58:25 ngày 23/12, cùng lúc chợ bị clone lại (reflog 16:58:22). Sổ phiên ngày 22/12 còn ghi là không có ref. Tôi không xác định được tiến trình nào đã ghi.  Đã chạy công cụ với claude 2.1.354 thật trong CLAUDE_CONFIG_DIR tạm: (a) ref v3.10.0, chợ 3.10.0: `nang` in `DỪNG: chợ đang ở 3.10.0, không phải 3.11.0 — chưa cài gói nào`. Chạy lại không gỡ được vì ref không đổi. Câu «`nang` tự đưa chợ lên lại» ở docs/plan/nang-kit-3-11-0.md dòng 287 sai trong ca này, và dòng 182 lại hướng dẫn lùi máy đã nâng. (b) ref v3.11.0: `lui` in ĐẠT với chợ 3.10.0, nhưng một lần `claude plugin marketplace update delivery-loop` đưa chợ về 3.11.0. Khi ấy lại có điều kiện mà bản vá muốn chặn: phiên đang mở chép 3.11.0 về bộ đệm.  Ca (a) chưa xảy ra trên máy thật. Nguy cơ là khoảng 28 worktree đang mở còn khai ref v3.10.0 trong .claude/settings.json, còn main khai v3.11.0. E6 không bắt được vì lệnh claude giả luôn `fetch origin main`, không đọc ref.  Hướng sửa: đọc `ref` trước khi nâng và lùi, rồi đặt nó khớp bản đích hoặc dừng với câu nêu đúng nguyên nhân.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **`nang` có thể chép nội dung 3.10.0 vào thư mục 3.11.0 rồi vẫn in ĐẠT, khi chợ bị phiên khác đổi bản giữa chừng**
  Người dùng thấy gì: Nếu trong lúc nâng có phiên khác đổi chợ về bản cũ, máy có thể báo đã nâng xong nhưng thực chất vẫn chạy mã 3.10.0 dưới nhãn 3.11.0. Người vận hành không có dấu hiệu nào để nhận ra.
  Căn cứ: Hậu quả nặng vì sai mà im lặng, lượt chấm có thể dùng nhầm bản và người dùng khó tự phát hiện, nên đáng một việc riêng làm trước lượt nâng kế.
  file: `_acceptance/nang-kit-3-11-0/may/kit-may.py`
  severity: high
  Đề xuất: new-contract

- **Sổ cài bị phiên khác đè ngay sau `theo_goc` thì báo nhầm là «ra bản 3.10.0 … lùi bằng lệnh lui», và tài liệu bảo lùi cả hai máy**
  Người dùng thấy gì: Khi một phiên khác ghi đè đúng lúc đang nâng, công cụ có thể bảo người vận hành lùi cả hai máy, trong khi chỉ cần chạy lại lệnh nâng.
  Căn cứ: Không mất hay lộ dữ liệu và chạy lại được, nhưng nên ghi rõ cho người vận hành để họ không lùi oan.
  file: `_acceptance/nang-kit-3-11-0/may/kit-may.py`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét lớp, chỉ có điểm-case): E6 hứa «gốc kho có bản ghi: nâng xong mọi worktree ở 3.11.0» nhưng máy tạm chỉ có đúng một worktree**
  Người dùng thấy gì: Phép thử chỉ dựng một cây làm việc, nên nếu sau này công cụ chỉ nâng được một trong nhiều cây thì phép thử không báo. Người vận hành sẽ chỉ biết khi nâng trên máy thật.
  Căn cứ: Chưa gây lỗi cho người dùng, chỉ là lưới kiểm còn thưa, và bổ sung sau tốn ít công.
  file: `_acceptance/nang-kit-3-11-0/rang/do.mjs`
  severity: medium
  Đề xuất: known-limits

- **PR đảo luật nâng kit đã chốt ở ROADMAP §3 mục 80 và đổi bản kit của kho, nhưng không cập nhật docs/ROADMAP.md (r1 · tệp đã đổi)**
  Người dùng thấy gì: Sổ quyết định chung của dự án vẫn ghi bộ công cụ bản cũ và luật không nâng giữa đợt, trái với những gì thật sự đã làm. Người hay trợ lý đọc sổ đó trước khi đề xuất việc sẽ làm theo luật cũ.
  Căn cứ: Không mất hay lộ dữ liệu và người dùng sản phẩm không bị ảnh hưởng; chỉ là sổ ghi lệch, bổ sung sau rất rẻ nhưng nên ghi sớm để khỏi hiểu nhầm.
  file: `docs/plan/nang-kit-3-11-0.md`
  severity: medium
  Đề xuất: known-limits

- **Phụ thuộc bắt buộc vào HT72 chỉ ghi bằng văn xuôi, dung_tren của HT79 để rỗng (r1 · tệp đã đổi)**
  Người dùng thấy gì: Trang lộ trình hiển thị việc nâng công cụ như không phải chờ việc nào, dù thực tế phải đợi một việc khác gộp xong. Người xem lộ trình có thể chọn làm nó sớm.
  Căn cứ: Điều kiện chờ vẫn được viết rõ bằng chữ trong kế hoạch nâng, không đụng dữ liệu, sửa sau rất rẻ.
  file: `docs/plan/lo-trinh.json`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét lớp, chỉ có điểm-case): E6 hứa «mỗi vế của lệnh kiểm có một ca hỏng riêng» nhưng vế «thiếu thư mục» không có ca nào (r1 · tệp đã đổi)**
  Người dùng thấy gì: Bộ kiểm công cụ nâng có một trường hợp hỏng chưa được thử riêng, nên nếu sau này phần báo lỗi đó bị mất thì không ai biết. Công cụ hiện vẫn chạy đúng.
  Căn cứ: Hậu quả nhẹ vì một phần kiểm khác thường vẫn báo cùng tình huống; không đụng dữ liệu và công cụ chỉ dùng trong lượt nâng này.
  file: `_acceptance/nang-kit-3-11-0/rang/do.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét lớp, chỉ có điểm-case): đối chứng «nhà chỉ có gói 3.10.0» cộng gộp ba tệp test, che một tệp vẫn xanh trọn (r1 · tệp đã đổi)**
  Người dùng thấy gì: Phép đối chứng hứa cả ba bộ kiểm đều phản ứng khi máy chỉ có bản cũ, nhưng thật ra một bộ không phân biệt được hai bản mà kết quả vẫn báo đạt. Người đọc bằng chứng có thể tin độ phủ rộng hơn thực tế.
  Căn cứ: Không ảnh hưởng người dùng hay dữ liệu; chỉ là lời hứa đo rộng hơn cái đo được, ghi lại làm hạn chế đã biết là đủ.
  file: `_acceptance/nang-kit-3-11-0/rang/do.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (assertion không có đối chứng dương): ca lùi «bản sao lưu hỏng mà bản trong bộ đệm lành» bỏ qua kết quả lượt nâng đứng trước, xanh cả khi không có gì để lùi (r1 · tệp đã đổi)**
  Người dùng thấy gì: Một bài thử lùi bản không kiểm bước nâng đứng trước có chạy thành công hay không, nên có thể báo đạt dù chẳng có gì để lùi. Hiện tại kết quả vẫn đúng.
  Căn cứ: Chưa có kết quả sai nào, không đụng dữ liệu, và bài thử này chỉ phục vụ một lượt nâng nên rủi ro về sau thấp.
  file: `_acceptance/nang-kit-3-11-0/rang/do.mjs`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
