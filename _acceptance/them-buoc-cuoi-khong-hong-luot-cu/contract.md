---
schema_version: 1
feature: "Thêm một bước vào cuối chuỗi của một tác vụ thì lượt đã chạy trọn chuỗi cũ vẫn hiện «Xong»"
slug: them-buoc-cuoi-khong-hong-luot-cu
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli]
status: signed-off
design_doc: docs/superpowers/specs/2026-12-27-them-buoc-cuoi-khong-hong-luot-cu-design.md
approved_by: Mạnh
approved_at: 2026-12-27
---

# Acceptance Contract: them-buoc-cuoi-khong-hong-luot-cu

## Context

Mỗi tác vụ chạy nền là một chuỗi bước, và trang Thu thập trên Ops cho biết từng lượt đã xong, đang chạy hay dừng giữa chừng. Khi một tác vụ được thêm bước ở cuối, lượt đã chạy
trọn chuỗi cũ bị coi là thiếu bước: hiện «Đang chạy», sau hai giờ thành «Dừng giữa chừng», và không tự đổi lại. Hôm nay chưa lượt nào bị; vòng này chặn trước lần thêm bước kế tiếp.

Từ 26/10 các tác vụ đổi chuỗi 25 lần, 10 lần là thêm ở cuối.

Source input: docs/plan/lo-trinh.json, hàng BT35; Ngoài-6 của hồ sơ luot-ngan-hien-xong-ngay.

## Criteria

«Chuỗi cũ» gồm cả dạng ngắn của nó. «Bước mới» là bước vừa khai thêm. Luật và bảng phủ ca: design doc §3, §4.

- AC-1: Given một tác vụ khai thêm một hay nhiều bước ở cuối, và trước lượt đang xét chưa bước mới nào từng xuất hiện, When lượt sau mở, dù lượt sau có chạy bước mới hay không, Then lượt trước chạy trọn chuỗi cũ là `ok` ngay ở lần nạp ấy; đúng với lượt đã nằm trong sổ
  trước khi khai báo đổi, sau khi khai báo đổi, hay nạp cùng lần với lượt sau; đúng với dạng ngắn của S02 hằng ngày; đúng cả khi dòng của lượt trước đã bị cắt khỏi nhật ký.
- AC-2: Given lượt mới nhất chạy trọn chuỗi cũ, chưa có gì phía sau, và chưa bước mới nào từng xuất hiện, When chưa quá 100 phút, Then là `open`; When lần nạp đầu tiên sau 100 phút chạy, Then là `ok`; sổ nạp 15 phút một lần thì không lúc nào lượt ấy
  là `incomplete`, kể cả với dạng ngắn của S02 hay khi nhật ký đã bị cắt; bước mới tới muộn thì vẫn vào đúng lượt ấy và quyết trạng thái cuối; có bước hỏng thì là `failed`; dòng không ghi giờ thì giữ `open` tới khi lượt sau mở.
- AC-3: Given bước mới đã từng xuất hiện ở tác vụ ấy, When một lượt sau dừng ngay trước bước ấy, Then lượt đó là `open` rồi `incomplete`, không lúc nào là `ok`; lượt chạy tới bước mới là `ok`, nạp từng dòng thì
  trạng thái sau bước mới không quay về `open`.
- AC-4: Given bản chép nhật ký thật ở M5, có bảy mục (chưa có S02 hằng ngày, S01 thử, S08 và đuôi S06), When nạp bằng mã cũ và mã mới với khai báo hôm nay, Then mã lượt và trạng thái của mọi lượt bằng nhau; When khai giả thêm một bước cuối cho cả bảy mục, Then mọi lượt đang `ok` vẫn `ok`,
  trừ lượt mới nhất của mỗi mục khi chưa quá 100 phút và lượt theo chuỗi cũ hơn một đời, và số lượt trừ ra được đếm bằng cách riêng; lượt dở hay hỏng không lượt nào đổi trạng thái.
- AC-5: Given cùng một nhật ký, When nạp gộp, nạp từng dòng hay nạp lại, Then trạng thái mọi lượt bằng nhau và lần nạp lại thêm 0 dòng; lượt đã là `ok` không quay về `open` vì khai báo đổi; dạng bốn bước của Đồng bộ máy chủ vẫn chỉ kết khi có dòng dấu; mọi tệp thử có nhập mã sổ lượt chạy đều xanh;
  vòng không đổi migration, view, tệp trong `app/` hay `scripts/`.
- AC-6: Given tệp bọc đổi chuỗi bước mà khai báo chưa đổi, When ca kiểm khai báo chạy, Then ca ấy đỏ, gọi tên lịch và nhắc ghi chuỗi trước đó vào `oldSteps`; đúng cho cả hai tệp khai báo.

## Coverage

Bảng phủ ca có số thật và người đọc phía sau: design doc §4.

- Trục A — hình dạng lượt: trọn chuỗi cũ | dạng ngắn của chuỗi cũ | dạng ngắn không đổi | dở | có bước hỏng | theo chuỗi cũ hơn một đời [thước CE: 5.201 lượt thật của 11 mục, 27/12]
- Trục B — lượt vào sổ lúc nào: trước khi khai báo đổi | sau khi khai báo đổi | cùng lần nạp với lượt sau [thước CE: mọi thứ tự giữa một lần nạp và một lần kéo mã]
- Trục C — có gì phía sau: lượt sau | chưa có, chưa quá 100 phút | chưa có, quá 100 phút | bước mới [thước CE: mọi thứ có thể đứng sau dòng cuối của một lượt]
- Trục D — bước mới: chưa từng thấy | thấy ở lượt trước | thấy ở lượt sau [thước CE: ba vị trí so với lượt đang xét]
- Trục E — dòng nhật ký: có giờ | không giờ | đã bị cắt [thước CE: khuôn dòng của BT5 và việc xoay nhật ký]

## Đường đo

- Thước: ở lần thêm bước cuối thật đầu tiên, số lượt «Dừng giữa chừng» của tác vụ ấy trước và sau bằng nhau · số từ: màn Ops máy thu và `job_runs` · bảo đảm bởi: AC-1, AC-2
- Thước: số lượt theo trạng thái của từng lịch không đổi khi kéo mã · số từ: câu đếm trước và sau ở máy thu, dưới khoá · bảo đảm bởi: AC-4

## Out of scope

- Lượt đầu tiên theo chuỗi mới mà chết đúng trước bước mới sẽ hiện «Xong»: nhật ký không có gì để phân biệt, tối đa một lượt mỗi lần đổi chuỗi.
- Bước mới chạy lâu hơn 100 phút ở lần đầu tiên: lượt hiện «Xong» sớm trong lúc bước ấy còn chạy.
- Chuỗi cũ hơn một đời: chỉ giữ một chuỗi trước. Nếu có ngày phải nạp sổ lại từ đầu sau một lần đổi nữa của S03 thì 259 lượt cũ của S03 thành dở.
- Người sửa đổi cả tệp bọc lẫn khai báo mà quên ghi chuỗi trước đó: không ca thử nào nhắc.
- Dấu kết tới muộn khi dòng cuối là bước chưa khai (Ngoài-7 của BT33, đã ghi hạn chế).

## Notes

- Hàng này miễn «con số trên màn đổi»: hôm nay không lượt nào sai, đây là chặn trước.
- Tên cột và mã trạng thái không đổi (`ok`, `failed`, `incomplete`, `open`); không trường hay enum mới nên không phải tra RESO.
- Bốn mục không có trong bản chép ở M5 đã đo ở bước phạm vi bằng `probes/do-them-buoc-cuoi.mjs` trên nhật ký máy thu, và đo lại bằng mã mới trước Cổng Bằng chứng: chỉ đọc tệp nhật ký, không chạm DB.
- Không ghim lại các hồ sơ đã ký cùng trỏ vào `pipeline/so-luot-chay/`; ca thử của chúng chạy lại ở E5 (design doc §5).
- Kết quả đo lại ấy, 28/12 lúc 01:44 (`probes/do-ma-moi.mjs`): 13 mục, 5.377 lượt; khai báo hôm nay lệch mã cũ 0 dòng; khai giả thêm một bước cuối thì 264 lượt thôi xong, đúng bằng số được phép trừ; 0 lượt dở hay hỏng đổi.
- Về Ngoài-4: hai kiểu nhật ký bị bỏ sót đã thử riêng ngoài lượt chấm, trong bộ nhớ (`probes/bo-sot.mjs`): 24/24 ô nạp gộp, nạp từng dòng và nạp lại ra cùng trạng thái.
- Ngoài-1 (máy định tuyến 2026-12-27, đề xuất S4 known-limits): Hôm nay người dùng không thấy gì khác. Rủi ro là lần sửa sau dễ làm một lượt đã chạy xong không được ghi là đã xong mà không có báo lỗi nào. — `pipeline/so-luot-chay/gom.mjs`
- Ngoài-2 (máy định tuyến 2026-12-27, đề xuất S4 known-limits): Sau này nếu phần ghi nhật ký hoặc phần đọc trạng thái lượt đổi, hệ thống có thể không nhắc chấm lại tính năng này. Trang Thu thập hiện tại không bị ảnh hưởng. — `_acceptance/them-buoc-cuoi-khong-hong-luot-cu/evals.yaml`
- Ngoài-4 (máy định tuyến 2026-12-27, đề xuất S4 known-limits): Một vài kiểu nhật ký, như dòng không ghi giờ, chưa được kiểm là cho cùng trạng thái dù nạp một lần hay nhiều lần. Nếu có sai ở đó, trang Thu thập có thể hiện trạng thái lượt khác nhau tuỳ thời điểm nạp. — `pipeline/scripts/so-luot-chay-them-buoc.test.mjs`
- Ngoài-5 (máy định tuyến 2026-12-27, đề xuất S4 known-limits): Người dùng không gặp gì trực tiếp. Phép đo trên nhật ký thật chưa được thử cho trường hợp một mục bị trống, nên chưa chắc nó sẽ báo thiếu khi điều đó xảy ra. — `_acceptance/them-buoc-cuoi-khong-hong-luot-cu/rang/log-that.mjs`
- Known limits — chọn ở Cổng Bằng chứng 2026-12-28:
  - Ngoài-1: một hàm gom lượt sửa thẳng dữ liệu được đưa vào; hôm nay không sai gì, nhưng lần sửa sau dễ làm một lượt đã xong không được ghi là xong.
  - Ngoài-2: phần ghi nhật ký hoặc phần đọc trạng thái lượt thay đổi thì không ai được nhắc chấm lại hồ sơ này.
  - Ngoài-4: ca thử trong kho chưa phủ nhật ký không ghi giờ và bước cuối cũ hỏng khi nạp nhiều lần; đã thử riêng một lần, 24 trên 24 ô đúng.
  - Ngoài-5: phép đo trên nhật ký thật chưa thử trường hợp một mục bị trống, nên chưa chắc nó báo thiếu.
