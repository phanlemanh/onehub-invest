// kho-dn4.mjs — DN4 danh-ba-len-cloud E10 (AC-9): lượt khô của sync trên bản chép DB máy thu (CHỈ ĐỌC), không đường nào tới cloud.
// Chạy: DATABASE_URL=<bản chép> node _acceptance/danh-ba-len-cloud/probes/kho-dn4.mjs
// 1. Câu đếm độc lập probes/dem-danh-ba.sql (luật L4 viết lại bằng GROUP BY … HAVING, không đọc v_toa_l4 hay câu của sync).
// 2. syncOnce kho:true, kiểu trọn, fill = mười bảng DN4 (exec chặn mọi lời gọi cloud) → số dòng payload từng bảng, in cạnh số đếm.
// 3. Đếm thô tên nguồn trên payload đã che (scripts/do-ten-nguon-cloud.mjs, độc lập với lõi che/soát) phải 0.
// 4. Lượt tăng dần trên sổ của lượt trọn (không đổi dữ liệu giữa hai lượt): gửi 0 dòng, xoá 0 khoá cho tám bảng danh bạ.
// Số L4 bỏ ra in cạnh đếm 04/12 (25 toà, 15.187 căn, 15.237 bí danh) — dữ liệu trôi thì lệch được, chỉ in, không chặn.
// Mã 0 khi mọi bảng lệch 0, đếm thô 0 và tám bảng gửi 0 ở lượt hai. Không in giá trị dòng nào.
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import path from "node:path";

const goc = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const require = createRequire(path.join(goc, "pipeline/package.json"));
const pg = require("pg");
const { syncOnce, execKho, localTypes, RENAME, DANH_BA_DN4, BANG_CHIEU_DN4 } = await import(path.join(goc, "pipeline/sync-cloud.mjs"));
const { demThoDuLieu } = await import(path.join(goc, "scripts/do-ten-nguon-cloud.mjs"));
const { docSourceNameEntries } = await import(path.join(goc, "pipeline/lib/source-name-entries.mjs"));

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("kho-dn4: thiếu DATABASE_URL (bản chép DB máy thu, chỉ đọc)");
  process.exit(2);
}
// Mọi biến đường cloud trỏ cổng chết: lượt khô không đọc chúng, nhưng lỡ có đường nào thì nó gãy thay vì tới cloud.
for (const k of ["SUPABASE_DB_URL", "CLOUD_DATABASE_URL", "SUPABASE_URL"]) process.env[k] = "postgres://x:x@127.0.0.1:1/khong";
delete process.env.SUPABASE_MGMT_TOKEN;

const local = new pg.Client({ connectionString: url, types: localTypes, options: "-c default_transaction_read_only=on" });
await local.connect();
const out = (s) => console.log(s);
let ma = 0;
try {
  const sql = await readFile(path.join(goc, "_acceptance/danh-ba-len-cloud/probes/dem-danh-ba.sql"), "utf8");
  const kq = await local.query(sql);
  const dongDem = (Array.isArray(kq) ? kq : [kq]).find((r) => r.command === "SELECT")?.rows ?? [];
  const dem = Object.fromEntries(dongDem.map((r) => [r.bang, Number(r.n)]));

  const fill = [...DANH_BA_DN4, ...BANG_CHIEU_DN4];
  const sourceEntries = await docSourceNameEntries(local);
  const t0 = Date.now();
  const a = await syncOnce({ local, exec: execKho, log: () => {}, kho: true, sourceEntries, fill, kieu: "tron", so: { trangThai: "rong", bang: new Map() } });
  out(`kho-dn4 lượt trọn: ${((Date.now() - t0) / 1000).toFixed(1)}s`);

  out("bảng · payload · đếm độc lập · lệch");
  for (const t of fill.filter((x) => x !== "registry_catalog_counts")) {
    const ct = RENAME(t);
    const p = a.counts[ct] ?? 0;
    const d = dem[t === "v_toa_nut_vung" ? "toa_nut_vung" : t];
    const lech = d == null ? "?" : p - d;
    if (lech !== 0) ma = 1;
    out(`  ${ct} · ${p} · ${d ?? "thiếu"} · ${lech}`);
  }
  // registry_catalog_counts: tổng n theo nguồn (số dòng gom theo nút nên chỉ so được tổng).
  const rcc = (a.data.get("registry_catalog_counts") ?? []).map((j) => JSON.parse(j));
  out(`  registry_catalog_counts · ${a.counts.registry_catalog_counts ?? 0} dòng`);
  for (const nguon of ["S08", "S09", "S09-quy-du-an", "S09-quy-can", "S09-quy-co-gia"]) {
    const p = rcc.filter((r) => r.source === nguon).reduce((s, r) => s + Number(r.n), 0);
    const d = dem[`rcc_n_${nguon}`];
    const lech = d == null ? "?" : p - d;
    if (lech !== 0) ma = 1;
    out(`    tổng n ${nguon} · ${p} · ${d ?? "thiếu"} · ${lech}`);
  }
  out(`L4 bỏ ra (đếm độc lập, cạnh đếm 04/12): toà ${dem.l4_toa} (04/12: 25) · căn ${dem.l4_can} (04/12: 15187) · bí danh ${dem.l4_bi_danh} (04/12: 15237)`);
  out(`bí danh người không lên: ${dem.bi_danh_nguoi}`);

  const tho = demThoDuLieu(a.data, sourceEntries);
  const thoTong = Object.values(tho).reduce((s, n) => s + n, 0);
  for (const [k, n] of Object.entries(tho)) out(`  thô còn ${k}: ${n}`);
  out(`soát tên nguồn (đếm thô độc lập trên payload đã che): ${thoTong}`);
  if (thoTong !== 0) ma = 1;

  const so = { trangThai: "tot", tuDien: a.tuDien, tronNgay: null, bang: new Map([...a.bangSo].map(([t, b]) => [t, b.moi])) };
  const t1 = Date.now();
  const b = await syncOnce({ local, exec: execKho, log: () => {}, kho: true, sourceEntries, fill, kieu: "tang-dan", so });
  out(`kho-dn4 lượt tăng dần: ${((Date.now() - t1) / 1000).toFixed(1)}s · kiểu ${b.kieu}`);
  if (b.kieu !== "tang-dan") ma = 1;
  for (const t of fill) {
    const ct = RENAME(t);
    const g = b.soGui[ct] ?? 0;
    const x = b.soXoa[ct] ?? 0;
    const tamBang = DANH_BA_DN4.includes(t);
    if (tamBang && (g !== 0 || x !== 0)) ma = 1;
    out(`  ${ct}: gửi ${g} · xoá ${x}${tamBang ? "" : " (bảng chiếu, ngoài tám bảng)"}`);
  }
  out(`kho-dn4: ${ma === 0 ? "ĐẠT" : "ĐỎ"}`);
} catch (e) {
  console.error(`kho-dn4 FAIL [${e.phase ?? "?"}]: ${e.message}`);
  ma = 1;
} finally {
  await local.end();
}
process.exit(ma);
