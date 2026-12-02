# Review findings: bac-b1-chi-khu-cap-phuong (round 1)

## Trong hợp đồng

- **ba-ben.mjs (E7) so sánh boolean SQL ba trị với false nên tính lệch oan, thăm dò đỏ dù luật khớp**
  file: `_acceptance/bac-b1-chi-khu-cap-phuong/probes/ba-ben.mjs:16`
  severity: medium
  AC: AC-7
  source: bugs
  detail: Thăm dò lấy đoạn COMPLETE của 600 rồi chọn nó làm cột `(${COMPLETE}) AS dong_chay`. Đoạn này viết `o.kind IS NOT NULL AND ... AND o.price_vnd > 0 AND o.area_m2 > 0 AND o.area_id IN (SELECT id FROM areas WHERE region_type = 'submarket')` và không bọc coalesce. Trong 600, nó nằm trong `count(*) FILTER (WHERE ...)`, nên NULL được tính như false. Khi đứng thành cột SELECT thì nó trả NULL ở mọi tin có một vế NULL mà không vế nào false. Ví dụ: tin ở phường, đủ loại và diện tích nhưng price_vnd IS NULL; hoặc tin có area_id NULL còn các vế khác đều đúng. Ngược lại, `ham` là offer_core_complete, đã bọc coalesce từng vế nên trả false. Phép so `r.ham !== r.dong_chay` thành `false !== null`, cho kết quả true, và tin bị đếm vào `lech`. Ở luật 146, mọi tin S03/S05/S06 thiếu giá hay diện tích đều thành lệch giả. Vì vậy `moi.lech > 0` và thăm dò thoát 1, dù offer_core_complete, 600 và levelOf thực ra đồng ý với nhau. Số lệch của «đối chứng thân 056» cũng bị thổi phồng theo cùng cách, nên điều kiện `cu.lech === 0` không còn kiểm được gì. Cách sửa: bọc `coalesce((${COMPLETE}), false) AS dong_chay`, hoặc trong JS so bằng `!!r.dong_chay`.
  rationale: Thăm dò đối chiếu ba bên của AC-7 báo lệch giả nên không chứng minh được lệch 0.

- **Hình dạng 3 (lời hứa là quan hệ, phép đo chỉ in): «số đơn vị về B0 bằng đếm độc lập» và «sau ROLLBACK định nghĩa không đổi» chỉ được in, không được so**
  file: `_acceptance/bac-b1-chi-khu-cap-phuong/probes/may-thu.mjs:68`
  severity: medium
  AC: AC-6
  source: measurement
  detail: Theo expected của E6, số đơn vị về B0 phải bằng bảng đếm độc lập, S05 và S06 không đổi, và định nghĩa trên DB máy thu sau ROLLBACK không đổi. Trong probe: `veB0` (dòng 68) và `roi` chỉ được đưa vào bản in, không có `lech.push` so với số độc lập nào. Probe không có phép so «S05, S06 duMoi === duCu». Khối finally (dòng 84-86) chỉ in `provolatile` của offer_core_complete sau ROLLBACK, không kiểm nó bằng 'i' và không băm lại định nghĩa. Ba quan hệ này lệch thì probe vẫn ra «KẾT: KHỚP», thoát 0.
  rationale: AC-6 đòi số B0 khớp đếm độc lập, S05/S06 không đổi và định nghĩa hàm giống hệt sau ROLLBACK; probe chỉ in, không so.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **VISIBLE của cổng Invest vẫn tự nhận là «bậc B1» nhưng sau 146 đã lệch luật B1**
  Người dùng thấy gì: Khoảng 56 tin chỉ xác định tới tỉnh hay thành phố bị xếp bậc thấp trên trang vận hành nhưng vẫn hiện trên cổng Invest như tin đủ thông tin lõi.
  Căn cứ: Ảnh hưởng nhẹ vì chỉ vài chục tin vẫn hiện như trước, không mất hay lộ dữ liệu, và sửa sau không tốn nhiều khi Mạnh chốt cổng Invest theo luật nào.
  file: `app/src/lib/offers-public.ts`
  severity: low
  Đề xuất: known-limits

- **Phép kiểm «đột biến phải bỏ được vế» trong DF-AC-3 không còn kiểm được gì**
  Người dùng thấy gì: Một lớp bảo vệ trong bộ kiểm tra không còn bắt được lỗi đó, nhưng lớp kế bên vẫn bắt được. Người dùng chưa thấy ảnh hưởng nào.
  Căn cứ: Không ảnh hưởng người dùng và chưa sót lỗi nào vì còn một phép kiểm khác che; chi phí sửa nhỏ nhưng lợi ích thấp.
  file: `app/tests/ops-dong-chay.test.tsx`
  severity: low
  Đề xuất: wont-fix

- **Hình dạng 3 (assert «chuỗi có mặt» trong khi lời hứa là quan hệ): phần trăm kỳ vọng tính bằng chính tyLeO của component, đột biến lại sửa thước chứ không sửa renderer**
  Người dùng thấy gì: Phép kiểm phần trăm trên màn Mức gắn dùng chính hàm tính của màn đó, nên nếu mẫu số sai thì kiểm tra vẫn xanh.
  Căn cứ: Chỉ rủi ro con số hiển thị trên trang vận hành nội bộ, không mất dữ liệu, và thuộc việc khác đã có hợp đồng riêng.
  file: `app/tests/muc-gan.test.tsx`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 (fixture viết tay đúng khuôn bên đọc): lịch sử do1-muc-gan cấy bằng JSON viết tay với mảng n theo vị trí MUC, dù đầu tệp tuyên round-trip từ bên ghi**
  Người dùng thấy gì: Dữ liệu lịch sử mẫu của cảnh báo Mức gắn được viết tay, nên nếu thứ tự các mức đổi thì bài kiểm không tự đổi theo.
  Căn cứ: Chỉ làm bài kiểm kém chắc về sau, người dùng không thấy gì, và thuộc việc khác có hợp đồng riêng.
  file: `pipeline/tests/muc-gan.itest.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 1 (đo chỉ dẫn thay vì đầu ra): trạng thái «lỗi có Thử lại» được đo bằng regex trên mã nguồn page.tsx**
  Người dùng thấy gì: Bài kiểm chưa chứng minh được màn Mức gắn thật sự hiện chữ lỗi và nút Thử lại khi tải thất bại.
  Căn cứ: Chỉ ảnh hưởng một trạng thái lỗi hiếm trên trang vận hành, người dùng tải lại là gỡ được, và thuộc việc khác.
  file: `app/tests/muc-gan.test.tsx`
  severity: low
  Đề xuất: known-limits

## Chưa adversarial-verify (refuter chết)

⚠ Cụm ngoài vùng phủ: 5/7 lỗi rơi vào file không bộ đo nào phủ (app/src/lib/offers-public.ts, app/tests/ops-dong-chay.test.tsx, app/tests/muc-gan.test.tsx, pipeline/tests/muc-gan.itest.mjs) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
