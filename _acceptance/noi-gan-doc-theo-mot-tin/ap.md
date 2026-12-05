# Tờ áp — NG1 noi-gan-doc-theo-mot-tin

Chạy SAU khi PR gộp, từ checkout chính ở `main`, theo chữ ký Cổng Bằng chứng. Chỉ máy thu; cloud không đổi gì (đã là bảng, không DDL
cloud). Lệch số thì dừng và báo, không tự sửa cho khớp.

## Lệnh áp

Đúng thứ tự, không chen bước khác giữa chừng:

1. **áp migration** (đổi view 148 thành `v_offer_registry_link`, dựng bảng `offer_registry_link`, hàm làm tươi; tự làm tươi lần đầu):

```bash
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -v ON_ERROR_STOP=1 < db/migrations/166_gan_tin_bang_tinh_san.sql
```

2. **làm tươi lần đầu** — migration đã gọi một lần ở cuối; gọi lại một lần để đo, kết quả phải `(0, 0, 0)` nếu đầu vào không đổi:

```bash
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -At -c "SELECT * FROM lam_tuoi_offer_registry_link()"
```

3. **lệnh kiểm sau** — mục «Lệnh kiểm sau» bên dưới.

4. **cloud-sync kế** — lượt launchd kế (`cloud-sync`, khoảng 15′) chạy bước `lam-tuoi-gan-tin` trước `sync-cloud`; nhật ký
   `pipeline/logs/cloud-sync.log` có dòng `lam-tuoi-gan-tin: them N · sua N · xoa N · <giây> s`. Không cần lệnh riêng.

## Số chạy thử

Trên bản chép DB máy thu (E5, `probes/may-thu.sh mot-tin`): thời gian áp, thời gian lần làm tươi đầu (trần 60 s), số dòng bảng = số dòng
view, `EXCEPT` hai chiều = 0, một lời gọi `postAndRegistryNames` < 300 ms (p50/p95/max). Số thật điền từ bản ghi chấm vòng chấm.

Thời lượng một lần làm tươi trên bản chép DB máy thu (GS phán 05/12, đo trong lượt s4 của P3 cùng ca CG16-AC-1, bằng
`probes/may-thu.sh mot-tin`): **chưa đo** — điền số giây và giờ máy khi đo. Bước này chạy mỗi lượt cloud-sync; ngưỡng 20 s ở Known limits
của hợp đồng quyết có phải chuyển bước vào nhóm phụ khi HT10 sang nhịp 2′.

## Sao lưu trước

Định nghĩa view hôm nay (bảng là dữ liệu suy ra, không sao dữ liệu):

```bash
mkdir -p .acceptance-runs/noi-gan-doc-theo-mot-tin && docker exec -e PGPASSWORD=oneinvest one-invest-db pg_dump -U oneinvest -h localhost -d oneinvest -s -t offer_registry_link > .acceptance-runs/noi-gan-doc-theo-mot-tin/offer_registry_link-truoc-ap.sql
```

## Cách lùi

```bash
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -v ON_ERROR_STOP=1 < _acceptance/noi-gan-doc-theo-mot-tin/lui.sql
```

Lùi xong: `offer_registry_link` lại là view (thân 148), hàm vắng; bước `lam-tuoi-gan-tin` của cloud-sync in «bỏ qua» và thoát 0.

## Lệnh kiểm sau

```bash
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -At <<'SQL'
SELECT relkind FROM pg_class WHERE oid = 'offer_registry_link'::regclass;            -- r
SELECT (SELECT count(*) FROM offer_registry_link) = (SELECT count(*) FROM v_offer_registry_link);   -- t
SELECT count(*) FROM (SELECT * FROM offer_registry_link EXCEPT SELECT * FROM v_offer_registry_link) a;  -- 0
SELECT count(*) FROM (SELECT * FROM v_offer_registry_link EXCEPT SELECT * FROM offer_registry_link) a;  -- 0
SELECT obj_description('offer_registry_link'::regclass, 'pg_class');                 -- nguồn v_offer_registry_link; làm tươi <giờ>
SQL
node pipeline/lam-tuoi-gan-tin.mjs --tuoi
node pipeline/scripts/do-gan-tin-cloud.mjs --chi-may-thu --doi-chieu
```

Thêm một lời gọi trang tin trên máy thu (`/vn/listing/<id>` của một tin có toà) trả trong dưới 1 s.
