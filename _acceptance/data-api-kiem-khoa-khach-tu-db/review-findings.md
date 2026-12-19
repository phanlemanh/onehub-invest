# Review findings: data-api-kiem-khoa-khach-tu-db (round 1)

Soát mã ngữ cảnh mới trên 9c69dcde2 (tác tử riêng, chỉ đọc hợp đồng, evals và diff ef56eeddf..9c69dcde2 của `data-api/`). Không có
mục mức high. Đã soát và thấy ổn: băm sha256 tra theo chỉ mục duy nhất; đệm 30 s không gia hạn nên thu hồi ≤ 60 s; lỗi tra khoá trả
503 với thông điệp chung; `layerGrant` đứng sau `routeLayer`, trước route; `authMode` đọc biến môi trường mỗi lời gọi; logger chỉ ghi
đường dẫn; 11 ô phá của `probes/pha.mjs` khớp đúng chỗ mã và thông điệp ghim.

## Trong hợp đồng

Hai mục dưới thuộc AC đã duyệt, mức low: phép đo hẹp hơn câu tiêu chí nhưng hành vi hiện tại đúng, nên không làm vòng này REJECT.

- **Đối chứng dương AC-2 không đòi mọi ô được trao lớp có bộ đếm truy vấn > 0** — `khoa-khach.test.ts:184` chỉ đòi `some(duLieu > 0)`,
  `:208` so với số ở chế độ mở mà không đòi > 0. Một đường trả sớm không truy vấn thì phép đo «handler chạy khi 403» (`:213`) mất tác
  dụng cho đường đó mà vẫn xanh. Hiện mọi handler đều truy vấn.
  file: `data-api/test/khoa-khach.test.ts` · severity: low
- **AC-7 chưa soát stdout/stderr của `src/index.ts` với khoá thật đã băm trong DB** — `auth-dong.test.ts:242-332` chỉ gọi `/health`
  (`:278`), chuỗi canh ở `:53`, `:104` là `DATA_API_KEYS`; ca PB14-AC-7 (`khoa-khach.test.ts:368-392`) chỉ soát tiến trình test.
  file: `data-api/test/auth-dong.test.ts` · severity: low

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Lời gọi chưa xác thực vẫn tra DB và đẩy khoá của khách thật ra khỏi bộ đệm**
  Người dùng thấy gì: Ai gửi dồn dập chuỗi khoá rác (không cần khoá thật) cũng làm mỗi lời gọi tốn một truy vấn DB trên pool 5 kết nối, và đẩy khoá của khách thật ra khỏi bộ đệm 1.000 mục, nên khách thật chậm hoặc nhận 503 khi pool cạn.
  Căn cứ: `auth.ts:156-170` băm và tra DB với mọi chuỗi, không lọc theo khuôn `KHUON_KHOA` (khuôn chỉ dùng ở `lib/khoa-khach.ts:13`); `auth.ts:117-123` đệm cả kết quả null theo FIFO 1.000; `db/client.ts:14-18` pool tối đa 5. Sửa rẻ (lọc khuôn trước khi tra, không đệm null vào chung hàng), nhưng là hành vi chống lạm dụng chưa có tiêu chí nên cần việc riêng.
  file: `data-api/src/middleware/auth.ts`
  severity: medium
  Đề xuất: new-contract

- **DB treo thì lời gọi treo theo, không trả 503 AUTH_UNAVAILABLE**
  Người dùng thấy gì: Khi DB không từ chối mà treo (mạng chập chờn, khoá bảng), lời gọi API chờ tới khi máy khách tự ngắt thay vì nhận 503 ngay. Không mở cửa cho khoá sai.
  Căn cứ: `db/client.ts:14-18` không đặt `connectionTimeoutMillis` hay `statement_timeout`; `auth.ts:162-168` chờ `traKhoa` không hạn; AC-5(b) chỉ đo ca cổng từ chối ngay (`khoa-khach.test.ts:335`).
  file: `data-api/src/db/client.ts`
  severity: low
  Đề xuất: known-limits

- **Ca PB12 «khoá sai → 401 trước khi tra bảng lớp» thành ca «không khoá»**
  Người dùng thấy gì: Không đổi gì với người gọi API; chỉ là test cũ của PB12 nay đo ca không gửi khoá thay vì ca gửi khoá sai, nên ca «khoá sai» của PB12 chỉ còn được đo ở test PB14.
  Căn cứ: `bang-duong-lop.test.ts` khoảng dòng 139-150 bỏ header `x-api-key`; thiết kế (`2026-12-02-…-design.md:93-94`) ghi «khoá env → dùng khoá DB». AC-3 của PB14 đo ô «lạ» nên hành vi vẫn có phép đo.
  file: `data-api/test/bang-duong-lop.test.ts`
  severity: low
  Đề xuất: known-limits
