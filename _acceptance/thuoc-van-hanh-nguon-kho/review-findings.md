## Trong hợp đồng

- **Biến môi trường NK2_DOT_BIEN mở được mọi nhánh đột biến trên job thật, kể cả tắt soát tầng A và xoá lịch sử** — `pipeline/lib/nguon-kho.mjs:151` · medium · AC: AC-5
  `buocNguonKho` lấy giá trị mặc định `dotBien = env.NK2_DOT_BIEN`, và `do-lam-giau.mjs` (job cron `cloud-sync do-lam-giau ... --write`) gọi hàm này mà không truyền `dotBien`. Vì vậy bất kỳ giá trị đột biến nào đặt trong môi trường đều lọt vào đường ghi thật: `bo-chan-lo` (dòng 131) bỏ qua `chanLo`, tức tắt soát tên nguồn thật (tầng A), trên những dòng `dq_check_results` mà sync-cloud sẽ đẩy lên cloud; `snapshot-vao-detail` (dòng 87) đưa `snapshot_id` (có thể chứa tên nguồn thật) vào detail; `bo-dieu-kien-ngay` (dòng 138) xoá TOÀN BỘ lịch sử `kho-luot-thu`, không lùi được. Các bộ đo khác trong repo (DO1 `do-hang-ngay.mjs`, DO3 `chanLoDo3`) chỉ nhận `dotBien` qua tham số hàm do test truyền vào; không bộ nào đọc biến môi trường đột biến trong main của job. Trái luật bất biến 6 («Leak gate chỉ đổi cùng hàng TV9/TV13, không nới tay») và luật «xoá dữ liệu cần lời riêng». Test chỉ cần biến môi trường cho ca `loi` (itest dòng 209); các ca còn lại đã truyền `dotBien` qua tham số. Nên chỉ cho biến môi trường nhận đúng `loi`, hoặc chỉ nhận tham số.
- **Hình dạng 4 (assertion âm tính đứng một mình, không thể đỏ): «sổ rỗng → không ghi» được kiểm SAU ROLLBACK** — `pipeline/tests/nguon-kho.itest.mjs:198` · medium · AC: AC-5
  Ở ca NK2-AC-5, câu `UPDATE source_registry SET real_name = NULL` và lời gọi `buocNguonKho({ client: c, write: true })` cùng nằm trong `trongGiaoDich`, mà hàm này luôn ROLLBACK ở `finally`. Ngay trước đó `nen()` đã xoá hết dòng `entity LIKE 'K9%'`. Vì vậy dòng 198 `assert.equal((await dongKho()).length, 0, "NK2-AC-5 sổ rỗng: không ghi")` chạy trên trạng thái đã cuộn lại và luôn bằng 0, kể cả khi bước có ghi. Phép kiểm này không có cách nào đỏ. Thêm nữa, E7 hứa «sổ nguồn không real_name nào → không ghi, có JOB WARN», nhưng ca này gọi thẳng `buocNguonKho` chứ không chạy `job()`, nên không ca nào kiểm dòng `JOB WARN [nguon-kho]` cho nhánh sổ rỗng. Vế «không ghi» hiện chỉ suy ra gián tiếp: `assert.rejects` xác nhận bước ném lỗi, còn việc không ghi phải dựa vào thứ tự gọi trong mã. Không có phép đo trực tiếp nào cho vế đó, mà đối chứng thì đặt sau rollback.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **NguonKhoSkeleton được export nhưng không chỗ nào dùng, vùng dữ liệu không có trạng thái đang tải**
  Người dùng thấy gì: Khi mở trang Thu thập, khối «Nguồn kho» không hiện khung chờ mà trang chờ đủ dữ liệu rồi mới hiện. Số liệu vẫn đúng, chỉ thiếu hiệu ứng chờ.
  Căn cứ: Chỉ là thiếu hiệu ứng chờ nhẹ, không mất hay sai dữ liệu, người dùng chỉ chờ thêm một chút; sửa sau rẻ.
  file: `app/src/components/ops/collections/nguon-kho.tsx`
  severity: low
  Đề xuất: known-limits

- **Dòng `kho-luot-thu` lọt vào bảng chung «Kiểm chất lượng» của /ops/quality: tên kiểm hiện «Kiểm khác (chưa diễn giải)» và detail hiện JSON thô**
  Người dùng thấy gì: Trang Kiểm chất lượng hiện thêm các dòng nguồn kho với tên chung chung và chữ thô khó đọc, một số nguồn hiện đỏ và làm tăng số kiểm ở đầu trang.
  Căn cứ: Không mất dữ liệu nhưng làm trang chất lượng rối và số đếm lệch, người vận hành dễ hiểu nhầm là có lỗi mới; sửa sau rẻ nhưng nên làm sớm.
  file: `app/src/lib/dq-checks.ts`
  severity: low
  Đề xuất: new-contract

- **Hình dạng 4 (assertion âm tính chỉ còn vế dương có sẵn): lời hứa «snapshot thiếu giờ có luc null» không được đo**
  Người dùng thấy gì: Trường hợp lần thu thiếu giờ ghi chưa được kiểm trên DB thật, chỉ kiểm bằng dữ liệu viết tay; thẻ có thể hiện giờ thu trống mà không ai phát hiện sớm.
  Căn cứ: Là ca hiếm, nếu sai thì chỉ hiện giờ thu trống, không mất dữ liệu; bổ sung phép kiểm sau rẻ.
  file: `pipeline/tests/nguon-kho.itest.mjs`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).

