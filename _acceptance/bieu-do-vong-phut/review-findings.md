# Review findings: bieu-do-vong-phut (round 1)

## Trong hợp đồng

- **Ngày đã chốt: tin lên muộn bị nuốt khi có tin «kịp» bị gỡ trước đó, số muộn thấp hơn thật và có thể báo đạt đích sai** — `scripts/vong-phut/dong.mjs:62` · medium · AC: AC-1
  Với ngày đã chốt, `gopDong` tính `muon: Math.max(muon, moi.n + moi.muon - n)`, trong đó `n` là số kịp lúc chốt, còn `moi.n` là số kịp đo lại hôm nay. Khi K tin «kịp» đã bị gỡ, gộp hay không còn đạt điều kiện hiện của cổng, `moi.n` giảm K và phần giảm ấy trừ thẳng vào số tin muộn mới. Câu đo đã trả riêng `moi.muon` (chắc chắn là tin muộn) nhưng công thức không dùng nó làm sàn.  Đã chạy thử bằng hàm thật: dòng cũ chốt n=10, muon=0; lượt sau câu đo trả n=5 (5 tin bị gỡ), muon=4 (4 tin thật sự lên muộn) thì `gopDong` ghi muon=0, không phải 4.  Hậu quả: `tinMuon` và dải «Tin lên muộn mỗi ngày» thiếu tin; `datDich` chia cho n+muon+cho nên mẫu số nhỏ hơn thật, một ngày chưa đạt có thể hiện là đạt. Điều này trái AC-1 (tin lên muộn đếm riêng) và trái thiết kế «tin muộn được đếm tiếp tới khi ngày ấy 28 ngày tuổi». Không có cảnh báo nào. Ca test hiện có chỉ gỡ tin kịp mà không thêm tin muộn mới sau đó, nên không bắt được.  Cách sửa: lấy `Math.max(muon, moi.muon, moi.n + moi.muon - n)`. Cách này chặn được trường hợp trên; muốn đúng hẳn khi vừa có tin gỡ vừa có tin chuyển nhóm thì phải đếm riêng hai loại.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Hai khoá màu mới không có dòng trong data-color.md, và dùng lại sắc đã mang nghĩa khác**
  Người dùng thấy gì: Hai đường trên hình vòng phút dùng lại màu đang mang nghĩa khác ở biểu đồ khác, người xem quen màu có thể liên tưởng nhầm. Bảng quy ước màu cũng chưa ghi hai màu này.
  Căn cứ: Hậu quả nhẹ, chỉ ở trang vận hành, mỗi hình vẫn có tên và chữ đi kèm, không mất hay lộ dữ liệu, đổi màu sau này rẻ.
  file: `app/src/components/charts/palette.ts`
  severity: medium
  Đề xuất: known-limits

- **Trạng thái trống của khối vòng phút không có hành động**
  Người dùng thấy gì: Khi chưa có số nào, khối chỉ hiện lời giải thích mà không có nút nào để bấm. Người vận hành phải tự tải lại trang sau khi dựng số.
  Căn cứ: Hậu quả nhẹ, chỉ hiện trong quãng ngắn trước lượt dựng số đầu tiên, tải lại trang là xong, thêm nút sau này rẻ.
  file: `app/src/components/ops/data-flow/vong-phut.tsx`
  severity: medium
  Đề xuất: known-limits

- **Hình tự viết mới chưa ghi vào catalog.md dù luật và design-pass.md đều yêu cầu**
  Người dùng thấy gì: Người dùng không thấy khác gì. Người làm sau tra danh mục sẽ không biết đã có hình này và có thể làm lại một hình tương tự.
  Căn cứ: Không ảnh hưởng màn hình hay dữ liệu, bổ sung một dòng tài liệu sau này rất rẻ.
  file: `app/src/components/ops/data-flow/vong-phut-hinh.tsx`
  severity: low
  Đề xuất: known-limits

- **Tệp lib chứa chữ hiện trên màn không được thêm vào SCAN_FILES của bộ quét nhãn Ops**
  Người dùng thấy gì: Phần lớn câu chữ của khối vòng phút không được máy soát từ ngữ tự động. Sau này ai sửa câu dùng từ đã cấm thì không bị chặn.
  Căn cứ: Chữ hiện tại không được nêu là sai, không mất hay lộ dữ liệu, bổ sung vào bộ soát sau này rẻ.
  file: `app/tests/ops-nhan/visible-strings.ts`
  severity: low
  Đề xuất: known-limits

- **Đọc số vòng phút nối tiếp sau Promise.all, lệch khuôn đọc song song có sẵn**
  Người dùng thấy gì: Trang Dòng chảy dữ liệu có thể mở chậm hơn một chút, dễ thấy hơn khi xem từ bản trên máy chủ.
  Căn cứ: Chỉ chậm thêm một lượt đọc ở trang vận hành, số hiện vẫn đúng, sửa sau này rẻ.
  file: `app/src/components/ops/data-flow/data-flow-content.tsx`
  severity: low
  Đề xuất: known-limits

- **Không ghi được tệp đếm lần thử thì bước đo bỏ lượt, thoát 0, không có JOB WARN**
  Người dùng thấy gì: Khi máy thu không ghi được tệp phụ (ví dụ đĩa đầy), số vòng phút ngừng cập nhật mà không có cảnh báo ngay. Người vận hành chỉ biết khi trang báo chưa đo từ một ngày nào đó, sau khoảng hai ngày.
  Căn cứ: Ca hiếm, số cũ còn nguyên và được bù khi chạy lại, trang vẫn tự báo là số đã cũ, thêm cảnh báo sau này rẻ.
  file: `scripts/vong-phut/do-ngay.mjs`
  severity: low
  Đề xuất: known-limits

- **Bước vòng phút chết trước khi tự báo (không nạp được mô-đun) thì không có dòng JOB WARN**
  Người dùng thấy gì: Nếu bước đo hỏng ngay từ lúc khởi động, không có cảnh báo rõ ràng và nó lặp lại mỗi 15 phút. Người vận hành chỉ nhận ra khi trang báo số đã cũ.
  Căn cứ: Chỉ xảy ra khi mã bị lỗi, không mất dữ liệu và số được bù sau khi sửa, trang vẫn cho thấy số đã cũ.
  file: `pipeline/do-lam-giau.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 1 (đo chỗ khác thay vì đầu ra): «số ngày có điểm» của E10 đếm từ dòng DB, và phép so chỉ đọc bảng ẩn, không đọc điểm trên hình**
  Người dùng thấy gì: Phép kiểm trên số thật chỉ so bảng số dành cho trình đọc màn hình, không so điểm vẽ trên hình. Nếu hình không vẽ được điểm nào trên số thật, phép kiểm này vẫn báo đạt.
  Căn cứ: Chưa thấy hình sai, người ký có thể mở trang nhìn trực tiếp để xác nhận có điểm, không mất hay lộ dữ liệu; đây là thước chính của vòng nên người ký nên cân nhắc.
  file: `app/tests/fixtures/vong-phut-doi-chieu.ts`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét lớp nhưng thiếu phần tử): danh sách quét chữ cổng Ops thêm ba tệp component, bỏ tệp lib chứa phần lớn câu chữ của khối**
  Người dùng thấy gì: Các câu kết luận và ghi chú của từng ngày không được máy soát từ ngữ. Câu dùng từ đã cấm có thể lọt lên trang mà không bị chặn.
  Căn cứ: Chỉ là lưới soát chữ ở trang vận hành, không ảnh hưởng số liệu, bổ sung sau này rẻ.
  file: `app/tests/ops-nhan/visible-strings.ts`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 (fixture viết tay đúng khuôn bên đọc): phần `anh` của dòng thử không đi qua bên ghi nào, và ca so khuôn bỏ qua nó**
  Người dùng thấy gì: Khi sau này nối phép đo đủ ảnh, nếu số ghi ra khác khuôn trang đang đọc thì trang vẫn ghi «chưa đo» mà không có gì báo lỗi.
  Căn cứ: Hiện chưa có số đủ ảnh nên người dùng chưa gặp; việc nối số đủ ảnh làm riêng và có thể kiểm khuôn ngay lúc đó với chi phí thấp.
  file: `app/tests/fixtures/vong-phut-dong.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 5 (ma trận không toàn phần): bảng chín trạng thái × hai ô bỏ kiểm một ô bằng ngoại lệ ghi cứng**
  Người dùng thấy gì: Người dùng không thấy khác gì. Chỉ có một ô trong bảng phép thử không được kiểm dấu, nên lỗi mất điểm ở đúng ô đó có thể lọt qua phép thử này.
  Căn cứ: Hậu quả rất nhỏ vì dấu ở ô ấy đã được kiểm ở phép thử khác, không mất hay lộ dữ liệu.
  file: `app/tests/vong-phut-theo-ngay.test.tsx`
  severity: low
  Đề xuất: wont-fix

⚠ Cụm ngoài vùng phủ: 3/12 lỗi rơi vào file không bộ đo nào phủ (app/src/components/charts/palette.ts, app/tests/ops-nhan/visible-strings.ts) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
