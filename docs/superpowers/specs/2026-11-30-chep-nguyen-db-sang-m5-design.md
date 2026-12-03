# HT32 — Chép nguyên DB máy thu sang M5 (thiết kế)

Ngày 30/11. Hàng HT32 `chep-nguyen-db-sang-m5`, hạng T3, dãy P4. Cổng Đáng: Mạnh gõ «Theo khuyến nghị» lúc 30/11 08:21Z
(LUAT.md của đợt dot0-cam-mau). Luật nền là PR #618 (@bdb17b09f). Từ PR này DB máy thu, kể cả tầng A, được chép NGUYÊN
sang M5, nhưng chỉ qua đường nội bộ từ Mac mini tới M5. Mọi chỗ khác tầng A giữ nguyên: không lên cloud, GitHub, kênh tin
hay chat. M5 không có khoá nào vào Mac mini.

## Mục tiêu và giá trị

Hàng được coi là xong khi đạt đích ghi trong lộ trình: «M5 nhận bản chép, băm khớp; lệnh đẩy chỉ chạy được bằng khoá đẩy».
Giá trị mà GS nêu là chuyển khoảng 800–1.000′ s4 mỗi đợt sang M5. Hiện các eval đo trên bản chép DB máy thu (`pipeline_that`
và probe `*_ban_chep`) phải chạy trên Mac mini dưới khoá s4. Khi M5 có bản chép có tuổi rõ ràng, các eval này chạy được trên M5.

## Hiện trạng (đo 30/11)

- Đường đẩy HT25 không có trong `main`. Toàn bộ nằm trên nhánh đã cắt `feat/day-ban-chep-sang-may-phat-trien`
  (c18122444, Mạnh «Cắt cả hai» 26/11): `scripts/day-ban-chep.mjs`, `scripts/nhan-ban-chep.sh`,
  `scripts/day-ban-chep-kiem-m5.mjs`, ADR-0019, `docs/ops/hai-may.md`.
- Trên M5, bước nhận bản 25/11 đã cài ở `~/.local/share/onehub/nhan-ban-chep.sh`. `authorized_keys` có đúng một dòng
  `restrict,command=` cho khoá đẩy. Bước nhận này chạy `ban-chep-da-loc --kiem`, tức là soát tầng A, nên một bản chép nguyên
  sẽ đỏ ở đây.
- DB trên M5: `oneinvest` (5,1 GB), do GS chép tay ngày 26/11; đây là DB mà các phiên chấm đang dùng. Có thêm
  `oneinvest_m5_cu_2611` và các DB lượt. Đĩa còn trống 1,2 TB.
- DB máy thu: `oneinvest` 8,0 GB, nằm trong container `one-invest-db`.

## Phương án (lối A, đã báo GS 30/11)

Hàng dựng mới trong vùng `scripts/chep-db-sang-m5*`. Phần cơ học dùng được thì chép lại từ nhánh HT25: kiểm cầu, ép khoá
đẩy, sha256 hai đầu, nạp vào `_moi` rồi đổi tên, `ANALYZE`, giữ một bản cũ. Bỏ toàn bộ phần soát tầng A và bản chép đã lọc
(HT18). Lối B là gộp nhánh HT25 trước; lối này bị loại vì kéo vào khoảng 6.900 dòng của HT18 mà mô hình chép nguyên không dùng.

| Tệp | Vai |
|---|---|
| `scripts/chep-db-sang-m5.mjs` | Lệnh đẩy chạy trên máy thu, gồm ba việc: `day` (mặc định), `--trang-thai`, `--lui`. |
| `scripts/chep-db-sang-m5-nhan.sh` | Bước nhận chạy trên M5, cài ĐÈ đúng đường `command=` cũ. Nhận đúng ba lệnh con: `nhan <sha256>`, `trang-thai`, `lui`. |
| `scripts/chep-db-sang-m5-kiem.mjs` | Lệnh kiểm và cài, chạy trên máy thu bằng khoá quản trị: `thu-nhan`, `khoa`, `that`, `tai-lieu` (S4); `cai`, `lui-nhan` (bước áp, sau chữ ký). |
| `_acceptance/chep-nguyen-db-sang-m5/ap.md` | Hồ sơ áp năm thứ; `cai` đòi dòng chữ ký trong tệp này. |
| `scripts/chep-db-sang-m5*.test.mjs`, `*.itest.mjs` | Test thuần, và itest bước nhận trên DB lượt `oneinvest_suite_*` của máy thu. |
| `docs/adr/0019-chep-nguyen-db-sang-m5.md`, `docs/ops/hai-may.md` | Viết mới cho mô hình chép nguyên. |

### Một lượt đẩy

1. Đọc `~/.config/onehub/hai-may.env`. Phải có `VAI=may-thu`, `M5_DIA_CHI`, `M5_NGUOI_DUNG`, `KHOA_DAY`, `CAU_GIAO_DIEN`.
   Thiếu khoá nào thì thoát mã 2, nêu tên khoá.
2. Kiểm cầu: `route get <M5_DIA_CHI>` phải ra giao diện cầu. Sai thì thoát mã 3 «cầu Thunderbolt» và không gửi qua đường
   khác. Bước này chạy hai lần: trước khi dump và trước khi gửi.
3. Dump từ một ảnh chụp:
   - mở giao dịch `REPEATABLE READ READ ONLY` trên DB máy thu;
   - `pg_export_snapshot()`, rồi đếm `count(*)` từng bảng thường của schema `public` trong cùng ảnh chụp;
   - `pg_dump -Fc --snapshot=<id> --lock-wait-timeout=<n>` qua `docker exec`;
   - ghi tệp vào thư mục tạm của lượt, `state/chep-db-sang-m5/<mã lượt>/`, gồm `oneinvest.dump` và `ke.json`.
   - `ke.json` chứa: sha256 của dump, `chep_luc` (giờ ảnh chụp), DB nguồn, đếm từng bảng, kích thước, giây từng chặng.
   Máy thu chỉ đọc. Lệnh không ghi gì vào DB nguồn.
4. Ghim lại sha256 ngay trước khi gửi. Nếu tệp đổi dù chỉ một byte thì dừng trước khi mở kết nối.
5. Gửi qua SSH bằng đúng khoá đẩy (`-F /dev/null`, `IdentitiesOnly=yes`, `IdentityAgent=none`, `-i <KHOA_DAY>`), lệnh
   `nhan <sha256>`. Tệp đi qua stdin dưới dạng tar của hai tệp. Lệnh không bao giờ dùng `KHOA_DUNG`.
6. Xoá thư mục tạm của lượt dù kết quả xanh hay đỏ. Lệnh chỉ xoá thư mục mang mã lượt do chính nó tạo, rồi ghi một dòng
   sổ vào `state/chep-db-sang-m5/so.jsonl`.

### Bước nhận trên M5

Bước nhận chạy theo thứ tự sau:

1. Kiểm vai máy: phải là `may-phat-trien`.
2. Kiểm sha256.
3. `pg_restore` qua `docker exec` vào `oneinvest_may_thu_moi`.
4. `ANALYZE` (bài học HT25 và ghep-tin-vao-truc-can: thiếu thống kê thì planner chọn kế hoạch khác).
5. Đếm từng bảng, phải bằng `ke.json`.
6. `COMMENT ON DATABASE` ghi JSON `{chep_luc, sha256, nguon}`.
7. Đổi tên: `oneinvest_may_thu` → `oneinvest_may_thu_cu`, `_moi` → `oneinvest_may_thu`. Chỉ giữ một bản cũ.
8. Xoá thư mục đến của lượt.

Các rào của bước nhận:

- Tên DB đích CỐ ĐỊNH là `oneinvest_may_thu`. Bước nhận không bao giờ chạm `oneinvest`, là DB đang dùng của các phiên chấm
  trên M5.
- Lỗi ở chặng nào thì DB đích vẫn còn nguyên, DB `_moi` bị xoá, và thông điệp nêu tên chặng.
- Trên máy thu (vai `may-thu`), bước nhận chỉ được chạm `oneinvest_suite_*`. Rào này phục vụ itest.

### Tuổi dữ liệu cho eval trên M5

`trang-thai` in `chep_luc` và sha256. Eval nào trên M5 cũng đọc được tuổi bằng
`select shobj_description(oid,'pg_database') from pg_database where datname='oneinvest_may_thu'`. Việc đổi các eval của hàng
khác sang đọc `oneinvest_may_thu` nằm ngoài phạm vi.

### Cài bước nhận mà không thêm khoá — bước ÁP, sau chữ ký (GS 30/11)

Cài bước nhận mới lên đường `command=` là bước ÁP. Bước này chỉ làm sau chữ ký Cổng Bằng chứng và theo hồ sơ `ap.md`. Hồ sơ phải
có đủ năm thứ: lệnh áp, số chạy thử, sao lưu bản nhận cũ, cách lùi (`lui-nhan`), lệnh kiểm sau.

Trong S3 và S4, bước nhận chỉ được thử ở đường TẠM trên M5 (`thu-nhan`, `that`), không đè bản đang cài. Lý do: đường đẩy cũ vẫn
là của lượt đẩy hiện hành.

Nếu thấy buộc phải đổi dòng `command=` thì dừng lại và nêu thành một câu riêng cho Mạnh ở thẻ.

Bước nhận mới thay phép soát cũ ở đúng đường lệnh bị ép. Vì vậy nó tự từ chối mọi đầu vào không do lệnh đẩy tạo, trước khi
`pg_restore`. Cụ thể, nó từ chối khi:
- tar có tệp khác hai tên cố định `oneinvest.dump` và `ke.json`;
- `ke.json` sai khuôn;
- sha256 đối số, sha256 trong `ke.json` và sha256 tệp không bằng nhau.

Khi áp:

`chep-db-sang-m5-kiem.mjs cai` dùng khoá quản trị. Lệnh làm theo thứ tự:

1. Sao lưu bước nhận cũ.
2. Chép `chep-db-sang-m5-nhan.sh` đè lên đúng đường mà `command=` đang trỏ. Đường này đọc từ dòng `authorized_keys` hiện có,
   không viết cứng trong lệnh.
3. So sha256 của `authorized_keys` trước và sau. Hai băm phải bằng nhau.

Lệnh không tạo khoá và không sửa `authorized_keys`. Thêm khoá hay sửa `authorized_keys` cần lời riêng của Mạnh.

### s4 trên máy thu (đo, khai)

`pg_dump` giữ khoá ACCESS SHARE trên mọi bảng cho tới hết lượt. Trong thời gian đó, `TRUNCATE`/`DROP` của lượt nạp đêm sẽ
phải chờ. Lượt chấm sẽ đo hai thứ:

- giây của chặng dump trên DB 8 GB;
- tải máy lúc dump.

Hai số này ghi vào ADR. Kết luận có cần khoá s4 hay không viết theo số đo, không viết trước. Trong lúc chưa có số, lệnh đặt
`--lock-wait-timeout` để không treo khi chính lệnh phải chờ khoá.

## Bảng phủ ca

| Chiều | Giá trị | Số trong ô (đo 30/11) | Ai đọc đầu ra phía sau |
|---|---|---|---|
| Chặng đẩy | cấu hình · cầu · dump · ghim · gửi · dọn | 6 chặng | người chạy lệnh, sổ `so.jsonl` |
| Chặng nhận | vai · sha · nạp · ANALYZE · đếm · ghi giờ · đổi tên · dọn | 8 chặng | eval trên M5, `trang-thai` |
| Khoá | khoá đẩy · khoá quản trị · khoá soát | 3 dòng `authorized_keys` trên M5 | rào một chiều |
| DB đích M5 | `oneinvest_may_thu` · `_moi` · `_cu` · `oneinvest` (không chạm) | `oneinvest` 5,1 GB đang dùng | phiên chấm trên M5 |
| Kích thước nguồn | DB máy thu | 8,0 GB | thời gian dump, gửi, nạp |

Ngoài phạm vi, kèm lý do: plist hay cron chạy hằng đêm (cần lời riêng của Mạnh) · đổi eval của hàng khác sang
`oneinvest_may_thu` (hàng sau) · xoá `oneinvest_m5_cu_2611` và các DB lượt cũ trên M5 (xoá dữ liệu, cần lời riêng) · bản chép
đã lọc (HT18, đã cắt).

## Đặc tả UX

Không có: việc này không chạm giao diện (dòng `descope` trong sổ).
