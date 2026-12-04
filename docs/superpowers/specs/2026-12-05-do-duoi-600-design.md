# do-duoi-600 — đo đuôi dài của bước 600 trên máy thu

Hàng A rút từ `docs/research/dieu-tra-duoi-dai-600-0512.md` (PR #682). Giám sát cắt ngày 05/12: T2 nền, chỉ đo.

## Vấn đề

Bước `refresh-data-flow` của `scripts/cloud-sync.sh` có trung vị 32 s nhưng 9/676 lượt chạy 326–699 s. Con số duy nhất được
ghi là tổng thời gian của cả `refresh-data-flow.mjs`, nên không biết đuôi nằm ở:

- `napNhanhBai`, phần Node đọc mọi bài S03 rồi xếp nhánh;
- thân `600_data_flow.sql`, có chờ khoá advisory `s03-moc-ngay` ở câu đầu;
- phần còn lại (kết nối, ba lần dò view của `than-600.mjs`).

Cũng không biết lúc chậm thì DB đang có ai chạy gì. Hàng TT3 (mốc 07/12) cần biết đuôi này có nằm trên đường transform lô nhỏ không.

## Cách làm (chọn)

Mọi thay đổi chỉ ở **`main()` của `pipeline/refresh-data-flow.mjs`** và một bộ đếm giờ trong `napNhanhBai`. Thân `chayLamTuoi`
không đổi một dòng: PR #661 (CG11) đang sửa đúng dòng đó, và luật của hàng là không đổi kết quả hay thứ tự bước.

1. **Bộ bọc `query`.** `main()` bọc `client.query` của chính client nó tạo. Bộ bọc chuyển nguyên lời gọi và kết quả, chỉ ghi
   giờ bắt đầu và kết thúc của từng lời gọi. «Thân SQL» là lời gọi có văn bản dài nhất. Đó chính là lời gọi `c.query(<600 đã
   biến đổi>)` của `chayLamTuoi`, dài hàng chục nghìn ký tự, trong khi mọi lời gọi khác dưới 2.000.
2. **Giờ của `napNhanhBai`.** `pipeline/lib/nhanh-bai-s03.mjs` ghi số giây của lần nạp gần nhất vào một biến cấp mô-đun, đọc
   bằng `giayNapCuoi()`. Logic nạp không đổi. Biến thử `DO_600_TRE_NAP_MS` (chỉ test đặt) cấy một khoảng chờ bên trong vùng
   đếm giờ, để chứng giờ của phần Node rơi đúng cột `nhanh_bai`.
3. **Kết nối phụ lấy mẫu.** Ngay khi client chính nối, `main()` mở một kết nối thứ hai và cứ 5 s đọc
   `pg_stat_activity` của pid chính (`state`, `wait_event_type`, `wait_event`). Nó đếm số mẫu theo loại chờ; số mẫu
   `Lock/advisory` × 5 s là giây chờ khoá ước lượng. Khi đồng hồ vượt ngưỡng (mặc định 120 s, biến `DO_600_NGUONG_GIAY`),
   nó chụp **một lần** mọi phiên không rỗi trên cụm (datname, pid, state, loại chờ, tuổi câu, 80 ký tự đầu câu, không tham
   số, tối đa 30 dòng) kèm `os.loadavg()`.
4. **Dòng sổ.** Bước in thêm đúng một dòng theo khuôn cố định, cạnh dòng «xong trong»:
   `DO 600 nhanh_bai <s> than_sql <s> con_lai <s> tong <s> mau <n> mau_khoa <n> chup <0|1>`
   Khi đã chụp thì in thêm các dòng `DO 600 CHUP <datname> <pid> <state> <loại chờ> <tuổi s> <câu…>`. Dòng tổng là dòng CUỐI
   tiến trình in: dòng CHUP, `loi-do` và thông điệp lỗi SQL đứng trước nó, nên `grep -A1` luôn ghép nó với `JOB STEP` kế tiếp.
   `con_lai` là phần dư `tong − nhanh_bai − than_sql`. Chụp lấy mọi phiên không ở `idle` (gồm `idle in transaction`, trạng thái
   thường của phiên giữ khoá giữa hai câu). Log nằm ở
   `pipeline/logs/cloud-sync.log` (gitignore, chỉ ở máy).
5. **Lỗi đo không làm đỏ bước.** Mọi lỗi của bộ bọc, kết nối phụ hay câu chụp — kể cả sự kiện `error` của client phụ khi nó
   bị cắt giữa lượt (luôn gắn bộ nghe) — đều bị nuốt, in một dòng
   `DO 600 loi-do <thông điệp một dòng>`, và không đổi mã thoát. Kết nối phụ đóng trong `finally`, với bộ hẹn giờ
   `unref()`, nên không giữ tiến trình sống.

## Lối đã bỏ

- **Tách câu `pg_advisory_xact_lock` ra một lời gọi riêng để đo đúng giờ chờ khoá.** Bỏ vì đổi cách gửi tệp (tệp tự
  `BEGIN`/`COMMIT` trong một simple-query), tức đổi thứ tự bước mà hàng cấm. Lấy mẫu 5 s đủ phân biệt «chờ khoá vài phút»
  với «chạy vài phút», là câu hỏi của điều tra.
- **Sửa `scripts/job-step.sh` thêm cột vào dòng `JOB STEP`.** Bỏ vì ngoài ranh giới, và đường T3 `scripts/cloud-sync.sh`
  dùng chung tệp này. Dòng `DO 600` đứng ngay trước `JOB STEP … refresh-data-flow` của cùng lượt nên ghép được theo thứ tự dòng.
- **Bật `log_lock_waits` trên DB.** Đây là cấu hình DB máy thu, cần lời riêng; ngoài hàng này.

## Ai đọc đầu ra

| Đầu ra | Ai đọc |
|---|---|
| Dòng `DO 600 …` trong `cloud-sync.log` | Người điều tra (giám sát, dãy P3), sau 3–5 ngày, để chọn hàng B hay C |
| Dòng `DO 600 CHUP …` | Như trên, khi một lượt vượt 120 s |
| Mã thoát, `JOB STEP`, dữ liệu `data_flow_snapshot` | Không đổi — `cloud-sync.sh`, `push-ops-facts`, trang /ops/data-flow |

## Bảng phủ ca (S1)

Đếm từ `cloud-sync.log` máy thu 17/11–04/12 (n = 676; điều tra 05/12):

| Ca | Số lượt thật | Phủ |
|---|---|---|
| Lượt thường ≤ 60 s | 586 | AC-1, AC-5: có dòng `DO 600`, không chụp |
| Lượt 60–120 s | 72 | AC-1: có dòng, không chụp |
| Lượt > 120 s | 18 (9 lượt > 300 s) | AC-4: chụp một lần |
| Lượt lỗi (mã ≠ 0) | 31 | AC-3: mã thoát giữ nguyên, dòng đo vẫn in |
| Kết nối phụ không nối được (DB đầy kết nối, max 200) | 0 đã thấy | AC-3: `loi-do`, bước vẫn xanh |

## Ngoài phạm vi

Hàng B (đưa xếp nhánh bài vào SQL), hàng C (giảm tải lượt chấm), `log_lock_waits`, đuôi của `sync-cloud`, và lệnh tổng hợp
dòng `DO 600` thành bảng (đọc bằng `grep` là đủ cho 3–5 ngày).
