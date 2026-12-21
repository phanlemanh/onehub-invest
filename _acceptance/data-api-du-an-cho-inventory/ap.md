# PB41 đường tìm dự án cho Inventory — tờ áp chặng B

Chạy SAU khi PR gộp, từ checkout chính ở `main`, đúng thứ tự dưới. Mỗi bước có năm thứ: lệnh áp, số chạy thử, sao lưu trước, cách lùi,
lệnh kiểm sau. Số thật lệch số chạy thử thì dừng và báo, không tự sửa cho khớp.

| Bước | Việc | Lời cần có | Dòng gõ |
|---|---|---|---|
| B1 | Máy thu: migration 180 và lần làm tươi sổ đầu tiên | chữ ký Cổng Bằng chứng phủ bước này | — |
| B2 + B3 | Cloud: tạo bảng `registry_projects`, quyền `sync_swap`; lượt đồng bộ kế tự chép sổ lên | **lời riêng của Mạnh** (DDL, quyền, ghi dữ liệu cloud) | `Cho tạo bảng sổ dự án trên cloud và chép sổ lên` |
| B4 | Đẩy riêng phần data-api bản 0.3.0; nâng DB bản mẫu | **lời riêng của Mạnh** (deploy, ghi DB bản mẫu) | `Cho đẩy data-api 0.3.0 lên vnre.io và nâng DB bản mẫu` |

Ba điều bắt buộc:

- **Bảng trên cloud có đủ dòng trước, mã sau.** Mã 0.3.0 chạy khi chưa có bảng, hay bảng rỗng, thì `/v1/projects` trả 503. B4 chỉ bắt đầu khi
  lệnh kiểm sau của B3 đạt.
- **B2 kéo theo B3.** Trước B2, `sync-cloud` bỏ qua bảng này bằng một dòng nhật ký. Bảng vừa có trên cloud thì lượt đồng bộ kế (khoảng 40
  phút một lượt) tự chép, không đợi ai. Vì vậy hai bước đi chung một lời; không xin B2 riêng.
- **Hai lần chụp mã đã giao ra.** Lần một ngay sau A2: xong 21/12, 706 mã. Lần hai ngay trước lần làm tươi đầu ở B1. Mã nào từng trả cho đối tác
  mà không có trong sổ thì sau B4 sẽ thành 404 `NOT_FOUND`, trong khi trang nhật ký công khai hứa mã đã trả ra luôn tra được.

Lệnh `q` dùng ở các bước dưới (chỉ đọc DB máy thu):

```bash
q() { docker exec -e PGPASSWORD=oneinvest -e PGOPTIONS='-c default_transaction_read_only=on' one-invest-db psql -U oneinvest -h localhost -d oneinvest -Atc "$1"; }
```

Hai lệnh gọi cloud qua Management API, khoá đọc từ `~/.oneinvest/cloud.env`, không in:

```bash
cloud() { TEP="$1" node -e 'import("./pipeline/sync-cloud.mjs").then(async (m) => { const fs = await import("node:fs"); const t = fs.readFileSync(process.env.HOME + "/.oneinvest/cloud.env", "utf8").match(/SUPABASE_MGMT_TOKEN=(.*)/)[1].trim(); console.log(JSON.stringify(await m.mgmtExec(t)(fs.readFileSync(process.env.TEP, "utf8")))); })'; }
hoi() { local f; f=$(mktemp); printf '%s' "$1" > "$f"; cloud "$f"; rm -f "$f"; }
```

## B1 — Máy thu: migration 180, lần làm tươi đầu

**Trước hết, lần chụp mã thứ hai.** Khoá thật chỉ Mạnh giữ, nên Mạnh chạy một lệnh (chỉ đọc, dán khoá khi được hỏi); đạt khi in ba dòng `ĐẠT`:

```bash
bash ~/dev/onehub-invest/_acceptance/data-api-du-an-cho-inventory/chang-a/kiem-sau.sh
```

**Lệnh áp:**

```bash
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -v ON_ERROR_STOP=1 -1 < db/migrations/180_so_du_an_cong_khai.sql
```

```bash
node pipeline/lam-tuoi-so-du-an.mjs --neu-cu 0 $(printf -- '--them-ma %s ' ~/.local/share/onehub/pb41/ma-da-giao-*.json)
```

Từ lúc 180 có mặt, mỗi lượt `cloud-sync` tự làm tươi sổ khi sổ cũ hơn 6 giờ. Lượt ấy chen vào giữa hai lệnh trên thì không hỏng gì: mã đã chụp vẫn được
thêm ở lệnh thứ hai, vì `--neu-cu 0` không nhìn tuổi sổ. Lệnh thứ hai in «đang có lượt làm tươi khác» nghĩa là nó chưa thêm mã nào: chờ một phút rồi chạy lại.

**Số chạy thử.** Lấy từ E5 (`rang/chay.sh so-du-an-that`, bản chép DB máy thu trên M5, commit `3da077f`, 21/12): đạt, mọi dòng khớp câu đếm viết riêng, lượt thứ hai 0 dòng đổi.
Cột giữa đếm chỉ đọc trên DB máy thu 22/12 bằng cùng luật; bản chép M5 và máy thu ra cùng số.

| Dòng | Đếm máy thu | E5 | Áp thật |
|---|---:|---:|---:|
| dự án active | 706 | 706 | |
| dự án thiếu tỉnh | 0 | 0 | |
| tổng toà | 865 | 865 | |
| tổng căn | 287.207 | 287.207 | |
| tên khác | 30 trước khi lọc | 25 sau khi lọc | |
| giây một lượt | | 6,7 rồi 5,5 | |

Lệch quá 1 % so với cột E5 ở dòng dự án, toà, căn thì dừng và báo.

**Vì sao 865 toà, không phải 913.** 48 toà (23.183 căn) của hai dự án treo sâu hơn một cấp: 31 toà ở phân khu con của phân khu, 17 toà ở nút toà. Luật sẵn
có của data-api (từ DN4) chỉ nhận toà treo ở dự án hoặc phân khu trực tiếp, nên `/v1/properties` cũng trả `projectId` rỗng cho 48 toà ấy. Sổ theo đúng luật đó để
hai đường nói cùng một số; `buildingCount` và `unitCount` của hai dự án này vì thế thấp hơn thật. Việc sửa cả hai đường là hàng PB42,
xếp sau khi PB41 vào main. Số 305.881 căn ở bảng phủ của hợp đồng đếm cả phân khu
con của phân khu, nên cao hơn 18.674 căn.

**Sao lưu trước.** Migration chỉ tạo hai bảng và một view mới, không đổi bảng nào đang có. Trước khi áp, câu dưới phải ra ba dòng trống:

```bash
q "SELECT to_regclass('danh_ba_so_du_an') UNION ALL SELECT to_regclass('danh_ba_so_du_an_phien') UNION ALL SELECT to_regclass('registry_projects')"
```

**Cách lùi.** Sổ giữ giờ đổi và mã của dự án đã hết tin, không dựng lại được từ danh bạ, nên chép sổ ra tệp trước khi gỡ:

```bash
docker exec -e PGPASSWORD=oneinvest one-invest-db pg_dump -U oneinvest -h localhost -d oneinvest -t danh_ba_so_du_an -t danh_ba_so_du_an_phien > ~/.oneinvest/pb41-so-du-an-$(date +%Y%m%d%H%M).sql
```

```bash
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -v ON_ERROR_STOP=1 -1 < db/migrations/lui/lui-180.sql
```

Phục hồi sổ từ tệp ấy đưa giờ đổi lùi về trước mốc đối tác đã lưu, nên họ sẽ không thấy phần bị lùi. Sau khi phục hồi phải đóng giờ mới cho mọi dòng; đối tác đọc lại
trọn danh sách một lần:

```bash
docker exec -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -c "UPDATE danh_ba_so_du_an SET modified_at = now()"
```

Gỡ xong, bước làm tươi và `sync-cloud` tự bỏ qua, mỗi bên một dòng nhật ký.

**Lệnh kiểm sau:**

```bash
q "SELECT 'active', count(*) FILTER (WHERE status = 'active') FROM registry_projects UNION ALL SELECT 'thiếu tỉnh', count(*) FROM registry_projects WHERE iso_region IS NULL UNION ALL SELECT 'toà', sum(building_count) FROM registry_projects UNION ALL SELECT 'căn', sum(unit_count) FROM registry_projects UNION ALL SELECT 'tên khác', sum(cardinality(alternate_names)) FROM registry_projects"
```

Mọi mã đã chụp phải có trong sổ; câu dưới in số mã thiếu của từng tệp, phải là 0:

```bash
for f in ~/.local/share/onehub/pb41/ma-da-giao-*.json; do q "SELECT count(*) FROM jsonb_array_elements_text('$(cat "$f")'::jsonb) m WHERE NOT EXISTS (SELECT 1 FROM registry_projects r WHERE r.project_node_id = m::bigint)"; done
```

## B2 — Cloud: bảng và quyền (lời riêng của Mạnh, phủ luôn B3)

**Lệnh áp**, đúng thứ tự:

```bash
cloud docs/ops/cloud-schema-catchup-2026-12-21-so-du-an.sql
```

```bash
cloud docs/ops/cloud-grant-2026-12-21-so-du-an-sync-swap.sql
```

**Số chạy thử.** E7 (`rang/chay.sh ddl-cloud`): hai tệp áp hai lần liền trên lược đồ thử, cột khớp view của máy thu, `anon` và `authenticated` không đọc được, `sync_swap`
có đúng ba quyền. Đạt 4/4 ca trên M5 (commit `3da077f`, 21/12).

**Sao lưu trước.** Bảng chưa có trên cloud, không có dữ liệu để sao lưu. Trước khi áp, câu dưới phải ra `null`; khác thì dừng:

```bash
hoi "SELECT to_regclass('public.registry_projects')::text AS co"
```

**Cách lùi.** Chỉ khi B4 chưa chạy, hoặc sau khi đã lùi B4; gỡ bảng lúc mã 0.3.0 đang chạy thì `/v1/projects` trả 503.

```bash
hoi "DROP TABLE IF EXISTS registry_projects"
```

Không bảng nào tham chiếu nó. Lượt đồng bộ sau tự bỏ qua.

**Lệnh kiểm sau.** Câu đầu phải ra đúng ba quyền `DELETE`, `INSERT`, `SELECT`; lệnh thứ hai phải in `sạch`:

```bash
hoi "SELECT privilege_type FROM information_schema.role_table_grants WHERE grantee = 'sync_swap' AND table_name = 'registry_projects' ORDER BY 1"
```

```bash
node pipeline/sync-cloud.mjs --kiem-anon
```

## B3 — Lượt đồng bộ đầu chở sổ (nằm trong lời của B2)

**Lệnh áp.** Không gõ gì: lượt `cloud-sync` kế của launchd tự chép. Cần ngay thì chạy tay, khi không lượt nào đang chạy:

```bash
node pipeline/sync-cloud.mjs
```

**Số chạy thử.** E6 (`rang/chay.sh sync`): bảng có mặt thì sync chép đủ và chép lại không đổi gì; cloud chưa có bảng thì bỏ qua đúng một dòng; tên nguồn
lọt qua bước che thì cả lượt dừng; một tên trùng mã nguồn thì lượt chỉ bỏ sổ dự án, bảng khác vẫn đi. Đạt 29/29 ca trên M5 (commit `3da077f`, 21/12). Số dòng dự kiến: bằng số dòng sổ máy thu ở B1 (khoảng 706).

**Sao lưu trước.** Bảng cloud rỗng (vừa tạo ở B2), không có gì để sao lưu. Các bảng khác đi như mọi lượt sync hằng ngày.

**Cách lùi.** Bảng chỉ là bản chép, máy thu còn nguyên sổ. Muốn dừng hẳn thì gỡ bảng như «Cách lùi» của B2. Lượt đồng bộ tăng dần so với
sổ băm ở máy thu, không so với cloud, nên bảng vừa gỡ rồi tạo lại, hay vừa bị xoá dòng, có thể trống tới lượt đối soát trọn kế. Muốn đầy ngay thì chạy:

```bash
node pipeline/sync-cloud.mjs --tron
```

**Lệnh kiểm sau.** Hai lệnh phải ra cùng hai số và cùng giờ (sổ vừa làm tươi giữa chừng thì chờ lượt đồng bộ kế rồi so lại):

```bash
hoi "SELECT count(*)::int AS tong, count(*) FILTER (WHERE status = 'active')::int AS active, max(modified_at) AS gio FROM registry_projects"
```

```bash
q "SELECT count(*), count(*) FILTER (WHERE status = 'active'), max(modified_at) FROM registry_projects"
```

## B4 — Đẩy data-api 0.3.0, nâng DB bản mẫu (lời riêng của Mạnh)

Đẩy riêng phần `data-api/` như A2; **không chạy trọn `/sync-public`** (lý do ở `chang-a/CAC-BUOC.md`). Bản thật và bản mẫu cùng dựng lại từ một lần đẩy, nên nâng DB
bản mẫu trước khi đẩy, kẻo `/v1/projects` của bản mẫu trả 503.

**Lệnh áp.**

1. Nâng DB bản mẫu. Lệnh thêm bảng `registry_projects` với ba dòng mẫu; nếu A3 chưa làm thì làm luôn phần của A3; chạy lại không đổi gì. Lệnh đầu chỉ đọc:

   ```bash
   (set -a; . ~/.config/onehub/neon-ban-mau.env; set +a; node _acceptance/data-api-du-an-cho-inventory/chang-a/nang-db-ban-mau.mjs)
   ```

   ```bash
   (set -a; . ~/.config/onehub/neon-ban-mau.env; set +a; node _acceptance/data-api-du-an-cho-inventory/chang-a/nang-db-ban-mau.mjs --ghi)
   ```

2. Soát phần sắp công bố như bảng cuối `chang-a/CAC-BUOC.md`, rồi dựng ảnh chụp (chưa đẩy gì):

   ```bash
   PUB=https://github.com/phanlemanh/vnre-data-api.git
   git fetch -q origin main && MAIN=$(git rev-parse 'FETCH_HEAD^{commit}') && CAY=$(git rev-parse "$MAIN:data-api") \
     && git fetch -q "$PUB" main && CHA=$(git rev-parse FETCH_HEAD) \
     && ANH=$(git commit-tree "$CAY" -p "$CHA" -m "VNRE Data API 0.3.0 — $(date -u +%Y-%m-%d)") \
     && git update-ref refs/sync-public/day-pb41b "$ANH" \
     && echo "main $MAIN · cây data-api $CAY · cha $CHA · ảnh chụp $ANH" && git diff --stat "$CHA" "$ANH"
   ```

   Danh sách tệp phải đúng phần của PB41; có tệp của việc khác thì dừng và soát việc ấy trước.

3. Đẩy:

   ```bash
   git push https://github.com/phanlemanh/vnre-data-api.git refs/sync-public/day-pb41b:refs/heads/main
   ```

**Số chạy thử.** E9, E10, E11 (route trên bản chép DB máy thu, diễn lại bản sao của đối tác), E13 (DB mẫu, lệnh nâng, lùi), E15 (lệnh kiểm sau dưới đây trên data-api thật
dựng ở DB thử). Đạt trên M5 (commit `3da077f`, 21/12): E9 và E11 18/18 ca, E10 8/8, E13 5/5 và 18/18 cùng nâng, chạy lại, lùi; E15 6/6. Đích sau khi đẩy: phiên bản `0.3.0`; số dự án bằng số dòng `active` của sổ; 0 mã mất.

**Sao lưu trước.** Ghi mã bản đang chạy của hai project (Vercel → Deployments, dòng «Current») vào mục «Đã làm» cuối tệp này; đó là chỗ lùi. DB bản mẫu chỉ có dữ liệu bịa và
khoá thử; lệnh nâng chạy trong một giao dịch, tự kiểm số khoá giữ nguyên, lệch thì lùi hết.

**Cách lùi.** Vercel → Deployments → bản đã ghi → «Promote to Production», mỗi project một lần. Kho công khai không cần lùi. Bản 0.2.0 không đọc `registry_projects`, nên bảng trên
cloud và DB mẫu đã nâng cứ để nguyên.

**Lệnh kiểm sau.**

Phiên bản, phải ra `0.3.0` hai lần:

```bash
for h in vnre.io sandbox.vnre.io; do curl -s "https://$h/health" | node -pe 'JSON.parse(require("fs").readFileSync(0)).version'; done
```

Bản thật, Mạnh chạy và dán khoá khi được hỏi (chỉ đọc):

```bash
bash ~/dev/onehub-invest/_acceptance/data-api-du-an-cho-inventory/chang-a/kiem-sau.sh --chang-b
```

Đạt khi hai dòng dưới có hai số bằng nhau, số mã mất là 0, và dòng cuối là `XONG`:

- `du-an active <API> · sổ <máy thu>`
- `phan-doi <API> · sổ <máy thu>`
- `ma-mat 0`

Hai số lệch nhau mà sổ vừa làm tươi thì chờ một lượt đồng bộ rồi chạy lại; vẫn lệch thì dừng và báo.

Bản mẫu, phải ra `3` (ba trạng thái dự án mẫu):

```bash
(set -a; . ~/.config/onehub/neon-ban-mau.env; set +a; curl -s -H "Authorization: Bearer $VNRE_TEST_KEY" 'https://sandbox.vnre.io/v1/projects?updatedSince=2000-01-01T00:00:00Z' | node -pe 'JSON.parse(require("fs").readFileSync(0)).meta.total')
```

## Sau B4

Trả lời trên issue 822 cần lời của Mạnh. Khi trả lời, bỏ lời dặn tạm của chặng A («chưa được xoá dự án khi thấy vắng mặt») và chỉ sang mục «Keeping a copy» của README data-api.

## Đã làm

Chưa bước nào.
