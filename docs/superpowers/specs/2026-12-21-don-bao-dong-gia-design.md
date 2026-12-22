# VH5 job hỏng thì báo — thiết kế

Hồ sơ: `_acceptance/don-bao-dong-gia/`. Số đo: `docs/research/job-hong-thi-bao-2112.md`. Nền: VH1 (`canh-bao-day-toi-nguoi`), HT27
(`cloud-sync-hong-phai-bao`). Phạm vi do giám sát đợt đổi ngày 21/12 theo số đo; slug giữ nguyên.

## 1. Vì sao không chỉ điền danh sách `JOB_BAT`

Khối job-fail cũ đọc dòng `JOB FAIL` mới trong nhật ký. Nó đóng issue sau 10 phút dù job chưa chạy lại, coi một bước xanh khác là
đã hồi, và không thấy các job không in khuôn ấy. Ca S09 16/12 rơi vào nhóm cuối.

## 2. Nguồn sự thật: kết cục lượt do launchd giữ

Mỗi lượt 5 phút bộ đẩy đọc `launchctl print gui/<uid>/com.oneinvest.<job>` và lấy đúng bốn dòng: `state`, `runs`,
`last exit code`, `last terminating signal`. Không lưu, không in phần còn lại của đầu ra (có biến môi trường).

- Số lượt đã xong = `runs`, trừ 1 khi `state = running`. launchd tăng `runs` lúc lượt bắt đầu, còn mã là của lượt đã xong.
- Số lượt đã xong tăng so với lần đọc trước → một kết cục mới: xanh (mã 0), không tính (mã trong danh sách bỏ qua của job), đỏ (mã
  khác, hoặc bị tín hiệu dừng). Mã không tính ghi một dòng «trạng thái đã biết» trong nhật ký tại máy. Tăng hơn 1 vẫn chỉ tính một kết cục, là kết cục cuối.
- Số lượt giảm (khởi động lại máy, nạp lại job): đặt lại mốc đếm. Số lượt đã xong là 0 thì giữ nguyên chuỗi đỏ, `(never exited)` không
  phải là hồi; lớn hơn 0 thì có lượt xong sau lần đặt lại, tính là một kết cục mới.
- Không thấy nhãn, `launchctl` lỗi hay đầu ra lạ khuôn: «không đo được», in WARN, không mở và không đóng.
- Lần đọc đầu tiên mà mã khác 0: tính một lượt đỏ.

Lượt gõ tay không do launchd khởi nên không đổi số nào: lịch hỏng thì issue còn mở tới khi một lượt do launchd khởi chạy xanh
(lịch kế tiếp, hoặc `launchctl kickstart`).

Trạng thái mỗi job (số lượt đã xong, chuỗi đỏ, giờ đỏ đầu, vạch nhật ký) nằm thêm trong `state/canh-bao-day.json`. Tệp cũ thiếu khoá
này đọc như trống. Khối job-fail cũ và `JOB_BAT` rỗng giữ nguyên để hồ sơ đã ký của VH1 không đổi nghĩa; job mới đi đường riêng.

## 3. Danh sách job

| Nhãn launchd | Tên trong issue | Ngưỡng | Không tính |
|---|---|---|---|
| cloud-sync | cloud-sync | 2 lượt liền | |
| s03-nap-15phut | s03-nap-15phut | 2 lượt liền | |
| thu-duoi-s06 | thu-duoi-s06 | 6 lượt liền | |
| ops-apply | ops-apply | 6 lần đọc liền | |
| zalo-import | s03-nap-dem | 1 | |
| (nhãn job ngày của S06) | s06-ngay | 1 | |
| (nhãn job ngày của S02) | s02-ngay | 1 | |
| smoke | smoke | 1 | |
| collector | collector | 1 | |
| s08-danh-muc | s08-danh-muc | 1 | |
| s09-danh-ba | s09-danh-ba | 1 | |
| s10-bang-hang | s10-bang-hang | 1 | |
| s16-thuoc-tinh | s16-thuoc-tinh | 1 | mã 40: mất phiên, đã có cảnh báo đăng nhập |
| thu-so-s06 | thu-so-s06 | 1 | mã 2: dừng theo luật (gặp captcha, bị chặn) |
| do-chi-tieu-thu | do-chi-tieu-thu | 1 | |
| sao-luu-ssd | sao-luu-ssd | 1 | |
| sao-luu-ssd-kiem | sao-luu-ssd-kiem | 1 | |
| sao-luu-ssd-kiem-db | sao-luu-ssd-kiem-db | 1 | |

Chưa bật, có lý do trong mã:

| Nhãn | Lý do |
|---|---|
| job nạp S05 | báo động giả: 33 trên 52 lượt đỏ vì chờ khoá nạp chung; bật sau khi làn thu sửa |
| zalo-heartbeat, zalo-watchdog | kênh S03 đứt đã có điều kiện riêng |
| collector-api | tiến trình thường trực, không có lượt |
| canh-bao-day | chính bộ đẩy; đã có điều kiện khoá lượt và chốt ngoài máy |

Nguyên tắc ngưỡng: job chạy dày thì báo khi đỏ liền khoảng 30 phút, job chạy thưa thì báo ngay lượt đầu. Nhãn `com.oneinvest.*`
trên máy mà không nằm ở bảng nào → một dòng WARN mỗi lượt, để job mới không rơi vào chỗ im.

Ba nhãn mang tên nguồn thật (job của S03, S06, S02) dùng tên có mã nguồn trong khoá và chữ issue. Bộ soát tầng A
hiện có đã chặn ba nhãn gốc (thử 21/12).

## 4. Deadlock

Lượt đỏ mà phần nhật ký của nó có `deadlock detected` → mở ngay, không chờ ngưỡng, tín hiệu ghi `DEADLOCK`. Đây là điều kiện mở lại
hàng VH7. Lượt xanh có deadlock rồi tự thử lại thành công thì không báo.

## 5. Bước đọc model

Chọn nhận ra ở bộ đẩy, không sửa `cloud-sync.sh` hay `zalo-import-daily.sh`: 33 hồ sơ đã ký trỏ vào hai tệp ấy và phải ghim lại,
trong khi 24 ngày qua không có lượt nào hỏng chỉ vì model. Mã thoát của job giữ nguyên, chỉ cách báo người đổi.

Lượt đỏ được coi là «chỉ lỗi model» khi đủ ba vế, đọc trong phần nhật ký của đúng lượt đó: mọi bước hỏng thuộc
{`doc-gop-hang-ngay`, `mau-soat-cuon-chieu`, `enrich-run`}; mỗi bước có dấu lỗi model của nó (`moi loi goi hong (`,
`doc-gop-s03 chay lỗi (mã`, mã 3); không có dấu DB (deadlock, từ chối kết nối, recovery mode, kết nối bị ngắt). Thiếu một vế, kể cả
không đọc được nhật ký, là lỗi thật. Hết tiền (mã 4) và thiếu khoá (mã 5) vẫn là lỗi thật vì cần người.
Hai thứ ấy cùng khoá bị từ chối cũng nhận qua chữ của nhật ký, vì `enrich-run` và mẫu soát gói chúng trong mã 3 và mã 1: dòng lùi đường
`chuyen-duong … (het-tien|khoa|thieu-khoa`, dòng `JOB FAIL [doc-gop-s03] het-tien|khoa`, dòng `✗ LLM:` mang 401, 402, 403 hay chữ hết credit.
Ngày đọc gộp thoát 75 (hết giờ, dừng sạch) không tính là hỏng.

Lượt chỉ lỗi model: in `WARN canh-bao: bước model «<bước>» hỏng lần liền <k> từ <giờ>`, và lượt ấy tính như
lượt xanh đối với job: cắt chuỗi đỏ, đóng issue đang mở, vì mọi bước ngoài model đã chạy được. Bước ấy hỏng
liền, từ lần hỏng đầu tới lần hỏng gần nhất cách nhau từ 20 giờ (tức ít nhất hai lần hỏng, không so với giờ hiện tại) → mở issue
`job-fail:<bước>`; đóng, và đếm về 0, khi bước có dòng mã 0 — kể cả trong lượt đỏ vì bước khác. 20 giờ để hai đêm đọc gộp liền nhau chạm ngưỡng còn một đêm lẻ thì không. Hỏng hàng loạt trong một giờ vẫn do điều kiện `model-hong` của VH1 báo.

## 6. Thước «Đồng bộ cloud» của HT27 (gồm VH18)

Mỗi lượt chạy `node scripts/check-freshness.mjs --chi-cloud-sync` với `WEBHOOK_URL` rỗng (lệnh ấy tự gửi webhook khi đỏ, gọi mỗi 5 phút
sẽ gửi lặp), trần 20 giây. Đỏ khi thoát 1 VÀ có dòng mở đầu `⚠️ Đồng bộ cloud: hỏng`. Thước đỏ và chuỗi lượt launchd đỏ cùng nuôi
một khoá `job-fail:cloud-sync`: một issue, tín hiệu ghi cả hai. Kết cục khác hai dạng đã biết → WARN, không đóng issue đang mở.
Thước chỉ đếm bước `sync-cloud`, nên lượt chỉ hỏng bước model không làm nó đỏ; và mọi chuỗi thước thấy đều nằm trong một chuỗi launchd
thấy, nên thêm thước không đổi số 8 của cloud-sync khi phát lại.

## 7. Nội dung issue

Thêm vào khuôn đóng: tiêu đề `[canh-bao] Job nền thất bại — <tên job>`; dòng `Mã thoát: <số>`, `Lượt đỏ liền: <số>`, `Đỏ từ: <giờ VN> (<ISO>)`.
Tín hiệu mới: `LAUNCHD`, `DEADLOCK`, `DONG-BO-CLOUD`, `BUOC-MODEL`. Tên job chỉ lấy từ bảng ở mục 3 và ba bước ở mục 5. Khoá giữ dạng
`job-fail:[a-z0-9-]+` nên workflow ở kho cảnh báo không phải cài lại. `docs/ops/canh-bao-day.md` thêm bảng tên job → nhãn → việc cần làm.

## 8. Lối đã bỏ

- Sửa khối `JOB FAIL` rồi bật danh sách: không thấy S08, S09, S10, S16, thu đuôi S06.
- Đọc nhật ký hệ thống «exited due to»: launchd giữ khoảng 16 giờ, lệnh đọc 14 ngày mất hơn một phút.
- Cho mỗi job tự ghi sổ kết cục: phải sửa plist và script làn thu.
- Ngưỡng 3 cho cloud-sync: còn 3 issue thay vì 8, nhưng báo muộn hơn 15–20 phút và lệch ngưỡng 2 của thước HT27.

## 9. Giới hạn biết trước

- Job chạy mỗi phút (`ops-apply`) được lấy mẫu mỗi 5 phút.
- Máy khởi động lại rồi job chạy xong ngay trong cùng quãng 5 phút giữa hai lần đọc, và số lượt đúng bằng số cũ: sót một kết cục.
- `launchctl print` không phải giao diện Apple cam kết; đổi khuôn thì thành «không đo được» và in WARN.
- Deadlock mà bước chỉ in mã `40P01`, không in `deadlock detected` (`enrich-run` làm vậy), vẫn mở issue theo ngưỡng của job nhưng không mang
  tín hiệu `DEADLOCK`.
- Job treo mãi không thoát, và «chạy xong mà 0 dòng» (BT6), không thuộc hàng này.

## 10. Bật và lùi

Bộ đẩy chạy từ checkout chính, nên bật ngay ở lượt 5 phút đầu sau khi `main` được kéo về. Không migration, không plist, không khởi
động lại dịch vụ. Trước khi gộp: chạy khô `--thu` trên máy thu và ghi số khoá đỏ. Lùi: gộp PR đảo; trạng thái thêm bị bản cũ bỏ qua.
