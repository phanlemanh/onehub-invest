---
schema_version: 1
feature: "Bộ soát đồng bộ cloud xanh lại: 23 ca canh đường đẩy cloud và dữ liệu riêng tư đang đỏ sẵn chạy tới đúng phép đo của chúng, và ai làm lệch thước thì thấy đỏ ngay ở PR của mình"
slug: soat-dong-bo-cloud-xanh-lai
owner: phanlemanh@gmail.com
risk_tier: T2      # máy suy: chỉ sửa tệp thước và test, không tệp nào khớp t3_paths; thước thuộc năm hồ sơ T3 đã ký nên việc đổi cách đo hỏi ở Hỏi-1
surfaces: [cli]
status: signed-off
approved_by: "Mạnh"
approved_at: 2026-12-27
design_doc: docs/superpowers/specs/2026-12-27-soat-dong-bo-cloud-xanh-lai-design.md
---

# Acceptance Contract: soat-dong-bo-cloud-xanh-lai

## Context

23 ca canh đường đẩy dữ liệu lên cloud đỏ sẵn trên main, nên khi có lỗi thật thì không ai phân biệt được. Chúng không nằm trong bộ test chạy mỗi PR nên hỏng dần từ
đầu tháng 12 mà không ai thấy. Vòng này cho từng ca chạy tới đúng phép đo đã ký, và đặt một test nhanh trong bộ test thường để lần lệch sau đỏ ngay ở PR gây ra nó.
Không đổi tiêu chí của hồ sơ đã ký, không sửa đường đẩy cloud. Cách đo đổi đúng theo bảng «trước và sau»; năm dòng của bảng có nới, ghi rõ ở đó.

Source input: docs/plan/lo-trinh.json, hàng HT107; ghi chú số đo của HT85 ngày 27/12.

## Criteria

- AC-1: Given DB máy thu ở lược đồ hiện tại, nơi sáu bảng gửi cloud đã thành view và có trigger, khoá ngoại mới, When chạy 12 ca của bộ soát đồng bộ, Then cả 12 ca dựng được
  cặp DB mô phỏng, chạy hết phép đo của mình và xanh; ca nào không chạy tới phép đo, hay sáu bảng Người đẩy lên 0 dòng, thì thoát khác 0; mỗi ca có ít nhất một bản cấy lỗi làm nó đỏ đúng câu.
- AC-2: Given danh sách trigger và khoá ngoại được bỏ viết trước, When DB nguồn thêm một view, trigger hay khoá ngoại mới, Then mười một ca kia vẫn dựng và đo được; riêng ca sellers-view
  đỏ và gọi tên trigger hay khoá ngoại ngoài danh sách tới khi có người xem và khai; ba trigger lịch sử đã ký thiếu một cũng đỏ.
- AC-3: Given câu tráo nay gói trong một khối, When chạy đối chứng «tráo từng câu rời» của ca atomic, Then đối chứng thật sự xoá và chèn từng bảng nên người đọc thấy bảng rỗng hay lẫn, đối
  chứng đỏ đúng; khối đổi hình dạng tới mức không mở được câu chèn nào thì ca dừng và nói tên, không xanh.
- AC-4: Given bộ soát ảnh riêng tư chép cây mã sang thư mục tạm, When chạy, Then nó tự chép mọi tệp mà các tệp gốc nạp vào, bản gốc xanh, cấy bảng chứa ảnh thì đỏ đúng các ca đã
  định; thêm một lệnh nạp mới vào mã không làm nó đỏ giả.
- AC-5: Given danh sách bảng gửi cloud có bảng thêm sau ngày ký, When chạy ca so danh sách với main của trang dự án và ca catalog cloud của đường tráo, Then bảng đã ghim được so
  đúng từng bảng như cũ; bảng thêm sau chỉ qua khi khai tệp lệnh tạo bảng, và sau khi chạy các tệp ấy theo thứ tự thì vai công khai không đọc được chính bảng đó; bảng không khai, hay còn đọc được, thì đỏ và gọi tên.
- AC-6: Given sổ nhóm và bộ thu hôm nay, When chạy ba ca đỏ của sổ nhóm, Then ca câu đọc lấy đúng câu bộ thu đang dùng; ca danh sách tệp vẫn đòi «đúng bằng» với danh sách đã cập
  nhật; ca tên nguồn soát bằng đúng bộ nạp của đường đẩy cloud; lệnh của hàng này chạy cả bộ trên DB của riêng lượt, không ghi gì vào DB dùng chung, đo bằng số ghi của DB ấy trước và sau.
- AC-7: Given DB đã áp migration 112 và dữ liệu máy thu, When chạy bốn ca đỏ của phép che tên nguồn, Then chúng tự đưa DB của lượt về trước 112 rồi đo như đã ký; ca sao lưu và khôi phục chạy
  được khi thư mục nhà là thư mục tạm.
- AC-8: Given một PR làm lệch thước theo một trong năm kiểu đã gặp (thêm lệnh nạp mới · đổi hình khối tráo · đọc thêm một quan hệ ngoài danh sách dựng · thêm bảng gửi cloud không khai lệnh
  tạo · thêm trigger ngoài danh sách), When chạy bộ test chạy ở mỗi PR, Then test đỏ, gọi tên chỗ lệch và tệp phải sửa; mã hôm nay thì xanh; test này xong dưới 60 giây, không kể lúc dựng cụm.
- AC-9: Given một lệnh gộp, When chạy trên máy M5, Then nó chạy đủ 23 ca, in mỗi ca một dòng có tên, mã thoát, số phép đo đạt; thoát 0 chỉ khi mọi ca đạt; ca 0 phép đo, quá giờ hay không
  chạy đều tính là đỏ; ca được khai là lỗi thật thì vẫn phải chạy tới phép đo, đỏ đúng câu
  lỗi, mang mã hàng sửa, đếm riêng và lệnh vẫn thoát khác 0; chạy trên máy thu mà không giữ khoá thì từ chối trước khi mở kết nối.
- AC-10: Given nhánh so với main, Then không tệp nào của đường đẩy cloud, migration hay ứng dụng đổi; mọi phép đo đã ký của các hồ sơ liên quan còn nguyên tên và còn nguyên ngưỡng trừ những dòng khai
  trong bảng, số chỗ đổi khẳng định đúng bằng số dòng của bảng «trước và sau» đã duyệt; không dòng nào thêm vào mang tên thật của nguồn.

## Coverage

- Trục A — nhóm ca đỏ: 12 ca bộ soát đồng bộ | SG-AC-6 | soát ảnh riêng tư | danh sách bảng so main | catalog đường tráo | ba ca sổ nhóm | bốn ca che tên [thước CE: bảng ca của HT85, chạy 40 nhóm
  trên main sạch, 23 ca đỏ]
- Trục B — kiểu lệch: trigger mới | bảng thành view | khoá ngoại ra ngoài | quan hệ đọc ngoài danh sách | công tắc mặc định đổi | câu SQL đổi chữ | khối tráo đổi hình | tệp nạp mới | bảng thêm sau | DB đã áp
  migration sau [thước CE: gốc của từng ca trong bảng kết luận, design doc §2]
- Trục C — chiều đo: mã đúng thì xanh | cấy lỗi thì đỏ đúng tên | thước không chạy tới phép đo thì đỏ [thước CE: mỗi ca ở trục A đi đủ ba chiều, bảng design doc §5b]
- Trục D — nơi chạy: M5 trên bản chép DB máy thu | cụm dùng một lần từ migration | máy thu không giữ khoá [CE chưa kiểm chứng: CI chỉ chạy phần test nhanh]

## Đường đo

- Thước: số ca đỏ sẵn trên main trong 23 ca, từ 23 về 0 · số từ: lệnh gộp của AC-9, chạy trên M5 ở đầu nhánh rồi ở main sau khi gộp (23 ca không gồm SLT-DC-7, ca đỏ sẵn thứ 24 đã có người sửa) · bảo đảm bởi: AC-1, AC-4 tới AC-7, AC-9

Hàng nền, miễn số trên màn.

## Out of scope

- Sửa đường đẩy cloud (`pipeline/sync-cloud.mjs`): HT85 đang giữ. Nếu lượt chạy thử lộ lỗi thật thì báo giám sát ngay, không sửa ở đây.
- SLT-DC-7 của bộ test dữ liệu thật: đỏ với mọi nhánh từ bản chép DB 07:16 ngày 27/12, bản sửa đi cùng ZC37; không tính vào 23 ca.
- Khoá lệnh `so_nhom` trong tệp cấu hình chung vẫn chạy thẳng DB dùng chung tới đợt nâng kit; giám sát gom việc bọc nó vào đợt ấy. Hàng này chỉ gọi bản đã bọc.
- TTC-AC-8 và DA33-AC-9: ca HT85 làm đỏ thêm, HT85 giữ.
- Chuyển 12 ca sang bộ dựng DB của HT85: làm được sau khi HT85 gộp, nhưng phải viết lại 1.500 dòng thước của năm hồ sơ đã ký.
- Ghim lại các hồ sơ đã ký dùng chung thước: chỉ khi lưới trước gộp đòi.
- Phép giữ tin đọc từ ảnh ở lại máy thu: 12 ca không đi qua nó; đã có test ở hai hồ sơ khác.
- Lịch chạy định kỳ cho lệnh gộp: cần cài lịch trên máy thu, việc riêng.

## Notes

- Lúc trình thẻ: 17 trong 23 ca đã chứng là thước cũ; sáu ca (allow, fidelity, atomic, fail, overlap, anon) chưa kết luận, số đo ở design doc §2.
- Nếu lượt chạy lại sau HT85 lộ một ca là lỗi thật: hàng này dừng, báo giám sát và hỏi Mạnh nghiệm thu phần còn lại hay chờ hàng sửa; không sửa thước cho xanh.
- Bảng «trước và sau» của từng phép đo đã ký ở design doc §3; đó là phạm vi của Hỏi-1.
- Known limits — chọn ở Cổng Bằng chứng 2026-12-30:
  - Ngoài-1: Phép đo E2 không khai tệp đường đẩy cloud trong đầu vào, nên đường đẩy đổi thì bằng chứng của nó không bị báo cũ.
  - Ngoài-2: Lời hứa «các ca kia vẫn đo được khi DB có đối tượng mới» chỉ thử trên một ca, là ca stage.
  - Ngoài-3: Số phép tối thiểu của mỗi ca chỉ được kiểm lớn hơn 0, nên hạ số ấy thì không có gì báo đỏ.
  - Ngoài-4: Số ca, số ca bỏ qua và giới hạn 60 giây ghi trong kỳ vọng của E5, E6, E7, E8 không có phép so tự động.
  - Ngoài-5: Bộ đọc kết quả test của lệnh gộp chỉ được thử bằng chuỗi tự gõ, không bằng đầu ra thật.
  - Trong hợp đồng, AC-6: Phép đếm «không ghi vào DB dùng chung» không thấy bảng tạo, ghi rồi xoá; nó chỉ có hại khi ai đó gỡ đường nối vào DB của riêng lượt.
