# Áp NB6 danh tính riêng cho trợ lý gắn nhãn: thử khoá trên máy thu

Chữ ký Cổng Bằng chứng của hồ sơ này kèm lời áp lên **DB máy thu**: cấp một khoá thử, nộp thử một lô phải bị từ chối, rồi thu hồi khoá. Không migration, không lô
nào vào lớp chờ, không nhãn nào đổi. **Cloud:** không có gì lên cloud. **Khoá dùng thật** cấp vào ngày Mạnh ký ô nấc 2 đầu tiên, không cấp ở đây.

**Điều kiện trước:** PR của NB6 đã gộp, checkout chính vừa kéo `main`, và giữ khoá `s4` do giám sát cấp cho bước áp.

Mọi lệnh chạy ở `~/dev/onehub-invest`. Đặt một lần cho cửa sổ lệnh:

```bash
export DATABASE_URL=postgres://oneinvest:oneinvest@localhost:5433/oneinvest
```

## 1. Sao lưu trước

Việc này không sửa hay xoá dòng nào đang có, nên bản sao lưu là ảnh chụp số đếm và băm bảng nhãn để so sau khi áp.

<!-- <<<SAO-LUU thoat=0 -->
```bash
mkdir -p ~/onehub-backups/db && node _acceptance/danh-tinh-rieng-tro-ly-gan-nhan/rang/kiem-ap.mjs chup ~/onehub-backups/db/truoc-nb6.json
```
<!-- SAO-LUU>>> -->

## 2. Lệnh áp

Chạy lần lượt sáu lệnh. Lệnh ra khác điều ghi ở đây thì DỪNG, chạy mục 4 rồi báo.

Cấp khoá thử. Khoá ghi vào tệp ở `~/.oneinvest`, không hiện trên màn:

<!-- <<<AP-CAP thoat=0 -->
```bash
node scripts/cap-token-may.mjs --name tro-ly-gan-nhan-thu --scope labels:submit
```
<!-- AP-CAP>>> -->

Dựng lô thử từ một thẻ có thật, mọi ô «không nêu»:

<!-- <<<AP-LO thoat=0 -->
```bash
node _acceptance/danh-tinh-rieng-tro-ly-gan-nhan/rang/lo-thu.mjs ~/onehub-backups/db/nb6-lo-thu.json
```
<!-- AP-LO>>> -->

Nộp. Phải bị từ chối (400) với câu «ô chưa được ký nấc 2», thoát 1: khoá được nhận, còn lô bị chặn vì chưa ô nào được ký:

<!-- <<<AP-NOP thoat=1 -->
```bash
(cd app && node --import tsx scripts/nop-lo-nhan.ts --tep ~/onehub-backups/db/nb6-lo-thu.json --khoa ~/.oneinvest/tro-ly-gan-nhan-thu.token)
```
<!-- AP-NOP>>> -->

Thu hồi khoá:

<!-- <<<AP-THU-HOI thoat=0 -->
```bash
node scripts/cap-token-may.mjs --thu-hoi tro-ly-gan-nhan-thu
```
<!-- AP-THU-HOI>>> -->

Nộp lại đúng lô ấy. Phải bị từ chối (401), thoát 1:

<!-- <<<AP-NOP-LAI thoat=1 -->
```bash
(cd app && node --import tsx scripts/nop-lo-nhan.ts --tep ~/onehub-backups/db/nb6-lo-thu.json --khoa ~/.oneinvest/tro-ly-gan-nhan-thu.token)
```
<!-- AP-NOP-LAI>>> -->

Xoá tệp khoá thử và tệp lô thử:

<!-- <<<AP-DON thoat=0 -->
```bash
rm -f ~/.oneinvest/tro-ly-gan-nhan-thu.token ~/onehub-backups/db/nb6-lo-thu.json
```
<!-- AP-DON>>> -->

## 3. Số chạy thử

Đo trên DB dùng một lần ở M5, chạy đúng các lệnh của tờ này:

<!-- <<<SO -->
1 khoá thử đã thu hồi, có giờ dùng · 0 khoá nộp nhãn còn hiệu lực · 0 lô thêm · 0 nhãn máy lưu thêm · 0 dòng sổ nộp lô thêm
<!-- SO>>> -->

## 4. Cách lùi

Dừng ở bước nào cũng chạy được lệnh này: thu hồi khoá thử nếu còn hiệu lực, xoá tệp khoá và tệp lô. Lùi mã thì hoàn lại PR; app chạy như trước NB6.

<!-- <<<LUI thoat=0 -->
```bash
node scripts/cap-token-may.mjs --thu-hoi tro-ly-gan-nhan-thu; rm -f ~/.oneinvest/tro-ly-gan-nhan-thu.token ~/onehub-backups/db/nb6-lo-thu.json
```
<!-- LUI>>> -->

## 5. Lệnh kiểm sau

<!-- <<<KIEM thoat=0 -->
```bash
node _acceptance/danh-tinh-rieng-tro-ly-gan-nhan/rang/kiem-ap.mjs so ~/onehub-backups/db/truoc-nb6.json
```
<!-- KIEM>>> -->

Dòng đầu phải đúng như mục 3, dòng cuối mở đầu bằng «khớp», thoát 0. Lệch thì DỪNG và báo, không tự sửa cho khớp.
