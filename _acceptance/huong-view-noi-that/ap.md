# Áp CG12 — view của tin (migration 170)

Hồ sơ áp theo luật «chữ ký Cổng Bằng chứng kèm lời áp» (AGENTS.md). Phần máy thu áp sau khi PR gộp, từ `main`, dưới khoá s4.
Phần cloud (DDL Supabase cột `view` và lượt sync đầu mang cột): Mạnh đã trả lời «có» cho Hỏi-2 ở Cổng Phạm vi 02/12 (sổ quyết
định); chạy sau khi máy thu kiểm xong, và báo Mạnh trước khi chạy.

Sửa 10/12 (sau khi #672 gộp): bản trước của tệp này trỏ migration 161 đã bỏ ngày 08/12. Từ 08/12 hướng, nội thất, pháp lý của tin là
của TS1 (169: `direction_faces`, `furnished`, `documents_available`, đã áp trên máy thu); 170 chỉ thêm `view` (phát biểu + cột lọc
`sale_offer_records."view"` + cột cuối của view `sale_offers`).

## Lệnh áp

Máy thu (từ checkout chính ở `main`, 169 đã áp — 170 tự từ chối khi thiếu 169: `RAISE EXCEPTION '170: cần áp 169 trước'`):

```bash
pgrep -fl 'zalo-import-daily|chotot-daily|sync-cloud|cloud-sync'   # phải rỗng
docker exec -i -e PGPASSWORD=oneinvest -e PGOPTIONS='-c lock_timeout=5s' one-invest-db psql -h 127.0.0.1 -U oneinvest -d oneinvest -X -v ON_ERROR_STOP=1 < db/migrations/170_view_cua_tin.sql
DATABASE_URL=postgres://oneinvest:oneinvest@localhost:5433/oneinvest node pipeline/transform-chotot.mjs
DATABASE_URL=postgres://oneinvest:oneinvest@localhost:5433/oneinvest node pipeline/transform-zalo.mjs
```

Không thêm `-1` hay BEGIN/COMMIT: psql chạy từng câu một giao dịch, câu nào xong nhả khoá (khuôn 169). Không lấy được khoá trong 5
giây thì psql thoát khác 0; chạy lại cả tệp (170 chạy lại an toàn, AC-1). Hai transform phát biểu view từ chữ bài S03, S06 và dựng
lại cột; không chạy tay thì lượt đêm kế làm cùng việc.

Gộp trước, áp sau vẫn an toàn cho lượt đêm (GS soát 10/12): transform dò CHECK của 170, chưa áp thì bỏ phần view; sync-cloud bỏ cột
`view` với một dòng «lệch schema».

Cloud (theo Hỏi-2, sau khi máy thu kiểm xong, báo Mạnh trước): `docs/ops/cloud-schema-catchup-2026-12-02-huong-view.sql` qua
Management API, rồi lượt sync thường.

## Số chạy thử

E9 vòng 5 (run_id `m5-huong-view-noi-that-E9-r5`, lệnh `config:executors.test.hvn_do`, M5, sha `7b70db3ff3421e087c44171720bb86b4dfda316f`,
xong 2026-12-09T14:48:17Z; `db/migrations/170_view_cua_tin.sql` không đổi từ sha đó tới `main`). Bản chép máy thu `oneinvest_may_thu`
trên M5 (đã có 169, chưa có `view`; tin mới nhất `first_seen` 2026-12-09 01:57:09Z) chép sang DB lượt `oneinvest_suite_hvndo`, áp 170,
chạy hai transform. Nguồn số: nhật ký `~/.local/share/onehub/cham/cg12r5/hvn_do.log` trên M5; hai dòng đếm phát biểu và tin có view
đọc lại trên DB lượt còn giữ, 10/12.

Phát biểu:

| Bước | Số |
|---|---|
| transform-chotot: phát biểu S06 thêm | 99.670 (rút 0) · phân xử 181.528 tin, đổi 58.873 |
| transform-zalo: phát biểu đặc điểm từ chữ | 107.217 |
| Phát biểu `view` sống sau lượt (luật `chu-view`) | 47.049 |
| Lệch cột so phát biểu | 0 |

Hai dòng đầu đếm mọi trường đặc điểm mà lượt ghi (hướng, view, nội thất, pháp lý), không riêng `view`.

Tin có `view` theo nguồn:

| Nguồn | Bán | Thuê dài hạn |
|---|---|---|
| S03 | 1.801 | 528 |
| S06 | 4.463 | 5.042 |

Phủ theo nhóm chính (tin · hướng · view · nội thất · pháp lý; lệch cột so phát biểu 0 ở mọi ô):

| Nhóm | Tin | Hướng | View | Nội thất | Pháp lý |
|---|---|---|---|---|---|
| S06 căn hộ bán | 14.116 | 4.109 (29,1%) | 3.626 (25,7%) | 10.690 (75,7%) | 10.873 (77,0%) |
| S03 căn hộ bán | 4.213 | 164 (3,9%) | 1.607 (38,1%) | 1.050 (24,9%) | 501 (11,9%) |

Hướng, nội thất, pháp lý là cột của 169: số ở đây là sau hai transform trên bản chép, máy thu đã có chúng trước 170. Bản chép cũ hơn
máy thu chừng một ngày nên số thật lệch theo lượng tin mới; tỉ lệ view phải gần như trên.

## Sao lưu trước

Bốn bảng 170 chạm (cột, CHECK, trigger trên `sale_offer_records`; CHECK, trigger trên `field_assertions`; sổ từ vựng):

```bash
mkdir -p ~/onehub-backups/db && docker exec -e PGPASSWORD=oneinvest one-invest-db pg_dump -h 127.0.0.1 -U oneinvest -d oneinvest -Fc \
  -t sale_offer_records -t field_assertions -t ref_lookup -t ref_field_lookup > ~/onehub-backups/db/truoc-cg12-170-$(date -u +%Y%m%dT%H%M%SZ).dump
```

Kèm số trước để so khi lùi: `SELECT count(*) FROM information_schema.columns WHERE table_name = 'sale_offer_records' AND
column_name = 'view';` (mong 0) và `SELECT count(*) FROM field_assertions WHERE field = 'view';` (mong 0).

Cloud: một cột mới, không dữ liệu cũ bị đổi — ghi `SELECT count(*) FROM public.sale_offers` trước khi áp.

## Cách lùi

Máy thu: `psql -1` với `_acceptance/huong-view-noi-that/ap-may-thu/170-lui.sql` (một giao dịch; lùi được kiểm ở E1, AC-1: áp, áp lại,
lùi, áp lại). Tệp rút mọi phát biểu `view` sống có lý do `lui-cg12-170` (không xoá), dựng lại view `sale_offers` bỏ cột cuối, bỏ trigger,
hàm, CHECK, cột của 170 và dòng sổ từ vựng 170 thêm; không đụng gì của 169. Sau khi lùi, transform chạy như trước 170.

```bash
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -h 127.0.0.1 -U oneinvest -d oneinvest -X -v ON_ERROR_STOP=1 -1 < _acceptance/huong-view-noi-that/ap-may-thu/170-lui.sql
```

Cloud: `ALTER TABLE public.sale_offers DROP COLUMN IF EXISTS "view";` (màn dò cột, vắng cột thì ẩn ô lọc view — AC-7).

## Lệnh kiểm sau

Máy thu, chỉ đọc, so với bảng «Tin có `view` theo nguồn» và tỉ lệ view ở bảng phủ; lệch thì dừng và báo, không tự sửa cho khớp:

```sql
SELECT source, kind, count(*) FILTER (WHERE "view" IS NOT NULL) AS co_view
  FROM sale_offers WHERE source IN ('S03','S06') GROUP BY 1, 2 ORDER BY 1, 2;
SELECT source, count(*), count("view"), round(100.0 * count("view") / count(*), 1) AS pct_view
  FROM sale_offers WHERE property_type = 'apartment' AND kind = 'sale' AND source IN ('S03','S06') GROUP BY 1;
SELECT count(*) FROM field_assertions WHERE field = 'view' AND retracted_at IS NULL;
```

Đo lại trên bản chép mới (M5, không ghi DB chung):

```bash
node pipeline/scripts/do-phu-dac-diem.mjs --ban-chep --giu-db oneinvest_suite_hvndo --kiem
```

## Kết quả áp thật

170 áp lên DB máy thu 2026-12-10 05:09:59Z (phiên U2, trong lượt khoá s4 của U2; Mạnh cho áp, gõ ở phiên giám sát: «CG12: cho áp 170
lên DB máy thu»), từ checkout chính ở `main` 10dade5e5 (170 và hai transform không đổi so với `main` khi ghi dòng này), psql thoát 0 ở
lần đầu; rồi chạy hai transform (transform-chotot thoát 0 sau 440 s, transform-zalo thoát 0 sau 257 s) và lệnh kiểm sau. Sao lưu `~/onehub-backups/db/truoc-cg12-170-20261210T050950Z.dump`. Nguồn số: báo cáo
của phiên U2 gửi phiên này và giám sát; phiên này đối chiếu, không chạy lại.

| Số | Thử (E9 vòng 5, bản chép 09/12) | Thật (máy thu 10/12) |
|---|---:|---:|
| transform-chotot: phát biểu S06 thêm | 99.670 (rút 0) | 101.658 (rút 0) |
| transform-chotot: phân xử tin · đổi | 181.528 · 58.873 | 185.400 · 60.063 |
| transform-zalo: phát biểu đặc điểm từ chữ | 107.217 | 110.752 |
| Phát biểu `view` sống | 47.049 | 48.950 |
| Lệch cột so phát biểu | 0 | 0 |
| Tin có `view` S03 bán · thuê dài hạn | 1.801 · 528 | 1.888 · 545 |
| Tin có `view` S06 bán · thuê dài hạn | 4.463 · 5.042 | 4.551 · 5.156 |
| S06 căn hộ bán: tin · view | 14.116 · 3.626 (25,7%) | 14.384 · 3.702 (25,7%) |
| S06 căn hộ bán: hướng · nội thất · pháp lý | 29,1% · 75,7% · 77,0% | 29,0% · 75,8% · 76,8% |
| S03 căn hộ bán: tin · view | 4.213 · 1.607 (38,1%) | 4.387 · 1.686 (38,4%) |
| S03 căn hộ bán: hướng · nội thất · pháp lý | 3,9% · 24,9% · 11,9% | 3,9% · 24,9% · 11,8% |

Khớp: tỉ lệ view lệch tối đa 0,3 điểm, lệch cột 0 ở cả hai; số đếm cao hơn 2–4% theo lượng tin mới (máy thu mới hơn bản chép chừng
một ngày: S06 căn hộ bán +268 tin, S03 +174). Không có ô nào phải dừng.

Phần cloud (`docs/ops/cloud-schema-catchup-2026-12-02-huong-view.sql` rồi lượt sync thường) chưa chạy: giám sát báo Mạnh trước khi chạy.

## Kết quả áp cloud

Mạnh cho chạy, gõ ở phiên giám sát 10/12, giám sát chuyển nguyên văn: «CG12 lọc hướng view nội thất: cho chạy phần cloud» (cùng lời
Hỏi-2 ở Cổng Phạm vi 02/12 trong sổ quyết định). Trước khi chạy đã soát tệp `docs/ops/cloud-schema-catchup-2026-12-02-huong-view.sql`:
một câu `ALTER TABLE sale_offers ADD COLUMN IF NOT EXISTS "view" text[]`, không xoá, không ghi dữ liệu.

- Trước áp: `public.sale_offers` 199.239 dòng, chưa có cột `view`.
- Áp 2026-12-10 09:41:23Z qua Management API (cách của `docs/ops/cloud-schema-catchup-2026-10-22.md`), trả 0; cột `view` có trên cloud,
  kiểu `text[]`.
- Lượt cloud-sync tự nhiên đầu sau áp (09:45:16Z) đỏ ở bước stage vì Management API trả 429 «Too Many Requests», không phải vì cột
  mới; lượt kế (bắt đầu 10:08:03Z, run `20261210100803-652f3d`) xong 10:17:25Z, «leak gate PASS», 199.392 dòng `sale_offers`, không
  còn dòng «lệch schema» cho `sale_offers.view`. Không gọi tay lượt nào.

Đếm trên cloud ngay sau lượt đó (10:17Z), cạnh số máy thu lúc áp 170 (05:10Z):

| Số | Máy thu | Cloud |
|---|---:|---:|
| Tin có `view` S03 bán · thuê dài hạn | 1.888 · 545 | 1.923 · 548 |
| Tin có `view` S06 bán · thuê dài hạn | 4.551 · 5.156 | 4.587 · 5.190 |
| S06 căn hộ bán: tin · view | 14.384 · 3.702 (25,7%) | 14.503 · 3.731 (25,7%) |
| S03 căn hộ bán: tin · view | 4.387 · 1.686 (38,4%) | 4.441 · 1.717 (38,7%) |

Khớp: tỉ lệ view lệch tối đa 0,3 điểm; số đếm cloud cao hơn chừng 1% vì máy thu đã nạp thêm tin trong năm giờ giữa hai lần đếm.
Lùi: `ALTER TABLE public.sale_offers DROP COLUMN IF EXISTS "view";` (màn dò cột, vắng cột thì ẩn ô lọc view — AC-7).
