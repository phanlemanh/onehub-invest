---
schema_version: 1
feature: Người vận hành quét QR đăng nhập lại S03 ở trang Nguồn và thấy bài mới đầu tiên lúc mấy giờ, hoặc lời nhắc cần kiểm gì khi không có bài
slug: kiem-sau-dang-nhap-s03
owner: phanlemanh@gmail.com
risk_tier: T3      # chạm app/src/app/api/v1/ops/** (t3_paths)
surfaces: [ui, api]
status: signed-off
approved_by: Mạnh
approved_at: 2027-01-02
design_doc: docs/superpowers/specs/2026-12-30-kiem-sau-dang-nhap-s03-design.md
lo_trinh_ma: VH6
---

# Acceptance Contract: kiem-sau-dang-nhap-s03

## Context

Hàng VH6, mốc MSD5. Sau khi quét QR, trang `/ops/sources` ở máy thu chỉ nói «Đã kết nối». Người vận hành phải tự sang trang Thu thập xem đã có bài chưa.
Chữ ấy còn sai: nó hiện cả khi kênh báo `disconnected`, và hiện trước khi quét xong. Số đo và cách làm ở tài liệu thiết kế.

An toàn: mọi phép đo dùng openclaw giả, HOME giả và nhật ký giả. Không quét QR, không gọi gateway, không chạm `~/.openclaw` thật.

Source input: `docs/plan/lo-trinh.json` hàng VH6; `docs/ops/de-xuat-van-hanh-on-dinh-1411.md` §5 dòng R1; phán của giám sát 30/12.

## Criteria

Khi hai trạng thái cùng đúng, trang ghi đúng một, theo thứ tự: có bài · không đọc được nhật ký · bài chưa vào kho · mất kết nối · quá hạn · chờ bài.

- **AC-1** (mốc là lúc đăng nhập xong) Given bấm «Đăng nhập QR» khi kênh còn báo nối, When lệnh đăng nhập chưa kết thúc, Then trang ghi «Đang chờ quét», không ghi đã nối.
  Given lệnh kết thúc với mã 0, Then trang ghi giờ đăng nhập và «Chờ bài đầu tiên».
- **AC-2** (bài đầu tiên) Given đã đăng nhập, When nhật ký có dòng kho nhận ít nhất một bài mới của đúng tài khoản ấy, từ 30 giây trước mốc trở đi, Then trang ghi «Bài mới đầu
  tiên lúc <giờ VN>» theo dòng sớm nhất. Không tính: dòng kho báo toàn bài trùng, dòng cũ hơn, dòng của tài khoản khác, dòng có tên nhóm hay tên người đăng giả chữ tài khoản,
  dòng hỏng. Phát lại đoạn nhật ký thật ngày 28/12 đã bỏ tên ra 19:39.
- **AC-3** (lời nhắc) Given đã đăng nhập mà chưa có bài, When quá 10 phút nếu đăng nhập trong 07:00–21:59, hoặc quá 30 phút nếu đăng nhập trong 22:00–06:59 (giờ VN), Then trang
  ghi «Chưa có bài sau <10 hay 30> phút» kèm ba việc: xem nhóm còn bật, xem kênh ở trang Thu thập, quá 15 phút vẫn không có thì mở runbook làm đủ bước 5. When bài tới sau đó,
  Then lời nhắc đổi thành giờ bài.
- **AC-4** (bài tới mà không vào kho) Given sau mốc nhật ký chỉ có dòng giữ tạm hay dòng ghi hỏng của tài khoản ấy, Then trang ghi «Bài tới máy, chưa vào kho», không ghi «Chưa
  có bài».
- **AC-5** (nối là nối thật) Then chữ «Đã kết nối» không còn ở hộp, ở thông báo nổi hay trong runbook §6. Given sau đăng nhập quá 60 giây, chưa có bài, và dòng trạng thái của
  đúng tài khoản không có chữ `connected` đứng riêng, Then ghi «Mất kết nối» và chỉ sang trang Thu thập, không mời quét lại. Given gateway không trả lời, Then coi là không biết,
  không ghi «Mất kết nối».
- **AC-6** (mã QR còn sống) Then trang chỉ hiện mã của đúng lượt đăng nhập đang chạy, và ẩn mã sau 100 giây với chữ «Mã đã hết hạn». «Mã QR mới» dừng lượt cũ rồi mới xin mã khác.
  Lệnh dừng không thành công khi chưa có mã thì ghi «Chưa có mã QR»; sau khi có mã thì ghi «Chưa đăng nhập được». Lượt mới không ra mã thì giữ giờ đăng nhập của lượt thành công
  trước đó.
- **AC-7** (còn đó sau khi đóng hộp) Given đã đăng nhập, When đóng hộp hay tải lại trang trong 60 phút, Then hàng của tài khoản ấy, kể cả khi đang chọn tài khoản khác, vẫn hiện
  cùng trạng thái và tự đổi khi có bài.
- **AC-8** (an toàn) Then mỗi lần xin mã gọi openclaw đúng một lệnh đăng nhập, ngoài ra chỉ có lệnh xem trạng thái; nhật ký và cấu hình không đổi một byte. Phản hồi route không có
  tên nhóm, tên người đăng, tên hay hồ sơ tài khoản. Trang trên máy chủ và quyền vào route không đổi; các bộ kiểm đã ký của route đăng nhập và quản trị tài khoản vẫn đạt.
- **AC-9** (đọc nhẹ, không sót) Given nhật ký 100 MB, Then mỗi lần hỏi đọc nhiều nhất 1 MB và chỉ phần ghi sau lúc bấm; dòng nằm vắt qua ranh giới, hay ghi trong lúc còn chờ quét,
  không bị bỏ sót. Nhật ký bị cắt ngắn hay thay tệp mới thì đọc tiếp từ đầu tệp mới. Không đọc được thì ghi «Không đọc được nhật ký».

## Coverage

- Trục trạng thái sau khi bấm: chờ quét · mã hết hạn · chưa có mã · chưa đăng nhập được · chờ bài · có bài · quá hạn · bài không vào kho · mất kết nối · không đọc được nhật ký
  [thước CE: bảng trạng thái của thiết kế, mỗi trạng thái một ca] — AC-1 tới AC-6, AC-9.
- Trục dòng nhật ký: ghi kho có bài mới · ghi kho toàn bài trùng · giữ tạm · ghi hỏng · nhịp tim · bỏ qua · hỏng [thước CE: các khuôn `log(` của `collector/openclaw/handler.js`] — AC-2, AC-4.
- Trục giờ đăng nhập: 06:59 · 07:00 · 21:59 · 22:00 — AC-3.
- Trục dòng trạng thái kênh: `connected` · `disconnected` · chỉ `linked` · `stopped` · tài khoản có tên · gateway không trả lời [thước CE: bốn mẫu của `scripts/l6d-down-keo-dai-ly-do`] — AC-5.

## Out of scope

- Lệnh đăng nhập của openclaw, gateway, hook, nhịp tim, watchdog: không sửa. Trang chỉ đổi cách dừng lượt cũ khi xin mã mới.
- Ca tài khoản còn phiên mà kênh rơi (29/12): quét QR không giúp, vì lệnh đăng nhập dừng trước khi có mã. AC-6 chỉ nói ra điều đó.
- Cảnh báo đẩy, biểu đồ, lịch sử các lần quét.
- Giữ trạng thái chờ khi app khởi động lại giữa chừng.

## Notes

- Hai điều chỉ thấy được khi Mạnh quét QR thật: lệnh đăng nhập thật kết thúc mã 0 sau khi quét; kênh tự chạy lại rồi giờ bài thật hiện trên trang. Không hẹn được ngày, vì tài
  khoản còn phiên thì lệnh không sinh mã. Hai điều này ghi vào Known limits lúc ký; lần quét kế tiếp kiểm bù bằng cách so giờ trên trang với dòng bài đầu trong nhật ký.
- Ca nhiều tài khoản chỉ thử bằng dữ liệu giả: 21 ngày nhật ký thật chỉ có một tài khoản.
- Giới hạn đã biết: gỡ một tài khoản trong lúc lệnh đăng nhập của nó còn chạy thì trang không dừng lệnh ấy (như trước hàng này). Lệnh chờ quét thêm tối đa 180 giây rồi tự thoát.
  Nếu đúng lúc đó có người quét mã, openclaw lưu một phiên cho hồ sơ vừa gỡ ở máy thu, sau khi bước đăng xuất đã chạy; cấu hình không còn tài khoản nên không kênh nào dùng phiên ấy, nhưng nó nằm
  lại tới lần đăng xuất kế. Đọc từ mã openclaw 2026.10.5, chưa thử với tài khoản thật. Trang không dựng lại mốc cho tài khoản đã gỡ (ca VH6-AC-7f).
- Chữ «runbook» ở AC-3 hiện trên trang là «sổ tay»: cổng Ops chỉ dùng chữ tiếng Việt.
- Known limits — chọn ở Cổng Bằng chứng 2027-01-02:
  - Ngoài-1: bấm huỷ, xin mã mới rồi huỷ tiếp trong vài giây thì trang báo đã huỷ nhưng mã QR mới vẫn sống tới khi hết giờ.
  - Ngoài-2: bộ kiểm chưa đủ chặt ở ca lệnh cũ bị dừng; hôm nay trang đúng, nhưng một thay đổi sau này làm trang báo đăng nhập thành công nhầm có thể lọt.
  - Ngoài-3: hai trong ba kiểu hỏng hiếm khi xin mã chưa được kiểm tới chữ «Chưa có mã QR» trên trang.
  - Ngoài-4: nếu chữ «Đã kết nối» được đưa lại ở chỗ khác trên giao diện thì bộ kiểm có thể không báo.
  - Ngoài-5: nếu bộ nhận tin ghi thêm một kiểu dòng mới cho bài tới máy thì trang có thể báo chưa có bài mà bộ kiểm không cảnh báo.
  - Lần quét thật, lệnh đăng nhập: chưa thử lệnh thật có kết thúc mã 0 sau khi quét hay không; kiểm bù ở lần quét kế tiếp.
  - Lần quét thật, giờ bài: chưa thử kênh tự chạy lại rồi giờ bài thật hiện trên trang; kiểm bù ở lần quét kế tiếp.
