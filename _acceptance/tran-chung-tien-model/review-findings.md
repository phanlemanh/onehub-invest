# Review findings: tran-chung-tien-model (round 3)

## Trong hợp đồng

Không có.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Phép đo HT68 AC-4 đã ký sẽ đỏ: lược đồ tạm chỉ áp migration 052, nhưng readAiCalls nay cần 183**
  Người dùng thấy gì: Một phép kiểm của hạng mục đã ký trước đây có khả năng báo đỏ sau thay đổi này, làm bằng chứng cũ của hạng mục đó không còn dùng được. Người dùng cổng không thấy gì khác.
  Căn cứ: Không lộ hay mất dữ liệu nhưng có thể chặn việc ghim lại bằng chứng đã ký, sửa rẻ, nên tách thành một việc riêng thay vì để nguyên.
  file: `pipeline/lib/ops-facts-moc.test.mjs`
  severity: medium
  Đề xuất: new-contract

- **Bị trần từ chối ở lần gửi LẠI thì mất lỗi gốc của nhà cung cấp và không ghi dòng ai_calls, dù yêu cầu đã gửi đi**
  Người dùng thấy gì: Khi một yêu cầu đã gửi bị lỗi rồi lần gửi lại bị chặn vì hết trần, sổ cuộc gọi không có dòng nào cho yêu cầu đó và người vận hành chỉ thấy báo hết trần, không thấy nhà cung cấp đang trục trặc.
  Căn cứ: Chỉ xảy ra ở sát mức trần hoặc khi cơ sở dữ liệu chớp, không lộ dữ liệu; hệ quả là thiếu vết để tra lỗi và có thể đếm thiếu chi tiêu ở trần riêng của một việc.
  file: `agent/src/runtime/tran-chung.ts`
  severity: medium
  Đề xuất: known-limits

- **mau-soat-cuon-chieu nuốt thông báo hết trần chung: báo nhầm là chạm trần 0,05 USD của bước, vẫn chèn thẻ thiếu kết quả đọc và thoát 0**
  Người dùng thấy gì: Khi hết trần chung, bước rút mẫu soát báo nhầm nguyên nhân và vẫn tạo thẻ soát thiếu kết quả đọc; chạy lại cùng ngày không bù được các thẻ đó.
  Căn cứ: Không mất hay lộ dữ liệu, chỉ xảy ra trong ngày đã chạm trần, nhưng thẻ thiếu không tự bù nên người soát cần biết để bỏ qua.
  file: `pipeline/mau-soat-cuon-chieu.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính không đối chứng dương, không ghim thông điệp): ba ca «ngoài máy thu» của E5 ở tầng lệnh có đối chứng né qua nhánh đang đo**
  Người dùng thấy gì: Phép kiểm ở mức lệnh cho việc chặn gọi model ngoài máy thu chưa đủ chặt để tự phát hiện nếu phần chặn này hỏng theo hướng chặn luôn mọi trường hợp. Người dùng không thấy gì khác hôm nay.
  Căn cứ: Chỉ là độ chặt của phép kiểm, phần đối chứng đã có ở mức thấp hơn, không ảnh hưởng dữ liệu và bổ sung sau rẻ.
  file: `agent/tests/tran-chung-lenh-db.test.ts`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên phủ lớp ca nhưng thiếu phần tử): E4 kê ca «chặn lệnh chốt» mà lệnh của E4 không chạy ca nào như vậy**
  Người dùng thấy gì: Mô tả của một phép đo kê một tình huống mà chính phép đo đó không chạy; tình huống này chỉ được kiểm ở một phép đo khác, ở mức thấp hơn. Người dùng không thấy gì khác.
  Căn cứ: Chỉ là lệch giữa mô tả và phạm vi phép đo, tình huống vẫn có kiểm ở nơi khác, không ảnh hưởng tiền hay dữ liệu.
  file: `_acceptance/tran-chung-tien-model/evals.yaml`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (assertion không có chiều phân biệt): ca bench-extraction «không ghi pass» vẫn xanh khi bỏ điều kiện MA_TRAN mới**
  Người dùng thấy gì: Phép kiểm cho việc lượt đo chất lượng đọc bị dừng giữa chừng vì hết trần không được ghi là đạt chưa thực sự kiểm được tình huống đó, nên nếu sau này hỏng sẽ không ai được báo.
  Căn cứ: Chỉ là phép kiểm yếu ở một công cụ đo nội bộ, không ảnh hưởng dữ liệu người dùng và bổ sung sau rẻ.
  file: `pipeline/scripts/tran-chung-pipeline.test.mjs`
  severity: low
  Đề xuất: known-limits

⚠ Cụm ngoài vùng phủ: 5/6 lỗi rơi vào file không bộ đo nào phủ (pipeline/lib/ops-facts-moc.test.mjs, pipeline/mau-soat-cuon-chieu.mjs, agent/tests/tran-chung-lenh-db.test.ts, _acceptance/tran-chung-tien-model/evals.yaml, pipeline/scripts/tran-chung-pipeline.test.mjs) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
