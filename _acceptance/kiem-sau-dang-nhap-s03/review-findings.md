# Review findings: kiem-sau-dang-nhap-s03 — round 2

## Trong hợp đồng

Không có finding nào.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **DELETE trả ok:true nhưng không huỷ gì khi lượt xin mã mới còn nằm trong hàng đợi; trang báo «Đã huỷ» trong khi lệnh đăng nhập vẫn chạy**
    Người dùng thấy gì: Nếu bấm huỷ, xin mã mới rồi huỷ tiếp thật nhanh, trang báo đã huỷ nhưng lượt đăng nhập mới vẫn chạy và vẫn hiện mã QR cho tới khi tự hết giờ.
    Căn cứ: Chỉ xảy ra khi bấm liên tiếp trong vài giây, trạng thái đang chờ vẫn hiện lại trên trang nên người dùng nhìn thấy và huỷ lại được, không mất hay lộ dữ liệu.
    file: `app/src/app/api/v1/ops/zalo/login/route.ts`
    severity: low
    Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình): ca 6j chỉ khẳng định thanhCong === null, không ghim lệnh cũ thật sự thoát 0 và không có chiều đỏ**
    Người dùng thấy gì: Người dùng hiện không gặp gì; rủi ro là sau này một thay đổi làm trang báo đăng nhập thành công nhầm mà bộ kiểm không phát hiện.
    Căn cứ: Chỉ là độ chặt của phép kiểm, hành vi hiện tại đúng, không ảnh hưởng dữ liệu và bổ sung sau rất rẻ.
    file: `app/tests/kiem-sau-dang-nhap.test.tsx`
    severity: medium
    Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét lớp, chỉ có điểm-case): E6 hứa ba kiểu hỏng đều ra «chưa có mã», chỉ một kiểu được đo ở trạng thái trả ra**
    Người dùng thấy gì: Người dùng hiện không gặp gì; nếu sau này hai kiểu lỗi hiếm khiến trang không báo «Chưa có mã QR» thì bộ kiểm sẽ không bắt được.
    Căn cứ: Hai trường hợp hiếm, chỉ thiếu phép kiểm chứ chưa thấy sai, người dùng vẫn bấm xin mã lại được và bổ sung sau rẻ.
    file: `app/tests/kiem-sau-dang-nhap.test.tsx`
    severity: low
    Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình): quét «Đã kết nối» không có đối chứng dương, không khẳng định đã quét đúng tệp**
    Người dùng thấy gì: Người dùng hiện không gặp gì; nếu chữ «Đã kết nối» sai được đưa lại ở một chỗ khác trên giao diện thì bộ kiểm có thể không báo.
    Căn cứ: Rủi ro chỉ xuất hiện khi có thay đổi về sau, không mất hay lộ dữ liệu, bổ sung phép kiểm rẻ.
    file: `app/tests/kiem-sau-dang-nhap.test.tsx`
    severity: low
    Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét lớp, thiếu ma trận toàn phần): thước khai là mọi khuôn log( của hook, ca 4c chỉ liệt kê tay bốn khuôn và không đếm tổng**
    Người dùng thấy gì: Người dùng hiện không gặp gì; nếu sau này bộ nhận tin ghi thêm một kiểu dòng mới cho bài tới máy, trang có thể báo chưa có bài mà bộ kiểm không cảnh báo.
    Căn cứ: Hàng này không sửa bộ nhận tin nên rủi ro chỉ đến khi nó đổi sau này, không mất dữ liệu và bổ sung phép kiểm khi đó là rẻ.
    file: `app/tests/kiem-sau-dang-nhap.test.tsx`
    severity: low
    Đề xuất: known-limits

## Chi tiết kỹ thuật (tham khảo)

### 1. DELETE khi lượt mới còn trong hàng đợi

- Vị trí: `app/src/app/api/v1/ops/zalo/login/route.ts:93`
- Nguồn: bugs (t1). Không AC nào quy định hành vi của nút huỷ; AC-6 và AC-8 không bị vi phạm bởi kịch bản này.
- Chi tiết: route DELETE thoát sớm bằng `if (!coTienTrinhDangNhap(accountId)) return { ok: true }`, mà hàm ấy chỉ nhìn map `logins`. `cancelZaloLogin` gọi `logins.delete(accountId)` trước khi `await dungLuot(h)` (chờ tới 5 giây, thêm 5 giây sau SIGKILL), còn `startZaloLogin` xếp sau trong `trongHang` và chỉ `logins.set` khi đã spawn. DELETE thứ hai rơi vào khoảng đó nên trả 200 mà không huỷ, không ghi audit; lượt đang chờ sau đó spawn `channels login`.
- Đã dựng lại bằng `zalo-admin.ts` với HOME giả và openclaw giả mất 1,5 giây để thoát sau SIGTERM: sau lần huỷ thứ hai, `processAlive` = true, có ảnh QR, nhật ký lệnh giả có hai dòng `channels login`.
- Giới hạn: cửa sổ lỗi dài bằng thời gian lệnh cũ cần để thoát; chưa đo openclaw thật.
- Hướng sửa: cho `coTienTrinhDangNhap` tính cả lượt đang chờ trong hàng đợi, hoặc để DELETE luôn đi qua `cancelZaloLogin` khi hàng đợi của tài khoản chưa rỗng.

### 2. Ca 6j không có chiều đỏ

- Vị trí: `app/tests/kiem-sau-dang-nhap.test.tsx:607`
- Nguồn: measurement (t2).
- Chi tiết: hai khẳng định chính đều là `thanhCong === null` (dòng 618), vẫn đúng khi openclaw giả chết vì tín hiệu, tức là nhánh `ma === 0 && moi.biDung ? null : ma` không chạy. Ca không đọc mã thoát thật của tiến trình cũ và không có bản sao bỏ `biDung`, trong khi 6a, 6c, 6d có. Đã chạy thử riêng khuôn shell: hôm nay nó thoát 0 nên ca chưa rỗng.

### 3. E6: hai trong ba kiểu hỏng không đo mã trạng thái

- Vị trí: `app/tests/kiem-sau-dang-nhap.test.tsx:622`
- Nguồn: measurement (t3).
- Chi tiết: chỉ ca 6i (t25, thoát 1) khẳng định `chua-co-ma` qua route. Ca 6e (t9 bị SIGKILL, t10 thiếu tệp) chỉ kiểm `ketThuc.ma === null`, `processAlive === false`, `qrBase64 === null` ở tầng thư viện.

### 4. Quét «Đã kết nối» không có đối chứng dương

- Vị trí: `app/tests/kiem-sau-dang-nhap.test.tsx:1052`
- Nguồn: measurement (t4).
- Chi tiết: vòng `readdirSync(NGUON_UI)` chỉ khẳng định `!includes("Đã kết nối")`, không cấy lại chữ cũ để thấy đỏ, không khẳng định danh sách có `zalo-accounts.tsx` và `zalo-qr-dialog.tsx`. Không ca nào đo thông báo nổi ở đầu ra. Vế runbook có đối chứng.

### 5. Ca 4c liệt kê tay bốn khuôn log

- Vị trí: `app/tests/kiem-sau-dang-nhap.test.tsx:251`
- Nguồn: measurement (t5).
- Chi tiết: hook có 10 lời gọi `log(` dạng khuôn, `KHUON_HOOK` chỉ có bốn. Ca 4c chỉ khẳng định `khuon.length === 1` cho mỗi khuôn đã nêu, không đếm tổng. `media-only captured`, `spool-held`, `spool-rejected`, `dbg-*` không có ca; `skip (rỗng)` chỉ có dòng viết tay trong DONG_BAI.

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
