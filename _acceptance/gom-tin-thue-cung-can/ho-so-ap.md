# Hồ sơ áp GT21 gom tin thuê cùng căn

Gộp chính là áp: không migration, không lệnh ghi riêng. Từ lúc checkout chính kéo `main` có PR này, lượt nạp S03 kế tiếp chạy bước xếp hạng bằng luật mới và ghi lại cột `offer_price_rank.same_home_group`. Chữ ký Cổng Bằng chứng phủ việc ấy.

**Trạng thái: chưa áp.**

## 0. Điều kiện trước khi bắt đầu

| Điều kiện | Ai lo |
|---|---|
| Mạnh ký Cổng Bằng chứng của cả GT21 và GT19 (GT19 chấm lại vòng 2) | Mạnh, phiên áp |
| Sao lưu ở mục 1 xong **trước khi** checkout chính kéo `main` | phiên áp |
| Khoá máy thu mang tên phiên áp, không lượt nạp hay lượt xếp hạng nào đang chạy | giám sát |

## 1. Sao lưu trước

Bảng hạng được dựng lại ở mỗi lượt, nên chỉ sao lưu đúng bảng ấy:

```bash
docker exec -e PGPASSWORD=oneinvest one-invest-db pg_dump -U oneinvest -h localhost -d oneinvest -t offer_price_rank > "$HOME/onehub-backups/gt21-offer-price-rank-truoc.sql"
```

Tệp phải khác rỗng và có dòng `COPY public.offer_price_rank`.

## 2. Lệnh áp

Gộp PR, kéo `main` ở checkout chính, rồi chạy bước xếp hạng ngay thay vì chờ lượt nạp kế:

```bash
git -C ~/dev/onehub-invest pull --ff-only origin main
```

```bash
node pipeline/xep-hang-gia.mjs
```

## 3. Số chạy thử

| Số | Đo 30/12 trên DB máy thu, luật lúc duyệt phạm vi | Bản chép ở M5 (tin tới 30/12, đo 13:14 ngày 02/01), luật sẽ áp | Sau khi áp |
|---|---|---|---|
| Tin thuê S03 trên màn | 1.788 | 1.675 | |
| Dòng thuê S03 trên màn | 1.679 (93,9%) | 1.579 (94,3%) | |
| Tin bán S03 trên màn | 720 | 706 | |
| Dòng bán S03 trên màn | 527 (73,2%) | 526 (74,5%) | |
| Dòng lặp có bằng chứng, thuê và bán | 0 và 0 | 0 và 0 | |
| Thời gian thêm của bước xếp hạng | chưa đo | 7,9 giây, trần 15 giây | |

Màn chỉ tính tin thấy trong 45 ngày, nên trên cùng một bản chép số tin vẫn giảm theo từng giờ; thứ phải khớp là dòng trên tin. Sau khi áp mà dòng trên tin lệch quá 3 điểm phần trăm so với bản chép thì dừng và báo, không tự sửa cho khớp.

## 4. Lệnh kiểm sau

```bash
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -At -F ' | ' <<'SQL'
WITH t AS (SELECT h.kind, h.offer_id, coalesce(h.same_home_group, h.offer_id) AS can FROM offer_price_rank h JOIN sale_offers o USING (offer_id)
  WHERE h.nhan IS NOT NULL AND o.source = 'S03' AND o.last_seen >= now() - interval '45 days' AND h.duoi_trung_vi_pct BETWEEN 5 AND 50)
SELECT kind, count(*) AS tin, count(DISTINCT can) AS dong, round(100.0 * count(DISTINCT can) / count(*), 1) AS phan_tram FROM t GROUP BY kind ORDER BY kind;
SQL
```

Nhật ký của bước xếp hạng phải có ba dòng `ảnh để gom`, `nhóm cùng căn`, `nhóm tin thuê` và không có dòng `CẢNH BÁO` nào.

Ô «Dòng lặp có bằng chứng» không đo trên DB máy thu, vì phép đếm chỉ nhận DB riêng của lượt. Sau khi áp và chép DB sang M5 (bước bắt buộc sau mọi lượt áp), chạy ở M5:

```bash
bash _acceptance/gom-tin-thue-cung-can/probes/dem-that.sh
```

Đạt khi cả hai mục in «0 dòng lặp có bằng chứng».

Rồi mở `/ops/deals` mục Thuê ở máy thu, bấm một dòng ghi từ hai tin: mục «Tin cùng căn» liệt kê đủ số tin ghi trên dòng.

## 5. Cách lùi

Hoàn lại commit gộp bằng một PR, kéo `main`, chạy lại `node pipeline/xep-hang-gia.mjs`. Nhóm tin bán về đúng như trước, mọi mã nhóm của tin thuê biến mất ngay ở lượt ấy; phép đo E8 chạy đúng đường này trên bản chép.

- Không mất dữ liệu gốc: mã nhóm được tính lại từ tin, bài và ảnh ở mỗi lượt.
- **Nạp lại bản sao lưu hay xoá trắng cột không phải là lùi**: lượt xếp hạng kế điền lại.

## 6. Cloud

Không việc riêng nào. Cột đã có trên cloud từ GT19, lượt đẩy thường mang mã nhóm sang. Giá trị chỉ là mã tin.
