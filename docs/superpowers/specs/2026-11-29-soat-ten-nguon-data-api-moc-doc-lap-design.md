# PB21 — Test soát tên nguồn của data-api so lược đồ mẫu với mốc độc lập

Hàng PB21 (nạp bù 29/11 — Ngoài-10 của PB7, GS cấp 28/11 07:51Z). T2, hàng nền: không ô nào trên màn đổi. Vùng: chỉ
`scripts/data-api-ten-nguon.test.mjs` (tệp ngoài vùng M5, GS khai cho hàng này).

## 1. Hiện trạng (đo trên `main` 48ec70352)

Nhóm ca `PB5-AC-4 lược đồ mẫu data-api/db + seed.sql dựng ra như trước khi dọn` dựng DB rỗng từ `data-api/db/schema.sql`
+ `seed.sql` rồi so danh sách bảng/view của DB với `mongTuTep(schema.sql)` — mọi `CREATE TABLE IF NOT EXISTS` / `CREATE
[OR REPLACE] VIEW` của CHÍNH tệp đang kiểm cộng ba đối tượng PostGIS. Hai vế cùng đọc một tệp, nên:

| Cấy vào bản chép | Vế DB | Vế mong (rút từ tệp) | Ca hôm nay |
|---|---|---|---|
| `CREATE TABLE IF NOT EXISTS <lạ>` trong `schema.sql` | có | có | **xanh** (lỗ) |
| `CREATE VIEW <lạ>` trong `schema.sql` | có | có | **xanh** (lỗ) |
| bảng lạ tạo trong `seed.sql` | có | không | đỏ |
| bỏ khúc 018 (mất `ops_audit`) | không | không (ca đối chứng dùng tệp gốc) | đỏ |

Hôm nay tệp có 36 bảng + 2 view (đếm bằng hai biểu thức của `mongTuTep`; mọi câu `CREATE TABLE/VIEW` của tệp đều khớp một
trong hai), cộng 3 đối tượng PostGIS = 41 phần tử.

## 2. Phương án

Mốc là **danh sách viết sẵn trong chính tệp test**: hằng `MOC_DOI_TUONG` 41 phần tử (dạng `BASE TABLE <tên>` / `VIEW <tên>`,
tên đã che bằng `che(…, ENTRIES)` như các hằng `MONG.macDinh`, `NGUON_TRUOC` sẵn có — chuỗi tên nguồn thật không vào tệp).
Ca cây thật và mọi ca phá so DB dựng ra với MỘT hàm `lechMoc(doiTuong)` → `{ thieu, thua }`, thông điệp ghim:

- «PB21 ngoài mốc: <đối tượng>» — có trong DB, không có trong mốc;
- «PB21 thiếu so mốc: <đối tượng>» — có trong mốc, không có trong DB.

`mongTuTep()` thôi dựng danh sách đối tượng; chỉ còn rút tập bảng của khúc PB2 (`bangPb2`) cho luật mặc định cột, không đổi.
Ca phá mới (bản sao, cùng khuôn `banSao`): cấy bảng lạ · cấy view lạ vào `schema.sql`. Ca «bỏ khúc 018» đổi sang `lechMoc`.

Hệ quả cho hàng khác: hàng nào thêm bảng/view vào lược đồ mẫu (PB13 thêm bốn bảng khách API) phải thêm đúng dòng ấy vào
`MOC_DOI_TUONG` trong cùng PR — đó là điều hàng này muốn: thêm đối tượng là việc có chủ ý ở hai chỗ.

Lối khác còn sống — **Hỏi-1** (phản biện P0): ghim băm của `schema.sql` (hay của danh sách câu `CREATE TABLE/VIEW`) ngay
trong tệp test. Cũng nằm gọn trong vùng một tệp và cũng đỏ khi thêm bảng lạ. Giá: đỏ cả khi sửa cột hay chú thích (mọi hàng
chạm `schema.sql` phải ghim lại, kể cả khi không thêm đối tượng); thông điệp không nêu đối tượng lạ là gì. Ghim băm danh
sách câu `CREATE` thì bớt nhiễu cột/chú thích nhưng vẫn không nêu tên. Máy khuyên mốc theo tên (`MOC_DOI_TUONG`): hàng
thêm đối tượng sửa một dòng có nghĩa, thông điệp chỉ ra đúng bảng hay view.

Lối đã loại:

- **Tệp mốc riêng trong `data-api/db/`**: ngoài vùng GS khai cho hàng (chỉ tệp test).
- **Mốc từ `schema.sql` của nhánh chính (git)**: sau khi gộp, mốc lại bằng chính tệp — lỗ quay lại.
- **Mốc từ `db/migrations/`**: lược đồ mẫu là tập con có chọn của DB thật, không suy được từ migration.

## 3. Bảng phủ ca

| Chiều | Giá trị | Ai đọc đầu ra |
|---|---|---|
| Đối tượng cấy | bảng (`CREATE TABLE IF NOT EXISTS`) · view (`CREATE VIEW`) · bỏ bảng (khúc 018) | lưới PB5 trên CI |
| Nơi cấy | `schema.sql` (lỗ hôm nay) · `seed.sql` (đã đỏ hôm nay, ngoài phạm vi) | lưới PB5 |
| Bản test | mới · của merge-base (đối chứng bản cũ) | probe `pha.mjs` |
| Không lan | PB5-AC-1..3, 29 mặc định cột, ánh xạ `source_registry` | lưới PB5 |

Chạy: các ca nhóm PB5-AC-4 cần PostgreSQL; ở máy dev chạy qua `scripts/data-api-ten-nguon-db.sh` (PostGIS dùng một lần,
thoát 3 khi có ca bị bỏ qua) — khoá `executors.test.pb5_db_mau` sẵn có; trên CI chạy với service của job.

## 4. Đo chiều đỏ (AC-3)

`probes/pha.mjs` chép `scripts/`, `data-api/` (không `node_modules`), `db/migrations/`, `app/package.json` vào
`.acceptance-runs/soat-ten-nguon-data-api-moc-doc-lap/` (trong thư mục nhà để colima gắn được), cấy, rồi chạy
`scripts/data-api-ten-nguon-db.sh` của bản chép ở bốn ô: `goc` (test mới, không cấy) xanh · `bang-la` đỏ · `view-la` đỏ ·
`bo-018` (bỏ khúc 018) đỏ «PB21 thiếu so mốc: BASE TABLE ops_audit» · `cu-bang-la` (test của merge-base, cấy bảng lạ)
**xanh** — chứng lỗ có thật ở bản cũ.

Nơi chạy thật: job `scripts` của `.github/workflows/ci-test.yml` có service PostGIS :5433 và chạy `node --test
scripts/*.test.mjs`; tệp test rơi về `localhost:5433` khi `CI` đặt; `scripts/ci-bo-qua.json` không bỏ ca nào của tệp. Probe
`pham-vi.mjs` soát tĩnh ba điều này (AC-4 d) và quét tên nguồn thật trên mọi tệp đổi, tên đọc lúc chạy.

## 5. Bỏ đặc tả UX

Không chạm giao diện.
