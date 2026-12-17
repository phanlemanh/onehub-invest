# Áp ON19 lên máy thu — năm thứ cho lời áp (ROADMAP §3 mục 50)

Chữ ký Cổng Bằng chứng của hồ sơ này kèm lời áp ĐÚNG một việc: chạy migration `142_so_nhom_tieu_de_mo_ta.sql` lên DB máy thu
(`one-invest-db`). Áp sau khi PR gộp, từ `main` của checkout chính `~/dev/onehub-invest`. **Không áp Supabase**: cột và bảng
mới không nằm trong `CLOUD_ALLOW` của `pipeline/sync-cloud.mjs` hay `pipeline/push-ops-facts.mjs` (probe `probes/ap.mjs` chứng).
Migration chỉ thêm (ba cột mặc định NULL/0, một bảng lịch sử rỗng, ba trigger); không ghi dữ liệu có sẵn.

Lệnh gọi `psql` qua TCP (`-h 127.0.0.1`) trong container: socket trong container hỏng xác thực peer (bài học ZC27).

## Sao lưu trước

```bash
G=$(date -u +%Y%m%dT%H%M%SZ); mkdir -p ~/onehub-backups/db
docker exec -e PGPASSWORD=oneinvest one-invest-db pg_dump -h 127.0.0.1 -U oneinvest -d oneinvest -t collection_units -Fc \
  > ~/onehub-backups/db/collection_units-truoc-142-$G.dump
ls -la ~/onehub-backups/db/collection_units-truoc-142-$G.dump   # tệp phải khác rỗng
```

## Lệnh áp

```bash
cd ~/dev/onehub-invest && git pull --ff-only origin main
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -h 127.0.0.1 -U oneinvest -d oneinvest -v ON_ERROR_STOP=1 \
  < db/migrations/142_so_nhom_tieu_de_mo_ta.sql
```

Áp lại được: chạy lần hai không đổi gì (ca ON19-AC-1 đo trên lược đồ tạm).

## Số chạy thử

Đếm chỉ-đọc trên DB máy thu lúc 2026-11-30T09:57Z, trước 142 (bảng `collection_unit_meta_history` chưa có):

```bash
docker exec -e PGPASSWORD=oneinvest one-invest-db psql -h 127.0.0.1 -U oneinvest -d oneinvest -Atc \
  "SELECT source_code, unit_type, count(*) FROM collection_units GROUP BY 1,2 ORDER BY 1,2"
```

| source_code | unit_type | Số đơn vị |
|---|---|---:|
| S02 | market | 43 |
| S03 | nhom | 57 |
| S05 | nhom | 2 |
| S06 | vung | 6 |

Tổng 108 đơn vị. Kỳ vọng sau áp: vẫn 108 dòng, mọi dòng `meta_version = 0`, `title` và `description` NULL; lịch sử 0 dòng.
Cột cũ (`name`, `note`, `original_name`) không đổi. Lệch → DỪNG và báo, không tự sửa cho khớp.

## Cách lùi

Khối `LUI-142` ở đầu tệp migration (ca ON19-AC-1 chạy chính khối này trên lược đồ tạm):

```bash
cd ~/dev/onehub-invest
sed -n '/^-- <<<LUI-142/,/^-- LUI-142>>>/p' db/migrations/142_so_nhom_tieu_de_mo_ta.sql | sed '1d;$d' | sed 's/^-- \{0,1\}//' \
  | docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -h 127.0.0.1 -U oneinvest -d oneinvest -v ON_ERROR_STOP=1
```

Lùi khi đã có người sửa tiêu đề thì mất tiêu đề, mô tả và lịch sử: bản sao lưu ở mục đầu là bản giữ duy nhất của
`collection_units`. Lịch sử sinh sau áp không nằm trong bản sao lưu — trước khi lùi, dump thêm bảng
`collection_unit_meta_history` nếu nó có dòng.

## Lệnh kiểm sau

```bash
docker exec -e PGPASSWORD=oneinvest one-invest-db psql -h 127.0.0.1 -U oneinvest -d oneinvest -Atc "
  SELECT column_name, data_type, column_default FROM information_schema.columns
   WHERE table_name = 'collection_units' AND column_name IN ('title','description','meta_version') ORDER BY 1;
  SELECT to_regclass('collection_unit_meta_history');
  SELECT tgname FROM pg_trigger WHERE NOT tgisinternal AND tgname IN
    ('collection_units_khoa_ten_goc','collection_unit_meta_history_chi_them','collection_unit_meta_history_khong_truncate') ORDER BY 1;
  SELECT count(*), count(*) FILTER (WHERE meta_version = 0 AND title IS NULL AND description IS NULL) FROM collection_units;
  SELECT count(*) FROM collection_unit_meta_history;"
```

Phải thấy: ba cột (`description text`, `meta_version integer` mặc định 0, `title text`), bảng lịch sử có, ba tên trigger,
`108|108` (hoặc bằng số đếm ngay trước áp), lịch sử `0`. Rồi mở `/ops/source-groups` trên máy thu: sổ vẫn hiện đủ đơn vị.
