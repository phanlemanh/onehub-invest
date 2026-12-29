# Áp NB2 ghi ai lưu nhãn, model, nấc lên DB máy thu — năm thứ cho lời áp (ROADMAP §3 mục 50)

Chữ ký Cổng Bằng chứng của hồ sơ này kèm lời áp lên **DB máy thu** (`oneinvest`): migration 188 (chín cột mới ở bảng nhãn, ba bảng của lớp chờ), rồi
ghi xuất xứ cho nhãn cũ theo sổ gắn nhãn. Không ô nhãn, căn cứ, người gắn hay giờ lưu nào đổi. **Cloud:** không có gì lên cloud.

**Điều kiện trước, đủ cả ba:**

1. PR của NB2 đã gộp; checkout chính vừa kéo `main`.
2. Giữ khoá `s4` do giám sát cấp cho bước áp.
3. Áp ngay sau khi kéo. Nhãn lưu trong khoảng giữa vẫn vào được nhưng ra «không rõ», và không sửa lại được.

Mọi lệnh chạy ở `~/dev/onehub-invest`. Đặt một lần cho cửa sổ lệnh:

```bash
export DATABASE_URL=postgres://oneinvest:oneinvest@localhost:5433/oneinvest
```

## 1. Sao lưu trước

Ba bảng nhãn, tệp lùi, và ảnh chụp các cột cũ để so sau khi áp:

<!-- <<<SAO-LUU -->
```bash
mkdir -p ~/onehub-backups/db && cp db/migrations/lui/lui-188.sql ~/onehub-backups/db/lui-188.sql && docker exec -e PGPASSWORD=oneinvest one-invest-db pg_dump -U oneinvest -h localhost -t eval_label_items -t eval_labels -t eval_label_reasons oneinvest > ~/onehub-backups/db/truoc-nb2-$(date -u +%Y%m%dT%H%M%SZ).sql && ls -la ~/onehub-backups/db/truoc-nb2-*.sql && node _acceptance/xuat-xu-nhan-lop-cho/rang/kiem-ap.mjs chup ~/onehub-backups/db/truoc-nb2.json
```
<!-- SAO-LUU>>> -->

Tệp sao lưu phải khác 0 byte.

## 2. Lệnh áp

Migration trước, rồi ghi nhãn cũ: một lượt chạy thử tự hoàn tác, sau đó mới ghi thật. Tệp rút gọn nằm ngoài kho ở Mac mini, băm đã ghim trong lệnh.

<!-- <<<AP -->
```bash
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -v ON_ERROR_STOP=1 < db/migrations/188_xuat_xu_nhan.sql && node pipeline/label-xuat-xu-ghi.mjs --tep ~/.local/share/onehub/nb2/xuat-xu-rut-gon.csv --bam 737ecb36609b068321f1b0dab8a857566ee9b22354fbd00c1607cfae72b995f2 && node pipeline/label-xuat-xu-ghi.mjs --tep ~/.local/share/onehub/nb2/xuat-xu-rut-gon.csv --bam 737ecb36609b068321f1b0dab8a857566ee9b22354fbd00c1607cfae72b995f2 --ghi
```
<!-- AP>>> -->

Dừng ở migration thì DB không đổi gì. Dừng ở bước ghi nhãn cũ thì cột và bảng mới đã có, không dòng nhãn nào đổi, app vẫn chạy: báo dòng nó in, để giám sát quyết
chạy lại bước ghi hay lùi theo mục 4.

## 3. Số chạy thử

<!-- <<<SO -->
Đo trên bản chép DB máy thu ở M5, chiều 27/12: 750 thẻ có nhãn, 10390 dòng nhãn.

- máy lưu 564 thẻ · người lưu 134 thẻ · không rõ 52 thẻ · 9492 dòng đổi
- giờ duyệt: 105 thẻ máy lưu có giờ, 459 để rỗng; 134 thẻ người lưu lấy giờ lưu
- chạy lại lần hai: 0 dòng đổi; cột cũ không đổi

Lúc áp thật, số thẻ «không rõ» và số dòng nhãn có thể lớn hơn vì người gắn vẫn đang lưu; hai số 564 và 134 thì phải đúng.
<!-- SO>>> -->

## 4. Cách lùi

Chạy khi Mạnh gõ lời lùi. Còn lô chờ hay nhãn sinh từ lô thì lệnh tự dừng và nêu số: trả hoặc rút các lô ấy trước. App chạy được cả trước lẫn sau khi lùi.

<!-- <<<LUI -->
```bash
docker exec -e PGPASSWORD=oneinvest one-invest-db pg_dump -U oneinvest -h localhost -t eval_labels -t 'eval_label_batches' -t 'eval_label_pending*' oneinvest > ~/onehub-backups/db/truoc-lui-nb2-$(date -u +%Y%m%dT%H%M%SZ).sql && docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -v ON_ERROR_STOP=1 < ~/onehub-backups/db/lui-188.sql
```
<!-- LUI>>> -->

Nhãn ở lại đủ. Mất xuất xứ của nhãn lưu sau khi áp, chỉ còn trong tệp sao lưu vừa tạo; xuất xứ nhãn cũ ghi lại được bằng lệnh ở mục 2.

## 5. Lệnh kiểm sau

<!-- <<<KIEM -->
```bash
node _acceptance/xuat-xu-nhan-lop-cho/rang/kiem-ap.mjs so ~/onehub-backups/db/truoc-nb2.json
```
<!-- KIEM>>> -->

Dòng cuối phải mở đầu bằng «khớp», thoát 0. Lệch thì DỪNG và báo, không tự sửa cho khớp. Sau đó lưu một thẻ thật ở màn gắn nhãn rồi chạy lại lệnh trên: nhãn mới 1 thẻ, 0 thẻ không rõ.
