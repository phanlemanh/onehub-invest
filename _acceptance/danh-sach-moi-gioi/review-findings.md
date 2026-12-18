## Trong hợp đồng

- **?contact= nhận khoá của Object.prototype (constructor, toString, __proto__…) nên giá trị lạ không bị bỏ lọc**
  AC: AC-2
  file: `app/src/lib/ops/people-loc-url.ts:66`
  severity: medium
  source: bugs
  detail: `parseLocMoiGioi` đọc lọc liên hệ bằng `(sp.contact && LIEN_HE[sp.contact]) || null`, trong đó `LIEN_HE` là object literal thường. Với `?contact=constructor`, `toString`, `valueOf`, `hasOwnProperty` thì phép tra trả về một hàm. Với `?contact=__proto__` thì trả về Object.prototype. Cả hai đều truthy (đã thử bằng node: constructor→function, __proto__→object). Như vậy luật của tệp («giá trị lạ bỏ lọc ấy, không lỗi, không danh sách rỗng») bị phá với vai Vận hành, vì `chuanHoaLoc` giữ nguyên `contact` khi `xem` = true. Hệ quả: (1) `dungCau` tra `MUC_LIEN_HE[loc.contact]` ra `undefined`. Tham số ấy vào SQL thành `s.contact_level = NULL`, nên danh sách rỗng lặng lẽ và hiện «Không có người khớp bộ lọc». Trong khi đó hàng số bỏ qua lọc liên hệ (`boLienHe`) nên vẫn ra số khác 0. (2) `locC` (có `contact` là hàm hay Object.prototype) được truyền thẳng làm prop `loc` cho client component `PeopleFilters`/`LocDuAn`. React Server Components không tuần tự hoá được hàm, nên lúc dựng sẽ ném lỗi và cả trang rơi vào RegionError. (3) `hrefLoc` ghi `String(fn)` lên URL. Test url chỉ thử `contact: "xyz"` nên không bắt được. Cách sửa: tra bằng `Object.hasOwn(LIEN_HE, sp.contact)`, hoặc so với một mảng hay Set các giá trị hợp lệ.
  rationale: AC-2 ghi rõ «tham số lạ bỏ lọc ấy»; giá trị như constructor hay __proto__ lọt qua làm danh sách rỗng hoặc trang lỗi, nên AC-2 thất bại.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Nhãn «Môi giới» / «Chỉ môi giới» thành hạng mục đếm nhưng CONTEXT.md vẫn chỉ ghi nhãn suy luận «Có thể là môi giới»**
  Người dùng thấy gì: Tài liệu từ vựng vẫn mô tả «môi giới» theo cách cũ, lệch với chữ và cách đếm mới trên màn. Người dùng không thấy lỗi gì, chỉ người đọc tài liệu có thể hiểu nhầm.
  Căn cứ: Hậu quả nhẹ, chỉ ở tài liệu, không mất dữ liệu và không ảnh hưởng người dùng; sửa sau rẻ, chỉ cần cập nhật một mục chữ.
  file: `CONTEXT.md`
  severity: low
  Đề xuất: known-limits

- **E10 đòi chụp trên đúng DB thử mà E9 đã đọc, nhưng E9 chạy qua `db-thu.sh --chay` nên DB ấy bị xoá ngay khi lệnh dừng**
  Người dùng thấy gì: Bước nghiệm thu ghi một cách chụp màn hình mà người chấm không làm đúng nguyên văn được, nên có thể ra kết quả đỏ giả hoặc người chấm tự chọn dữ liệu khác. Sản phẩm người dùng không bị ảnh hưởng.
  Căn cứ: Chỉ ảnh hưởng quy trình chấm, không chạm người dùng cuối; người chấm tự khắc phục được bằng cách dựng dữ liệu thử riêng và ghi rõ.
  file: `_acceptance/danh-sach-moi-gioi/evals.yaml`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 3: assert «chuỗi có mặt» trong khi lời hứa là quan hệ cột → giá trị (ô «chưa biết» của Khu chính và Dự án chính)**
  Người dùng thấy gì: Bài kiểm có thể vẫn báo xanh dù một trong hai cột Khu chính hoặc Dự án chính hiện sai giá trị thiếu. Nếu có lỗi hiển thị như vậy thì sẽ không bị phát hiện sớm.
  Căn cứ: Không có lỗi người dùng thấy hiện nay, chỉ là lưới an toàn yếu; nếu hiện sai chữ thì người dùng thấy ngay và báo lại, sửa bài kiểm sau rẻ.
  file: `app/tests/danh-sach-moi-gioi.test.tsx`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2: fixture viết tay đúng khuôn bên đọc, assert «thân sheet đúng người» không bao giờ đỏ được**
  Người dùng thấy gì: Một bài kiểm nhỏ về cửa sổ xem nhanh luôn báo xanh nên không bảo vệ gì thêm. Việc mở đúng người đã có bài kiểm khác theo dõi.
  Căn cứ: Không có hậu quả cho người dùng vì đã có bài kiểm khác đo thật; sửa tốn công mà lợi ích rất nhỏ.
  file: `app/tests/danh-sach-moi-gioi-sheet.test.tsx`
  severity: low
  Đề xuất: wont-fix

⚠ Cụm ngoài vùng phủ: 3/5 lỗi rơi vào file không bộ đo nào phủ (_acceptance/danh-sach-moi-gioi/evals.yaml, app/src/lib/ops/people-loc-url.ts, app/tests/danh-sach-moi-gioi-sheet.test.tsx) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
