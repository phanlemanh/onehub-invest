# Hồ sơ áp GT19 căn giá tốt không lặp căn

Áp sau khi PR gộp, từ `main` ở checkout chính, theo chữ ký Cổng Bằng chứng. Việc áp lên DB máy thu và việc thêm cột trên cloud là **hai việc riêng**: chữ ký chỉ phủ việc thứ nhất.

**Trạng thái: ĐÃ ÁP lên DB máy thu 27/12, 20:56–20:57 giờ VN (nhật ký `docs/ops/nhat-ky-ap/2026-12-27-gt19-can-gia-tot-khong-lap-can.md`). Cột trên cloud đã thêm 21:58 cùng ngày, theo lời riêng của Mạnh. Số ở cột «Bản chép» đo trưa 27/12 ở M5, trên bản chép DB máy thu có lượt xếp hạng 07:07 sáng cùng ngày.**

## 0. Điều kiện trước khi bắt đầu

| Điều kiện | Ai lo |
|---|---|
| Mạnh ký Cổng Bằng chứng GT19 | Mạnh |
| PR đã gộp, checkout chính đã kéo `main`, `pipeline/` không sửa dở | phiên áp |
| App ở máy thu đang chạy mã của `main` có GT19. Chưa phải thì bước mở `/ops/deals` ở mục 4 chưa kiểm được; các số đếm bằng lệnh vẫn đúng | phiên áp |
| Khoá máy thu mang tên phiên áp, không lượt nạp hay lượt xếp hạng nào đang chạy | giám sát |

Bước xếp hạng ở `main` chạy được cả khi chưa có cột (in «chưa áp 189 — bỏ nhóm cùng căn»), nên gộp trước rồi áp sau không làm hỏng lượt nào.

## 1. Sao lưu trước

Bảng hạng được dựng lại ở mỗi lượt, nên chỉ cần sao lưu đúng bảng ấy:

```bash
docker exec -e PGPASSWORD=oneinvest one-invest-db pg_dump -U oneinvest -h localhost -d oneinvest -t offer_price_rank > "$HOME/onehub-backups/gt19-offer-price-rank-truoc.sql"
```

Tệp phải khác rỗng và có dòng `COPY public.offer_price_rank`.

## 2. Lệnh áp

```bash
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -v ON_ERROR_STOP=1 < db/migrations/189_ma_nhom_cung_can.sql
```

```bash
node pipeline/xep-hang-gia.mjs
```

Migration chỉ thêm một cột trống, áp lại được. Bước xếp hạng là bước ba lượt nạp hằng ngày vẫn chạy; không cần dừng lịch nào.

## 3. Số chạy thử

| Số | Đo 26/12 trên DB máy thu, chỉ đọc | Bản chép ở M5, 27/12 | Sau khi áp |
|---|---|---|---|
| Tin bán S03 trên màn | 718 | 716 | 701 |
| Dòng bán S03 trên màn | 543 | 541 | 532 |
| Dòng / tin | 75,6% | 75,6% | 75,9% |
| Số nhóm có từ hai tin trên màn | 94 | 95 | 91 |
| Số nhóm trong bảng hạng, kể cả tin không lên màn | không đếm | 111, gồm 314 tin | 108, gồm 308 tin |
| Thời gian thêm của bước xếp hạng | khoảng 2 giây | 4,9–6,4 giây, trần 10 giây | 8,1 giây |

Đọc tay cả 111 nhóm, hai trợ lý đọc riêng: không cặp nào là khác căn; 4 và 3 nhóm chưa chắc, cận trên 95% là 8,9% và 7,6% (trần 10%).

Số tin và số nhóm đổi theo ngày; thứ phải khớp là dòng / tin. Số sau khi áp lệch quá 3 điểm phần trăm ở dòng / tin so với bản chép thì dừng và báo, không tự sửa cho khớp.

## 4. Lệnh kiểm sau

```bash
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -At -F ' | ' <<'SQL'
WITH t AS (SELECT h.offer_id, coalesce(h.same_home_group, h.offer_id) AS can FROM offer_price_rank h JOIN sale_offers o USING (offer_id)
  WHERE h.kind = 'sale' AND h.nhan IS NOT NULL AND o.source = 'S03' AND o.last_seen >= now() - interval '45 days' AND h.duoi_trung_vi_pct BETWEEN 5 AND 50)
SELECT count(*) AS tin, count(DISTINCT can) AS dong, round(100.0 * count(DISTINCT can) / count(*), 1) AS phan_tram,
  (SELECT count(*) FROM (SELECT 1 FROM t GROUP BY can HAVING count(*) > 1) x) AS nhom_tren_man,
  (SELECT count(DISTINCT same_home_group) FROM offer_price_rank) AS nhom_trong_bang FROM t;
SQL
```

Rồi mở `/ops/deals` ở máy thu, bấm một dòng ghi từ hai tin: mục «Tin cùng căn» liệt kê đủ số tin ghi trên dòng.

Nhật ký lượt nạp kế phải có dòng `nhóm cùng căn: … (… ms)` và không có dòng `CẢNH BÁO nhóm cùng căn hỏng`.

## 5. Cách lùi

```bash
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -v ON_ERROR_STOP=1 < db/migrations/lui/lui-189.sql
```

- Màn về mỗi tin một dòng ngay, không cần triển khai lại app, và giữ nguyên qua các lượt xếp hạng sau.
- Không mất dữ liệu gốc: mã nhóm được tính lại từ tin và bài ở mỗi lượt.
- **Xoá trắng cột không phải là lùi.** Nó chỉ giữ được tới lượt xếp hạng kế, lượt ấy điền lại.

## 6. Việc riêng: thêm cột trên cloud

**Chữ ký Cổng Bằng chứng không phủ việc này. Cần lời riêng của Mạnh, nêu đích danh tệp dưới đây.**

- Tệp: `docs/ops/cloud-schema-catchup-2026-12-27-ma-nhom-cung-can.sql`, đúng một lệnh thêm cột trống trên Supabase.
- Thứ tự: áp máy thu, xem trọn một lượt nạp, rồi mới xin lời cho cloud.
- Khi cloud chưa có cột: màn Ops trên cloud chạy như hôm nay, chưa gom; mỗi lượt đẩy in một dòng «lệch schema: cloud thiếu cột offer_price_rank.same_home_group — cột này không gửi». Đó là nhắc, không phải lỗi.
- Khi cloud có cột: lượt đẩy kế tự mang mã nhóm sang, không sửa `sync-cloud.mjs`. Giá trị chỉ là mã tin.
- Lùi trên cloud: bỏ đúng cột ấy, cũng cần lời riêng.
