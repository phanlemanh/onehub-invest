# Review findings: bang-noi-ma-du-an (round 3)

## Trong hợp đồng

- **Assert "chuỗi có mặt"/đếm tổng trong khi lời hứa là QUAN HỆ: bí danh node:<id> ↔ dòng noi (E4)**
  AC: AC-4
  file: `pipeline/tests/noi-du-an-nguon.itest.mjs:87`
  severity: medium
  source: measurement
  detail: E4 hứa mỗi dòng noi có đúng một bí danh `node:<id>` ma_nguon, giá trị `du_an/<mã>`, nguồn S07, tức quan hệ theo từng dòng giữa `project_links.asset_node_id` hay `source_project_id` và `registry_aliases.object_key` hay `value`. Assert ở dòng 87 chỉ so TỔNG số bí danh S07 `value LIKE 'du\_an/%'` với tổng số dòng noi. Ba bản ghi sai vẫn qua: bí danh trỏ sai nút, bí danh mang mã của bản ghi khác, hoặc một dòng có hai bí danh trong khi dòng khác không có. Assert không join theo (mã, nút).

- **Assert so tóm tắt SỐ ĐẾM trong khi lời hứa là bằng nhau GIÁ TRỊ đầu ra bên đọc (E7 phần 2)**
  AC: AC-7
  file: `_acceptance/bang-noi-ma-du-an/probes/ben-doc.sh:30`
  severity: medium
  source: measurement
  detail: E7 hứa băm có sắp xếp của bản đồ bí danh toà, trục, căn mà s09-dung và danh-ba-vat-the đọc phải bằng nhau ở ba mốc. Phần 2 so dòng `TOM_TAT`, kết quả `dung()` (`pipeline/noi-du-an-nguon-that.mjs:156-159`), chỉ gồm số đếm theo khu (`danh-ba-vat-the.mjs:256-268`), không có ánh xạ khoá → nút. Nếu DA3 làm một bí danh trỏ sang nút khác mà số đếm giữ nguyên, phép so vẫn bằng. `dung()` chạy với `khuSlugs` mặc định (hai khu Ocean Park 1 và Grand Park) nên chỉ phủ hai khu. Chiều đỏ `--cay-do` cho nghỉ hẳn một bí danh nên đổi số đếm, không chứng được phép so phân biệt lỗi đổi đích.

- **Tuyên quét LỚP nhưng chỉ có điểm-case: E8 hứa S07, S16 × (chưa nối, đã nạp) mà S16 đã nạp không được đo**
  AC: AC-8
  file: `app/tests/registry-nguon-chua-noi.test.tsx:50`
  severity: low
  source: measurement
  detail: E8 hứa docDanhBa trả dòng S07 và S16 với chưa nối / đã nạp đúng, và dự án nối ở hai nơi chỉ đếm một lần. Ca ở dòng 50-56 đo `s07.daNap` và `s07.daNoi` bằng SQL độc lập, nhưng với S16 chỉ đo `s16.daNoi`: không assert cho `s16.daNap`, nên `s16.chuaNoi` cũng không được kiểm. Dòng 89 chỉ so `sau.chuaNoi` S07 với `dong(sau,'S07').chuaNoi`, cùng do docDanhBa sinh ra (tự đối chiếu với chính nó). Không ca nào cấy một dự án nối ở cả `project_links` lẫn `s10_project_links` để đo phần «đếm một lần».

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **docNoiSan bỏ qua bảng nối tay s10_project_links (DA29), nên apThe S10 ghi project_links chua_noi/khong-vi-tri trái với nối tay đã duyệt**
  Người dùng thấy gì: Một số dự án S10 đã được người nối tay vẫn có thể hiện là chưa nối ở bảng nối chung, nên hai nơi ghi trạng thái ngược nhau cho cùng một dự án. Màn hình hiện tại vẫn đọc đúng nhờ ưu tiên bảng nối tay, nhưng nơi nào chỉ đọc bảng chung sẽ thấy sai.
  Căn cứ: Hậu quả nhẹ vì màn Ops vẫn hiện đúng, không mất dữ liệu, và việc gộp hai bảng nối đã được hẹn ở một hàng riêng.
  file: `pipeline/lib/khop-du-an.mjs`
  severity: medium
  Đề xuất: known-limits

- **Khối JSDoc mồ côi trong doc.ts: chú thích của sqlMaDanhMuc bị một JSDoc khác chen vào trước BANG_DANH_MUC**
  Người dùng thấy gì: Một đoạn chú thích trong mã đứng sai chỗ nên trình soạn thảo không hiện đúng gợi ý. Người dùng cuối không thấy gì khác.
  Căn cứ: Không ảnh hưởng dữ liệu hay màn hình, chỉ là chuyện đọc mã, sửa sau không tốn gì nhưng cũng không đáng mở việc.
  file: `app/src/lib/ops/registry/doc.ts`
  severity: low
  Đề xuất: wont-fix

- **q.mjs nuốt lỗi SQL, thoát 0**
  Người dùng thấy gì: Công cụ đo phụ có thể báo xong như bình thường dù một câu truy vấn đã hỏng, nên người đo có thể bỏ sót số liệu thiếu.
  Căn cứ: Chỉ ảnh hưởng người chạy tay công cụ đo, không chạm dữ liệu hay người dùng, và người đọc kết quả thấy dòng lỗi in ra.
  file: `_acceptance/bang-noi-ma-du-an/probes/s1/q.mjs`
  severity: low
  Đề xuất: known-limits

- **dau-cuoi.sh chép kết quả của lượt ĐỎ đè lên evidence đã commit**
  Người dùng thấy gì: Chạy lại bộ đo khi kết quả đỏ có thể ghi đè bằng chứng đã ký bằng số của lượt hỏng. Dữ liệu sản phẩm không bị ảnh hưởng.
  Căn cứ: Không mất dữ liệu thật và git còn bản cũ để khôi phục, nhưng nên nhớ khi chạy lại sau khi ký.
  file: `_acceptance/bang-noi-ma-du-an/probes/dau-cuoi.sh`
  severity: low
  Đề xuất: known-limits

⚠ Cụm ngoài vùng phủ: 3/7 lỗi rơi vào file không bộ đo nào phủ (_acceptance/bang-noi-ma-du-an/probes/s1/q.mjs, _acceptance/bang-noi-ma-du-an/probes/dau-cuoi.sh, _acceptance/bang-noi-ma-du-an/probes/ben-doc.sh) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
