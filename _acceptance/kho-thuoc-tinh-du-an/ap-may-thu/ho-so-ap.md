# Áp DA15 lên DB máy thu — năm thứ cho lời áp (ROADMAP §3 mục 50)

Chữ ký Cổng Bằng chứng kèm lời áp đúng những gì dưới đây lên DB máy thu (`oneinvest` :5433): migration **162**. Lệnh kế thừa chủ đầu
tư chỉ chạy chế độ đếm; ghi thật để DA16. Không DDL cloud. Dòng nút Ecopark trên cloud mất `legal_note` ở lượt sync thường kế tiếp vì
`asset_nodes` vốn đi cloud.

Điều kiện: PR đã gộp, checkout chính đã kéo `main`, migration 131 và 138 đã áp. Áp từ `main`, ngoài lượt nạp S03. Sau khi áp 162,
không áp lại 082, 096, 113, 117, 131 (các tệp ấy trả thân hàm và CHECK cũ); cần áp lại thì áp 162 ngay sau.

## 1. Lệnh áp

```bash
cd ~/dev/onehub-invest
P(){ docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -v ON_ERROR_STOP=1 -q -At; }
P < db/migrations/162_kho_thuoc_tinh_du_an.sql
P < db/migrations/162_kho_thuoc_tinh_du_an.sql   # lần hai phải sạch
(cd pipeline && node ke-thua-chu-dau-tu.mjs)      # chỉ đếm
```

## 2. Số chạy thử

CHƯA CHẠY. Điền từ `probes/ap-thu-ban-chep.sh` trên bản chép DB máy thu, cạnh số chờ: 0 phát biểu nút, 738 dòng
`v_project_attributes` (hoặc đúng số nút đang dùng lúc áp), 1 → 0 `legal_note`, kế thừa 0, phát biểu cũ không đổi.

## 3. Sao lưu trước

```bash
bash scripts/db-sao-luu.sh
```

Trước khi áp, in thêm kết quả `kiem-sau.sql` phần đếm phát biểu để có số so (`bam_phat_bieu_cu`):

```bash
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -At -c "SELECT count(*), md5(string_agg(md5(f::text), '' ORDER BY id)) FROM field_assertions f WHERE resource_name NOT IN ('Subdivision', 'Complex')"
```

## 4. Cách lùi

```bash
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -v ON_ERROR_STOP=1 -1 < _acceptance/kho-thuoc-tinh-du-an/ap-may-thu/lui-162.sql
```

Chưa có dòng nút: lược đồ, `meta`, `ref_lookup` về như trước. Đã có dòng nút hay trường mới: rút các dòng ấy, giữ ba CHECK và
`ref_lookup` (phát biểu chỉ thêm, không xoá được).

## 5. Lệnh kiểm sau

```bash
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -At < _acceptance/kho-thuoc-tinh-du-an/ap-may-thu/kiem-sau.sql
```

Chờ: `phat_bieu_nut=0`, `legal_note=0`, `audit_legal_note=1`, `dong_view` = `nut_dang_dung`, `o_co_gia_tri=0`; `bam_phat_bieu_cu` bằng
số đo ở mục 3 nếu không có lượt nạp xen giữa. Lệch thì dừng và báo, không tự sửa cho khớp.
