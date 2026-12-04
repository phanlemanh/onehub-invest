# Hồ sơ áp thẻ luật S09 (DA66, main 079f2825e) — P1, 29/11

Băm: `69a65efba98424f86fbc64bdfcf5493888af9e75ee26abb513931cb578c8dfc3` (14 cặp dự án S09 → nút; item `s09-luat-du-an:69a65efba98424f8`).

## Thẻ trên DB máy thu (READ ONLY, 15:37:13Z)
luật S09 0 · cặp trùng tên 14 · cặp phủ 0 · cặp thẻ mới 14 · thẻ pending 2 — bằng số trước DA56 (0 · 14 · 0 · 14 · 2): DA56 không đổi thẻ luật.

## 1. Sao lưu trước (máy thu)
```bash
docker exec -e PGPASSWORD=oneinvest one-invest-db pg_dump -U oneinvest -h localhost -d oneinvest -Fc \
  -t project_link_rules -t project_links -t review_queue > ~/onehub-backups/db/truoc-tl66-$(date -u +%Y%m%dT%H%M%SZ).dump
```

## 2. Lệnh áp (từ main, sau lời Mạnh)
```bash
cd ~/dev/onehub-invest/pipeline && DATABASE_URL=postgres://oneinvest:oneinvest@localhost:5433/oneinvest \
  node noi-du-an-s09-luat.mjs --the     # phải in đúng băm trên; lệch → DỪNG
cd ~/dev/onehub-invest/pipeline && DATABASE_URL=postgres://oneinvest:oneinvest@localhost:5433/oneinvest \
  node noi-du-an-s09-luat.mjs --ap --bam 69a65efba98424f86fbc64bdfcf5493888af9e75ee26abb513931cb578c8dfc3 --nguoi Mạnh
```

## 3. Số chạy thử (bản chép `oneinvest_suite_tl66ap`, s4 17:49Z, exit 0)
| Đo | Trước | Sau áp | Sau đảo |
|---|---|---|---|
| Dự án quỹ căn: nối nút · còn thẻ · ngoài danh mục | 24 · 6 · 10 | **26 · 4 · 10** | 24 · 6 · 10 |
| Nút có quỹ căn · căn | 24 · 879 | **26 · 1112** (+233) | 24 · 879 |
| Luật · nối · thẻ (toàn bảng) | 5 · 747 · 1250 | 6 · 747 · 1250 | 6 · 747 · 1250 |
| S09 nối | chua_noi cho-the-luat 14, cho-the-cap 35, noi 172 | noi 186, cho-the-cap 35 | chua_noi dao-luat 14, cho-the-cap 35, noi 172 |

- `--ap` lần 1: «đã áp luật #6: 14 dự án nối», thẻ luật `approved`; `--the` sau áp: 1 · 14 · 14 · 0 · 1, băm «-».
- `--ap` lần 2: «không đổi (luật #6)», 0 ghi.
- `--dao 6`: 14 dòng về `chua_noi · dao-luat`, thẻ về `pending`; số màn trở về đúng trước.
- Bản chép đã xoá; DB máy thu sau lượt vẫn 5 luật · 747 nối · 1250 thẻ.

## 4. Cách lùi
```bash
cd ~/dev/onehub-invest/pipeline && DATABASE_URL=…/oneinvest node noi-du-an-s09-luat.mjs --dao <rule_id in ra lúc áp> --nguoi Mạnh
```
Đã thử trên bản chép (trở về 24 · 6 · 10). Giới hạn đã ký (Ngoài-1): lượt dựng đêm sau đảo xoá dấu nút cũ trên dòng nối. Lùi cứng: pg_restore bản sao lưu mục 1.

## 5. Lệnh kiểm sau
- `node noi-du-an-s09-luat.mjs --the` → `luật S09 1 · cặp trùng tên 14 · cặp phủ 14 · cặp thẻ mới 0 · thẻ pending 1`.
- Chia quỹ căn (truy vấn CHIA của `s09-v16-that.mjs`) → 26 · 4 · 10; nút 26 · 1112 căn.
- Lưu ý: `s09-v16-that.mjs --dem` còn hằng DICH 24/6/10 nên sẽ báo lệch sau áp — lệch đúng chiều, không phải lỗi.

## Áp thật (29/11)
- Lời Mạnh: «Có, cho áp» (20:59:42Z, trả lời câu «Cho áp thẻ luật S09 băm 69a65efb…dfc3: có / không»).
- Áp 21:03:54Z từ main 497250ede (checkout chính), sau khi lượt sync-cloud đang chạy kết thúc 21:03:41Z.
- Sao lưu: `~/onehub-backups/db/truoc-tl66-20261129T210346Z.dump` (228.854 byte, 3 bảng).
- `--the` trước áp: 0 · 14 · 0 · 14 · 1, băm khớp. `--ap`: «đã áp luật #6: 14 dự án nối».
- Sau áp, cạnh chạy thử: chia 26 · 4 · 10 (=), 26 nút · 1112 căn (=), S09 noi 186 · cho-the-cap 35 (=), 6 luật · 747 nối (=);
  `--the`: 1 · 14 · 14 · 0 · 0.
- Khác chạy thử, không chạm ô màn: thẻ cũ 13 cặp (`ee3f5ac8…`, review 216670) đã ở `deferred` trỏ thẻ 69a65efb trước lượt
  áp, nên «thẻ pending» trước áp là 1 không phải 2; `review_queue` toàn bảng 1251 (bản chép 1250), +1 ngoài S09.
- Ô trên màn máy thu (next dev :3456 từ checkout chính, tài khoản ops thử, curl kèm cookie):
  `/ops/registry` ô «Căn CĐT đang bán S09» dòng phụ «1.268 có giá · 40 dự án: 26 nối nút · 4 còn thẻ · 10 chưa có trong danh
  mục» (trước 24 · 6 · 10); `/ops/registry/4` khối «Căn CĐT đang bán» «174 căn», `/ops/registry/10` «59 căn» — bằng count DB
  (`project_links` rule_id 6 ⋈ `v_s09_db_quy_can`: nút 4 = 174, nút 10 = 59; tổng 233).

## Ô trên màn đổi
`/ops/registry` S09 quỹ căn: «nối nút» 24 → 26, «còn thẻ» 6 → 4, ngoài danh mục 10 giữ. Khối «Căn CĐT đang bán» thêm trên 2 trang dự án, +233 căn (879 → 1112 căn trên nút). 4 dự án còn thẻ là `cho-the-cap` (thẻ từng cặp) — thẻ luật không chạm.
