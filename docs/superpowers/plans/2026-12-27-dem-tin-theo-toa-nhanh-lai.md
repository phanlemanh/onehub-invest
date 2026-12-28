# HT108 đếm tin theo toà chạy nhanh lại: kế hoạch thi công

> Người làm: phiên U1V3, tuần tự theo `superpowers:executing-plans`. Một lượt soát độc lập trọn nhánh ở cuối.

**Mục tiêu:** câu đếm tin đang rao theo toà ở máy thu từ 822 giây xuống dưới 10 giây, số đếm y hệt; lược đồ mẫu data-api khớp lại cơ sở dữ liệu thật.
**Cách làm:** migration 190 thay thân view `v_chieu_listing_counts`; tệp lùi trả nguyên văn thân cũ; `rang/chay.sh` chạy bảy phép đo của `evals.yaml`.
**Công cụ:** PostgreSQL 17, Node (`node:test`, `pg`), `db/db-thu.sh`.
**Thiết kế:** `docs/superpowers/specs/2026-12-27-dem-tin-theo-toa-nhanh-lai-design.md` · **Hợp đồng:** `_acceptance/dem-tin-theo-toa-nhanh-lai/contract.md` (duyệt 27/12). Hạng T3.

## Ràng buộc chung

- Mọi lượt chạm Postgres, kể cả cụm trống, chạy ở khe phụ của M5 dưới U1V3. Trên Mac mini chỉ `node --check`, `bash -n` và các bộ quét tĩnh.
- Không DDL cloud, không ghi dữ liệu. Migration 190 chỉ có một `CREATE OR REPLACE VIEW` và một `COMMENT`; tên view, tên cột, kiểu cột giữ nguyên.
- Ngưỡng: câu mới ≤ 10 giây; lượt làm tươi sau 190 ≤ 20% lượt trước, cùng bản chép.
- Câu cũ quá trần thì thoát 2, không bao giờ coi là khớp. Khoá băm là khoá thử sinh mỗi lượt, không in.
- Phép đo nào cũng có chiều đỏ trong cùng lượt, kèm thông điệp ghim `HT108-AC-n`.
- Không chép tên nguồn thật vào tệp. Không sửa migration đã commit.

## Trọng tâm soát

- Bản chép đã có 190 (sau khi áp ở máy thu): E1, E3, E4 phải lấy thân cũ từ tệp lùi, không so 190 với chính nó → Việc 3.
- Toà có tin nhưng đã rời bản chiếu: không có dòng, không phải dòng số 0 → Việc 1, ca `toa-ngoai-ban-chieu`.
- Bộ kiểm hay mẫu cắt không khớp chỗ nào (mã đổi sau này): thoát 2 «thước không cấy được», không xanh rỗng → Việc 1.
- Áp đúng lúc lượt làm tươi đang chạy: dừng sau 5 giây, không giữ người đọc → Việc 5.
- Lược đồ mẫu áp lên DB mẫu đã dựng từ trước: `CREATE TABLE IF NOT EXISTS` không thêm cột. Đã khai ngoài phạm vi; không sửa.

## Việc 1. Migration, tệp lùi, phép thử tám ca và áp/lùi

Phục vụ E2, E7 (AC-2, AC-7) · `independent: false`

**Tệp:** tạo `db/migrations/190_dem_tin_theo_toa_nhanh.sql`, `db/migrations/lui/lui-190.sql`, `pipeline/tests/dem-tin-theo-toa.itest.mjs`,
`_acceptance/dem-tin-theo-toa-nhanh-lai/rang/chay.sh`, `…/rang/ap-lui.mjs`.

**Đưa ra cho việc sau:** `pipeline/tests/dem-tin-theo-toa.than.mjs` với `thanMoi(): string` (câu SELECT của 190), `thanCu(): string` (câu SELECT của tệp lùi),
`boDieuKien(sql, ten): string` với `ten` ∈ `dang-rao | muc-toa | trang-thai-gan | mot-tin-mot-lan | trong-ban-chieu` (cắt đúng một chỗ, không thì ném lỗi).

- [ ] Viết `dem-tin-theo-toa.itest.mjs` trước. Lược đồ `gia` có ba bảng `offer_building(offer_id, building_key, muc, status)`,
  `sale_offers(offer_id, offer_status)`, `registry_buildings(building_key)`; `search_path = gia, public`. Dữ liệu và kết quả viết trước:

| Ca | Dòng cấy | Mong |
|---|---|---|
| `co-tin` | A: hai tin đang rao | A = 2 |
| `tin-nghi` | A: một tin `closed` | A vẫn 2 |
| `muc-vung` | B: một tin `muc='vung'` có khoá toà | không có B |
| `xung-dot` | C: một tin `status='xung_dot'` có khoá toà | không có C |
| `nhieu-dong-mot-tin` | D: hai dòng cùng tin | D = 1 |
| `toa-ngoai-ban-chieu` | E: một tin đúng luật, E vắng ở `registry_buildings` (toà thấp tầng) | không có E |
| `toa-da-ngung` | F: như E | không có F |
| `toa-khong-tin` | G có ở `registry_buildings`, không tin | không có G, không phải 0 |

  Ca kiểm: «HT108-AC-2 tám ca» (kết quả đúng `{A:2, D:1}`, số ca đã kiểm bằng 8) cho cả `thanMoi()` và `thanCu()`; «HT108-AC-2 bỏ <điều kiện>» năm lượt,
  mỗi lượt phải lệch đúng ca của nó.
- [ ] Viết `rang/ap-lui.mjs`: mốc = `pg_get_viewdef` + chú thích + tên, kiểu cột + danh sách bảng và số dòng, trên DB dựng từ thư mục migration bỏ 190. Áp 190 hai lần,
  so thân khác mốc, cột bằng mốc; lùi, so mọi thứ bằng mốc. Chiều đỏ: tệp lùi đổi `'active'` thành `'closed'` → «HT108-AC-7 thân lùi lệch mốc».
- [ ] Viết `rang/chay.sh <phần>`: `ca` và `ap-lui` chạy qua `db/db-thu.sh oneinvest_suite_ht108<phần> --chay-trong`; `ap-lui` đặt `DB_THU_TRONG_INIT` là
  `node scripts/ci-db-init.mjs --migrations <thư mục tạm bỏ 190>`. Phần lạ → thoát 2.
- [ ] Chạy trên M5 khi chưa có 190. Mong: đỏ, «không đọc được 190».
- [ ] Viết 190 theo câu của thiết kế và chú thích `HT108: …`. Viết `lui-190.sql`: một giao dịch, thân 173, chú thích nguyên văn của 175.
- [ ] Chạy lại `chay.sh ca` và `chay.sh ap-lui` trên M5. Mong: thoát 0, «8 ca», «5 lượt phá đều đỏ đúng ca», «lùi bằng mốc».
- [ ] Commit.

## Việc 2. Lược đồ mẫu data-api

Phục vụ E6 (AC-6) · `independent: true`

**Tệp:** sửa `data-api/db/schema.sql` (một dòng `value_low      text,` ngay sau `value          text NOT NULL,` của `field_assertions`);
tạo `rang/luoc-do-mau.mjs`; thêm phần `luoc-do-mau` vào `chay.sh`.

- [ ] Phần `luoc-do-mau` (qua `--chay`): chạy nguyên văn `_acceptance/data-api-schema-mau-du-bang-property/probes/hinh.mjs`; áp `schema.sql` rồi `seed.sql` lên một DB trống của lượt;
  chạy phép so trên bản sao cây bỏ dòng `value_low`. Mong lúc chưa sửa: đỏ, «PB8 lệch hình cột: field_assertions.value_low».
- [ ] Thêm cột, chạy lại. Mong: thoát 0; bản bỏ dòng vẫn đỏ đúng cột ấy.
- [ ] Commit.

## Việc 3. Ba phép đo trên bản chép dữ liệu thật

Phục vụ E1, E3, E4 (AC-1, AC-3, AC-4) · `independent: false`, cần `dem-tin-theo-toa.than.mjs` của Việc 1

**Tệp:** tạo `rang/do-that.mjs <khop|nhanh|lam-tuoi>`; thêm ba phần vào `chay.sh` (qua `--chay`).

Thân cũ: bản chép chưa có 190 thì lấy `pg_get_viewdef` của chính nó, có rồi thì lấy `thanCu()`; in rõ đang dùng nguồn nào.

- [ ] `khop`: hai bảng tạm từ thân cũ và `thanMoi()`, `EXCEPT ALL` hai chiều bằng 0 và 0, số toà > 0, in hai số dòng.
  Thân cũ chạy với `enable_nestloop = off` để đỡ chờ 14 phút: cùng câu, chỉ đổi cách nối, kết quả không đổi. Quá 1.200 giây → thoát 2.
  Chiều đỏ: lược đồ phụ có `sale_offers` đổi một tin đã gắn toà thành `withdrawn`; `boDieuKien(thanMoi(), "dang-rao")` phải lệch → «HT108-AC-1 lệch 1 toà».
- [ ] `nhanh`: áp 190, đọc trọn ba lần, đọc lọc ba toà một lần, mỗi lần ≤ 10 giây, in từng số kèm tải máy. Chiều đỏ: thân cũ dưới
  `statement_timeout = 10s` phải bị cắt; xong trong 10 giây → thoát 1 «thước không phân biệt».
- [ ] `lam-tuoi`: đưa DB về thân cũ, `SELECT lam_tuoi_ban_chieu()` lần một; áp 190, lần hai; `giay` lần hai ≤ 20% lần một. Rồi
  `node --test --test-concurrency=1 pipeline/tests/ban-chieu-tinh-san.itest.mjs`: 0 đỏ, 0 bỏ qua. Chiều đỏ: phép so tỉ số với hai lần cùng thân cũ (số lần một đặt cho cả hai) → «HT108-AC-4 chỉ giảm 0%».
- [ ] Chạy cả ba trên M5, lần lượt. Ghi số vào `ap.md` ở Việc 5. Commit.

## Việc 4. Trọn bộ kiểm data-api

Phục vụ E5 (AC-5) · `independent: false`, cần 190

- [ ] Phần `data-api` của `chay.sh` (qua `--chay`): áp 190 lên bản chép nếu chưa có, chạy đúng lệnh `executors.test.dapi_nad` ở khúc trong `sh -c`, rồi kiểm đầu ra:
  «ℹ fail 0», số tệp `*.test.ts` đã chạy bằng số tệp trong thư mục, có dòng đạt của ca `DN4-AC-9`. In tổng số phút.
- [ ] Chiều đỏ: bộ kiểm đầu ra chạy trên một đầu ra mẫu thiếu dòng `DN4-AC-9` → «HT108-AC-5 thiếu ca DN4-AC-9».
- [ ] Chạy trên M5. Bộ này chưa từng chạy hết nên chưa có ước; ca đỏ nào không do câu đếm thì dừng, báo giám sát kèm tên ca, không tự sửa. Commit.

## Việc 5. Hồ sơ áp và soát cuối

Phục vụ E8 (AC-8)

- [ ] Viết `ap.md`: năm mục (sao lưu bằng `pg_get_viewdef` ra tệp; số chạy thử của E1, E3, E4; lệnh áp với `SET lock_timeout = '5s'` trong một giao dịch; lệnh kiểm ngay: so câu mới
  với bảng chiếu đang có, in số giây; cách lùi `lui-190.sql`), kèm kiểm sau: số giây của lượt làm tươi kế, đặt cạnh 877–1.078. Nói rõ không chạm cloud, không đổi dòng nào.
  Bảng chiếu cũ tới 20 giờ nên lệch vài toà do tin mới là bình thường: lệnh kiểm in số lệch và so với thân cũ ở đúng các toà lệch, phải bằng nhau.
- [ ] `/verify` cho pipeline, data-api; bốn bộ quét CI; `node scripts/product-map.mjs --root . --check`; `bash scripts/pre-merge-check.sh . --base origin/main`; soát tên nguồn.
- [ ] Một tác tử context sạch soát trọn nhánh. Sửa mục nặng một lượt, mỗi mục có ca đỏ trước.
- [ ] `status: implemented`, xin khe chấm S4.

## Thứ tự và khe M5

Việc 1, 2, 3, 4, 5. Việc 1 và 2 cần khoảng một khe ngắn; Việc 3 khoảng 40 phút vì lượt làm tươi với câu cũ mất hơn 14 phút; Việc 4 chưa đo.
Đường nền chạy ở khe trưa 28/12, trước khi sửa tệp mã nào ngoài hồ sơ; nền đỏ thì ghi vào thẻ Cổng Bằng chứng.
