// may-thu.mjs — E12 (AC-9) của hồ sơ thuoc-van-hanh-nguon-kho: trên bản chép DB máy thu (DATABASE_URL = oneinvest_suite_*), đọc sổ
// nguồn và đếm bảng nạp bằng câu SQL riêng viết ở đây (không gọi 605 hay hàm tính của nguon-kho.mjs), ghi kỳ vọng S07 và S10
// TRƯỚC khi chạy bước, chạy `buocNguonKho --write` thật, rồi so từng ô. In bảng mã · trạng thái · lần thu gần nhất · dòng nạp ·
// tổng · cảnh báo ra .acceptance-runs/thuoc-van-hanh-nguon-kho/may-thu.md — không in snapshot_id, không in tên nguồn thật.
// Thoát 0 khi khớp hết, 1 khi lệch, 2 khi sai đích.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import pg from "../../../pipeline/node_modules/pg/lib/index.js";

import { buocNguonKho, tinhNguonKho } from "../../../pipeline/lib/nguon-kho.mjs";

const GOC = join(import.meta.dirname, "..", "..", "..");
const URL_ = process.env.DATABASE_URL ?? "";
// E13 chạy cùng câu đếm trên DB thử oneinvest_nk2 của bản chạy ui-check, ghi bảng ra tệp NK2_RA (chỉ tên tệp, mặc định may-thu.md).
if (!/\/oneinvest_(suite_[a-z0-9_]+|nk2)$/.test(URL_)) { console.error("may-thu: DATABASE_URL phải là bản chép oneinvest_suite_* hoặc oneinvest_nk2"); process.exit(2); }
const RA = process.env.NK2_RA ?? "may-thu.md";
if (!/^[a-z0-9-]+\.md$/.test(RA)) { console.error("may-thu: NK2_RA phải là tên tệp .md"); process.exit(2); }
const CO_RUT_PHAN_TRAM = 5; // viết cứng: không mượn hằng của mã đang đo

const c = new pg.Client({ connectionString: URL_ });
await c.connect();
const loi = [];
const kiem = (dung, cau) => { if (!dung) loi.push(cau); };

// ---- 1. Đếm độc lập ----
const { rows: so } = await c.query(`SELECT code, status, coalesce(stg_tables, '{}') AS bang FROM source_registry WHERE family = 'stock' ORDER BY code`);
const { rows: gioRows } = await c.query(`SELECT snapshot_id, collected_at FROM airbnb_snapshots`);
const gio = new Map(gioRows.map((r) => [r.snapshot_id, r.collected_at ? new Date(r.collected_at).toISOString() : null]));
const docLap = new Map();
for (const n of so) {
  const bang = [...new Set(n.bang)];
  const thieu = [];
  const thieuCot = [];
  const lan = new Map(); // snapshot → { theoBang, dong }
  const tongBang = {};
  for (const b of bang) {
    const { rows: [r] } = await c.query(`SELECT to_regclass(quote_ident($1)) IS NOT NULL AS co,
        EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = current_schema() AND table_name = $1 AND column_name = 'snapshot_id') AS cot`, [b]);
    if (!r.co) { thieu.push(b); continue; }
    if (!r.cot) { thieu.push(b); thieuCot.push(b); continue; }
    const { rows } = await c.query(`SELECT snapshot_id::text AS s, count(*)::int AS n FROM "${b.replaceAll('"', '""')}" WHERE snapshot_id IS NOT NULL GROUP BY 1`);
    tongBang[b] = 0;
    for (const x of rows) {
      const l = lan.get(x.s) ?? lan.set(x.s, { s: x.s, luc: gio.get(x.s) ?? null, theoBang: {}, dong: 0 }).get(x.s);
      l.theoBang[b] = x.n; l.dong += x.n; tongBang[b] += x.n;
    }
  }
  // Cũ → mới: có giờ xếp theo giờ, thiếu giờ coi là cũ hơn, cùng hạng thì theo chuỗi snapshot.
  const ds = [...lan.values()].sort((a, b) => (a.luc === b.luc ? (a.s < b.s ? -1 : a.s > b.s ? 1 : 0) : a.luc === null ? -1 : b.luc === null ? 1 : a.luc < b.luc ? -1 : 1));
  const tong = Object.values(tongBang).reduce((a, x) => a + x, 0);
  const coRutCap = ds.slice(1).filter((l, i) => ds[i].luc && l.luc && l.dong * 100 < ds[i].dong * (100 - CO_RUT_PHAN_TRAM)).length;
  const soCap = ds.slice(1).filter((l, i) => ds[i].luc && l.luc).length;
  docLap.set(n.code, { ...n, bang, thieu, thieuCot, ds, tong, tongBang, coRutCap, soCap });
}

// ---- 2. Kỳ vọng ghi TRƯỚC khi chạy bước (S07, S10) ----
function kyVong(d) {
  if (d.status !== "active") return "skip";
  const gan = d.ds.at(-1), truoc = d.ds.at(-2);
  const do_ = d.thieu.length > 0 || (d.bang.length > 0 && d.tong === 0) || (gan && truoc && gan.dong * 100 < truoc.dong * (100 - CO_RUT_PHAN_TRAM));
  if (do_) return "fail";
  return d.bang.length === 0 ? "warn" : "pass";
}
const KY_VONG = Object.fromEntries(["S07", "S10"].filter((k) => docLap.has(k)).map((k) => [k, kyVong(docLap.get(k))]));
console.log(`may-thu: kỳ vọng ghi trước khi chạy bước — ${JSON.stringify(KY_VONG)}`);
kiem(Object.keys(KY_VONG).length === 2, "sổ nguồn của bản chép thiếu S07 hoặc S10 ở họ kho");

// ---- 3. Chạy bước thật ----
await buocNguonKho({ write: true, env: { DATABASE_URL: URL_ } });
const { rows: dong } = await c.query(`SELECT DISTINCT ON (entity) entity, status, detail FROM dq_check_results
   WHERE check_name = 'kho-luot-thu' ORDER BY entity, checked_at DESC, id DESC`);
const the = new Map(dong.map((r) => [r.entity, { status: r.status, d: JSON.parse(r.detail) }]));

// ---- 4. So ----
kiem(the.size === so.length, `số thẻ ${the.size} ≠ số nguồn họ kho ${so.length}`);
const tap = [...docLap.values()].filter((d) => d.status === "active" && d.bang.some((b) => !d.thieu.includes(b)));
kiem(tap.length > 0, "tập nguồn active có bảng nạp có thật rỗng — phép so vô nghĩa");
// Một phép so dùng chung cho thẻ thật (mục 4) và thẻ đột biến (mục 5): trả danh sách ô lệch so với câu đếm độc lập.
const soThe = (td, d) => {
  const gan = d.ds.at(-1);
  const lech = [];
  if ((td.lan_gan?.dong ?? 0) !== (gan?.dong ?? 0)) lech.push(`${d.code}: dòng nạp lần gần ${td.lan_gan?.dong} ≠ đếm độc lập ${gan?.dong ?? 0}`);
  if (td.tong_dong !== d.tong) lech.push(`${d.code}: tổng dòng ${td.tong_dong} ≠ đếm độc lập ${d.tong}`);
  return lech;
};
for (const d of tap) {
  const t = the.get(d.code);
  if (!t) { loi.push(`${d.code}: không có thẻ`); continue; }
  for (const l of soThe(t.d, d)) kiem(false, l);
}
const tapTu = (ma) => [...the].filter(([, t]) => (t.d.canh_bao ?? []).some((x) => x.ma === ma)).map(([k]) => k).sort();
const nap0 = [...docLap.values()].filter((d) => d.status === "active" && d.bang.length && d.tong === 0).map((d) => d.code).sort();
const thieuDL = [...docLap.values()].filter((d) => d.status === "active" && d.thieu.length).map((d) => d.code).sort();
kiem(JSON.stringify(tapTu("nap-0-dong")) === JSON.stringify(nap0), `tập nap-0-dong ${tapTu("nap-0-dong")} ≠ độc lập ${nap0}`);
kiem(JSON.stringify(tapTu("bang-thieu")) === JSON.stringify(thieuDL), `tập bang-thieu ${tapTu("bang-thieu")} ≠ độc lập ${thieuDL}`);
for (const [k, v] of Object.entries(KY_VONG)) kiem(the.get(k)?.status === v, `${k}: trạng thái ${the.get(k)?.status} ≠ kỳ vọng ghi trước ${v}`);

// ---- 5. Đối chứng dương: bên đếm bỏ một bảng (đột biến dem-bo-bang của chính bước) → phép so mục 4 phải bắt được ----
// Chỉ đọc: tinhNguonKho không ghi. Nguồn trong tập so có ≥ 2 bảng có dòng thì bỏ bảng xếp cuối làm tổng lệch.
const hai = tap.filter((d) => Object.values(d.tongBang).filter((x) => x > 0).length >= 2);
let doiChung = "không có nguồn hai bảng có dòng trong tập so";
if (hai.length) {
  const theDot = new Map((await tinhNguonKho(c, { dotBien: "dem-bo-bang" })).map((t) => [t.code, t.detail]));
  const bat = hai.filter((d) => theDot.has(d.code) && soThe(theDot.get(d.code), d).length > 0).map((d) => d.code);
  doiChung = `đếm bỏ một bảng: phép so bắt ${bat.length}/${hai.length} nguồn hai bảng (${bat.join(", ")})`;
  kiem(bat.length === hai.length, `đối chứng không đỏ đủ: ${doiChung}`);
} else loi.push(`đối chứng không dựng được: ${doiChung}`);

// ---- 6. Bảng + co rút lịch sử ----
const fmt = (n) => (n ?? 0).toLocaleString("vi-VN");
const dongBang = [...docLap.values()].map((d) => {
  const t = the.get(d.code);
  const cb = (t?.d.canh_bao ?? []).map((x) => `${x.muc === "do" ? "đỏ" : "vàng"} ${x.ma}: ${x.ly_do}`).join("; ") || "—";
  const tiLe = d.soCap ? `${d.coRutCap}/${d.soCap}` : "—";
  const thuongTruc = d.soCap && d.coRutCap * 2 > d.soCap ? " · co-rut thường trực" : "";
  return `| ${d.code} | ${t?.status ?? "—"} | ${t?.d.lan_gan?.luc ?? "—"} | ${fmt(t?.d.lan_gan?.dong)} | ${fmt(t?.d.tong_dong)} | ${tiLe}${thuongTruc} | ${cb} |`;
});
const coThuongTruc = [...docLap.values()].filter((d) => d.soCap && d.coRutCap * 2 > d.soCap).map((d) => d.code);
const thieuCot = [...docLap.values()].flatMap((d) => d.thieuCot.map((b) => `${d.code}:${b}`));
const md = [
  "# NK2 — đo trên bản chép DB máy thu (E12, AC-9)",
  "",
  `Lúc: ${new Date().toISOString()} · nguồn họ kho: ${so.length} · thẻ: ${the.size} · tập so (active có bảng thật): ${tap.map((d) => d.code).join(", ")}`,
  `Kỳ vọng ghi trước: ${JSON.stringify(KY_VONG)} · đối chứng: ${doiChung}`,
  `Bảng có mà thiếu cột snapshot_id (tính là bang-thieu): ${thieuCot.join(", ") || "không có"}`,
  coThuongTruc.length ? `**Cờ «co-rut thường trực»: ${coThuongTruc.join(", ")}** — cần một dòng sổ quyết định (đổi đơn vị so hoặc giữ) trước Cổng Bằng chứng.` : "Cờ «co-rut thường trực»: không nguồn nào.",
  "",
  "| Mã | Trạng thái | Lần thu gần nhất | Dòng nạp | Tổng | Cặp co > 5% | Cảnh báo |",
  "|---|---|---|---|---|---|---|",
  ...dongBang,
  "",
  loi.length ? `## Lệch (${loi.length})\n\n${loi.map((x) => `- ${x}`).join("\n")}` : "Khớp hết.",
  "",
].join("\n");
mkdirSync(join(GOC, ".acceptance-runs/thuoc-van-hanh-nguon-kho"), { recursive: true });
writeFileSync(join(GOC, ".acceptance-runs/thuoc-van-hanh-nguon-kho", RA), md);
console.log(md);
await c.end();
process.exit(loi.length ? 1 : 0);
