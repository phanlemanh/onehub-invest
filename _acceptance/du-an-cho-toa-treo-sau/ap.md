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

| Bước | Việc | Ai làm | Lời cần có |
|---|---|---|---|
| 0 | Có đủ hai lời: ký, và cho đẩy | Mạnh | **lời riêng**: `Cho đẩy data-api 0.3.1 lên vnre.io, và quay về 0.3.0 nếu phải lùi` |
| 1 | Gộp PR trên GitHub; **chưa kéo** `main` về checkout chính | phiên giám sát | chữ ký Cổng Bằng chứng |
| 2 | Đẩy bản 0.3.1 từ `origin/main`, kiểm phiên bản | phiên PB42 | lời ở bước 0 |
| 3a | Sao lưu sổ | phiên PB42 | chữ ký Cổng Bằng chứng |
| 3b | Kéo `main` về checkout chính | phiên giám sát | chữ ký Cổng Bằng chứng |
| 3c | Làm tươi sổ, kiểm hai phía | phiên PB42 | chữ ký Cổng Bằng chứng |

Chưa có lời đẩy thì chưa gộp: gộp mà chưa kéo được `main` thì mọi hàng khác không về được máy thu.

Chữ ký Cổng Bằng chứng **không** phủ bước 2. Giữa bước 2 và bước 3, `?project=1` và `?project=16` trả nhiều toà hơn `buildingCount`; hết khi sổ mới lên cloud.

**Ước thời gian**, đo từ nhật ký `cloud-sync` tối 23/12 và lần đẩy 0.3.0 của PB41:

| Đoạn | Thời gian |
|---|---|
| Bước 1 và 2: gộp, dựng ảnh chụp, soát tệp, đẩy, bản mới chạy | khoảng 10 phút, không vướng lượt đồng bộ nào |
| Bước 3: sao lưu, kéo `main`, làm tươi (8 giây) | khoảng 5 phút, phải nằm trong khoảng nghỉ giữa hai lượt đồng bộ |
| Chờ lượt đồng bộ kế chép sổ lên cloud | 15–35 phút: khoảng nghỉ dài chừng 18 phút, mỗi lượt chạy 13–17 phút |

Cả chuỗi 30–50 phút. Đối tác có thể thấy `?project=` nhiều toà hơn `buildingCount` ở hai dự án từ cuối bước 2 tới khi sổ lên cloud, khoảng 20–40 phút.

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

**Cách lùi, phiên PB42 làm.** Đẩy lại đúng cây của bản 0.3.0 (`5337eadd5`) thành một commit mới ở kho công khai; cả hai project tự dựng lại, `/health` phải về `0.3.0`:

```bash
PUB=https://github.com/phanlemanh/vnre-data-api.git
git fetch -q "$PUB" main && CHA=$(git rev-parse FETCH_HEAD) \
  && git push "$PUB" "$(git commit-tree '5337eadd5^{tree}' -p "$CHA" -m "VNRE Data API 0.3.0 — quay lại từ 0.3.1"):refs/heads/main"
```

Cần nhanh hơn thì Mạnh bấm trên Vercel → Deployments → bản đã ghi → «Promote to Production», mỗi project một lần.

**Đã qua bước 3 thì phải lùi cả sổ**, ngay sau khi `/health` về `0.3.0` (cách lùi của bước 3). Lùi mỗi API thì `/v1/projects` đếm nhiều hơn `?project=` 48 toà: 31 ở dự án
mã 1, 17 ở dự án mã 16.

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

**Cách lùi.** Hai việc, theo thứ tự:

1. *Phiên PB42, ngay:* làm tươi sổ bằng mã trước PB42, dưới khoá `s4`, khi không lượt đồng bộ nào đang chạy. Phải in `2 dòng đổi`, tổng về 865 toà:

   ```bash
   CU=$(mktemp -d)/ma-truoc-pb42 && git worktree add -q --detach "$CU" 8faba5ded && ln -s ~/dev/onehub-invest/app/node_modules "$CU/app/node_modules" \
     && node "$CU/pipeline/lam-tuoi-so-du-an.mjs" --neu-cu 0; rm -f "$CU/app/node_modules"; git worktree remove --force "$CU"
   ```

2. *Phiên giám sát, trong 6 giờ:* gộp một PR hoàn lại commit gộp của PB42 rồi kéo `main` về. Quá 6 giờ thì `cloud-sync` làm tươi bằng luật mới và số lại thành 913.

**Không trả sổ từ bản sao lưu**, trừ khi sổ hỏng. Tệp sao lưu mang cả giờ làm tươi cũ, nên lượt `cloud-sync` kế có thể ghi đè ngay bằng luật mới; và giờ đổi lùi về trước mốc
đối tác đã lưu nên họ không thấy phần bị lùi. Làm tươi bằng mã cũ đóng giờ mới cho hai dòng, đối tác tự đọc lại.

Mã cũ ấy là mã đã chạy thật trên máy thu lúc 22:58 ngày 23/12. Lệnh lùi đã thử tới bước mở kết nối với một địa chỉ DB giả; chưa chạy trên DB thật.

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

Ngày 24/12, giờ Việt Nam.

| Bước | Lúc | Kết quả |
|---|---|---|
| 0. Hai lời của Mạnh | 09:03 | câu ký và «Cho đẩy data-api 0.3.1 lên vnre.io, và quay về 0.3.0 nếu phải lùi», gõ ở phiên PB42; chép ở `decisions.jsonl` |
| 1. Gộp PR 857 | 09:43 | commit gộp `ce4a8d719`; checkout chính còn ở `f0afe47fb` |
| 2. Đẩy 0.3.1 | 09:47:30 | kho công khai `5337eadd5` → `422d1ad80b54702d4ee74b6c1cddbd7e462601ba`, đúng 12 tệp; cây `a2d4d16e1` trùng cây `data-api` đã chấm |
| 2. Kiểm sau | 09:47:55 | `/health` và `/openapi.json` ra `0.3.1` ở `vnre.io` và `sandbox.vnre.io`; `/docs` 200; hai đường dữ liệu không khoá trả 401 |
| 3a. Sao lưu sổ | 09:48 | `~/.oneinvest/pb42-so-du-an-202612240948.sql`, 740 dòng sổ, 26 dòng phiên |
| 3b. Kéo `main` | 09:53:57 | phiên giám sát kéo, giữa hai lượt đồng bộ |
| 3c. Làm tươi sổ | 10:27:34 | dưới khoá `s4`, sau khi lượt đồng bộ đang chạy xong: 6,3 giây, 706 dự án, **2 dòng đổi** (mã 1 và 16) |
| 3c. Lên cloud | 10:55:51 | lượt `cloud-sync` bắt đầu 10:42:33; đối số lúc 10:56:17 hai bên bằng nhau |
| Kiểm bằng khoá thật | 11:08 | Mạnh chạy ở phiên PB41, gộp với `kiem-sau.sh --chang-b`; phiên PB41 đọc trong terminal và báo lại: `?project=1` ra 149, `?project=16` ra 86, 706 dự án khớp sổ |

Số trước khi đổi sổ, máy thu và cloud bằng nhau: 706 dự án, 865 toà, 287.207 căn; mã 1: 118 toà, mã 16: 69 toà; danh bạ 913 toà.

| | Trước | Chạy thử | Áp thật, máy thu và cloud |
|---|---:|---:|---:|
| dự án active | 706 | 706 | 706 |
| tổng toà | 865 | 913 | **913** |
| tổng căn | 287.207 | 310.390 | **310.390** |
| toà, căn của dự án mã 1 | 118 · 13.726 | | 149 · 32.400 |
| toà, căn của dự án mã 16 | 69 · 33.214 | | 86 · 37.723 |

Băm mã dự án, số toà, số căn, giờ đổi của cả 706 dòng ở máy thu và cloud trùng nhau.

**Khoảng lệch thật: 68 phút**, từ 09:47:55 tới chậm nhất 10:55:51, dài hơn ước 20–40 phút ở trên. Lý do: khoá `s4` do lượt chấm khác giữ tới 10:17, rồi phải chờ hết
một lượt đồng bộ và thêm một lượt nữa. Lần sau xin khoá `s4` trước khi đẩy bản mới.
