# Tờ áp — GC3 dien-tich-suy-ra-len-cong

Chạy SAU khi PR gộp, từ checkout chính `~/dev/onehub-invest` ở `main`, trên Mac mini (máy thu), và SAU tờ áp GC2 (cột `value_low`,
phát biểu `dtsr-*` đã có trên máy thu). Hai phần: máy thu (theo chữ ký Cổng Bằng chứng) và cloud. Lệch số thì dừng và báo GS, không
tự sửa cho khớp.

Lời riêng của Mạnh cho phần cloud (Hỏi-5, Cổng Phạm vi 02/12 «theo khuyến nghị»): tạo bảng cloud `offer_area_band`, cấp `sync_swap`
SELECT, INSERT, DELETE, cho lượt sync ghi dữ liệu — áp sau gộp theo tờ này. Bảng có mặt trên cloud thì lượt sync kế (launchd, khoảng
40′) tự ghi, nên 1b, 1c chạy liền nhau; app trên Vercel thấy bảng (dò `to_regclass`, nhớ 5 phút) là tin dải bắt đầu hiện.

## Lệnh áp

1a. Máy thu — migration 158 (một view, không đổi dữ liệu) rồi 168 (chỉ mục silver_labels theo bài để view đọc nhanh; lùi bằng lui/lui-168.sql):

```bash
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -v ON_ERROR_STOP=1 < db/migrations/158_offer_area_band.sql
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -v ON_ERROR_STOP=1 < db/migrations/168_offer_area_band_nhanh.sql
```

1b. Đo số trên màn TRƯỚC (cloud, chỉ đọc — số X của «Đường đo»), rồi tạo bảng cloud qua Management API (khoá ở
`~/.oneinvest/cloud.env`, không in khoá):

```bash
cd app && node --import tsx --input-type=module -e '
const fs = await import("node:fs"); const { VISIBLE } = await import("./src/lib/offers-public.ts"); const m = await import("../pipeline/sync-cloud.mjs");
const t = fs.readFileSync(process.env.HOME + "/.oneinvest/cloud.env", "utf8").match(/SUPABASE_MGMT_TOKEN=(.*)/)[1].trim();
const coBang = (await m.mgmtExec(t)("SELECT to_regclass(\x27offer_area_band\x27) IS NOT NULL AS co"))[0].co;
const dk = coBang ? "(o.area_m2 > 0 OR EXISTS (SELECT 1 FROM offer_area_band b WHERE b.offer_id = o.offer_id))" : "o.area_m2 > 0";
console.log(coBang ? "SAU" : "TRUOC", JSON.stringify(await m.mgmtExec(t)(`SELECT o.kind, count(*)::int AS n FROM sale_offers o JOIN areas a ON a.id = o.area_id WHERE o.source = \x27S03\x27 AND ${VISIBLE.replace("__DIEN_TICH__", dk)} GROUP BY 1 ORDER BY 1`)));
process.exit(0)'
cd ..
node -e 'import("./pipeline/sync-cloud.mjs").then(async (m) => { const t = (await import("node:fs")).readFileSync(process.env.HOME + "/.oneinvest/cloud.env", "utf8").match(/SUPABASE_MGMT_TOKEN=(.*)/)[1].trim(); const ex = m.mgmtExec(t); await ex((await import("node:fs")).readFileSync("docs/ops/cloud-schema-catchup-2026-12-02-offer-area-band.sql", "utf8")); console.log("đã áp"); })'
```

1c. Cloud — quyền của role tráo `sync_swap` trên bảng mới, ngay sau 1b, cùng cách gọi:

```bash
node -e 'import("./pipeline/sync-cloud.mjs").then(async (m) => { const t = (await import("node:fs")).readFileSync(process.env.HOME + "/.oneinvest/cloud.env", "utf8").match(/SUPABASE_MGMT_TOKEN=(.*)/)[1].trim(); const ex = m.mgmtExec(t); await ex((await import("node:fs")).readFileSync("docs/ops/cloud-grant-2026-12-02-offer-area-band-sync-swap.sql", "utf8")); console.log("đã cấp"); })'
```

1d. Lượt sync kế (launchd `cloud-sync` hay chạy tay `node pipeline/sync-cloud.mjs`) tự chép bảng, không cần lệnh riêng. Nhật ký lượt
(`pipeline/logs/cloud-sync.log`) in một dòng `  offer_area_band: <n>`; `<n>` phải bằng số dòng view máy thu đếm cùng giờ (lệnh kiểm
sau, dòng 1), lệch quá 2 % (tin trượt giữa hai lần đếm) thì dừng và báo.

Trước 1b, chạy lượt khô trên máy thu (không gọi cloud), view phải có dòng và mọi dòng là tin S03 sống thiếu m²:

```bash
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -X -A -c "SELECT o.kind, b.muc, count(*) FROM offer_area_band b JOIN sale_offers o USING (offer_id) GROUP BY 1, 2 ORDER BY 1, 2" -c "SELECT count(*) AS sai FROM offer_area_band b JOIN sale_offers o USING (offer_id) WHERE o.source <> 'S03' OR coalesce(o.area_m2, 0) > 0"   # sai phải 0
```

## Số chạy thử

Đo chỉ đọc trên DB máy thu 02/12 (câu của `pipeline/sql/430_dien_tich_suy_ra.sql` qua GC2, nhóm ≥ 5 tin có số; 154, 158 chưa áp):

| Ô | Bán | Thuê |
|---|---:|---:|
| Tin thiếu m² có dải — trục / toà / phân khu | 1 / 89 / 298 (388) | 1 / 496 / 1.569 (2.066) |
| Trong đó bị loại vì nhãn ý định khác `offer` | 0 | 5 (inquiry 4 · unknown 1) |
| Dòng view `offer_area_band` dự kiến | ≤ 388 | ≤ 2.061 |
| Tin thêm trên Invest (sau điều kiện giá, phường, độ tươi của `VISIBLE`) | ≤ 388 | ≤ 2.061 |

Số thật trên bản chép DB máy thu của riêng lượt (E3, `gc3_app` trên M5) in ở báo cáo bằng chứng: dòng `GC3-AC-3 <loại>: trước … · sau
… · thêm … · đếm độc lập …`. Số lượt áp sẽ khác vì tin trượt theo ngày; so với lượt khô cùng giờ, không so với bảng này.

## Sao lưu trước

- Máy thu: migration chỉ tạo view; ghi lại định nghĩa hiện có:
  `docker exec -i -e PGPASSWORD=oneinvest one-invest-db pg_dump -U oneinvest -h localhost -d oneinvest --schema-only -t offer_area_band > /tmp/gc3-truoc.sql` (rỗng là đúng — view chưa có).
- Cloud: chụp danh sách bảng `public` trước khi áp (`SELECT table_name FROM information_schema.tables WHERE table_schema='public'`),
  lưu ở scratchpad của phiên áp; `offer_area_band` phải chưa có. Ghi số X của dòng 1b (TRUOC) vào báo cáo áp.
- Cloud, trước 1c: chụp quyền hiện có của `sync_swap` (`SELECT table_name, privilege_type FROM information_schema.role_table_grants
  WHERE grantee = 'sync_swap' ORDER BY 1, 2`) cùng chỗ; bảng mới phải chưa có dòng nào.

## Cách lùi

- Cloud: (chỉ lùi quyền) `REVOKE ALL ON offer_area_band FROM sync_swap;` · (lùi trọn) hai nấc, KHÔNG `DROP` ngay: app nhớ kết quả
  dò «có bảng» 5 phút ở từng phiên bản đang chạy, nên `DROP` trước thì trang tin lỗi `42P01` tới 5 phút (soát S4 r1).
  1. Máy thu bỏ view trước (dòng dưới) để lượt sync thôi đẩy bảng (`BANG_TUY_CHON` bỏ qua bảng vắng, có cảnh báo).
  2. Cloud `DELETE FROM offer_area_band;` — tin dải rời cổng ngay ở lượt đọc kế, không lỗi (điều kiện vẫn chạy, chỉ không còn dòng).
  3. `DROP TABLE IF EXISTS offer_area_band;` (không bảng nào tham chiếu) chỉ sau khi bản revert mã đã triển khai, hoặc khi chấp nhận
     tới 5 phút lỗi. Sau `DROP`, app về đúng chuỗi `VISIBLE` cũ.
- Máy thu: `docker exec -i … psql … < _acceptance/dien-tich-suy-ra-len-cong/lui/lui-168.sql` (bỏ chỉ mục) rồi `lui-158.sql` (bỏ view).
- Lùi mã: revert PR — `FILL` mất `offer_area_band`, app về điều kiện cũ; bảng cloud còn thì xoá theo dòng trên.

## Lệnh kiểm sau

```bash
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -X -A -c "SELECT count(*) FROM offer_area_band"   # máy thu, cạnh dòng nhật ký 1d
node -e 'import("./pipeline/sync-cloud.mjs").then(async (m) => { const t = (await import("node:fs")).readFileSync(process.env.HOME + "/.oneinvest/cloud.env", "utf8").match(/SUPABASE_MGMT_TOKEN=(.*)/)[1].trim(); console.log(JSON.stringify(await m.mgmtExec(t)("SELECT count(*)::int AS n, count(*) FILTER (WHERE area_low > area_high)::int AS nguoc FROM offer_area_band"))); })'   # cloud: n bằng máy thu, nguoc 0
node pipeline/sync-cloud.mjs --kiem-anon                               # anon/authenticated không đọc được offer_area_band
```

Sau 1c, quyền của `sync_swap` trên bảng mới phải đúng SELECT, INSERT, DELETE, không UPDATE (câu catalog ở «Sao lưu trước» lọc
`table_name = 'offer_area_band'` — đúng 3 dòng). Sau 1d và 5 phút, chạy lại lệnh đo của 1b: in `SAU` với số Y; **số trên màn**: Y − X
theo từng loại bằng số tin S03 thiếu m² có dòng `offer_area_band` trên cloud thoả `VISIBLE` (≤ 388 bán, ≤ 2.061 thuê); mở
`/vn/hanoi/listings/sale` trên Invest cloud, thẻ một tin dải hiện «≈ a–b m² · suy ra».

Báo số thật cạnh số chạy thử ở trên; lệch thì dừng, báo GS.
