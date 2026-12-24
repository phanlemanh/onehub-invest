# Áp PB44 đất trả nhóm Land lên DB máy thu — năm thứ cho lời áp (ROADMAP §3 mục 50)

Chữ ký Cổng Bằng chứng của hồ sơ này kèm lời áp **một việc** lên DB máy thu (`oneinvest` :5433): migration 184, đổi giá trị chuẩn của một dòng
trong bảng tra `ref_lookup`. Không dòng tin nào bị ghi.

**Chữ ký không phủ:** ghi vào Supabase, đẩy bản API mới lên `vnre.io`, đồng bộ kho công khai. Mỗi việc cần lời riêng của Mạnh. Tới khi có lời, khách API
vẫn nhận `Unimproved Land`.

**Điều kiện trước:** PR đã gộp bằng merge commit (squash làm mất commit đặt phiên bản mà nhật ký API trỏ tới), checkout chính vừa kéo `main`, và giữ khoá `s4`.
Mọi lệnh chạy ở `~/dev/onehub-invest`.

## 1. Lệnh áp

```bash
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -v ON_ERROR_STOP=1 < db/migrations/184_loai_hinh_dat_nhom_land.sql
```

## 2. Số chạy thử

`INSERT 0 1` ở lần áp đầu, `INSERT 0 0` khi áp lại. Đo bằng `rang/chay.sh so-tu-vung` trên cụm PostGIS dùng một lần, dựng từ mọi migration. Áp thật in số khác
thì dừng và báo.

## 3. Sao lưu trước

```bash
docker exec -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -At -c "SELECT * FROM ref_lookup WHERE lookup_name = 'property_type' ORDER BY sort_order" | tee ~/.local/share/onehub/ref-lookup-truoc-184.txt
```

Dòng `property_type|land` phải mang `UnimprovedLand`. Khác thì dừng và báo.

## 4. Cách lùi

```bash
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -v ON_ERROR_STOP=1 < db/migrations/lui/lui-184.sql
```

Chỉ lùi DB khi cũng lùi mã, vì sổ từ vựng và bảng tra phải khớp nhau. Lùi không mất dữ liệu nào.

## 5. Lệnh kiểm sau

```bash
DATABASE_URL=postgres://oneinvest:oneinvest@localhost:5433/oneinvest node pipeline/vocab.mjs --check-db
```

Phải in «khớp sổ» và thoát 0. Trước khi áp, lệnh này báo lệch đúng một chỗ: `property_type · land`.
