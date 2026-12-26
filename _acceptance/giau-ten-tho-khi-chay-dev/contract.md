---
schema_version: 1
feature: "Chạy app ở chế độ phát triển thì tên nguồn thật không còn xuống trình duyệt"
slug: giau-ten-tho-khi-chay-dev
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [config]
status: signed-off
design_doc: docs/superpowers/specs/2026-12-24-giau-ten-tho-khi-chay-dev-design.md
lo_trinh_ma: HT94
approved_by: Mạnh
approved_at: 2026-12-24
---

# Acceptance Contract: giau-ten-tho-khi-chay-dev

## Context

Tên nguồn thật là tầng A, không được rời máy chủ. Khi app chạy `next dev`, React gửi kết quả các câu đọc của lượt dựng trang xuống trình
duyệt qua kênh gỡ lỗi, nên tên thật đi theo dù màn chỉ hiện mã. Đã đo ngày 24/12 (BT6b): bản phát triển lọt ở 2 trong 7 trang Ops (`/ops/people`, `/ops/quality`), bản
sản xuất 0 trong 7. Chưa đo: các trang Ops còn lại và trang Invest. Next đang dùng là 16.4.6.

Source input: lời giao HT94 của giám sát đợt `msd-nam-vong`, 24/12; hàng HT94 của `docs/plan/lo-trinh.json`.

## Criteria

- AC-1: Given cụm thử có tên nguồn giả ở bảng tên, dòng log, chi tiết kiểm dữ liệu, tin rao và người bán, và tài khoản đo là admin, When mở
  15 trang bằng 19 lượt mở của danh sách đo trên bản phát triển, Then số lượt có tên giả ở HTML, lời đáp, gói mã, khung WebSocket hay console
  là 0.
- AC-2: Given cùng dữ liệu ấy, When đo mã trước vòng này, Then từng lượt mở phải lọt tên giả; lượt nào không thể lọt thì phải khai sẵn lý do
  trong danh sách đo, tối đa 3 lượt. Lượt không lọt mà không khai, không mở được hay không nhận khung nào thì lệnh đo trượt và nêu tên lượt.
- AC-3: Given mã nguồn app, When lần theo import từ mọi trang tới hàm nạp bảng tên nguồn, Then tập trang tìm được trùng với danh sách đo;
  thêm một trang gọi hàm ấy mà không đưa vào danh sách thì bộ kiểm đỏ và nêu tên trang.
- AC-4: Given một bản Next mà chỗ chặn không còn nhận ra cách React theo dõi promise, When chạy bộ test app, Then có ca đỏ, nêu đúng việc
  phải làm; với Next 16.4.6 đang dùng, ca ấy xanh.
- AC-5: Given cùng cụm thử, When mở 19 lượt ấy bằng bản sản xuất trước và sau vòng này, Then 0 lượt có tên giả, chỗ chặn không chạy, HTML và
  lời đáp giống nhau trừ mã định danh của lần dựng, và thời gian tải trung vị của từng lượt không chậm hơn quá 10% hoặc 50 ms, lấy số lớn hơn.
- AC-6: Given cùng cụm thử, When so chữ hiện trên màn ở bản phát triển trước và sau vòng này, Then chữ giống nhau, trừ chữ đổi theo
  đồng hồ; không trang nào có thêm lỗi trên console.
- AC-7: Given danh sách tên nguồn do hàm nạp trả về, When nó bị đưa qua props hay ghi thành chuỗi, Then chỉ lộ mã nguồn, không lộ tên; bộ
  che vẫn che đúng mọi ca của bảng ca chung.

## Coverage

- Trục đường rò: kết quả câu đọc bảng tên · kết quả câu đọc chữ thô · props của component máy chủ · console máy chủ gửi lại trình duyệt.
  Thước: bảng thử ở thiết kế, cộng năm nơi nhận ở AC-1.
- Trục trang: 14 trang có đường import tới hàm nạp bảng tên (4 trang Invest, 10 trang Ops), cộng trang chủ Ops vì nó đọc định danh nguồn
  bằng câu riêng. Thước: AC-3 lần theo import, không kê tay.
- Trục lượt mở: 15 trang ở trạng thái mở đầu · hồ sơ người mở trong ngăn bên (`?person=`) · hồ sơ người đã gộp · đi tới trang bằng cách bấm
  liên kết · một lần gọi lệnh máy chủ ở trang Căn giá tốt. Cộng lại 19 lượt.
- Trục bản chạy: phát triển trước vòng · phát triển sau vòng · sản xuất (AC-1, AC-2, AC-5).
- Trục đời sau: nâng Next (AC-4) · thêm trang mới (AC-3).

## Out of scope

- Trang `/ops/sources`: cố ý hiện tên thật cho admin ở máy thu.
- **Chữ bài gốc và tên nhóm mà trang Gắn nhãn (`/ops/labels`) và Dòng chảy dữ liệu (`/ops/data-flow`) cố ý hiện nguyên văn.** Ai viết tên
  nguồn trong bài thì tên ấy hiện trên màn, ở cả bản sản xuất. Đây là chuyện che chữ trên màn, không phải kênh gỡ lỗi; đề nghị một hàng riêng.
  Dữ liệu thử không cấy tên giả vào các ô này.
- Đường chỗ chặn không che: props của component máy chủ, dòng console máy chủ gửi lại trình duyệt, lỗi hiện trên màn. Hai đường đầu được
  đo ở 15 trang và sửa tại trang nếu có tên giả; đường lỗi hiện trên màn chưa đo.
- Trang ngoài danh sách đo: hưởng phần chặn promise và phần giấu tên trong danh sách, không hưởng gì nếu tự đưa chữ thô qua props; không đo.
- Trang ở trạng thái lỗi cơ sở dữ liệu: chưa đo; BT6b đã xử phần của trang Thu thập.
- Đổi cách máy thu mở Ops (bản phát triển hay bản sản xuất), và các tệp BT6b đang sửa.
- Dọn khuôn callback của BT6b. Nó vẫn đúng; chỗ chặn chung chỉ là lớp thứ hai.

## Notes

- Tới khi vòng này gộp, xem Ops trên máy thu bằng bản sản xuất.
- Cái giá: ở bản phát triển, React DevTools mất phần «trang này đang chờ gì».
- Giới hạn: AC-3 chỉ bắt trang gọi hàm nạp bảng tên, không bắt trang đọc định danh nguồn bằng câu riêng (như trang chủ Ops, khai tay).
- Giới hạn: phép đo mở trình duyệt chỉ chạy khi chấm. Về sau ai đưa chữ thô qua props ở một trang có sẵn thì bộ test app không bắt được.
- Loại khỏi phép đo, khai trước vòng chấm (24/12, chờ Mạnh phê ở Cổng Bằng chứng): tên nhóm S03 ở trang Thu thập, và chữ đường, toà, tầng,
  khu vực theo tin ở trang Căn giá tốt. Hai trang này in thẳng các chữ ấy lên màn ở mọi bản dựng, cùng loại với Gắn nhãn và Dòng chảy ở phần
  Out of scope, nên không phải kênh gỡ lỗi; chuyển sang HT95. Tên nhóm lộ ra ở lượt đo thử đầu tiên; chữ đường, toà thấy khi đọc mã, chưa
  đo. Dữ liệu thử để sạch đúng các ô ấy; nhật ký tác vụ ở Thu thập, tên người bán và chữ bài ở
  Căn giá tốt vẫn cấy tên giả.
- Đo chỉ dùng tên giả, chỉ in mã trang, cờ và số đếm. Không chạm DB máy thu, không cloud, không migration. Gộp là xong; máy thu cần khởi
  động lại bản phát triển nếu đang chạy.
- Known limits — chọn ở Cổng Bằng chứng 2026-12-25:
  - Ngoài-1: ca AC-3 có thể đỏ ngẫu nhiên khi chạy song song với test khác; vá trước khi gộp theo lời «vá» trong câu ký.
  - Ngoài-2: rò thật ở bản sản xuất vẫn bị báo trượt, nhưng có thể bị giải thích nhầm là phép đo rỗng.
  - Ngoài-3: phản hồi không đọc được thân chỉ được in ra, lượt đo vẫn có thể kết luận sạch.
  - Ngoài-4: lỗi console mới có thể lọt khi thế chỗ một lỗi cũ hoặc chỉ hiện ở lần mở lại trang.
  - Ngoài-5: ở lượt bấm xem căn cùng tiêu chí, phép đo không xác nhận kết quả đã hiện lên màn.
  - Ngoài-6: bốn trong năm nơi nhận không có đối chứng dương, nên gom được rỗng vẫn báo đạt.
  - Ngoài-7: cùng điểm với Ngoài-5.
  - Ngoài-8: cùng điểm với Ngoài-4.
  - Ngoài-9: so bản sản xuất trước và sau không thấy hai giá trị đổi chỗ khi chúng không hiện lên trang.
  - Ngoài-10: so bản sản xuất trước và sau bỏ qua mọi chữ chỉ thời gian.
  - Ngoài-11: luật chấm các lượt có bấm thiếu ca đỏ ở nhiều vế, sửa hỏng luật thì bộ kiểm có thể không báo.
  - Ngoài-12: phần SĐT và nút gọi ở hồ sơ người chỉ được kiểm bằng dữ liệu dựng tay.
  - Ngoài-13: cùng điểm với Ngoài-5, ghi ở lượt chấm 2.
  - Ngoài-14: ca đỏ của lượt có bấm không kiểm tên lượt bị trượt.
  - Ngoài-15: mô tả dấu riêng trong E7 và đầu luot.mjs còn theo cách cũ.
  - Ngoài-16: cùng điểm với Ngoài-11, ghi ở lượt chấm 2.
  - Ngoài-17: cùng điểm với Ngoài-14.
  - Ngoài-18: danh sách ca che tên đổi thì bằng chứng AC-7 không tự bị coi là cũ; bộ test app vẫn chạy lại phần này.
  - Ngoài-20: cùng điểm với Ngoài-3, ghi ở lượt chấm 1.
  - Ngoài-21: cùng điểm với Ngoài-4, ghi ở lượt chấm 1.
  - Ngoài-22: cùng điểm với Ngoài-4, ghi ở lượt chấm 1.
  - Ngoài-23: cùng điểm với Ngoài-3, ghi ở lượt chấm 1.
  - Ngoài-24: cùng điểm với Ngoài-9, ghi ở lượt chấm 1.
  - Ngoài-25: cùng điểm với Ngoài-12, ghi ở lượt chấm 1.
