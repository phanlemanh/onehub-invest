# BT31 lịch đo và sao lưu vào sổ: thiết kế

Hồ sơ `_acceptance/lich-do-va-sao-luu-vao-so/`. Theo mẫu ZC37 (`_acceptance/lich-thu-ngoai-kho-vao-kho-va-so/`), khác ở bốn chỗ ghi dưới đây.

## Hiện trạng (đo 29/12, chỉ đọc)

| Lịch | Giờ chạy | Tệp bọc đang chạy | Dòng lỗi (stderr) đi đâu |
|---|---|---|---|
| `do-chi-tieu-thu` | 07:00 hằng ngày | `research-local/ops/do-chi-tieu-thu.sh --dang` | cùng tệp với đầu ra |
| `sao-luu-ssd` | 10:30 hằng ngày | `~/onehub-backups/bin/sao-luu-ssd.sh chay` | tệp `.err.log` riêng |
| `sao-luu-ssd-kiem` | 11:30 Chủ nhật | cùng tệp, `kiem` | tệp `.err.log` riêng |
| `sao-luu-ssd-kiem-db` | 15:30 Chủ nhật, chỉ chạy thật ở Chủ nhật đầu tháng | cùng tệp, `kiem-db --dau-thang` | tệp `.err.log` riêng |

## Cách làm

1. **Hai tệp bọc vào kho:** `scripts/do-chi-tieu-thu.sh`, `scripts/sao-luu-ssd.sh`. Hai tệp ngoài kho còn đúng hai dòng: `#!/bin/bash` và
   `exec /bin/bash "$HOME/dev/onehub-invest/scripts/<tên>" "$@"`. Bốn plist không đổi, không nạp lại lịch nào.
2. **Tệp phụ ở nguyên chỗ cũ:** câu SQL, bộ hậu xử lý và danh sách «đã biết» của lịch đo; lệnh dump, bộ kiểm khôi phục và danh sách tư liệu của sao lưu.
3. **Dòng giờ của ba lịch sao lưu phải tới tệp sổ đọc.** `job_step` in ra stderr, còn bộ nạp sổ chỉ đọc `StandardOutPath`. Ba lệnh `chay`, `kiem`,
   `kiem-db` nhập stderr vào stdout ngay đầu lệnh. Không đổi plist, bộ nạp hay `job-step.sh`. Từ đó
   `.err.log` chỉ còn lỗi xảy ra trước khi tệp trong kho kịp chạy, nên `docs/ops/canh-bao-day.md` chỉ người trực đọc tệp đầu ra trước, rồi tới tệp ấy.
4. **Lịch đo thôi luôn thoát 0.** Ba phép đo có mã 1 mang hai nghĩa («có ô đỏ», «không chạy được»), nên bước quyết theo đầu ra:
   - độ tươi: hỏng khi không đọc ra JSON; mã 1 kèm JSON là có nguồn quá hạn, bước vẫn đạt;
   - số lượng: `psql` thêm `ON_ERROR_STOP`, mã khác 0 là hỏng;
   - độ trễ: mã 1 chỉ đạt khi có dòng kết quả của ngày trọn (ô đỏ); mã 1 mà không ra kết quả, hay mã 2 trở lên, là hỏng;
   - đăng: theo mã của bộ hậu xử lý.
   Bước hỏng thì chuỗi vẫn chạy hết như cũ (`job_run`), cuối lượt thoát bằng mã hỏng đầu tiên.

## Chuỗi bước

| Lịch | Bước (khoá → nhãn trên Ops) |
|---|---|
| `do-chi-tieu-thu` | `do-tuoi` Đo độ tươi · `do-so-luong` Đo số lượng · `do-tre` Đo độ trễ · `dang` Đăng kết quả |
| `sao-luu-ssd` | `cho-khoa` Chờ khoá chấm · `kiem-o` Kiểm ổ sao lưu · `ban-phu` Chép bản phụ · `ban-tu-lieu` Chép tư liệu gốc · `ban-chinh` Chép bản chính |
| `sao-luu-ssd-kiem` | `kiem-o` Kiểm ổ sao lưu · `kiem` Khôi phục thử |
| `sao-luu-ssd-kiem-db` | `kiem-o` Kiểm ổ sao lưu · `kiem-db` Khôi phục cơ sở dữ liệu |

- `cho-khoa` là một bước vì 17 trên 35 ngày lượt sao lưu chờ đủ 90 phút; không ghi thì không ai hiểu vì sao lượt 10:30 bắt đầu lúc 12:00.
- `kiem-db` không có bước chờ: sau khi chờ, lượt còn có thể tự bỏ vì tải cao, và một dòng lẻ sẽ thành lượt «dở». Bước `kiem-o` chỉ in sau khi biết
  lượt không bị bỏ, hoặc khi ổ vắng.
- Bước `ban-chinh` gộp dump, chép và dọn bản cũ: ba việc ấy nằm trong một lệnh đã ký (`scripts/lib/sao-luu-ngoai-may.mjs`), vòng này không sửa.

Lịch đo in dòng giờ ra tệp nhật ký của lịch, không vào tệp kết quả ngày: bộ đăng đọc tệp ấy.

Mọi cảnh kèm mã thoát, dãy bước và trạng thái sổ: `_acceptance/lich-do-va-sao-luu-vao-so/probes/canh.tsv`.

## Lối không chọn

- Đổi plist trỏ thẳng vào kho: phải gỡ và nạp lại bốn lịch đang chạy; kết quả như nhau.
- Sửa bộ nạp sổ đọc cả `.err.log`: làm được, nhưng đụng chỗ nhận dạng dòng của mười bốn lịch đang có sổ để phục vụ ba lịch.
- Chép luôn tệp phụ vào kho: mỗi lần đổi ngưỡng đo phải qua một PR; lệnh dump và bộ kiểm khôi phục đã có bản thay trong kho, thay là việc riêng.
