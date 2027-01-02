# Review findings: chap-thuan-lo-bo-sung-tin (round 1)

## Trong hợp đồng

- **Lô soát hết mà mọi dòng đều bị đánh sai thì kẹt ở «pending» mãi, chặn mọi lô sau của ô ấy ở cùng bản đọc** — `app/src/components/ops/review/lo/soat-lo.tsx:104` · medium · AC: AC-10
  Kịch bản: lô nhỏ soát hết mọi dòng (full = true), hoặc vòng hai sample_only, mà người duyệt đánh Sai mọi dòng thật và bắt đủ thẻ cài. Ví dụ lô 1 dòng: 1 dòng sai, bắt 1/1 thẻ cài.  batchVerdict (review-batch-rules.ts:22) với full chỉ xét thẻ cài nên trả «pass». Test «soát hết thì dòng sai đã bị loại từng cái» xác nhận đây là chủ ý. Khi đó toWrite = { reviewed: 0, unseen: 0 }, nên tong = 0 và nút «Chấp thuận» bị tắt bởi điều kiện `tong === 0`. Với verdict pass, màn không có nút nào khác để kết thúc lô, máy chủ cũng không có đường trả hay huỷ lô pending đã đạt.  Hậu quả: - enrichment_batches giữ status = 'pending'. Màn Các lô luôn ghi «Đã đạt, chờ chấp thuận». - moLo (review-batches.ts:229) thấy lô pending cùng (field, prompt_version) thì trả lại đúng lô ấy. Unique index enrichment_batches_pending_uq cũng cấm lô pending thứ hai. Đề xuất mới đủ điều kiện của ô đó không mở được lô nào tới khi đổi phiên bản lời nhắc. - lui-195.sql từ chối chạy khi còn lô pending.  Route approve tự nó chạy được với 0 dòng ghi (mọi dòng thành 'wrong', lô sang 'approved'), nên chỗ chặn là điều kiện ở màn. Hướng sửa: cho bấm để đóng lô khi tong = 0, hoặc để chotLo chuyển thẳng lô không còn dòng nào để ghi sang trạng thái đã quyết. Lô số phòng ngủ dự kiến chỉ khoảng 8 dòng và các lô sau còn nhỏ hơn, nên ca này có thể gặp thật.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Hộp «Rút cả lô» nói sai điều kiện mở lại ô: ghi «có số đo mới», mã và hợp đồng đòi chữ ký mới**
    Người dùng thấy gì: Khi rút cả lô vì giá trị sai, màn nói ô sẽ mở lại khi có số đo mới, trong khi thật ra phải chờ Mạnh ký lại. Người vận hành có thể đo lại rồi chờ mãi không thấy lô mở.
    Căn cứ: Không mất hay lộ dữ liệu và ô vẫn đóng đúng như đã định, nhưng người vận hành hiểu sai hậu quả ngay lúc chọn lý do rút; sửa một câu chữ rất rẻ nên người ký có thể muốn sửa trước khi phát hành.
    file: `app/src/components/ops/review/lo/rut-lo-dialog.tsx`
    severity: medium
    Đề xuất: known-limits

- **«Mở bài gốc» bỏ mất ảnh tin dù đặc tả đòi và route đã trả**
    Người dùng thấy gì: Mở bài gốc khi soát lô chỉ thấy chữ, không thấy ảnh; bài không có chữ thì không có gì để xem khi quyết Đúng hay Sai.
    Căn cứ: Không hỏng dữ liệu và vẫn còn đoạn trích để soát, nhưng người soát thiếu một nguồn đối chiếu đã hứa trong thiết kế; bổ sung sau không đắt.
    file: `app/src/components/ops/review/lo/bai-goc-sheet.tsx`
    severity: medium
    Đề xuất: known-limits

- **Lệnh áp bước 4 và 5 trong tờ áp thoát mã 2 vì thiếu DATABASE_URL**
    Người dùng thấy gì: Người áp lên máy thu làm đúng theo tờ hướng dẫn sẽ bị dừng ở bước nạp kết quả, sau khi đã tốn lượt gọi model, và phải tự thêm thông tin kết nối rồi chạy lại.
    Căn cứ: Không hỏng hay lộ dữ liệu vì lệnh dừng ngay trước khi ghi và chạy lại được, nhưng nên bổ sung vào tờ áp trước khi ký vì chữ ký phủ luôn việc áp.
    file: `pipeline/scripts/nap-cham-bong.mjs`
    severity: low
    Đề xuất: known-limits

- **Mất kết nối giữa lúc chấp thuận hay rút lô vẫn báo «Chưa có gì được gửi», dù máy chủ có thể đã ghi**
    Người dùng thấy gì: Nếu mạng đứt đúng lúc chấp thuận hay rút lô, màn báo chưa gửi gì dù việc có thể đã được ghi; bấm Thử lại có thể nhận thông báo khó hiểu hoặc số dòng trả lại là 0.
    Căn cứ: Dữ liệu không bị ghi hai lần theo mô tả của phát hiện và tải lại trang là thấy trạng thái thật, ca mất mạng đúng lúc đó hiếm.
    file: `app/src/components/ops/review/lo/lo-api.ts`
    severity: low
    Đề xuất: known-limits

- **Hình dạng 4: chiều đỏ của E5 «ghi dòng của vòng soát hụt» không ghim thông điệp, và luôn đỏ vì lý do khác**
    Người dùng thấy gì: Phép kiểm cho việc không ghi dòng của vòng soát hụt chưa thật sự chứng minh được điều đó; nếu sau này phần này hỏng, giá trị chưa được người soát đạt có thể lên tin mà không ai được báo.
    Căn cứ: Hiện chưa thấy người dùng bị ảnh hưởng, nhưng đây là lưới chắn cho dữ liệu lên tin; sửa phép kiểm rẻ nên người ký có thể yêu cầu làm sớm.
    file: `app/tests/review-batches.test.tsx`
    severity: medium
    Đề xuất: known-limits

- **Hình dạng 5: E2 tuyên ma trận tích đầy đủ nhưng gieoMaTran chỉ có điểm-case đổi từng chiều một**
    Người dùng thấy gì: Các tình huống nhiều điều kiện cùng lúc chưa được thử; nếu có lỗi ở đó, một đề xuất có thể hiện sai lý do nằm ngoài lô.
    Căn cứ: Chưa có bằng chứng sai trên màn, từng điều kiện riêng đã được thử, và bổ sung tổ hợp sau không ảnh hưởng dữ liệu.
    file: `app/tests/review-batches-db.test.tsx`
    severity: medium
    Đề xuất: known-limits

- **Hình dạng 5: E11 hứa «mỗi trạng thái ST-*» có ảnh nhưng ui.mjs bỏ sót hai trạng thái mà vẫn in «đạt hết»**
    Người dùng thấy gì: Hai trạng thái màn là khung chờ tải và báo không mở được lô chưa có ảnh bằng chứng, nên người ký chưa thấy chúng hiển thị ra sao trên máy tính và điện thoại.
    Căn cứ: Không đụng tới dữ liệu, người dùng tải lại được nếu màn lỗi, và chụp bổ sung rẻ; người ký nên biết rằng kết quả báo đạt chưa gồm hai trạng thái này.
    file: `_acceptance/chap-thuan-lo-bo-sung-tin/probes/ui.mjs`
    severity: medium
    Đề xuất: known-limits

- **Hình dạng 2: phản hồi viết tay của ca màn «Theo lô» dùng mã lý do mà máy chủ không bao giờ phát**
    Người dùng thấy gì: Chỗ màn chỉ cho người vận hành đề xuất ngoài lô đang chờ gì chưa được kiểm bằng dữ liệu thật của máy chủ; nếu lệch, lời chỉ dẫn có thể thiếu hoặc sai mà không ai được báo.
    Căn cứ: Chỉ ảnh hưởng lời chỉ dẫn trên màn, không đụng dữ liệu, và sửa sau rẻ.
    file: `app/tests/review-batches-ui.test.tsx`
    severity: medium
    Đề xuất: known-limits

- **Hình dạng 2: tệp số đo mở lô số WC không có vòng khép từ bên ghi (agent) sang bên đọc (app)**
    Người dùng thấy gì: Việc mở lô số phòng tắm dựa trên kết quả đo chưa được thử trọn từ lúc đo tới lúc màn mở lô; nếu hai bên lệch, lô có thể không mở dù số đo đạt.
    Căn cứ: Lệch thì lô đóng và vẫn duyệt được từng thẻ, sẽ lộ ra ngay khi áp; tuy vậy đây là cửa duy nhất mở lô này nên người ký có thể muốn thử trước.
    file: `app/tests/review-batches-rules.test.tsx`
    severity: low
    Đề xuất: known-limits

- **Hình dạng 5: E7 hứa mọi thao tác lùi khi nhật ký hỏng, nhưng chỉ đo 2 trên 6 thao tác**
    Người dùng thấy gì: Bốn thao tác trên lô chưa được thử trong tình huống nhật ký hỏng; nếu sau này một thao tác tách khỏi nhật ký, có thể có thay đổi mà không có dấu vết ai làm.
    Căn cứ: Tình huống nhật ký hỏng rất hiếm, chưa thấy sai hiện tại và không lộ dữ liệu; bổ sung phép thử sau rẻ.
    file: `app/tests/review-batches.test.tsx`
    severity: low
    Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
