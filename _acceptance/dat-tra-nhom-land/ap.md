# Áp PB44 đất trả nhóm Land lên DB máy thu — năm thứ cho lời áp (ROADMAP §3 mục 50)

Chữ ký Cổng Bằng chứng của hồ sơ này kèm lời áp **một việc** lên DB máy thu (`oneinvest` :5433): migration 184, đổi giá trị chuẩn của một dòng
trong bảng tra `ref_lookup`. Không dòng tin nào bị ghi.

**Chữ ký không phủ:** ghi vào Supabase, đẩy bản API mới lên `vnre.io`, đồng bộ kho công khai. Mỗi việc cần lời riêng của Mạnh. Tới khi có lời, khách API
vẫn nhận `Unimproved Land`.

**Trước khi đẩy bản API 0.3.2 lên `vnre.io`** (Mạnh ký 25/12, thay điều kiện «PB45 số nhà dính tên đường vào `main` trước»): đếm lại trên bản chép DB máy thu mới
ở M5, ngay trước lượt đẩy.

- Phép đếm: `_acceptance/so-nha-dinh-ten-duong/probes/dem-ca.mts` trên nhánh `fix/so-nha-dinh-ten-duong`, commit `d8d8297482c89fe39c766e11c9102eeaea0ce6bf`.
- Lệnh, chạy từ gốc kho của nhánh ấy: `node --import ./data-api/node_modules/tsx/dist/esm/index.mjs _acceptance/so-nha-dinh-ten-duong/probes/dem-ca.mts`
- Thoát 0: không tin nào dính, đẩy được khi đã có lời của Mạnh. Thoát 2: có từ 1 tin dính, **dừng đẩy** và mở lại PB45. Thoát 1: phép đếm hỏng, chưa kết luận được
  nên cũng không đẩy.
- Số lần đo 25/12: 0 tin dính trên 222.862 tin API và 86.691 tin cổng Invest. Bản có mã thoát này mới qua đối chứng trên địa chỉ giả, chưa chạy trên dữ liệu thật.

**Điều kiện trước:** PR đã gộp bằng merge commit (squash làm mất commit đặt phiên bản mà nhật ký API trỏ tới), checkout chính vừa kéo `main`, và giữ khoá `s4`.
Mọi lệnh chạy ở `~/dev/onehub-invest`.

## Thứ tự áp: 184 trước 183

Giám sát chốt 25/12: PB44 gộp trước HT87 trần chung tiền model, nên 184 vào `main` và áp lên DB máy thu **trước** 183. Đã kiểm 25/12, không vướng:

- Mọi chỗ chạy migration (`scripts/ci-db-init.mjs`, `scripts/setup.sh`, `scripts/check-ruler-views.sh`, `scripts/check-supabase-lock.sh`) duyệt các tệp đang
  có theo tên. Không bảng nào ghi số đã áp, không test nào đòi số liền nhau. `main` đã thiếu 31 số từ trước.
- E5 và E10 của vòng chấm 1 dựng DB từ mọi migration của nhánh này, tức là có 184 mà không có 183, và đều xanh.
- 183 (đọc ở nhánh `feat/tran-chung-tien-model`) chỉ chạm `ai_spend`, `ai_model_prices` và đọc `ai_calls`. 184 chỉ chạm một dòng của `ref_lookup`.
  Trên DB máy thu, ba bảng đã có (`ai_spend` thì 183 mới tạo) không có trigger, khoá ngoại, view hay hàm nào. Hai tệp lùi cũng độc lập.

Áp 184 không cần chờ, cũng không thay cho việc áp 183. DB dựng mới sau này chạy 183 rồi 184, kết quả như nhau.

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
