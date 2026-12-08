# Áp DA15 lên DB máy thu — năm thứ cho lời áp (ROADMAP §3 mục 50)

Chữ ký Cổng Bằng chứng kèm lời áp đúng những gì dưới đây lên DB máy thu (`oneinvest` :5433): migration **171** (bản đầu mang số 162; GS cấp lại số 08/12 khi làm lại trên nền 169 của TS1). Lệnh kế thừa chủ đầu
tư chỉ chạy chế độ đếm; ghi thật để DA16. Không DDL cloud. Dòng nút Ecopark trên cloud mất `legal_note` ở lượt sync thường kế tiếp vì
`asset_nodes` vốn đi cloud.

Điều kiện: PR đã gộp, checkout chính đã kéo `main`, migration 131, 138 và 169 đã áp (171 tự dừng nếu thiếu 169). Áp từ `main`,
ngoài lượt nạp S03. Sau khi áp 171, không áp lại 082, 096, 113, 117, 131, 169 (các tệp ấy trả thân hàm và CHECK cũ); cần áp lại thì
áp 171 ngay sau.

## 1. Lệnh áp

```bash
cd ~/dev/onehub-invest
P(){ docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -v ON_ERROR_STOP=1 -q -At; }
P < db/migrations/171_kho_thuoc_tinh_du_an.sql
P < db/migrations/171_kho_thuoc_tinh_du_an.sql   # lần hai phải sạch
(cd pipeline && node ke-thua-chu-dau-tu.mjs)      # chỉ đếm
```

## 2. Số chạy thử

**Số dưới đây đo trên bản 162 (05/12), chưa đo lại với 171.** Lượt chấm vòng 2 chạy lại `probes/ap-thu-ban-chep.sh` với 171 và
thay bảng này bằng số mới; chưa có số mới thì hồ sơ thiếu «số chạy thử» và chữ ký không phủ việc áp. Số `ref_lookup giữ` đổi vì
171 thêm 48 dòng sổ (162 thêm 49: dòng `assertion_field documents_available` nay là của 169).

`probes/ap-thu-ban-chep.sh` trên bản chép DB máy thu (Mac mini, dưới s4 của P3), 09:45:40Z → 09:47:43Z ngày 05/12 (giờ máy, nhật ký lượt),
nhánh ở 4bc153920, thoát 0 («ap-thu-ban-chep: xanh»). Số chờ → số đo:

| Đo | Chờ | Đo được |
|---|---|---|
| phát biểu cũ (số:băm) trước = sau áp | không đổi | 2898003:72bb1784ebcc7f56231bebd911f2f219 = 2898003:72bb1784ebcc7f56231bebd911f2f219 |
| phát biểu nút | 0 | 0 |
| dòng `v_project_attributes` | = số nút đang dùng | 738 = 738 |
| `legal_note` trong meta | 1 → 0 | 0 (ops_audit giữ 1) |
| kế thừa (đếm, rồi `--ghi`) | 0 | ghi 0 · rút 0 · lệch 0 · mâu thuẫn 0 |
| chiều đỏ: sửa một dòng phát biểu | băm khác | băm khác |
| lùi lần một: lược đồ, meta, ref_lookup | về như trước | 6401a23a…, b4a3586c…, 351632e5… |
| lùi lần hai khi đã có một dòng nút | dòng rút, giữ CHECK và ref_lookup | sống 0 · đã rút 1 · ref_lookup giữ 182 |
| áp lại sau khi lùi | 738 dòng | 738 |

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
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -v ON_ERROR_STOP=1 -1 < _acceptance/kho-thuoc-tinh-du-an/ap-may-thu/lui-171.sql
```

Chưa có dòng nút: lược đồ, `meta`, `ref_lookup` về như trước. Đã có dòng nút hay trường mới: rút các dòng ấy, giữ ba CHECK và
`ref_lookup` (phát biểu chỉ thêm, không xoá được). «Trường mới» gồm cả trường cũ mà 171 mới mở cho Building (`street_raw`,
`street_number`, `latitude`, `longitude` …): 131 chỉ cho Building ghi `builder_name`, `area_id`, nên lùi rút mọi dòng Building khác.
Lùi không đụng phần của TS1 (169): giữ trường `documents_available`, phát biểu ở tin và dòng sổ «Pháp lý»; chỉ rút phát biểu
`documents_available` ở nút, xoá trục `project_documents` và trả thân hàm `field_assertions_gia_tri_169` về bản 169.

## 5. Lệnh kiểm sau

```bash
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -At < _acceptance/kho-thuoc-tinh-du-an/ap-may-thu/kiem-sau.sql
```

Chờ: `phat_bieu_nut=0`, `legal_note=0`, `audit_legal_note=1`, `dong_view` = `nut_dang_dung`, `o_co_gia_tri=0`; `bam_phat_bieu_cu` bằng
số đo ở mục 3 nếu không có lượt nạp xen giữa. Lệch thì dừng và báo, không tự sửa cho khớp.

## 6. Cloud

Lượt sync kế xoá `legal_note` nút Ecopark trên cloud (ops_audit giữ bản); cần lời riêng của Mạnh; chưa có lời thì không gộp.
**Đã có lời** (2026-12-08T03:29Z, Mạnh gõ «Đồng ý»; dòng sổ quyết định cuối của `decisions.jsonl`).

Không có DDL cloud. `asset_nodes` vốn đi cloud qua lượt sync thường, nên sau khi áp 171 trên máy thu, lượt sync kế tiếp ghi đè `meta`
của nút Ecopark trên cloud bằng bản đã bỏ `legal_note`. Giá trị cũ nằm ở `ops_audit` của máy thu (hành động
`asset_nodes:go-legal-note`); `lui-171.sql` trả lại nó trên máy thu, lượt sync sau đó đưa lại lên cloud. Lời này hỏi riêng ở thẻ Cổng
Bằng chứng, không nằm trong chữ ký Cổng Bằng chứng.
