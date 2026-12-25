# Áp BT7 hàng việc chạy bóng cho S06 lên DB máy thu — năm thứ cho lời áp (ROADMAP §3 mục 50)

Chữ ký Cổng Bằng chứng của hồ sơ này kèm lời áp hai việc lên **máy thu**: migration 185 vào DB `oneinvest` :5433 (thêm hai bảng mới `work_batches`, `work_items`, không
chạm bảng nào có sẵn), rồi bật công tắc chạy bóng. **Cloud:** không có gì lên cloud.

**Không thuộc lời áp này:** không cài, không gỡ, không khởi động lại lịch nào; lịch `com.oneinvest.so-luot-chay` đã cài từ BT5, tự dùng mã mới. Không đổi lệnh hằng ngày của S06.
Khối LUI bỏ hai bảng cùng mọi quyết định đã ghi, là xoá dữ liệu, nên cần **lời riêng của Mạnh**; tắt bóng thì không cần.

**Điều kiện trước, đủ cả ba:**

1. PR của BT7 đã gộp bằng merge commit; squash làm mất hai sha trong `diff-vong.json`.
2. Checkout chính đã kéo `main`. Trước khi áp, lịch 15 phút in «hàng việc bóng: đang tắt» và nạp sổ như cũ.
3. Giữ khoá `s4` do giám sát cấp cho bước áp.

## 1. Lệnh áp

Mọi lệnh chạy ở `~/dev/onehub-invest`, sau mục 3. Đặt một lần cho cửa sổ lệnh:

```bash
export DATABASE_URL=postgres://oneinvest:oneinvest@localhost:5433/oneinvest
```

<!-- <<<AP -->
```bash
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -v ON_ERROR_STOP=1 < db/migrations/185_hang_viec.sql && node pipeline/hang-viec/bong.mjs --thu
```
<!-- AP>>> -->

`--thu` không ghi gì: in «chưa có mốc đo» và quyết định dự kiến của đợt S06 gần nhất. Xem dãy vùng và «5 bước chế biến» có đúng như lượt gần nhất không, rồi mới bật:

<!-- <<<BAT -->
```bash
mkdir -p ~/.config/onehub && touch ~/.config/onehub/hang-viec-bong.on
```
<!-- BAT>>> -->

Nhịp 15 phút kế tiếp đặt mốc đo; từ nhịp sau nữa mới quyết. Tắt lúc nào cũng được, không mất dữ liệu, có hiệu lực ở nhịp kế:

```bash
rm -f ~/.config/onehub/hang-viec-bong.on
```

## 2. Số chạy thử

- **Trên lịch sử thật** (bản chép 746 snapshot và log của lệnh cũ từ 21/10 tới 23/12, phép đo E4): 354 đợt, 116 lượt; 115 lượt khớp thứ tự nạp, 1 lượt lệnh cũ hỏng ở bước nạp; 73 trên 73 lượt
  có sổ khớp cả năm bước chế biến; 0 bỏ sót, 0 không rõ; 4 đợt thu tay, 234 đợt bỏ qua. Bộ đếm viết riêng ra cùng số.
- **Trên cụm PostGIS dùng một lần** (phép đo E12): các khối lệnh của tờ này chạy nguyên văn; lược đồ trước khi áp và sau khi lùi giống nhau.
- **Thời gian**: một nhịp đọc trọn manifest và log thật mất khoảng 0,3 giây; trần 20 giây.

## 3. Sao lưu trước

185 chỉ thêm bảng, không đổi dòng nào có sẵn, nên không cần sao lưu dữ liệu. Chép tệp lùi ra ngoài kho, vì lùi mã sẽ gỡ tệp ấy khỏi kho, và giữ ảnh lược đồ:

<!-- <<<SAO-LUU -->
```bash
mkdir -p ~/onehub-backups/db && cp db/migrations/lui/lui-185.sql ~/onehub-backups/db/lui-185.sql
docker exec -e PGPASSWORD=oneinvest one-invest-db pg_dump -U oneinvest -h localhost --schema-only oneinvest > ~/onehub-backups/db/truoc-bt7-$(date -u +%Y%m%dT%H%M%SZ).sql
ls -la ~/onehub-backups/db/lui-185.sql ~/onehub-backups/db/truoc-bt7-*.sql
```
<!-- SAO-LUU>>> -->

Hai tệp phải khác 0 byte.

## 4. Cách lùi

**Nấc một, tắt:** lệnh `rm -f` ở mục 1. Đủ cho mọi ca bóng hỏng, vì bóng không khởi việc nào và sổ lượt chạy luôn nạp trước nó.

**Nấc hai, bỏ hai bảng:** chỉ khi Mạnh gõ lời lùi, vì mọi quyết định đã ghi mất hẳn.

<!-- <<<LUI -->
```bash
rm -f ~/.config/onehub/hang-viec-bong.on
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -v ON_ERROR_STOP=1 < ~/onehub-backups/db/lui-185.sql
```
<!-- LUI>>> -->

Lùi xong, gọi `node pipeline/hang-viec/bong.mjs` thì in «chưa áp 185» và thoát 0. Mã còn ở `main` cũng không sao.

## 5. Lệnh kiểm sau

Chạy sau nhịp đầu (tối đa 15 phút từ lúc bật), rồi sau một ngày, rồi mỗi ngày tới ngày thứ 8:

<!-- <<<KIEM -->
```bash
docker exec -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -Atc "SELECT decision, count(*), count(result) FROM work_batches GROUP BY 1 ORDER BY 1"
node pipeline/hang-viec/bong.mjs --bao-cao
docker exec -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -Atc "SELECT CASE WHEN r.xong < m.moc THEN 'truoc' ELSE 'sau' END, count(*), round(percentile_cont(0.5) WITHIN GROUP (ORDER BY r.giay)::numeric) FROM (SELECT run_key, max(ended_at) AS xong, sum(duration_seconds) AS giay FROM job_step_runs WHERE schedule = 's06-ngay' GROUP BY run_key ORDER BY 2 DESC NULLS LAST LIMIT 28) r, (SELECT min(started_at) AS moc FROM work_batches WHERE decision = 'marker') m WHERE r.xong IS NOT NULL GROUP BY 1 ORDER BY 1 DESC"
```
<!-- KIEM>>> -->

- Câu đầu: sau nhịp đầu có đúng một dòng `marker|1|0`; sau một ngày có thêm `run`.
- `--bao-cao`: thoát 4 «chưa đủ» tới hết ngày thứ 7; thoát 0 là khớp đủ; thoát 1 là có lượt không khớp, lệnh gọi tên lượt ấy: sửa luật, đặt mốc mới bằng
  `node pipeline/hang-viec/bong.mjs --dat-moc "<lý do>"`, đo lại.
- Câu cuối: số giây chế biến S06 trước và sau khi bật, trung vị. Mốc nền đo 24/12: 14 lượt gần nhất từ 619 tới 1.135 giây, trung vị 684. Sau 14 lượt có bóng mà trung vị vượt mốc nền
  20% thì tắt công tắc và báo giám sát.
- Mã lịch 20 hay 21 trong cảnh báo `so-luot-chay` là bóng hỏng hay quá 20 giây; sổ vẫn nạp đủ.

**Hạn giữ dữ liệu.** Hai bảng thêm vài chục dòng mỗi ngày, không tự xoá. Trong 7 ngày sau khi đọc kết luận, chọn một: giao hai bảng cho BT8, hoặc bỏ bằng khối LUI, bằng lời riêng của
Mạnh. Bản chép manifest và log ở `~/.local/share/onehub/log-bt7` (Mac mini, tầng A) xoá sau khi PR gộp; `probes/chep.mjs` dựng lại được từ bản gốc.
