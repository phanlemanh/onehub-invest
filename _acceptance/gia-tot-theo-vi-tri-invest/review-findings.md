# Review findings: gia-tot-theo-vi-tri-invest (vòng 1)

## Trong hợp đồng

- **Hình dạng 4 (assertion âm tính một mình): phép soát «vế độ tin cậy không nằm trong Badge hay lớp màu trạng thái» luôn đúng, không đo được tổ tiên**
  AC: AC-6
  file: `app/tests/gia-tot-theo-vi-tri-invest.test.tsx:555`
  severity: medium
  source: measurement
  detail: Dòng 556 lấy `p = html.slice(html.lastIndexOf("<", html.indexOf(cau)), html.indexOf(cau))`, tức chỉ thẻ mở ngay trước câu. Dòng 549 đã khẳng định thẻ đó đúng nguyên văn là `<p class="text-muted-foreground text-sm">`, nên `!/badge|success|warning|destructive/.test(p)` ở dòng 557 không bao giờ đỏ. Nếu ai bọc dòng lý do trong `<Badge variant="success-light">` hay một phần tử cha có lớp success, `<p>` bên trong vẫn y nguyên và ca vẫn xanh. Lời hứa của E6 là «phần tử không nằm trong Badge» (nói về tổ tiên), nhưng ca chỉ có một khẳng định âm trên chuỗi đã bị ghim, không có đối chứng dương (một HTML thử có Badge bọc ngoài phải làm ca đỏ). Vòng lặp `for (const html of [the(ds, id)])` cũng chỉ soát thẻ ở chế độ giá tốt, bỏ qua Trang tin và thẻ ở chế độ thường.
  rationale: AC-6 đòi dòng lý do là chữ trung tính, không Badge, không lớp màu trạng thái; phép soát này không bao giờ đỏ nên vế đó của AC-6 không được chứng minh.

- **Hình dạng 1 (đo chỉ dẫn thay vì đầu ra): nút «Xem mọi dự án» được kiểm bằng biểu thức chép lại, không qua handler thật**
  AC: AC-5
  file: `app/tests/gia-tot-theo-vi-tri-invest.test.tsx:654`
  severity: medium
  source: measurement
  detail: E5 hứa nút «Xem mọi dự án» trỏ về URL không có `project`. Nhưng ca ở dòng 654–658 tự gọi `queryFromOfferFilters({ ...f, projects: [] })`. Đây là biểu thức chép tay theo chú thích về `allProjects` (offers-explorer.tsx:230–231), không phải đầu ra của nút. Nếu `allProjects` hoặc `onClick={allProjects}` ở offers-explorer.tsx:346 bị đổi (ví dụ quên đặt `projects: []`, hay gắn nhầm handler) thì ca vẫn xanh. Ca dòng 452 cũng chỉ kiểm chữ của nút có mặt trong HTML, không kiểm nút làm gì. Như vậy không phép đo nào chạm hành vi thật của nút. Riêng bước E8-step3 (ui-check thủ công) mới quan sát được URL sau khi bấm.
  rationale: AC-5 đòi nút «Xem mọi dự án» bỏ tham số project; ca kiểm chỉ chạy biểu thức chép tay chứ không chạm hành vi thật của nút, nên vế này của AC-5 chưa được chứng minh.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **E10 trong evals.yaml mô tả một phép đo khác với lệnh mà executor cg14_dem_cloud thực sự chạy**
  Người dùng thấy gì: Lời mô tả cách đếm số dự án trên bản chạy thật không khớp với cách đếm thực sự được dùng. Người dùng không thấy khác biệt nào, nhưng người nghiệm thu có thể hiểu sai bằng chứng đếm này đo cái gì.
  Căn cứ: Chỉ là chữ mô tả lệch với việc đo, không làm sai số hay giao diện người dùng thấy; ghi lại là đủ và sửa chữ sau rất rẻ.
  file: `_acceptance/gia-tot-theo-vi-tri-invest/evals.yaml`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
