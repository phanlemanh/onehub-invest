# PB42 gán dự án cho toà treo sâu — tờ áp bản 0.3.1

**Tờ này thay các số và phiên bản của `_acceptance/data-api-du-an-cho-inventory/ap.md` và `xin-loi-cloud.md` (PB41 đường tìm dự án cho Inventory)
kể từ lúc PB42 vào `main`.** Hai tờ kia giữ nguyên chữ vì là hồ sơ Mạnh đã ký 23/12. Chỗ nào tờ này không nhắc thì làm đúng tờ PB41; chỗ
nào hai tờ lệch nhau thì theo tờ này.

| Chỗ trong tờ PB41 | Tờ PB41 ghi | Từ khi PB42 vào `main` |
|---|---|---|
| B1, dòng «tổng toà» | 865 | **913** |
| B1, dòng «tổng căn» | 287.207 | **310.390** |
| B1, đoạn «Vì sao 865 toà, không phải 913» | sổ bỏ 48 toà treo sâu | hết hiệu lực: 48 toà nay thuộc dự án gần chúng nhất |
| B4 và việc 3, phiên bản | `0.3.0` | **`0.3.1`** |
| B4, danh sách tệp được đẩy | chỉ phần của PB41 | phần của PB41 cộng phần của PB42 (danh sách ở dưới) |
| Dòng gõ của B4 và việc 3 | `Cho đẩy data-api 0.3.0 …` | `Cho đẩy data-api 0.3.1 lên vnre.io và nâng DB bản mẫu` |
| Việc 2, «706 dự án, 865 toà, 287.207 căn» | số cũ | 706 dự án, **913** toà, **310.390** căn |

Không đổi: số dự án (706), dự án thiếu tỉnh (0), tên khác sau khi lọc (25), B2, B3, A4, mọi điều bắt buộc về thứ tự.

## Lời cần có

| Việc | Lời |
|---|---|
| Sổ dự án trên máy thu ra số mới | chữ ký Cổng Bằng chứng của PB42 |
| Bảng sổ trên cloud, lượt chép đầu (B2, B3) | **lời riêng của Mạnh**, dòng gõ như thẻ PB41: `Cho tạo bảng sổ dự án trên cloud, chép sổ lên, và xoá bảng ấy nếu phải lùi` |
| Đẩy bản 0.3.1 lên `vnre.io` (B4) | **lời riêng của Mạnh**: `Cho đẩy data-api 0.3.1 lên vnre.io và nâng DB bản mẫu` |

Chữ ký Cổng Bằng chứng của PB42 **không** phủ hai việc sau.

## Bước 1 — Sổ dự án trên máy thu

Tới 23/12 PB41 chưa áp bước nào. Có hai ca, tuỳ lúc PB42 vào `main`:

- **Ca A, B1 chưa chạy (dự kiến).** Chạy B1 đúng như tờ PB41, từ `main` đã có PB42. Sổ ra số mới ngay lần đầu.
- **Ca B, B1 đã chạy với luật cũ.** Không gõ gì: lượt `cloud-sync` kế tự làm tươi khi sổ cũ hơn 6 giờ. Cần ngay thì chạy lệnh dưới. Bảng sổ
  đã có trên cloud thì lượt đồng bộ sau đó chở hai dòng đổi lên, như mọi lượt hằng ngày.

**Lệnh áp** (ca B; ca A thì dùng lệnh của B1, có thêm `--them-ma`):

```bash
node pipeline/lam-tuoi-so-du-an.mjs --neu-cu 0
```

**Số chạy thử.** E8, E12 (`rang/chay.sh that`, bản chép DB máy thu trên M5, commit `7e77e78`, 23/12), mọi dòng khớp câu đếm viết riêng:

| Dòng | Luật cũ | Luật mới | Áp thật |
|---|---:|---:|---:|
| dự án active | 706 | 706 | |
| dự án thiếu tỉnh | 0 | 0 | |
| tổng toà | 865 | 913 | |
| tổng căn | 287.207 | 310.390 | |
| dòng đổi khi chuyển từ luật cũ sang luật mới | | 2 (dự án mã 1 và 16) | |
| dòng đổi ở lượt chạy lại | | 0 | |
| giây một lượt | | 5,7 rồi 5,9 | |

Lệch quá 1 % ở dòng dự án, toà, căn thì dừng và báo. Ca B mà số dòng đổi khác 2 thì so với phần danh bạ vừa thay đổi trong ngày trước khi kết luận.

**Sao lưu trước.** Ca A: như B1 (sổ chưa có). Ca B: chép sổ ra tệp bằng lệnh `pg_dump` ở mục «Cách lùi» của B1.

**Cách lùi.** Sổ tính lại trọn từ danh bạ ở mỗi lượt, nên lùi mã là lùi số: `git revert` commit gộp của PB42 trên một PR, rồi làm tươi lại bằng lệnh áp.
Hai dòng về số cũ và nhận giờ đổi mới, nên bên giữ bản sao tự thấy phần bị lùi. Không cần phục hồi sổ từ tệp.

**Lệnh kiểm sau.** Chạy câu kiểm của B1, rồi hai câu dưới (`q` ở đầu tờ PB41, chỉ đọc). Câu đầu phải ra hai số bằng nhau; câu sau ghi lại để so ở bước 2:

```bash
q "SELECT (SELECT sum(building_count) FROM registry_projects WHERE status = 'active'), (SELECT count(*) FROM registry_buildings)"
```

```bash
q "SELECT project_node_id, building_count, unit_count FROM registry_projects WHERE project_node_id IN (1, 16) ORDER BY 1"
```

## Bước 2 — Đẩy bản 0.3.1 (lời riêng của Mạnh)

Làm đúng B4 của tờ PB41, kể cả nâng DB bản mẫu trước. Điều kiện của B4 giữ nguyên: bảng trên cloud đã đủ dòng.

**Lệnh áp.** Ba chỗ khác B4:

1. Dựng ảnh chụp bằng khối này, thay khối ở B4 mục 2 (chưa đẩy gì):

   ```bash
   PUB=https://github.com/phanlemanh/vnre-data-api.git
   git fetch -q origin main && MAIN=$(git rev-parse 'FETCH_HEAD^{commit}') && CAY=$(git rev-parse "$MAIN:data-api") \
     && git fetch -q "$PUB" main && CHA=$(git rev-parse FETCH_HEAD) \
     && ANH=$(git commit-tree "$CAY" -p "$CHA" -m "VNRE Data API 0.3.1 — $(date -u +%Y-%m-%d)") \
     && git update-ref refs/sync-public/day-pb42 "$ANH" \
     && echo "main $MAIN · cây data-api $CAY · cha $CHA · ảnh chụp $ANH" && git diff --stat "$CHA" "$ANH"
   ```

2. Danh sách tệp phải đúng phần của PB41 và PB42; có tệp của việc khác thì dừng và soát việc ấy trước. Phần của PB42: `README.md`,
   `src/contract/openapi.ts`, `src/contract/property.ts`, `src/docs/tham-chieu.ts`, `src/lib/du-an-gan-nhat.ts`, `src/routes/properties.ts`, và sáu
   tệp trong `test/`: `docs-tham-chieu`, `dong-ba-route`, `luat-du-an-cu`, `openapi-tai-lieu`, `toa-treo-sau`, `toa-treo-sau-that`.
3. Đẩy đúng ảnh chụp ấy:

   ```bash
   git push https://github.com/phanlemanh/vnre-data-api.git refs/sync-public/day-pb42:refs/heads/main
   ```

**Số chạy thử.** S4 vòng 1 (M5, `7e77e78`, 23/12): route với toà treo sâu 11/11 ca, đo trên bản chiếu dựng từ bản chép DB máy thu 5/5, route có sẵn của PB6, PB17,
PB41, DN4 50/50. Đích sau khi đẩy: phiên bản `0.3.1`; 0 mã mất; số toà của dự án mã 1 và 16 ở API bằng số ghi ở bước 1.

**Sao lưu trước.** Như B4: ghi mã bản đang chạy của hai project trên Vercel vào mục «Đã làm» của tờ này.

**Cách lùi.** Như B4 («Promote to Production» bản đã ghi, mỗi project một lần). Lùi về bản trước 0.3.1 mà giữ sổ thì `/v1/projects` đếm nhiều hơn
`/v1/properties?project=` 31 toà ở dự án mã 1 và 17 toà ở dự án mã 16; bản 0.2.0 không đọc sổ nên không gặp ca này.

**Lệnh kiểm sau.** Phiên bản phải ra `0.3.1` hai lần:

```bash
for h in vnre.io sandbox.vnre.io; do curl -s "https://$h/health" | node -pe 'JSON.parse(require("fs").readFileSync(0)).version'; done
```

Lệnh `kiem-sau.sh --chang-b` và phép kiểm bản mẫu của B4 dùng nguyên, vì chúng đọc đích từ sổ, không ghim số. Thêm một phép cho PB42: Mạnh chạy và dán khoá thật
khi được hỏi (chỉ đọc). Hai số in ra phải bằng cột `building_count` của câu thứ hai ở bước 1, theo thứ tự dự án mã 1 rồi 16:

```bash
bash -c 'read -rsp "Dán khoá: " K; echo; for p in 1 16; do curl -s "${BASE:-https://vnre.io}/v1/properties?project=$p&limit=1" -H "Authorization: Bearer $K" | node -pe "JSON.parse(require(\"fs\").readFileSync(0)).meta.total"; done'
```

## Thứ tự

PB42 vào `main` trước lần đẩy data-api kế tiếp (Hỏi-3, Mạnh duyệt 22/12). Nếu bản 0.3.0 đã lỡ chạy trên `vnre.io` lúc PB42 gộp thì đẩy 0.3.1 ngay sau gộp; trong khoảng
giữa hai việc, `/v1/projects` có thể đếm nhiều hơn `/v1/properties?project=` ở dự án mã 1 và 16.

## Đã làm

Chưa bước nào.
