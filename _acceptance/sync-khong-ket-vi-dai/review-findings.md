# Review findings: sync-khong-ket-vi-dai (round 1)

## Trong hợp đồng

- **Biên vùng đệm sai do số thực: ô đúng 82 % vẫn bị giữ chặn**
  AC: AC-4
  file: `pipeline/lib/dien-tich-suy-ra.mjs:73`
  severity: low
  source: bugs
  detail: Đặc tả (dòng 58) nói vùng đệm là `nguong ≤ tỉ lệ < nguong + h`. Nhưng `nguong + h` = 0.8 + 0.02 = 0.8200000000000001 trong JS, nên một ô đã chặn ở lượt trước có tỉ lệ đúng 0,82 (ví dụ 41/50, 164/200, 82/100) vẫn thoả `t / n < nguong + h` và bị giữ chặn `vung-dem`, thay vì được mở. Các test hiện có (dien-tich-suy-ra-chan.test.mjs) chỉ dùng 81,5 %, 82,1 %, 82,5 %, nên không chạm biên này. Cách sửa: so bằng số nguyên hoặc trừ một epsilon, ví dụ `t < (nguong + h) * n - 1e-9`, hoặc làm tròn `nguong + h`.
  rationale: AC-4 nói ô chặn chỉ mở lại khi tỉ lệ ≥ 80 % + h; ô đúng 82 % với h = 2 lẽ ra mở nhưng vẫn bị chặn.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Dòng sổ dtsr:dai có remaining null (thiếu view) làm rào tụt của sync cho qua mọi số local**
  Người dùng thấy gì: Nếu máy thu mất bảng dải diện tích, lượt đồng bộ vẫn chạy và có thể làm trống dải diện tích trên cổng cho tới khi dựng lại. Chỉ xảy ra khi bảng này bị gỡ.
  Căn cứ: Tình huống hiếm, chỉ ảnh hưởng dải diện tích, và lượt đồng bộ sau khi bảng dựng lại sẽ tự khôi phục nên người dùng không mất dữ liệu gốc.
  file: `pipeline/sync-cloud.mjs`
  severity: low
  Đề xuất: known-limits

- **evals.yaml mô tả phép đo khác với test và mã đã viết (E8 «không chép tay», E10/E11 «đổi mẫu», E2 ca 6)**
  Người dùng thấy gì: Hồ sơ nghiệm thu mô tả vài phép kiểm khác với cách chúng thật sự chạy, nên người ký có thể hiểu sai mức bảo đảm. Sản phẩm chạy cho người dùng không đổi.
  Căn cứ: Chỉ là chữ trong hồ sơ nghiệm thu, không ảnh hưởng người dùng, và sửa lại lời sau này rất rẻ.
  file: `_acceptance/sync-khong-ket-vi-dai/evals.yaml`
  severity: low
  Đề xuất: known-limits

- **Dòng sổ dtsr:dai có remaining = null miễn được mọi lần tụt, kể cả khi local = 0 (cửa mở thay vì đóng)**
  Người dùng thấy gì: Khi máy thu thiếu bảng dải diện tích, đồng bộ không dừng lại như trước mà xoá trắng dải diện tích trên cổng. Người dùng sẽ tạm không thấy dải diện tích cho tới lượt đồng bộ sau khi bảng được dựng lại.
  Căn cứ: Tác động giới hạn ở dải diện tích hiển thị, tự phục hồi khi dựng lại bảng, không mất dữ liệu gốc.
  file: `pipeline/sync-cloud.mjs`
  severity: medium
  Đề xuất: known-limits

- **Chiều đỏ `--dem-man --bo-dai` không bao giờ đỏ được: `có dải` luôn bằng 0 theo cách viết câu SQL**
  Người dùng thấy gì: Phép kiểm chiều đỏ của lệnh đếm tin có dải không thể báo lỗi nếu vế dải của cổng hỏng, nên số đếm có thể lệch màn mà không bị bắt. Người dùng cổng không bị ảnh hưởng trực tiếp.
  Căn cứ: Chỉ làm yếu một phép kiểm nội bộ, không làm sai dữ liệu hiển thị cho người dùng.
  file: `pipeline/scripts/dien-tich-suy-ra-db.sh`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình, không đối chứng dương): HT64-AC-1/mot-dong không phân biệt được remaining đếm SAU commit với đếm TRƯỚC giao dịch**
  Người dùng thấy gì: Một lỗi đếm số dòng còn lại sai thời điểm có thể lọt qua phép kiểm, làm nhật ký ghi số lệch và rào đồng bộ phán sai. Hiện chưa có bằng chứng lỗi này đang xảy ra.
  Căn cứ: Là lỗ hổng của phép kiểm chứ không phải lỗi đã xảy ra, và bổ sung ca kiểm sau này không đắt.
  file: `pipeline/tests/dien-tich-suy-ra-so.itest.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình, không ghim thông điệp): ma trận HT64-AC-2 chỉ ghim lý do cho 2 trong 5 ca dừng**
  Người dùng thấy gì: Vài ca đồng bộ dừng lại nhưng phép kiểm không xác nhận dừng đúng lý do, nên một lỗi khác có thể bị nhầm là dừng hợp lệ. Người dùng không thấy khác biệt ngay.
  Căn cứ: Chỉ làm yếu bằng chứng kiểm, không đổi hành vi hay mất dữ liệu, sửa sau rẻ.
  file: `pipeline/sync-cloud-dai.test.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét lớp nhưng chỉ có điểm-case) và hình dạng 3 (chuỗi có mặt thay vì quan hệ): HT64-AC-8/cau-dem tuyên «mang đủ vế VISIBLE» nhưng chỉ soát một danh sách vế viết tay**
  Người dùng thấy gì: Nếu sau này cổng đổi điều kiện hiển thị tin, số tin đếm bằng lệnh đo có thể lệch khỏi số tin người dùng thấy mà phép kiểm vẫn xanh.
  Căn cứ: Chỉ rủi ro khi cổng đổi sau này, hiện số đếm đang khớp, và người dùng không mất dữ liệu.
  file: `pipeline/scripts/dien-tich-suy-ra-db.test.mjs`
  severity: medium
  Đề xuất: known-limits

⚠ Cụm ngoài vùng phủ: 2/8 lỗi rơi vào file không bộ đo nào phủ (_acceptance/sync-khong-ket-vi-dai/evals.yaml, pipeline/scripts/dien-tich-suy-ra-db.test.mjs) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
