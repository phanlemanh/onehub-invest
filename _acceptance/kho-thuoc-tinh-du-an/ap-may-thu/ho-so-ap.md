# Áp DA15 lên DB máy thu — năm thứ cho lời áp (ROADMAP §3 mục 50)

Chữ ký Cổng Bằng chứng kèm lời áp đúng những gì dưới đây lên DB máy thu (`oneinvest` :5433): migration **171** (bản đầu mang số 162; GS cấp lại số 08/12 khi làm lại trên nền 169 của TS1). Lệnh kế thừa chủ đầu
tư chỉ chạy chế độ đếm; ghi thật để DA16. Không DDL cloud. Dòng nút Ecopark trên cloud mất `legal_note` ở lượt sync thường kế tiếp vì
`asset_nodes` vốn đi cloud.

Điều kiện: PR đã gộp, checkout chính đã kéo `main`, migration 131, 138, 169 và 170 đã áp (171 tự dừng nếu thiếu 169; số chạy thử ở mục 2 đo trên nền có 170). Áp từ `main`,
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

Đo với **171** trên nền có **169 và 170** (170 là view của tin, CG12, áp lên máy thu trước 171 trong lượt s4 của U2 ngày 10/12). Bảng số
162 cũ (05/12) đã thay.

`probes/ap-thu-ban-chep.sh` trên M5, cây ở f14937f25 (bằng chứng vòng 4; mã không đổi), 03:24:12Z → 03:26:23Z ngày 10/12, thoát 0
(«ap-thu-ban-chep: xanh»). Bản chép dựng từ `oneinvest_may_thu` (bản chép DB máy thu trên M5, dữ liệu tới 09/12 02:04Z, đã có
169, chưa có 170). Trước probe: chép sang DB trung gian `oneinvest_ktt_nguon170`, áp `170_view_cua_tin.sql` của `main` (150a2ff1)
vào đó, kiểm cột `sale_offers.view` có mặt, rồi probe chép tiếp sang `oneinvest_ktt_ban_chep`. Cả hai DB đã xoá sau lượt. Nhật ký
lượt (đã bỏ dòng chuỗi kết nối): `evidence/e9-ap-thu-nen-170-20261210.txt`; dòng `ap-thu-tay` cuối `run-log.jsonl`. Số chờ → số đo:

| Đo | Chờ | Đo được |
|---|---|---|
| phát biểu cũ (số:băm) trước = sau áp | không đổi | 3269582:10c8b67c452e4e56c27c0f2fcba64379 = 3269582:10c8b67c452e4e56c27c0f2fcba64379 |
| áp lần hai: dấu lược đồ | bằng lần một | eb1dcf8e6f1d41392c9a7e94df3fb8ad = eb1dcf8e6f1d41392c9a7e94df3fb8ad |
| meta nút, bỏ `legal_note` | không đổi | 43eb4a499aeacb4086eec80a59a2ea64 |
| `legal_note` trong meta | 1 → 0 | 0 (ops_audit giữ 1) |
| phát biểu nút | 0 | 0 |
| dòng `v_project_attributes` | = số nút đang dùng | 738 = 738 |
| `kiem-sau.sql` | như mục 5 | phat_bieu_nut 0 · legal_note 0 · audit_legal_note 1 · nut_dang_dung 738 · dong_view 738 · o_co_gia_tri 0 · truong_trong_so 48 · ma_bay_truc 28 · bam_phat_bieu_cu 10c8b67c452e4e56c27c0f2fcba64379 |
| kế thừa (đếm, rồi `--ghi`) | 0 | ghi 0 · rút 0 · lệch 0 · mâu thuẫn 0 (cả hai lượt) |
| chiều đỏ: sửa một dòng phát biểu | băm khác | băm khác |
| lùi lần một: dấu lược đồ | về như trước áp (có 170) | 9efdeabd523a730b28b382fe07c7a992 = trước áp |
| lùi lần một: meta, ref_lookup, phát biểu cũ | về như trước | b4a3586c8d90003d8230bef357555be1 · c92bff6adaed954e1281275143641fa2 · 3269582:10c8b67c… |
| lùi chạy lại lần hai liền | dấu lược đồ không đổi | 9efdeabd523a730b28b382fe07c7a992 |
| lùi lần hai khi đã có dòng nút và dòng Building `street_raw` | dòng rút, giữ CHECK và ref_lookup | Building trường mới sống 0 · nút sống 0 · nút đã rút 1 · ref_lookup giữ 205 · meta b4a3586c… · phát biểu cũ không đổi |
| áp lại sau khi lùi | 738 dòng | 738 |

Dấu lược đồ trước áp ở bảng trên đã gồm 170; lùi 171 trả đúng dấu ấy, tức lùi không đụng phần của 170. 171 đọc danh sách trường
của `field_assertions_field_chk` từ định nghĩa đang có nên giữ trường `view` của 170.

Số trên DB máy thu thật sẽ khác (dữ liệu sau 09/12): phát biểu cũ phải bằng chính số đo ở mục 3 ngay trước khi áp; `nut_dang_dung`,
`dong_view` bằng nhau; `ref_lookup giữ` chỉ có nghĩa ở lượt lùi lần hai.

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
