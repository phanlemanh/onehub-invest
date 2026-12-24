# DA83 trả ra phân khu thay cụm — tờ áp bản 0.3.2

**Bản soạn 24/12, trước khi chấm.** Số chạy thử của sổ lấy từ lượt thử chiều 24/12 trên bản chép DB máy thu (mã `2f80e86dc`); lượt chấm chính thức xác nhận lại. Ô
còn trống thì chữ ký chưa phủ việc áp.

Thế đang chạy: `vnre.io` và `sandbox.vnre.io` chạy 0.3.1; sổ dự án ở máy thu và cloud bằng nhau, 706 dự án, 913 toà, 310.390 căn.

| Đổi gì khi áp | Trước | Sau |
|---|---|---|
| số phân khu trong sổ (`subzoneCount`), dự án mã 1 · 2 · 3 · 4 · 16 | số của bảng hồ sơ, mã 3 trống | 13 · 12 · 8 · 8 · 11 |
| toà mang `complexName` là tên cụm hay loại hàng | 33 | 0 (trả `null`) |
| tổng dự án, toà, căn của sổ | 706 · 913 · 310.390 | không đổi |
| danh bạ (`asset_nodes`) | | không đổi một dòng, không migration |

## Điều phải biết trước khi gộp

1. **Kéo `main` về checkout chính là đã đổi số đối tác thấy.** `cloud-sync` tự làm tươi sổ khi sổ cũ hơn 6 giờ, rồi chép lên cloud. Vì vậy đẩy 0.3.2 trước, kéo `main` sau.
2. **Xin khoá `s4` trước khi đẩy bản mới.** Ở PB42, khoá do lượt khác giữ nên khoảng lệch dài 68 phút thay vì 20–40.
3. Trong khoảng lệch, API đã bỏ tên cụm mà `subzoneCount` còn là số cũ ở năm dự án. Không toà nào, căn nào thiếu.
4. PR phải gộp bằng commit gộp (không squash, không rebase): nhật ký phiên bản trỏ đúng commit đặt số 0.3.2.
5. PB43 số nhà không ra ngoài cũng sửa mặt API. Hàng ấy vào `main` trước thì đo lại danh sách tệp ở bước 2.

| Bước | Việc | Ai làm | Lời cần có |
|---|---|---|---|
| 0 | Có đủ hai lời: ký, và cho đẩy | Mạnh | **lời riêng**: `Cho đẩy data-api 0.3.2 lên vnre.io, và quay về 0.3.1 nếu phải lùi` |
| 1 | Gộp PR; **chưa kéo** `main` về checkout chính | phiên giám sát | chữ ký Cổng Bằng chứng |
| 2 | Giữ khoá `s4`, sao lưu sổ | phiên DA83 | chữ ký Cổng Bằng chứng |
| 3 | Đẩy 0.3.2, kiểm phiên bản | phiên DA83 | lời ở bước 0 |
| 4 | Kéo `main` về checkout chính | phiên giám sát | chữ ký Cổng Bằng chứng |
| 5 | Làm tươi sổ, chờ một lượt đồng bộ, đối số hai phía, trả khoá | phiên DA83 | chữ ký Cổng Bằng chứng |

Chữ ký Cổng Bằng chứng **không** phủ bước 3. Chưa có lời đẩy thì chưa gộp.

Hàm `q` (đọc DB máy thu) và `hoi` (đọc cloud) ở đầu `ap.md` của hồ sơ PB41.

## Bước 2 — Sao lưu trước

```bash
docker exec -e PGPASSWORD=oneinvest one-invest-db pg_dump -U oneinvest -h localhost -d oneinvest -t danh_ba_so_du_an -t danh_ba_so_du_an_phien > ~/.oneinvest/da83-so-du-an-$(date +%Y%m%d%H%M).sql
```

Chỗ lùi của API là bản 0.3.1 đang chạy: commit `422d1ad80` ở kho công khai.

## Bước 3 — Đẩy bản 0.3.2

**Lệnh áp.** Dựng ảnh chụp, chưa đẩy gì:

```bash
PUB=https://github.com/phanlemanh/vnre-data-api.git
git fetch -q origin main && MAIN=$(git rev-parse 'FETCH_HEAD^{commit}') && CAY=$(git rev-parse "$MAIN:data-api") \
  && git fetch -q "$PUB" main && CHA=$(git rev-parse FETCH_HEAD) \
  && ANH=$(git commit-tree "$CAY" -p "$CHA" -m "VNRE Data API 0.3.2 — $(date -u +%Y-%m-%d)") \
  && git update-ref refs/sync-public/day-da83 "$ANH" \
  && echo "main $MAIN · cây data-api $CAY · cha $CHA · ảnh chụp $ANH" && git diff --stat "$CHA" "$ANH"
```

Danh sách phải đúng 22 tệp (đo 25/12 với cây 0.3.1 `422d1ad80`); có tệp khác thì dừng và soát việc của tệp ấy trước:

- của DA83: `README.md`, `src/contract/openapi.ts`, `src/contract/project.ts`, `src/contract/property.ts`, `src/docs/tham-chieu.ts`, `src/lib/du-an-gan-nhat.ts`,
  `src/lib/phan-khu-tra-ra.ts`, `src/routes/properties.ts`; trong `test/`: `docs-tham-chieu`, `luat-du-an-cu`, `openapi-tai-lieu`, `phan-khu-thay-cum`, `projects`,
  `toa-treo-sau`, `toa-treo-sau-that`
- của PB43 số nhà không ra ngoài, đã ở `main` từ PR 866: `src/contract/listing.ts`, `src/lib/ten-duong.ts`, `src/routes/listings.ts`; trong `test/`: `sinh-o-dia-chi`,
  `ten-duong`, `ten-duong-hop-dong`, `ten-duong-route`

**Chưa xin lời đẩy 0.3.2 ở thẻ này** (giám sát, 25/12). Bản ấy dựng từ `main` nên mang cả PB43 số nhà không ra ngoài và PB44 đất trả nhóm Land. PB45 số nhà
dính tên đường vào `main` trước, rồi một lời duy nhất của Mạnh phủ PB43, PB44 và DA83. Trước lúc đẩy: đo lại danh sách tệp trên; trang nhật ký chỉ có một mục 0.3.2.

```bash
git push https://github.com/phanlemanh/vnre-data-api.git refs/sync-public/day-da83:refs/heads/main
```

**Số chạy thử.** Lượt thử 24/12 (mã `165362a06`), `chay.sh api` đạt: so từng toà với mã 0.3.1 trên 913 toà, đúng 33 toà đổi `complexName` sang `null` (TMDV 25 · Parking zone 4 · Nhà để xe 2 ·
Technopark 1 · R1 1), mọi trường khác bằng nhau.

**Lệnh kiểm sau.** Phải ra `0.3.2` hai lần; đạt rồi mới sang bước 4:

```bash
for h in vnre.io sandbox.vnre.io; do curl -s "https://$h/health" | node -pe 'JSON.parse(require("fs").readFileSync(0)).version'; done
```

**Cách lùi.** Đẩy lại đúng cây 0.3.1 thành một commit mới, `/health` phải về `0.3.1`:

```bash
PUB=https://github.com/phanlemanh/vnre-data-api.git
git fetch -q "$PUB" main && CHA=$(git rev-parse FETCH_HEAD) \
  && git push "$PUB" "$(git commit-tree '422d1ad80^{tree}' -p "$CHA" -m "VNRE Data API 0.3.1 — quay lại từ 0.3.2"):refs/heads/main"
```

Đã qua bước 5 thì lùi cả sổ (cách lùi của bước 5).

## Bước 5 — Sổ dự án ra số mới

**Lệnh áp**, từ checkout chính, dưới khoá `s4`, khi không lượt đồng bộ nào đang chạy:

```bash
node pipeline/lam-tuoi-so-du-an.mjs --neu-cu 0
```

Phải in **5 dòng đổi** (mã 1, 2, 3, 4, 16). Khác 5 thì so với phần danh bạ vừa đổi trong ngày trước khi kết luận; tổng dự án, toà, căn đổi thì dừng và báo.

**Số chạy thử.** Lượt thử 24/12, `chay.sh that` và `chay.sh khong-cham` đạt. Mã 3 từ trống lên 8; bốn mã kia từ 25 · 13 · 11 · 24.

| Dòng | Chạy thử | Áp thật |
|---|---:|---:|
| dòng đổi | 5 | |
| phân khu của dự án mã 1 · 2 · 3 · 4 · 16 | 13 · 12 · 8 · 8 · 11 | |
| nút danh bạ, băm trước và sau | 887, như nhau | |
| dự án · toà · căn | | |

**Lệnh kiểm sau**, chạy bằng `q` rồi bằng `hoi` sau lượt đồng bộ kế; hai phía phải cùng số:

```sql
SELECT project_node_id, subzone_count, building_count FROM registry_projects WHERE project_node_id IN (1, 2, 3, 4, 16) ORDER BY 1
```

**Cách lùi.** Phiên DA83 làm tươi bằng mã trước DA83 dưới khoá `s4`; phải in `4 dòng đổi` (mã 1, 2, 4, 16). Trong 6 giờ, phiên giám sát gộp PR hoàn lại rồi kéo `main`, nếu không
`cloud-sync` sẽ làm tươi lại bằng luật mới.

```bash
CU=$(mktemp -d)/ma-truoc-da83 && git worktree add -q --detach "$CU" 5c33e6c32 && ln -s ~/dev/onehub-invest/app/node_modules "$CU/app/node_modules" \
  && node "$CU/pipeline/lam-tuoi-so-du-an.mjs" --neu-cu 0; rm -f "$CU/app/node_modules"; git worktree remove --force "$CU"
```

Mã cũ lấy `subzone_count` từ bảng hồ sơ; dự án không có hồ sơ thì nó giữ số đang nằm trong sổ. Dự án mã 3 chưa có hồ sơ, nên sau khi lùi vẫn ghi 8 trong khi
trước DA83 là trống. Muốn trả cả dòng ấy, dưới cùng khoá `s4`, sau lệnh trên (phải in `UPDATE 1`):

```bash
docker exec -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -c "UPDATE danh_ba_so_du_an SET subzone_count = NULL, modified_at = now() WHERE project_node_id = 3"
```

Không trả sổ từ bản sao lưu trừ khi sổ hỏng (lý do ở tờ áp PB42). Lượt thử 24/12 đã đo phép tính của đường lùi trên bản chép:
bốn mã 1, 2, 4, 16 về 25 · 13 · 11 · 24, mã 3 giữ 8. Hai khối lệnh ở trên thì chưa chạy.

## Đã làm

_Chưa áp._
