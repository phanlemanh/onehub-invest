# Áp GT22 tin S03 ngừng rao lên DB máy thu

Chữ ký Cổng Bằng chứng của hồ sơ này kèm lời áp lên **DB máy thu**: hai migration 085 và 192 trong một giao dịch, rồi một lượt trạng thái và một lượt
chấm hạng. Không xoá dòng nào. **Cloud:** không lệnh riêng nào; lượt đẩy thường mang số mới sang.

**Trạng thái: chưa áp.**

**Điều kiện trước:** PR của GT22 đã gộp, checkout chính vừa kéo `main`, giữ khoá `s4` do giám sát cấp cho bước áp, không lượt nạp hay chấm hạng nào đang chạy.

Mọi lệnh chạy ở `~/dev/onehub-invest`. Đặt một lần cho cửa sổ lệnh:

```bash
export GT22_DB=oneinvest DATABASE_URL=postgres://oneinvest:oneinvest@localhost:5433/oneinvest GT22_CHUP=$HOME/onehub-backups/db/truoc-gt22.json
```

## 1. Sao lưu trước

Sao lưu trọn DB:

```bash
bash scripts/db-sao-luu.sh
```

Chụp số ngay trước khi áp. Lệnh tính sẵn tập tin phải ngừng rao, để mục 5 so:

<!-- <<<CHUP -->
```bash
node _acceptance/tin-s03-ngung-rao/rang/kiem-ap.mjs chup "$GT22_CHUP"
```
<!-- CHUP>>> -->

## 2. Lệnh áp

Hai migration trong một giao dịch: 192 lỗi thì 085 cũng không vào.

<!-- <<<AP -->
```bash
cat db/migrations/085_ngung_rao_khong_thay_lai.sql db/migrations/192_ngung_rao_chi_s03.sql | docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d "$GT22_DB" -q -v ON_ERROR_STOP=1 -1 -f -
```
<!-- AP>>> -->

Rồi chạy hai bước, không chờ tác vụ mỗi giờ:

<!-- <<<CHAY -->
```bash
node pipeline/trang-thai-chao.mjs && node pipeline/xep-hang-gia.mjs
```
<!-- CHAY>>> -->

Lệnh nào thoát khác 0 thì DỪNG, chạy mục 4 rồi báo.

## 3. Số chạy thử

CHƯA ĐO.

Số trên màn tính theo 45 ngày ở Ops và 30 ngày ở Invest kể từ lúc đo, nên trôi theo giờ. Thứ phải khớp khi áp là mục 5, so với số chụp ngay trước khi áp.

## 4. Cách lùi

Dừng ở bước nào cũng chạy được. Lệnh bỏ ngưỡng ngày của S03, nên lượt trạng thái kế rút mọi phát biểu của luật và tin về đang rao:

<!-- <<<LUI -->
```bash
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d "$GT22_DB" -q -v ON_ERROR_STOP=1 -f - < db/migrations/lui/lui-192.sql && node pipeline/trang-thai-chao.mjs && node pipeline/xep-hang-gia.mjs
```
<!-- LUI>>> -->

Lịch sử trạng thái của tin giữ cả hai lần đổi, gỡ rồi chào lại. Lùi riêng mã thì hoàn lại PR; mã cũ chạy được trên DB đã áp, nhưng bước trạng thái bản cũ
quá giờ ở lượt ghi đầu, nên lùi DB trước.

## 5. Lệnh kiểm sau

<!-- <<<KIEM -->
```bash
node _acceptance/tin-s03-ngung-rao/rang/kiem-ap.mjs so "$GT22_CHUP"
```
<!-- KIEM>>> -->

Dòng cuối phải mở đầu bằng «khớp», thoát 0. Lệch thì DỪNG và báo, không tự sửa cho khớp. Áp xong thì chép DB sang M5 để bộ chấm ở đó thấy luật mới.
