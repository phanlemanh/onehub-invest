# NB6 danh tính riêng cho trợ lý gắn nhãn — thiết kế

Slug `danh-tinh-rieng-tro-ly-gan-nhan`, hạng T3, mốc MSD4. Căn cứ: ROADMAP §3 mục 61, `docs/research/nguoi-o-bien-khung-2111.md` §4.5, hàng NB6
trong `docs/plan/lo-trinh.json`. Nhánh đứng trên nhánh NB2 ghi ai lưu nhãn, model, nấc. Chưa viết mã trước khi NB2 áp xong trên máy thu.

## 1. Hiện trạng

- Lưu nhãn, chấp thuận, trả, rút lô đều đòi phiên đăng nhập của người (`label.write`, `app/src/lib/ops-access.ts`). Trợ lý muốn lưu thì phải mượn
  phiên Ops của Mạnh, và DB ghi «người».
- NB2 dựng lớp chờ và lệnh nộp lô `app/scripts/nop-lo-nhan.ts`. Lệnh ghi thẳng DB, không xưng danh: lô ghi model nào, không ghi ai nộp.
- Kho đã có token máy theo tên: bảng `machine_tokens` (chỉ giữ băm, có phạm vi, thu hồi được), hàm kiểm `app/src/lib/token-may.ts`, lệnh cấp
  `scripts/cap-token-may.mjs`. Hai phạm vi đang dùng là `ops:pull` và `ops:dead-man`.
- Danh sách ô đã ký nấc 2 (`app/src/lib/autonomy-levels.ts`) còn rỗng, nên hôm nay mọi lô đều bị từ chối, bất kể ai nộp.

## 2. Các lối đã cân

| Lối | Được | Mất | Chọn |
|---|---|---|---|
| A. Thêm một phạm vi `labels:submit` cho token máy, một cửa nộp lô | Dùng đúng cơ chế đang có; bảng quyền của người không đổi; không cần migration | Thêm một route | Chọn |
| B. Tạo người dùng Ops riêng cho trợ lý, thêm vai «trợ lý» | Trợ lý dùng được màn gắn nhãn | Vai mới chạm mọi route và trang; tài khoản có mật khẩu và phiên trình duyệt; lần lưu vẫn vào thẳng bảng nhãn | Không |
| C. Cho mật khẩu chung của máy (`OPS_API_TOKEN`) quyền ghi nhãn | Ít mã nhất | Mọi máy có mật khẩu chung đều ghi được nhãn; không thu hồi riêng được | Không |

## 3. Cách làm

### 3.1 Cửa nộp

`POST /api/v1/ops/labels/batches`, thân là một lô đúng khuôn `LoVao` của NB2.

1. `kiemTokenMay(req, "labels:submit")`. Chỉ đọc token, không đọc phiên người. Yêu cầu mang cả hai thì vẫn ghi là máy.
2. Trên cloud trả 503, như ba route nhãn đang có.
3. Thân không phải một lô thì trả 400.
4. Gọi `nopLo` với tên danh tính. Nhận lô thì 200 kèm số thẻ và trạng thái, từ chối thì 400 kèm danh sách lỗi.

`nopLo` nhận thêm tham số bắt buộc là tên danh tính. Khi thêm lô, nó ghi một dòng `ops_audit` trong cùng giao dịch: `actor` là `machine:<tên>`,
`action` là `label.batch_submit`, `detail` gồm mã lô, lát, model, số thẻ. Lô bị từ chối hay nộp lại y hệt thì không có dòng nào.

### 3.2 Lệnh nộp

`nop-lo-nhan.ts` đọc khoá từ tệp (`--khoa <tệp>`, mặc định `~/.oneinvest/tro-ly-gan-nhan.token`), dựng yêu cầu rồi gọi đúng hàm của cửa nộp ngay
trong tiến trình. Không cần app đang chạy, và chỉ có một chỗ kiểm quyền. Lối khác vẫn dùng được là lệnh tự kiểm khoá rồi gọi `nopLo`; không chọn vì
thành hai chỗ kiểm quyền cho một phạm vi. Thiếu tệp khoá thì thoát 2; bị từ chối thì thoát 1; không in khoá.

### 3.3 Cấp và thu hồi khoá

`cap-token-may.mjs` thêm phạm vi `labels:submit` với bốn luật riêng:

- phải đứng một mình, không cấp chung với phạm vi khác;
- chỉ cấp trên DB ở chính máy đang chạy (`localhost`, `127.0.0.1`, `::1`); `--qua-mgmt` và `--ghi-cloud-env` bị từ chối;
- khoá ghi vào `~/.oneinvest/<tên>.token`, quyền 0600, không in ra màn. Lệnh do trợ lý chạy, nên in ra là khoá vào nhật ký hội thoại;
- thu hồi bằng `--thu-hoi <tên>` như cũ. Cấp lại cùng tên thì khoá cũ vẫn chết.

### 3.4 Phiên của người

Máy chủ không phân biệt được trợ lý bấm Lưu trong trình duyệt của Mạnh với chính Mạnh. Có ba lối, Mạnh chọn ở Cổng Phạm vi (câu hỏi 1):

| Lối | Giữ được gì | Giá |
|---|---|---|
| a. Đặt luật (khuyên) | Trợ lý có luật để theo; nhãn ghi «người» là do người bấm | Mã không chặn được khi trợ lý làm trái |
| b. Không đặt luật | Giữ lối duyệt bảng lô trong chat rồi trợ lý bấm Lưu | Các nhãn ấy tiếp tục ghi «người» |
| c. Chặn bằng mã: màn đòi mật khẩu khi lưu | Trợ lý không tự lưu được trong phiên của Mạnh | Mạnh gõ mật khẩu trong lúc gắn nhãn; phải mở thêm một hàng có giao diện |

Chọn a thì luật 7 của `AGENTS.md` thêm đúng câu:

> Trợ lý không bấm Lưu, Chấp thuận, Trả hay Rút nhãn trong phiên Ops của người; nhãn do trợ lý lưu chỉ đi qua lớp chờ bằng danh tính riêng.

Hệ quả của lối a: ở ô chưa ký nấc 2, trợ lý điền nháp và người bấm Lưu từng thẻ. Lối «duyệt bảng lô trong chat rồi trợ lý bấm Lưu», đã dùng cho 564 thẻ hồi
tháng 11, dừng tới khi ký ô nấc 2 đầu tiên.

## 4. Bảng phủ ca

Đếm từ `app/src/lib/api-surface.ts` ngày 29/12: 29 route, 39 cặp route và phương thức, 17 cặp ghi. Hàng này thêm một cặp ghi.

| Ai gọi \ Cửa | Cửa nộp (1) | Cửa ghi nhãn và quyết lô (3) | Cửa ghi Ops khác (13) | Cửa đọc Ops (18) | Cửa công khai (5) | Ai đọc đầu ra này |
|---|---|---|---|---|---|---|
| Khoá trợ lý còn hiệu lực | nhận (AC-1) | từ chối (AC-2) | từ chối (AC-2) | từ chối (AC-2) | như khách, không ghi (AC-2) | người chấp thuận lô, NB7 bảng lô |
| Khoá trợ lý đã thu hồi | từ chối (AC-4) | từ chối: khoá lạ | từ chối: khoá lạ | từ chối: khoá lạ | như khách | sổ `ops_audit` |
| Khoá máy phạm vi khác | từ chối (AC-3) | như hôm nay | như hôm nay | như hôm nay | như khách | — |
| Mật khẩu chung của máy | từ chối (AC-3) | như hôm nay | như hôm nay | như hôm nay | như khách | — |
| Phiên người, mọi vai | từ chối (AC-3) | như hôm nay (AC-8) | như hôm nay | như hôm nay | như hôm nay | bộ chấm, đóng băng |
| Không xưng danh | từ chối (AC-3) | như hôm nay | như hôm nay | như hôm nay | như hôm nay | — |

Đường ghi ngoài sổ API:

| Đường | Số | Xử |
|---|---|---|
| Server action của app | 7 | chỉ đọc cookie phiên, không đọc token; ngoài phạm vi |
| API của bộ thu, data-api | 2 dịch vụ | khoá riêng, không đọc `machine_tokens`; ngoài phạm vi |
| Ghi thẳng DB từ dòng lệnh ở máy thu | — | ngoài phạm vi: ai chạy được lệnh ở máy thu thì vốn ghi được DB |

Trạng thái lô thật: 0 ô ký nấc 2, nên 0 lô thật nộp được. Phần «lưu được» đo trên DB dùng một lần với danh sách ô thử; trên máy thu chỉ đo được
«khoá được nhận, lô bị từ chối vì ô chưa ký» và «thu hồi thì bị từ chối ngay ở cửa».

## 5. Áp lên máy thu

Không có migration. Một lượt kiểm trên DB máy thu, dưới khoá máy: cấp khoá, nộp một lô của một thẻ thật, thấy lời từ chối «ô chưa được ký nấc 2»,
thu hồi, nộp lại, thấy 401, xoá tệp khoá. Sau lượt này còn một dòng token đã thu hồi, không thêm lô, không thêm nhãn. Khoá dùng thật cấp khi Mạnh ký
ô nấc 2 đầu tiên (câu hỏi 2). Lùi là hoàn lại PR; dòng token đã thu hồi không mở được cửa nào.

## 6. Giới hạn đã biết

- Model và phiên bản lời nhắc do trợ lý tự khai trong lô; khoá chỉ chứng ai nộp.
- Khoá không ngăn được người có quyền dòng lệnh ở máy thu ghi thẳng DB.
- Lỗi sai kiểu của NB2 (lát có khai ô nhận giá trị sai kiểu) vẫn còn. Điều kiện: sửa xong ở hàng riêng rồi mới ký ô nấc 2 đầu tiên.

## 7. Tệp chạm

`app/src/app/api/v1/ops/labels/batches/route.ts` (mới) · `app/src/lib/labels-batches.ts` · `app/src/lib/api-surface.ts` · `app/scripts/nop-lo-nhan.ts` ·
`scripts/cap-token-may.mjs` · `CONTEXT.md` (mục Token máy) · `AGENTS.md` (luật 7) · test mới `app/tests/danh-tinh-tro-ly.test.tsx` ·
`app/tests/xuat-xu-nhan.test.tsx` (năm lời gọi `nopLo` và ca chạy lệnh nộp thêm danh tính). `app/src/lib/ops-access.ts` không đổi.
