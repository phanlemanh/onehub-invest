# Áp CG12 — hướng, view, nội thất, pháp lý của tin

Hồ sơ áp theo luật «chữ ký Cổng Bằng chứng kèm lời áp» (AGENTS.md). Phần máy thu áp sau khi PR gộp, từ `main`. Phần
cloud (DDL Supabase và lượt sync đầu mang bốn cột): Mạnh đã trả lời «có» cho Hỏi-2 ở Cổng Phạm vi 02/12 (sổ quyết định); chạy sau Cổng
Bằng chứng, sau khi máy thu kiểm xong, và báo Mạnh trước khi chạy.

## Lệnh áp

Máy thu (từ checkout chính ở `main`, 159 đã áp — 161 tự từ chối khi thiếu 159):

```bash
pgrep -fl 'zalo-import-daily|chotot-daily|sync-cloud|cloud-sync'   # phải rỗng
docker exec -i -e PGPASSWORD=oneinvest -e PGOPTIONS='-c lock_timeout=5s' one-invest-db psql -h 127.0.0.1 -U oneinvest -d oneinvest -X -v ON_ERROR_STOP=1 < db/migrations/161_huong_view_noi_that.sql
DATABASE_URL=postgres://oneinvest:oneinvest@localhost:5433/oneinvest node pipeline/transform-chotot.mjs
DATABASE_URL=postgres://oneinvest:oneinvest@localhost:5433/oneinvest node pipeline/transform-zalo.mjs
```

Không thêm `-1` hay BEGIN/COMMIT: psql chạy từng câu một giao dịch, câu nào xong nhả khoá (thứ tự khoá giống 159, hồ sơ PL37).
Không lấy được khoá trong 5 giây thì psql thoát khác 0; chạy lại cả tệp (161 chạy lại an toàn, AC-1).

Cloud (theo Hỏi-2, sau khi máy thu kiểm xong): `docs/ops/cloud-schema-catchup-2026-12-02-huong-view.sql` qua Management API, rồi lượt sync thường.

## Số chạy thử

E9 vòng 4, 04/12, bản chép máy thu `oneinvest_may_thu` trên M5, áp 161 (bản chép chưa có 159 nên áp 159 trước), chạy hai transform:

| Nhóm | Tin | Hướng | View | Nội thất | Pháp lý |
|---|---|---|---|---|---|
| S06 căn hộ bán | 12.895 | 3.773 (29,3%) | 3.311 (25,7%) | 9.750 (75,6%) | 8.606 (66,7%) |
| S03 căn hộ bán | 3.602 | 147 (4,1%) | 1.329 (36,9%) | 919 (25,5%) | 438 (12,2%) |

Phát biểu S06 thêm 204.303, rút 0; phân xử 161.359 tin, đổi 115.581. Phát biểu đặc điểm từ chữ S03: 89.017 dòng in ra ở transform-zalo.
Lệch cột so phát biểu: 0. Bản chép cũ hơn máy thu nên số thật lệch theo lượng tin mới; tỉ lệ phải gần như trên.

## Sao lưu trước

```bash
docker exec -e PGPASSWORD=oneinvest one-invest-db pg_dump -h 127.0.0.1 -U oneinvest -d oneinvest -t sale_offer_records -t field_assertions -t ref_lookup -t ref_field_lookup -Fc > ~/onehub-backup/cg12-truoc-<giờ>.dump
```

Cloud: bốn cột mới, không dữ liệu cũ bị đổi — ghi `SELECT count(*) FROM public.sale_offers` trước khi áp.

## Cách lùi

Máy thu: `psql -1` với `_acceptance/huong-view-noi-that/ap-may-thu/161-lui.sql` (một giao dịch), lùi được kiểm ở E1 (AC-1) và ở
lượt chạy lẻ 04/12 (áp, áp lại, lùi, áp lại). Phát biểu của ba trường mới được rút có lý do, không xoá. Sau khi lùi, transform của
`main` cũ chạy lại như thường. Cloud: `ALTER TABLE public.sale_offers DROP COLUMN IF EXISTS` bốn cột (màn dò cột, vắng cột thì ẩn
bốn ô — AC-7).

## Lệnh kiểm sau

```bash
node pipeline/scripts/do-phu-dac-diem.mjs --giu-db oneinvest_suite_hvndo --kiem   # M5, trên bản chép mới
```

Máy thu, chỉ đọc, so tỉ lệ với bảng trên; lệch thì dừng và báo:

```sql
SELECT source, count(*), count(direction_faces), count("view"), count(furnished), count(legal_status)
  FROM sale_offers WHERE property_type = 'apartment' AND kind = 'sale' AND source IN ('S03','S06') GROUP BY 1;
```
