// do-bo-sung.mjs — DA80, phép đo bổ sung sau phản biện 24/12. Chỉ đọc (READ ONLY) trên bản chép DB máy thu ở M5; máy thu thì thoát 2.
//   1 lệnh bù khi chọn lần thu mới nhất theo (dự án S16, mã đã chuẩn hoá), cạnh cách theo mã thô; số mã viết hơn một kiểu, đổi mã dự án nguồn; số căn, số ô giữ vì đã rời
//   2 lệnh S16 đọc theo từng mã: ô mới, ô đổi, ô mất so với phát biểu đang sống · 3 số nhóm lệch của phần soát diện tích danh mục
// Chỉ in số đếm và tên ngắn dự án; không in mã căn, tên lần thu, tên nguồn.
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { homedir, tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const GOC = resolve(import.meta.dirname, "../../..");
const vai = join(homedir(), ".config/onehub/hai-may.env");
if (!existsSync(vai) || !/^VAI=.?may-phat-trien/m.test(readFileSync(vai, "utf8"))) { console.error("do-bo-sung: chỉ chạy trên M5 (VAI=may-phat-trien)"); process.exit(2); }
const pg = createRequire(join(GOC, "pipeline/package.json"))("pg");
const DB = "postgres://oneinvest:oneinvest@localhost:5433/oneinvest_may_thu";

// Bản sao tạm của lệnh, chỗ đọc nguồn thay bằng hàm của bài đo; mọi phần còn lại là mã đang chạy.
const TAM = mkdtempSync(join(tmpdir(), "da80-"));
process.on("exit", () => rmSync(TAM, { recursive: true, force: true }));
cpSync(join(GOC, "pipeline/lib"), join(TAM, "lib"), { recursive: true });
symlinkSync(join(GOC, "pipeline/node_modules"), join(TAM, "node_modules")); symlinkSync(join(GOC, "pipeline/sql"), join(TAM, "sql"));
const goc = readFileSync(join(GOC, "pipeline/scripts/thuoc-tinh-can-nguon-kho.mjs"), "utf8");
const CHO = "const dong = await docNguon(c, nguon, noi);";
if (goc.split(CHO).length !== 2) throw new Error("do-bo-sung: lệnh đổi khuôn, không thay được chỗ đọc nguồn");
cpSync(join(GOC, "pipeline/package.json"), join(TAM, "package.json"));
const TEP = join(TAM, "scripts-ttnk.mjs");
writeFileSync(TEP, goc.replace(CHO, "const dong = await globalThis.__DOC(c, nguon, noi);").replaceAll('"../lib/', '"./lib/'));
const { tinh } = await import(pathToFileURL(TEP).href);
const { khoaMa } = await import(pathToFileURL(join(TAM, "lib/thuoc-tinh-can-chuan.mjs")).href);
const { phatBieuTuDong, khoaCan, gopKhoa } = await import(pathToFileURL(join(TAM, "lib/thuoc-tinh-can-s16.mjs")).href);
const { doiChieuDanhMuc } = await import(pathToFileURL(join(TAM, "lib/dien-tich-suy-ra.mjs")).href);
const ngan = (d) => d.replace(/^[a-z0-9]+-/i, "");
const dem = (ds, k) => { const m = new Map(); for (const x of ds) { const v = k(x); m.set(v, (m.get(v) ?? 0) + 1); } return JSON.stringify([...m].sort()); };
async function phien(viec) {
  const k = new pg.Client({ connectionString: DB }); await k.connect();
  await k.query("BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY"); await k.query("SET LOCAL statement_timeout = '180s'");
  const ra = []; const t0 = performance.now();
  try { await viec(k, (...x) => ra.push(x.join(" "))); } finally { await k.query("ROLLBACK").catch(() => {}); await k.end(); }
  ra.push(`   (${((performance.now() - t0) / 1000).toFixed(1)} giây)`); return ra;
}

let NOI = null;
const S08 = `SELECT project_id, snapshot_id AS snap, coalesce(fetched_at,captured_at) AS luc, product_code, project_type, land_area, construction_area, base_direction_name, number_of_room, number_of_wc,
  payload->>'carpet_area' AS carpet_area, payload->>'built_up_area' AS built_up_area FROM stg_s08_inventory`;
globalThis.__DOC = async (k, nguon, noi) => {
  if (nguon !== "S08") return new Map();
  NOI = noi;
  const khoa = k.che === "THO" ? (r) => r.project_id + "|" + r.product_code.trim().toUpperCase() : (r) => noi.get(r.project_id) + "|" + khoaMa(r.product_code);
  const ds = k.tat.filter((r) => noi.has(r.project_id) && r.product_code); const moi = new Map();
  for (const r of ds) { const x = khoa(r), l = k.luc.get(r.snap); if (!(moi.get(x) >= l)) moi.set(x, l); }
  const kq = new Map(); for (const r of ds) if (k.luc.get(r.snap) === moi.get(khoa(r))) { const d = noi.get(r.project_id); if (!kq.has(d)) kq.set(d, []); kq.get(d).push(r); }
  return kq;
};
const napS08 = async (k) => { k.tat = (await k.query(S08)).rows; k.luc = new Map(); for (const r of k.tat) k.luc.set(r.snap, Math.max(k.luc.get(r.snap) ?? 0, +r.luc)); };
const o = {};
const bu = (che) => phien(async (k, in_) => {
  await napS08(k); k.che = che; const kq = await tinh(k);
  o[che] = new Map(kq.o.filter((x) => x.unit_key && x.phan === "dat").map((x) => [x.unit_key + "|" + x.field, { D: x.du_an, d: ngan(x.du_an), f: x.field, gt: String([x.chon.gt].flat()), snap: x.chon.dong.snap, luc: x.chon.dong.luc }]));
  const mo = new Map(); for (const r of k.tat) if (NOI.has(r.project_id)) { const d = NOI.get(r.project_id); mo.set(d, Math.max(mo.get(d) ?? 0, k.luc.get(r.snap))); } // lần thu mới nhất của từng dự án
  const roi = [...o[che]].filter(([, v]) => k.luc.get(v.snap) !== mo.get(v.D));
  in_(`== 1 lệnh bù, khoá ${che}: ô ${o[che].size}`, dem([...o[che].values()], (v) => `${v.d} ${v.f}`));
  in_("   bỏ:", JSON.stringify(kq.bo instanceof Map ? [...kq.bo] : kq.bo).slice(0, 600));
  in_(`   giữ vì đã rời: ô ${roi.length}, căn ${new Set(roi.map(([x]) => x.split("|")[0])).size}`, dem(roi, ([, v]) => v.luc.toISOString().slice(0, 10)));
  if (che === "THO") return;
  const ds = k.tat.filter((r) => NOI.has(r.project_id) && r.product_code); const m = new Map();
  for (const r of ds) { const x = NOI.get(r.project_id) + "|" + khoaMa(r.product_code); if (!m.has(x)) m.set(x, { D: NOI.get(r.project_id), kieu: new Set(), da: new Set(), lan: 0 }); const y = m.get(x); y.kieu.add(r.product_code.trim().toUpperCase()); y.da.add(r.project_id); y.lan = Math.max(y.lan, k.luc.get(r.snap)); }
  const v = [...m.values()]; in_(`   mã đã chuẩn hoá ${v.length} · viết hơn một kiểu ${v.filter((x) => x.kieu.size > 1).length} · hơn một mã dự án nguồn ${v.filter((x) => x.da.size > 1).length} · đã rời ${v.filter((x) => x.lan < mo.get(x.D)).length}`);
});
const s16 = () => phien(async (k, in_) => {
  const { rows } = await k.query(`SELECT t.*, s.collected_at AS thu FROM stg_s16_can_chi_tiet t JOIN airbnb_snapshots s USING (snapshot_id)`);
  const { rows: bd } = await k.query(`SELECT a.value, u.unit_key FROM registry_aliases a JOIN units u ON u.unit_key = a.object_key WHERE a.source = 'S16' AND a.kind = 'ma_nguon' AND a.retired_at IS NULL AND a.object_key LIKE 'unt\\_%'`);
  const { rows: mh } = await k.query(`SELECT du_an || '/' || ma_can AS k FROM v_s16_can WHERE mo_ho`); const moHo = new Set(mh.map((r) => r.k)); const unit = new Map(bd.map((r) => [r.value, r.unit_key]));
  const lan = new Map(); for (const r of rows) { const x = `${r.snapshot_id}`; if (!lan.has(x)) lan.set(x, { thu: r.thu, ma: new Set() }); lan.get(x).ma.add(khoaCan(r.du_an, r.ma_can)); }
  const hon = (a, b) => (a === null ? -1 : +a) - (b === null ? -1 : +b); const xep = [...lan].sort((a, b) => hon(b[1].thu, a[1].thu));
  const moiNhat = new Map(); for (const [s, x] of xep) for (const ma of x.ma) if (!moiNhat.has(ma)) moiNhat.set(ma, s);
  in_("== 2 S16: lần thu · số mã", xep.map(([, x]) => `${x.thu ? x.thu.toISOString().slice(0, 10) : "không giờ"} ${x.ma.size}`).join(" · "), "· tổng mã", moiNhat.size, "· chỉ ở lần không giờ", [...moiNhat.values()].filter((s) => !lan.get(s).thu).length);
  const chon = rows.filter((r) => moiNhat.get(khoaCan(r.du_an, r.ma_can)) === r.snapshot_id); const can = new Map(); let hai = 0;
  for (const g of gopKhoa(chon).values()) { const ma = khoaCan(g.du_an, g.ma); if (g.nhieu_toa || moHo.has(ma)) continue; const u = unit.get(ma); if (!u) continue; const thu = lan.get(moiNhat.get(ma)).thu; if (!thu) continue;
    if (can.has(u)) { hai++; if (hon(can.get(u).thu, thu) >= 0) continue; } can.set(u, { thu, phat: phatBieuTuDong(g.dong).phat, moi: moiNhat.get(ma) === xep[0][0] }); }
  const { rows: s } = await k.query(`SELECT subject_key AS u, field AS f, string_agg(value, ',' ORDER BY value) AS v FROM field_assertions WHERE resource_name = 'Unit' AND method = 'source_field' AND evidence ->> 'nguon' = 'S16' AND retracted_at IS NULL GROUP BY 1, 2`);
  const song = new Map(s.map((r) => [r.u + "|" + r.f, r.v])); const cu = new Set(s.map((r) => r.u)); const ra = { moi: 0, doi: 0, xacNhan: 0, mat: 0, moiLanCu: 0 }; const thay = new Set(); let canMoi = 0;
  for (const [u, x] of can) { if (!cu.has(u) && x.phat.length) canMoi++; const g = new Map(); for (const p of x.phat) g.set(p.field, [...(g.get(p.field) ?? []), p.value]);
    for (const [f, v] of g) { const key = u + "|" + f; thay.add(key); const w = [...v].sort().join(","); if (!song.has(key)) { ra.moi++; if (!x.moi) ra.moiLanCu++; } else if (song.get(key).split(",").sort().join(",") === w) ra.xacNhan++; else ra.doi++; } }
  for (const key of song.keys()) if (can.has(key.split("|")[0]) && !thay.has(key)) ra.mat++;
  in_("   căn có số theo từng mã", can.size, "· căn mang hai mã", hai, "· căn chưa có gì", canMoi, "· ô", JSON.stringify(ra));
});
const soat = () => phien(async (k, in_) => { const r = await doiChieuDanhMuc(k, { write: false }); in_("== 3 soát diện tích danh mục: nhóm lệch", Array.isArray(r.nhom_lech) ? r.nhom_lech.length : r.nhom_lech); });
const kq = await Promise.allSettled([bu("CHUAN"), bu("THO"), s16(), soat()]); let hong = 0;
for (const x of kq) if (x.status === "fulfilled") console.log(x.value.join("\n")); else { hong++; console.log("HỎNG:", x.reason.message); }
if (o.CHUAN && o.THO) { let t = 0, m = 0, d = 0; for (const [k, v] of o.CHUAN) if (!o.THO.has(k)) t++; else if (o.THO.get(k).gt !== v.gt) d++; for (const k of o.THO.keys()) if (!o.CHUAN.has(k)) m++; console.log(`   khoá chuẩn so với mã thô: thêm ${t}, mất ${m}, đổi ${d}`); }
process.exit(hong ? 1 : 0);
