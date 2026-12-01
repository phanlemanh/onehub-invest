# ADR-0019: Chép nguyên DB máy thu sang M5 qua cầu Thunderbolt bằng khoá đẩy sẵn có

Ngày: 2026-11-30 · Trạng thái: **accepted** (Cổng Đáng HT32: Mạnh «Theo khuyến nghị» 30/11 08:21Z; Cổng Phạm vi và Cổng 1.5
duyệt 30/11) · Liên quan: PR #618 (luật nền: DB máy thu, kể cả tầng A, được chép nguyên sang M5 qua đường nội bộ), ADR-0007
(SPL), hồ sơ `_acceptance/chep-nguyen-db-sang-m5/`, vận hành `docs/ops/hai-may.md` · Thay số ADR-0019 cũ của HT25 (bản chép đã
lọc, nhánh đã cắt 26/11, chưa từng vào `main`).

## Bối cảnh

M5 là máy mở rộng tính toán của Mac mini (máy thu). Các eval đo trên bản chép DB máy thu (`pipeline_that`, probe `*_ban_chep`)
hiện chạy trên Mac mini dưới khoá s4 của đợt, khoảng 800–1.000 phút s4 mỗi đợt. M5 có DB `oneinvest` do GS chép tay 26/11,
không ghi tuổi, không có cách chép lại.

HT25 (25/11) dựng đường đẩy bản chép ĐÃ LỌC (bộ soát tầng A HT18) và cài bước nhận lên M5 dưới một dòng
`restrict,command=` cho khoá đẩy. Mạnh cắt HT25 ngày 26/11. PR #618 đổi luật: từ nay DB máy thu được chép NGUYÊN sang M5, chỉ
qua đường nội bộ Mac mini → M5; mọi chỗ khác tầng A giữ nguyên.

## Quyết định

1. **Một lệnh trên máy thu, chỉ khi người gọi.** `node scripts/chep-db-sang-m5.mjs` dump DB máy thu từ MỘT ảnh chụp (giao dịch
   `REPEATABLE READ READ ONLY`, `pg_export_snapshot`, đếm từng bảng và `pg_dump --snapshot` trong cùng ảnh chụp), ghim sha256,
   gửi tar của đúng hai tệp (`oneinvest.dump`, `ke.json`) qua cầu Thunderbolt. Không plist, không cron (cần lời riêng của Mạnh).
2. **Chỉ khoá đẩy, chỉ qua cầu.** Lệnh đẩy dùng duy nhất khoá đẩy sẵn có (`-F /dev/null`, `IdentitiesOnly=yes`,
   `IdentityAgent=none`); địa chỉ M5 phải nằm trên giao diện cầu (`route get`), không thì dừng, không gửi qua mạng khác. Không
   thêm khoá, không sửa `authorized_keys`: dòng `restrict,command=` của HT25 giữ nguyên, chỉ tệp nó trỏ tới được thay.
3. **Đích cố định, có tuổi.** Bước nhận (`scripts/chep-db-sang-m5-nhan.sh`) nạp vào `oneinvest_may_thu_moi`, `ANALYZE`, đếm
   từng bảng bằng `ke.json`, ghi `COMMENT ON DATABASE` là JSON `{chep_luc, sha256, nguon}`, rồi đổi tên thành
   `oneinvest_may_thu`. Bước nhận không bao giờ chạm DB `oneinvest` của M5 (DB các phiên chấm đang dùng). Eval trên M5 đọc giờ
   chép bằng `select shobj_description(oid, 'pg_database') from pg_database where datname = 'oneinvest_may_thu'`.
4. **Giữ đúng một bản cũ.** Bản trước thành `oneinvest_may_thu_cu`; từ lượt thứ hai, bản cũ nhất bị xoá (lệnh in tên và cỡ) —
   Mạnh cho phép ở Cổng Phạm vi 30/11 (Hỏi-1): bản cũ chỉ là bản chép của dữ liệu còn nguyên ở máy thu. `--lui` đổi bản cũ
   thành đích, gọi lại thì đổi về.
5. **Bước nhận tự từ chối đầu vào lạ** — thay phép soát tầng A cũ ở đúng đường lệnh bị ép: lệnh con khớp trọn
   `nhan <sha256>` · `trang-thai` · `lui`; tar phải có đúng hai tệp thường tên cố định; `ke.json` đúng khuôn; ba sha256 (đối số,
   `ke.json`, tệp) bằng nhau — trước mọi `pg_restore`. Đổi tên không ngắt phiên đang nối vào đích: còn kết nối thì lượt đỏ, đích
   giữ nguyên.
6. **Bỏ pg_cron.** Dump bỏ extension `pg_cron` và schema `cron` (như `db/db-thu.sh`): pg_cron chỉ dựng được ở DB
   `cron.database_name` của cụm, và M5 không được chạy lịch của máy thu.
7. **Cài lên M5 là bước áp sau chữ ký.** `node scripts/chep-db-sang-m5-kiem.mjs cai` chỉ chạy khi hồ sơ áp
   `_acceptance/chep-nguyen-db-sang-m5/ap.md` có dòng ký của Cổng Bằng chứng; nó sao lưu bước nhận đang cài, chép bản của kho đè
   lên đúng đường `command=` rút từ dòng khoá đẩy, và so sha256 `authorized_keys` trước = sau. `lui-nhan` chép bản sao lưu về.
   Kiểm sau: `node scripts/chep-db-sang-m5-kiem.mjs khoa` (mọi lệnh ngoài ba lệnh con bị từ chối; khoá đẩy không mở shell, scp,
   chuyển cổng; sha256 bản đang cài và `authorized_keys` trước = sau).

## Lối đã bỏ

- **Gộp nhánh HT25 trước rồi sửa** — kéo vào khoảng 6.900 dòng của bản chép đã lọc (HT18) mà mô hình chép nguyên không dùng.
- **Đè DB `oneinvest` của M5** — các phiên chấm đang dùng nó; đổi tên dưới chân chúng làm hỏng lượt chấm đang chạy.
- **Ngắt phiên trước khi đổi tên** — nhanh hơn nhưng giết lượt chấm đang đọc bản cũ; lượt đẩy đỏ thì chỉ cần chạy lại.

## Số đo

Lượt thật (`node scripts/chep-db-sang-m5-kiem.mjs that`, đích thử `oneinvest_may_thu_thu`, dưới khoá s4): giây chặng dump,
giây gửi và nạp, số phiên chờ khoá quá 30 giây trong chặng dump và tải máy thu ghi dưới đây.

| Thước | Số |
|---|---|
| giây chặng dump | 47 |
| giây gửi + nhận (nạp, ANALYZE, đếm) | 67 (nạp 58, ANALYZE 4, đếm 1) |
| cỡ dump | 776 MB, 104 bảng |
| phiên chờ khoá quá 30 giây trong chặng dump | 0 (11 mẫu, chờ dài nhất 0 giây) |
| tải máy thu lúc dump | tải 1 phút cao nhất 4,49 trên 12 nhân |

**Khoá s4 cho lượt đẩy.** `pg_dump` giữ khoá ACCESS SHARE trên mọi bảng tới hết lượt; `TRUNCATE`/`DROP` của lượt nạp đêm phải
chờ. Lượt thật 30/11 (21:49Z, lượt `cdm-20261130T214951Z-2856`): chặng dump 47 giây, không phiên nào chờ khoá quá 30 giây, tải máy
thu dưới 40%. Kết luận: lượt đẩy KHÔNG cần khoá s4; tránh chạy trùng giờ lượt nạp đêm là đủ. Lệnh vẫn giữ `--lock-wait-timeout` để
chính nó không treo khi phải chờ khoá.

## Hệ quả

- Eval của hàng khác (`pipeline_that`, probe `*_ban_chep`) có thể chuyển sang đọc `oneinvest_may_thu` trên M5 — hàng sau.
- Dump tạm chứa tầng A, nên lệnh xoá thư mục tạm ở hai đầu sau mỗi lượt, xanh hay đỏ.
- Giá trị riêng máy (địa chỉ cầu, người dùng, tên máy, đường khoá) chỉ ở `~/.config/onehub/hai-may.env`; `chep-db-sang-m5-kiem.mjs
  tai-lieu` soát kho không chứa chúng.
