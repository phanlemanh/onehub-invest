---
schema_version: 1
feature: "Lượt ngắn đã kết hiện «Xong» ngay ở lần nạp sổ kế tiếp; bước mới chưa khai đứng đầu chuỗi thuộc đúng lượt của nó"
slug: luot-ngan-hien-xong-ngay
owner: phanlemanh@gmail.com
risk_tier: T3      # chạm db/migrations/** (view job_runs)
surfaces: [cli, ui]
status: signed-off
design_doc: docs/superpowers/specs/2026-12-25-luot-ngan-hien-xong-ngay-design.md
approved_by: Mạnh
approved_at: 2026-12-25
---

# Acceptance Contract: luot-ngan-hien-xong-ngay

## Context

Trên Ops máy thu, một lượt Đồng bộ máy chủ kết sớm (một bước hoặc bốn bước thay vì 11) hiện «Đang chạy» tới hai giờ dù đã xong. Và khi một tác vụ có bước mới chưa khai
đứng đầu, bước ấy bị tính vào lượt trước, nên bước mới hỏng thì lượt trước hiện «Hỏng» oan. Vòng này sửa cả hai ở chỗ ghi sổ.

Vòng này thay một câu của AC-4 trong hồ sơ `so-luot-chay-moi-job` đã ký: «lượt đúng một dạng ngắn hợp lệ là `open` cho tới khi có lượt mới hơn hoặc quá hai giờ rồi mới `ok`».
Mọi câu khác của AC-4 ấy giữ nguyên hiệu lực.

Source input: docs/plan/lo-trinh.json, hàng BT33.

## Criteria

- AC-1: Given lượt mới nhất của Đồng bộ máy chủ chỉ có bước đẩy dữ liệu, mã 0, When bộ nạp chạy lần kế tiếp, Then `job_runs` trả lượt ấy là `ok` ngay, không đợi lượt
  sau hay hai giờ; bước ấy hỏng thì vẫn là `failed`; lượt chỉ có bước đầu của chuỗi đủ thì vẫn là `open` rồi `incomplete`.
- AC-2: Given lượt mới nhất của Đồng bộ máy chủ có đúng bốn bước đầu, When nhật ký có dòng tệp bọc in lúc bỏ các bước đo, Then lượt là `ok` ngay, kể cả khi dòng ấy
  tới sau lần nạp đã ghi bước thứ tư; không có dòng ấy thì lượt là `open`, quá hai giờ là `incomplete`; lượt đủ 11 bước nạp từng dòng một không lúc nào ra `ok` rồi rút lại;
  dòng «bước phụ … bỏ trong lượt này» của lượt sau không làm lượt bốn bước đứng trước thành đã kết.
- AC-3: Given một bước chưa khai trong khai báo, When nạp ở từng vị trí của bảng phủ ca (đầu, giữa, cuối chuỗi; lượt trước đã kết hay còn dở; nạp gộp hay nạp từng dòng;
  có giờ hay không), Then bước ấy thuộc đúng lượt ghi trong bảng; khi lượt trước đã kết và nghỉ trên 60 giây, bước ấy đứng đầu lượt sau và hỏng thì lượt sau là `failed` và nêu đúng bước ấy, lượt trước giữ nguyên trạng thái, dù lượt sau
  chạy tiếp hay dừng, dù bước ấy hỏng nhiều lượt liền hay đã được gỡ ở lượt kế; bộ nạp vẫn báo bước lạ với mã 3.
- AC-4: Given bản chép nhật ký thật của sáu lịch, When nạp bằng mã cũ với view cũ và mã mới với view mới, Then mã lượt của mọi dòng bằng nhau, và trạng thái của mọi lượt bằng nhau, trừ lượt mới nhất
  của một lịch nếu nó là lượt ngắn đã kết; số lượt theo trạng thái bằng số của bộ đếm viết riêng; bộ thử của BT5, BT6 và BT6b xanh, chỉ các khẳng định nói câu cũ được đổi.
- AC-5: Given DB đã có migration tới 182, When áp migration mới hai lần rồi lùi, Then áp chỉ đổi định nghĩa view `job_runs`, không đổi cột, bảng hay dòng nào; lùi trả đúng view của 182; bộ nạp mới chạy được trên view cũ
  và không lượt nào đổi trạng thái; lượt đang ở bước bốn do bộ nạp cũ ghi thì sau một lần nạp bằng bộ mới và áp view mới là `open`, không phải `ok`; lệnh áp, lùi, kiểm trong hồ sơ áp chạy được nguyên văn trên DB dùng một lần.
- AC-6: Given sổ nạp từ nhật ký do chính tệp bọc Đồng bộ máy chủ sinh, When mở vùng «Lượt chạy 7 ngày» ở `/ops/collections` trên bản sản xuất, Then hàng Đồng bộ máy chủ có lượt mới nhất một bước hiện «Xong»
  kèm «chạy 1/11 bước»; lượt đang chạy dở vẫn hiện «Đang chạy»; không chỗ nào còn câu «có thể đã xong».

## Coverage

Bảng phủ ca có số thật và người đọc phía sau: design doc §5.

- Trục A — hình dạng lượt mới nhất: đủ chuỗi nay | đủ chuỗi cũ | một bước | bốn bước có dấu | bốn bước chưa dấu | dở khác | có bước hỏng [thước CE: 4.327 lượt gom từ nhật ký thật 25/12, cộng mọi lối thoát của tệp bọc]
- Trục B — vị trí bước chưa khai: đầu có bước sau | đầu rồi dừng | giữa | cuối | chỉ có bước lạ | không ghi giờ [thước CE: mọi chỗ chen được vào một dãy bước; nhật ký thật chưa có ca nào]
- Trục C — lượt trước: đã kết | còn dở [thước CE: hai giá trị của ô `ends_run`]
- Trục D — lần nạp rơi vào đâu: nạp gộp | nạp từng dòng | giữa dòng bước thứ tư và dòng dấu [thước CE: mọi ranh giới giữa hai dòng nhật ký]
- Trục E — bản mã và bản view: mới/mới | mới/cũ | dòng do mã cũ ghi rồi đọc bằng view mới [thước CE: thứ tự kéo mã và áp migration ở máy thu]

## Đường đo

- Thước: hàng Đồng bộ máy chủ trên Ops máy thu, lượt một bước đã kết, từ «Đang chạy» thành «Xong» ở lần nạp kế tiếp · số từ: màn Ops và câu hỏi `job_runs` trong hồ sơ áp, sau một lượt chạy tay (Hỏi-1) · bảo đảm bởi: AC-1, AC-6
- Thước: số lượt theo trạng thái của từng lịch không đổi khi áp · số từ: lệnh kiểm trước và sau trong hồ sơ áp · bảo đảm bởi: AC-4, AC-5

## Out of scope

- Nhịp nạp sổ 15 phút: màn có thể chậm hơn thực tế tới một nhịp nạp (đo ở design doc §8).
- Đổi tệp bọc hay lịch: dấu kết đã có sẵn trong nhật ký, không sửa `scripts/` hay launchd.
- Vòng xoay S02 hết thị trường: tệp bọc dừng sau bước chọn vùng, giống hệt lượt bị giết lúc thu; giữ «dở» như hồ sơ của ZCode đã ghi.
- Bước chưa khai đứng đầu lượt sau khi không có dấu nào để tách: lượt trước chết giữa chừng, hoặc hai lượt cách nhau dưới 60 giây mà sổ chưa thấy bước phía sau. Bước ấy ở lại lượt trước như hôm nay.
- Bước chưa khai đặt sau hai việc làm tươi không in giờ của lượt một bước: hiện thành một lượt riêng.
- Tự khai bước mới: người sửa tệp bọc vẫn phải khai cùng PR; bộ nạp vẫn báo bước lạ.
- Áp migration lên máy thu: bước triển khai sau gộp.

## Notes

- Tên cột và mã trạng thái không đổi (`ok`, `failed`, `incomplete`, `open`); không có trường hay enum mới nên không phải tra RESO.
- Viết mã sau khi ZC36 lịch thu trong kho in giờ từng bước vào main, vì hai bên sửa cùng khai báo và ca thử.
- Số migration 186 là dự kiến, giám sát cấp số thật trước khi viết mã.
- Lượt một bước hiện «Xong» khi hai việc làm tươi phía sau, không in giờ, có thể còn chạy; dài nhất từng đo 1.001 giây. Trạng thái không bị rút lại.
- Thứ tự áp bắt buộc: mã mới, nạp một lần, rồi view; lùi thì ngược lại (design doc §7).
- Known limits — chọn ở Cổng Bằng chứng 2026-12-26:
  - Ngoài-1: bộ kiểm có thể thỉnh thoảng báo đỏ oan khi một ca khác đang đặt tệp tạm trong mã nguồn; chạy lại là qua.
  - Ngoài-2: công cụ đo hoặc khuôn nhật ký thay đổi thì kết quả nghiệm thu cũ chưa bị coi là cũ.
  - Ngoài-3: nhãn đi kèm ảnh nghiệm thu không cho biết công cụ dựng dữ liệu và chụp ảnh có bị sửa mà chưa lưu vào kho hay không.
  - Ngoài-7: sổ được nạp đúng lúc lượt sắp kết và dòng cuối là bước chưa khai thì lượt đã xong có thể hiện dở dang mãi.
  - Ngoài-8: một ca thử bị đổi tên hay xoá thì phần kiểm ấy biến mất mà vẫn báo đạt.
  - Ngoài-9: nới lỏng bộ đo của hồ sơ này thì không ai được nhắc đo lại.
  - Ngoài-10: phép kiểm sau khi áp chưa từng thử với ca sai; người áp phải đối chiếu tay các lượt đang chạy lúc áp.
  - Ngoài-11: cùng gốc với Ngoài-8, ở các lệnh lọc ca thử thuần.
