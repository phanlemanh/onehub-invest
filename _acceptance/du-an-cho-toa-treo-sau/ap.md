# PB42 gán dự án cho toà treo sâu — tờ áp bản 0.3.1

**Soạn lại tối 23/12, sau khi PB41 đường tìm dự án cho Inventory áp xong B1–B4.** Thế đang chạy: sổ dự án có ở máy thu và cloud, hai phía bằng nhau; `vnre.io` và
`sandbox.vnre.io` chạy bản 0.3.0, bản này đọc thẳng sổ trên cloud. Số thật của PB41 ở mục «Đã làm» trong `ap.md` của hồ sơ ấy.

| | Đang chạy (PB41, 23/12) | Sau khi áp PB42 |
|---|---:|---:|
| dự án active | 706 | 706 |
| tổng toà | 865 | **913** |
| tổng căn | 287.207 | **310.390** |
| phiên bản data-api | 0.3.0 | **0.3.1** |

Tờ này thay các số và phiên bản của `ap.md`, `xin-loi-cloud.md` trong hồ sơ PB41. Hai tờ ấy giữ nguyên, vì là hồ sơ Mạnh đã ký.

## Điều phải biết trước khi gộp

**Kéo `main` có PB42 về checkout chính của máy thu là đã đổi số đối tác thấy.** Không cần ai gõ gì: `cloud-sync` tự làm tươi sổ khi sổ cũ hơn 6 giờ, lượt đồng bộ
kế chép hai dòng đổi lên cloud, và `/v1/projects` của bản đang chạy trả ngay số mới. Không có lời riêng nào đứng giữa.

Vì vậy đẩy bản 0.3.1 **trước**, kéo `main` về máy thu **sau**. Nếu sổ đổi trước, `/v1/projects` báo 48 toà nhiều hơn số toà `/v1/properties?project=` trả ra. Đối tác lấy
theo giờ đổi sẽ đọc lại hai dự án đúng lúc API còn trả thiếu toà, rồi không có giờ đổi nào mới hơn để đọc thêm lần nữa.

| Bước | Việc | Lời cần có |
|---|---|---|
| 0 | Có lời đẩy 0.3.1, rồi mới gộp PR | **lời riêng của Mạnh**: `Cho đẩy data-api 0.3.1 lên vnre.io` |
| 1 | Gộp PR trên GitHub; **chưa kéo** `main` về checkout chính | chữ ký Cổng Bằng chứng |
| 2 | Đẩy bản 0.3.1 từ `origin/main`, kiểm phiên bản | lời ở bước 0 |
| 3 | Sao lưu sổ, kéo `main` về checkout chính, sổ ra số mới | chữ ký Cổng Bằng chứng |

Chữ ký Cổng Bằng chứng **không** phủ bước 2. Giữa bước 2 và bước 3, `?project=1` và `?project=16` trả nhiều toà hơn `buildingCount`; hết khi sổ mới lên cloud.

Phải kéo `main` về máy thu trước khi 0.3.1 chạy (việc khác cần gấp) thì được: đó là khoảng lệch Mạnh đã nhận ở Hỏi-3, 22/12, tối đa một nhịp 6 giờ. Khi ấy đẩy 0.3.1 ngay, rồi
đóng giờ mới cho hai dòng để đối tác đọc lại (chưa chạy thử riêng cho hai dòng; khi cần thì chạy dưới khoá `s4`):

```bash
docker exec -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -c "UPDATE danh_ba_so_du_an SET modified_at = now() WHERE project_node_id IN (1, 16)"
```

Hai hàm `q` (đọc DB máy thu) và `hoi` (đọc cloud) dùng bên dưới ở đầu `ap.md` của PB41.

## Bước 2 — Đẩy bản 0.3.1

DB bản mẫu đã nâng ở B4 của PB41 và PB42 không đổi lược đồ, nên không có bước nâng DB.

**Lệnh áp.** Dựng ảnh chụp, chưa đẩy gì:

```bash
PUB=https://github.com/phanlemanh/vnre-data-api.git
git fetch -q origin main && MAIN=$(git rev-parse 'FETCH_HEAD^{commit}') && CAY=$(git rev-parse "$MAIN:data-api") \
  && git fetch -q "$PUB" main && CHA=$(git rev-parse FETCH_HEAD) \
  && ANH=$(git commit-tree "$CAY" -p "$CHA" -m "VNRE Data API 0.3.1 — $(date -u +%Y-%m-%d)") \
  && git update-ref refs/sync-public/day-pb42 "$ANH" \
  && echo "main $MAIN · cây data-api $CAY · cha $CHA · ảnh chụp $ANH" && git diff --stat "$CHA" "$ANH"
```

Danh sách phải đúng 12 tệp dưới đây (đo 23/12 với cha `5337eadd5`); có tệp khác thì dừng và soát việc của tệp ấy trước:

- `README.md`, `src/contract/openapi.ts`, `src/contract/property.ts`, `src/docs/tham-chieu.ts`, `src/lib/du-an-gan-nhat.ts`, `src/routes/properties.ts`
- trong `test/`: `docs-tham-chieu`, `dong-ba-route`, `luat-du-an-cu`, `openapi-tai-lieu`, `toa-treo-sau`, `toa-treo-sau-that`

Đẩy đúng ảnh chụp ấy. Kho này công khai, và lần đẩy làm cả bản thật lẫn bản mẫu dựng lại:

```bash
git push https://github.com/phanlemanh/vnre-data-api.git refs/sync-public/day-pb42:refs/heads/main
```

**Số chạy thử.** S4 vòng 1 (M5, `7e77e78`, 23/12): route với toà treo sâu 11/11 ca, đo trên bản chiếu dựng từ bản chép DB máy thu 5/5, route có sẵn của PB6, PB17,
PB41, DN4 50/50.

**Sao lưu trước.** Chỗ lùi là hai bản 0.3.0 đang chạy, theo sổ áp của PB41: `vnre-data-api` → `8izdvJNAz87MmfmTc6simnahwxsX`,
`vnre-data-api-sandbox` → `GPP32X66iTEhsHTW3dA3uoKbEhgY`. Có bản nào khác được đẩy từ sau 23/12 thì ghi lại mã mới.

**Cách lùi.** Vercel → Deployments → bản đã ghi → «Promote to Production», mỗi project một lần. Đã qua bước 3 thì lùi cả sổ (cách lùi của bước 3), nếu không
`/v1/projects` sẽ đếm nhiều hơn `?project=` 31 toà ở dự án mã 1 và 17 toà ở dự án mã 16.

**Lệnh kiểm sau.** Phiên bản phải ra `0.3.1` hai lần; đạt rồi mới sang bước 3:

```bash
for h in vnre.io sandbox.vnre.io; do curl -s "https://$h/health" | node -pe 'JSON.parse(require("fs").readFileSync(0)).version'; done
```

## Bước 3 — Sổ dự án ra số mới

**Sao lưu trước.** Phải xong trước khi kéo `main` về, vì sau đó sổ tự đổi:

```bash
docker exec -e PGPASSWORD=oneinvest one-invest-db pg_dump -U oneinvest -h localhost -d oneinvest -t danh_ba_so_du_an -t danh_ba_so_du_an_phien > ~/.oneinvest/pb42-so-du-an-$(date +%Y%m%d%H%M).sql
```

**Lệnh áp.** Kéo `main` về checkout chính (phiên giám sát làm). Từ đó `cloud-sync` tự làm phần còn lại trong tối đa 6 giờ cộng một lượt đồng bộ. Cần ngay thì chạy lệnh
dưới từ checkout chính, dưới khoá máy `s4`, khi không lượt đồng bộ nào đang chạy:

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

Lệch quá 1 % ở dòng dự án, toà, căn thì dừng và báo. Số dòng đổi khác 2 thì so với phần danh bạ vừa thay đổi trong ngày trước khi kết luận.

**Cách lùi.** Sổ tính lại trọn từ danh bạ ở mỗi lượt, nên lùi mã là lùi số: hoàn lại commit gộp của PB42 trên một PR, kéo về, rồi làm tươi lại bằng lệnh trên. Hai dòng về số cũ
và nhận giờ đổi mới, nên bên giữ bản sao tự thấy phần bị lùi. Tệp sao lưu chỉ dùng khi sổ hỏng.

**Lệnh kiểm sau.** Hai số phải bằng nhau (mọi toà của danh bạ có dự án):

```bash
q "SELECT (SELECT sum(building_count) FROM registry_projects WHERE status = 'active'), (SELECT count(*) FROM registry_buildings)"
```

Sau lượt đồng bộ kế, hai câu dưới (máy thu rồi cloud) phải ra cùng số ở cả hai dự án:

```bash
q "SELECT project_node_id, building_count, unit_count FROM registry_projects WHERE project_node_id IN (1, 16) ORDER BY 1"
```

```bash
hoi "SELECT project_node_id, building_count, unit_count FROM registry_projects WHERE project_node_id IN (1, 16) ORDER BY 1"
```

Cuối cùng là API thật: Mạnh chạy và dán khoá thật khi được hỏi (chỉ đọc). Hai số in ra phải bằng cột `building_count` ở trên, theo thứ tự dự án mã 1 rồi 16:

```bash
bash -c 'read -rsp "Dán khoá: " K; echo; for p in 1 16; do curl -s "${BASE:-https://vnre.io}/v1/properties?project=$p&limit=1" -H "Authorization: Bearer $K" | node -pe "JSON.parse(require(\"fs\").readFileSync(0)).meta.total"; done'
```

Lệnh `kiem-sau.sh --chang-b` của PB41 cũng dùng nguyên được, vì nó đọc đích từ sổ.

## Đã làm

Chưa bước nào.
