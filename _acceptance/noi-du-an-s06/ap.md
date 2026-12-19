# Tờ áp — DA7 nối dự án S06

Chạy SAU khi PR gộp, từ checkout chính ở `main` (`~/dev/onehub-invest`), theo đúng thứ tự dưới. Mỗi bước có năm thứ: lệnh áp, số chạy
thử, sao lưu trước, cách lùi, lệnh kiểm sau. Lệch số thì dừng và báo, không tự sửa cho khớp. Không có migration: hàng chỉ ghi bốn bảng
`project_links`, `project_link_rules`, `registry_aliases`, `asset_nodes` qua lệnh của hàng.

| Bước | Việc | Lời cần có |
|---|---|---|
| 1 | Thẻ lượt hai trên DB máy thu (`--the`, `--ap`) | chữ ký Cổng Bằng chứng **và** lời riêng của Mạnh kèm băm thẻ (Hỏi-3) **và** lời riêng của Mạnh cho phần cloud |
| 2 | Tờ quyết cho mã máy không nối được (`--to-quyet`, người điền, `--kiem-quyet`, `--ap-quyet`) | lời riêng của Mạnh kèm băm tờ đã điền **và** lời cho phần cloud (cùng lời của bước 1 nếu lời ấy nêu cả tờ) |
| 3 | Kiểm sau (E9, AC-9) | không cần lời — chỉ đọc |

## Phần cloud — lời riêng của Mạnh, tách khỏi chữ ký Cổng Bằng chứng

Áp lên máy thu **kéo theo ghi lên cloud**: `scripts/cloud-sync.sh` chạy `pipeline/sync-cloud.mjs` mỗi lượt launchd (nhịp 15′), và
`asset_nodes` nằm trong danh sách bảng gửi. Lượt thẻ hai đúc **136 nút ứng viên mới** (đo 18/12, `design.md`; chạy thử E7 trên bản chép máy thu: 140), tờ quyết đúc thêm
nút cho mỗi dòng `duc:`; trong khoảng 15′ sau lệnh áp các nút này lên cloud và cổng Invest theo đường danh bạ có sẵn (cặp mã → nút đi
qua `offer_registry_link`). `project_links`, `registry_aliases` không lên cloud (migration 100).

Vì thế:

- Chữ ký Cổng Bằng chứng chỉ phủ phần ghi DB máy thu. Ghi dữ liệu lên Supabase là việc «vẫn cần lời riêng của Mạnh» (AGENTS.md, mục
  «Ai quyết gì»), nên thẻ Cổng Bằng chứng nêu riêng câu hỏi cloud và bước 1, 2 **chỉ chạy khi đã có lời cloud**.
- Không có lời cloud thì không áp bước 1, 2. Không tạm dừng launchd để «áp máy thu trước, cloud sau»: dừng dịch vụ nền là một lời
  riêng khác, ngoài hồ sơ này.
- Nút đúc không bao giờ bị xoá (xoá là việc không lùi được). Đảo luật chỉ tháo cặp và nghỉ bí danh; nút đã lên cloud ở lại danh bạ,
  không còn mã S06 nào trỏ vào. Gỡ các nút ấy, nếu cần, là việc riêng.

## Bước 1 — Thẻ lượt hai

**Lệnh áp.** Dựng thẻ (chỉ đọc), Mạnh đọc thẻ và gõ lời áp kèm băm in ở dòng «băm …», rồi áp đúng băm ấy:

```bash
cd ~/dev/onehub-invest/pipeline
node noi-du-an-s06.mjs --the ../state/noi-s06-the-l2.md          # in băm <64 hex>; thẻ ở state/ (gitignored, có mã nguồn)
node noi-du-an-s06.mjs --ap --bam <băm Mạnh gõ> --nguoi <tên người gõ lời>
```

Băm lệch (DB đổi giữa lúc dựng và lúc áp) thì lệnh từ chối, không ghi: dựng thẻ lại, xin lời lại với băm mới.

**Số chạy thử.** Lấy từ E7 (`da7_kho`, `do-noi-s06.mjs`) chạy trên bản chép DB máy thu 18/12 dưới khoá s4, ở đầu nhánh dd42f22e sau bản sửa AC-5, thoát 0 (`evidence/E7-may-thu-20261218T080829Z.txt`, sổ `d-20261218T081114Z-20`):

| Ô | Đo 18/12 (design) | Chạy thử E7 |
|---|---|---|
| Mã ≥10 tin trong phạm vi | 501 | 505 |
| Mã có trạng thái sau thẻ | 501 | 505 (464 nối một lời khai · 18 nối xác minh · 17 thiếu tên · 6 thiếu xã) |
| Nút đúc mới | 136 | 140 (0 thiếu xã cấp phường) |
| Mã `chua_noi` do máy sau thẻ (lên tờ) | 23 | 23 |
| Cặp `noi` lệch tỉnh | 0 | 0 |
| Thời gian thẻ + áp | — | dựng 2,2 giây · áp 2,5 giây |

Lệch với số chạy thử quá phần DB đổi tự nhiên giữa hai lần (mã mới vượt ngưỡng 10 tin) thì dừng và báo.

**Sao lưu trước.** Bốn bảng, cả lược đồ lẫn dữ liệu, ra tệp ngoài kho:

```bash
mkdir -p ~/.oneinvest/sao-luu && docker exec -i -e PGPASSWORD=oneinvest one-invest-db pg_dump -U oneinvest -h localhost -d oneinvest \
  -t project_links -t project_link_rules -t registry_aliases -t asset_nodes > ~/.oneinvest/sao-luu/da7-truoc-the-l2-$(date +%Y%m%dT%H%M).sql
```

Bản này để đối chiếu và điều tra; khôi phục nguyên bảng từ nó không phải cách lùi thường (`registry_aliases` chỉ thêm, chặn DELETE; và
`asset_nodes` đã lên cloud).

**Cách lùi.** Đảo luật lượt hai bằng lệnh của DA32:

```bash
node noi-du-an-s06.mjs --dao <rule_id lượt hai> --nguoi <tên>
```

Lưu ý phạm vi: `--ap` ghi lại mọi mã có trong thẻ vào luật mới (trừ mã người quyết), nên đảo luật lượt hai đưa **mọi** mã của luật ấy
về `chua_noi` / `dao-luat` và nghỉ bí danh, kể cả 341 mã đã nối từ lượt một. Muốn có lại cặp cho các mã đúng thì dựng thẻ mới và áp
lại (lời mới kèm băm). Nút đúc ở lại, như mục cloud.

**Lệnh kiểm sau.**

```bash
node scripts/soat-noi-s06.mjs          # thoát 0: mọi mã ≥10 tin có trạng thái, 0 lệch tỉnh, 0 không kiểm được tỉnh, 0 nút đúc không xã cấp phường
psql "$DATABASE_URL" -f ../_acceptance/noi-du-an-s06/probes/dem-noi-s06.sql   # đếm độc lập theo trạng thái, so với số chạy thử
```

(`DATABASE_URL` mặc định của lệnh là DB máy thu `oneinvest` :5433; psql chạy được bằng `docker exec -i … psql` như phần sao lưu.)

## Bước 2 — Tờ quyết

**Lệnh áp.** Dựng tờ (chỉ đọc), người điền ô `quyet` từng dòng, máy kiểm (không ghi), Mạnh gõ lời áp kèm «băm tờ đã điền», rồi áp:

```bash
cd ~/dev/onehub-invest/pipeline
node noi-du-an-s06.mjs --to-quyet ../state/noi-s06-to-quyet.json    # tờ JSON + Markdown, đề xuất ≤3 nút cùng tỉnh mỗi dòng
# người điền ô quyet: noi:<id nút>[@<id xã>] · duc:<tên>[@<id xã>] · tu-choi:<lý do> · để trống = giữ dòng máy
node noi-du-an-s06.mjs --kiem-quyet ../state/noi-s06-to-quyet.json  # mười rào từng dòng; dòng cuối «băm tờ đã điền: <hex>»
node noi-du-an-s06.mjs --ap-quyet ../state/noi-s06-to-quyet.json --bam <băm Mạnh gõ> --nguoi <tên người gõ lời>
```

Một dòng vi phạm thì `--ap-quyet` từ chối cả tờ, nêu từng dòng và tên rào, không ghi dòng nào. Lượt thẻ chạy giữa lúc dựng tờ và lúc
áp làm đổi lý do máy của mã thì rào `to-cu` chặn: dựng tờ lại. Áp lại đúng tờ đã áp thì in «đã áp, không đổi», thoát 0.

**Số chạy thử.** Lấy từ cùng lượt E7 của bước 1 (tờ điền theo đề xuất đầu không cờ, còn lại `tu-choi:thu`):

| Ô | Chạy thử E7 |
|---|---|
| Dòng trên tờ (= mã `chua_noi` do máy ≥10 tin) | 23 (probe đếm độc lập 23) |
| Dòng có đề xuất | 13 (15 đề xuất) |
| `noi` · `duc` · `tu-choi` · trống | 10 · 0 · 13 · 0 |
| Mã chưa người quyết sau áp | 0 |
| Thời gian dựng tờ + áp | dựng 3,2 giây · kiểm 2,1 giây · áp 2,1 giây |

Tờ thật do người điền nên số từng loại sẽ khác bản chạy thử; điều phải khớp là: số dòng trên tờ = số mã `chua_noi` do máy của bước 1, và
sau áp còn 0 mã chưa người quyết.

**Sao lưu trước.** Như bước 1, tệp `da7-truoc-to-quyet-<giờ>.sql`; giữ thêm bản tờ đã điền (`state/`, gitignored) cạnh băm Mạnh gõ.

**Cách lùi.** Đảo luật của tờ (`can_cu = 'S06-nguoi-duyet'`, `rule_id` in ở dòng «đã áp tờ: luật <id> …»):

```bash
node noi-du-an-s06.mjs --dao <rule_id của tờ> --nguoi <tên>
```

Dòng `noi`, `duc` của tờ về `chua_noi` / `dao-luat`, bí danh nghỉ; dòng `tu-choi` giữ lý do `nguoi:…` nhưng luật đã đảo nên thẻ kế xếp
lại mã theo luật máy (nhánh «giữ quyết người» chỉ giữ luật tờ chưa đảo). Nút do tờ đúc ở lại, không còn là nút ứng viên của chính mã.

**Lệnh kiểm sau.** Chính là bước 3.

## Bước 3 — Kiểm sau (E9, AC-9)

```bash
cd ~/dev/onehub-invest/pipeline
node scripts/soat-noi-s06.mjs --doi-nguoi-quyet
```

Đạt khi thoát 0: mọi mã ≥10 tin có trạng thái, «mã chưa người quyết: 0», «cặp noi lệch tỉnh: 0», «cặp noi không kiểm được tỉnh: 0»,
«nút đúc không xã cấp phường: 0». Dòng «CẢNH BÁO nut-xac-minh-cap-tinh» (2 mã vào một nút xác minh nhập tay có xã đầu cấp tỉnh, Hỏi-4)
là ngoại lệ đã khai, không làm đỏ. Báo số thật cạnh số chạy thử của bước 1, 2.
