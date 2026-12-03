// do-may-thu.mts — E6 (AC-6) của CG22, chạy bởi do-may-thu.sh trên DB thử chép từ máy thu (DATABASE_URL trỏ DB thử, không bao giờ
// `oneinvest`). Áp 121 nếu thiếu, chấm bằng xepHangGia, rồi đi hết danh sách bán không lọc (cỡ 50): với từng căn, hai chế độ, so số
// dòng của tab với min(số trên dòng, 20) ở bản trước hàng (bản chép lib/deals.ts đảo phần sửa) và bản sau hàng. Đếm độc lập tin suy
// ra của danh sách bằng SQL viết riêng. Thoát 0 khi sau hàng 0 căn lệch và đếm độc lập khớp. `--truoc-hang`: đối chứng, dùng bản trước
// hàng làm bản «sau» — phải thoát khác 0 khi danh sách có căn suy ra.
// Việc mở tab từng căn chia cho CG22_SO_TIEN_TRINH (mặc định 4) tiến trình con cùng đọc một DB (chia-manh.mjs); cộng thiếu, trùng hay
// lệch một căn thì đỏ. `--so-sanh <K> --mau <N>`: ĐO NHỎ, không phải lượt chấm — không chấm lại, đo N căn bằng 1 rồi K tiến trình
// trên cùng danh sách, so từng căn, in thời gian và tải. `--manh <tệp>`: tiến trình con, không gọi tay.
// Mốc giờ: cả lượt (cha, con, đếm độc lập) đọc một mốc cố định lấy ngay sau bước chấm (moc-gio.mjs) — hết chuyện tin qua mốc 45 ngày
// rời tập giữa lượt. `--dem-moc <giờ>,<giờ>…`: không phải lượt chấm — chỉ in số căn của danh sách tại từng mốc rồi thoát.
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { createRequire } from "node:module";
import { loadavg } from "node:os";

const GOC = join(import.meta.dirname, "../../..");
// pg mượn từ app/ (thư mục hồ sơ không có node_modules).
const pg = createRequire(join(GOC, "app/package.json"))("pg") as typeof import("pg");
const url = process.env.DATABASE_URL ?? "";
if (!/\/oneinvest_cg22_do_\d+$/.test(url)) { console.error(`do-may-thu: DATABASE_URL phải là DB thử oneinvest_cg22_do_<pid>, có «${url}»`); process.exit(2); }
const doiChung = process.argv.includes("--truoc-hang");
const thamSo = (ten: string) => { const i = process.argv.indexOf(ten); return i < 0 ? null : process.argv[i + 1]; };
const tepManh = thamSo("--manh");
const soSanh = thamSo("--so-sanh") === null ? 0 : Number(thamSo("--so-sanh"));
const mau = Number(thamSo("--mau") ?? 0);
if (thamSo("--so-sanh") !== null && !(Number.isInteger(soSanh) && soSanh >= 2 && Number.isInteger(mau) && mau > 0)) { console.error("do-may-thu: --so-sanh <K ≥ 2> cần --mau <N>"); process.exit(2); }
if (!soSanh && process.argv.includes("--mau")) { console.error("do-may-thu: --mau chỉ đi cùng --so-sanh (không có lượt chấm trên mẫu)"); process.exit(2); }
const demMoc = thamSo("--dem-moc")?.split(",") ?? null;
const { PGOPTIONS, datMoc, kiemMa, kiemMoc, kiemView } = await import(pathToFileURL(join(import.meta.dirname, "moc-gio.mjs")).href);
const { SO_TIEN_TRINH, bangSo, chayManh, gopPhan, khacNhau, lyDoHong, theoCha } = await import(pathToFileURL(join(import.meta.dirname, "chia-manh.mjs")).href);
const SO_TT = Number(process.env.CG22_SO_TIEN_TRINH ?? SO_TIEN_TRINH);
if (!Number.isInteger(SO_TT) || SO_TT < 1 || SO_TT > 8) { console.error(`do-may-thu: CG22_SO_TIEN_TRINH phải từ 1 tới 8, có «${process.env.CG22_SO_TIEN_TRINH}»`); process.exit(2); }
if (tepManh) theoCha();

const c = new pg.Client({ connectionString: url });
if (!tepManh) {
await c.connect();
const { rows: [co] } = await c.query(`SELECT to_regclass('offer_inferred_price_range') IS NOT NULL AS co`);
if (!co.co) {
  await c.query(readFileSync(join(GOC, "db/migrations/121_offer_inferred_price_range.sql"), "utf8"));
  console.log("áp 121 trên bản chép: xong");
} else console.log("bản chép đã có 121");
}
const { xetCan } = (await import(pathToFileURL(join(import.meta.dirname, "doi-chieu.mjs")).href)) as {
  xetCan: (so: number, moTab: () => Promise<{ tong: number; rows: unknown[] }>, docLaiSo: () => Promise<number | null>) =>
    Promise<{ ket: "khop" | "doi-tap" | "roi-tap" | "lech"; chi?: string }>;
};
const { CO_TRANG_DEAL } = await import(pathToFileURL(join(GOC, "app/src/lib/deals-chi-tiet.ts")).href);
const CO_TRANG = CO_TRANG_DEAL[0] as number;
const { xepHangGia } = await import(pathToFileURL(join(GOC, "pipeline/xep-hang-gia.mjs")).href);
if (!tepManh && !soSanh && !demMoc) await xepHangGia(c, { log: (s: string) => { if (/suy ra/.test(s)) console.log(`chấm: ${s}`); } });

let MOC = process.env.CG22_MOC ?? "";
if (!tepManh) {
  kiemMa(GOC);
  await kiemView(c);
  MOC = (await c.query("SELECT pg_catalog.now()::text AS m")).rows[0].m as string;
  await datMoc(c, MOC);
  process.env.PGOPTIONS = PGOPTIONS; // mọi kết nối của pool app mở sau dòng này, và của tiến trình con
  process.env.CG22_MOC = MOC;
  console.log(`Mốc giờ cố định của lượt: ${MOC}`);
} else if (!MOC || process.env.PGOPTIONS !== PGOPTIONS) { console.error("do-may-thu: tiến trình con thiếu mốc giờ"); process.exit(2); }
const appPool = (await import(pathToFileURL(join(GOC, "app/src/lib/db.ts")).href)).pool as { query: (s: string, v?: unknown[]) => Promise<unknown>; end: () => Promise<void> };
await kiemMoc((q: string, v: unknown[]) => appPool.query(q, v), MOC);
if (!tepManh) await kiemMoc((q: string, v: unknown[]) => c.query(q, v), MOC);

type Deals = typeof import("../../../app/src/lib/deals.ts");
const sau: Deals = await import(pathToFileURL(join(GOC, "app/src/lib/deals.ts")).href);
let goc = readFileSync(join(GOC, "app/src/lib/deals.ts"), "utf8");
for (const [tu, thanh] of [
  [`  const suyRa = await coBangSuyRa();
  const { rows: nhe, mayThu } = await truyVan((o) => dealsNheSql({ ...o, suyRa }), [...dieuKienTap(thamSo, minPct), thamSo.location, thamSo.project]);`,
  `  const { rows: nhe, mayThu } = await truyVan(dealsNheSql, [...dieuKienTap(thamSo, minPct), thamSo.location, thamSo.project]);`],
  [`await hoanTat(await ganKhoangSuyRa(await ganMatBang(rows)), mayThu);
  return { moTa, bo, tong: can.length`, `await hoanTat(await ganMatBang(rows), mayThu);
  return { moTa, bo, tong: can.length`],
] as const) {
  if (goc.split(tu).length !== 2) { console.error(`do-may-thu: bản trước hàng không áp được: ${tu.slice(0, 60)}`); process.exit(2); }
  goc = goc.replace(tu, thanh);
}
const lib = join(GOC, "app/src/lib");
const nha = mkdtempSync(join(tmpdir(), "cg22-do-"));
writeFileSync(join(nha, "deals.ts"), goc.replace(/from "\.\/([\w./-]+)"/g, (_m, ten: string) => `from "${pathToFileURL(join(lib, `${ten}.ts`)).href}"`));
const truoc: Deals = await import(pathToFileURL(join(nha, "deals.ts")).href);
const banSau = doiChung ? truoc : sau;

const TS = { location: null, project: null, type: null, kind: "sale" as const, tab: "all" as const, page: 1, size: 50 };
type DongManh = { idx: number; id: string; cung: { tieuChi: number; phuong: number } };
type KetQua = { idx: number; id: string; kq: { cheDo: "tieuChi" | "phuong"; so: number; truoc: string; sau: string; chi?: string }[] };
/** Số trên dòng của căn đọc lại lúc này (bản sau hàng — số trên dòng là đích của cả hai bản); null khi căn đã rời danh sách. */
const docLaiSo = async (id: string, chiPhuong: boolean): Promise<number | null> => {
  const tc = await sau.trangCuaCan(id);
  if (!tc || tc.can !== id) return null;
  const t = (await sau.getDealsTrang({ ...TS, size: CO_TRANG, page: tc.page }))!;
  const cung = t.trang.cungTieuChi?.[id];
  return cung ? (chiPhuong ? cung.phuong : cung.tieuChi) : null;
};
/** Mở tab một căn ở hai chế độ, bản trước và bản sau hàng. */
const doCan = async (d: DongManh): Promise<KetQua> => {
  const kq: KetQua["kq"] = [];
  for (const chiPhuong of [false, true]) {
    const so = chiPhuong ? d.cung.phuong : d.cung.tieuChi;
    const [a, b] = await Promise.all([truoc, banSau].map((lib) =>
      xetCan(so, async () => (await lib.getCanCungTieuChi(d.id, TS, chiPhuong))!, () => docLaiSo(d.id, chiPhuong))));
    kq.push({ cheDo: chiPhuong ? "phuong" : "tieuChi", so, truoc: a.ket, sau: b.ket, ...(b.chi ? { chi: b.chi } : {}) });
  }
  return { idx: d.idx, id: d.id, kq };
};
if (tepManh) {
  const v = JSON.parse(readFileSync(tepManh, "utf8")) as { ra: string; dong: DongManh[] };
  const ra: KetQua[] = [];
  for (let i = 0; i < v.dong.length; i += 4) ra.push(...await Promise.all(v.dong.slice(i, i + 4).map(doCan)));
  writeFileSync(v.ra, JSON.stringify(ra));
  rmSync(nha, { recursive: true, force: true });
  process.exit(0);
}
const lenhCon = (tep: string): [string, string[]] => [process.execPath, [...process.execArgv, import.meta.filename, "--manh", tep, ...(doiChung ? ["--truoc-hang"] : [])]];
/** Đi hết danh sách bán không lọc (cỡ 50), theo thứ tự trang. */
async function docDanhSach() {
  const dau = (await sau.getDealsTrang(TS))!;
  const soTrang = Math.max(1, Math.ceil(dau.trang.tong / 50));
  const dong: { id: string; suy: boolean; cung: { tieuChi: number; phuong: number } }[] = [];
  const tongTrang: number[] = []; // số căn từng trang ghi — mọi trang phải ghi cùng một số
  for (let p = 1; p <= soTrang; p++) {
    const t = p === 1 ? dau : (await sau.getDealsTrang({ ...TS, page: p }))!;
    tongTrang.push(t.trang.tong);
    for (const d of t.rows) dong.push({ id: d.offerId, suy: d.khoangSuyRa?.nhan === "gia-tot-suy-ra" && !d.areaM2, cung: t.trang.cungTieuChi![d.offerId] });
  }
  return { dong, tongTrang };
}
/** Một pha đo: đi hết danh sách, đếm căn lệch trước/sau hàng; trả true khi pha hỏng. */
async function pha(ten: string, phaiCo = false): Promise<boolean> {
const bdPha = Date.now();
const { dong, tongTrang } = await docDanhSach();
// Đếm độc lập: căn của danh sách mà đại diện là tin suy ra (căn có tin hạng thật lấy tin hạng thật làm đại diện).
const { rows: docLap } = await c.query(`
  WITH tin AS (
    SELECT h.offer_id, false AS suy, o.last_seen, coalesce((SELECT min(po.property_id)::text FROM property_offers po WHERE po.offer_id = o.offer_id), o.offer_id) AS can
      FROM offer_price_rank h JOIN sale_offers o ON o.offer_id = h.offer_id
     WHERE h.kind = 'sale' AND h.nhan IS NOT NULL AND h.duoi_trung_vi_pct BETWEEN 5 AND 50 AND o.last_seen >= now() - interval '45 days'
    UNION ALL
    SELECT r.offer_id, true, o.last_seen, coalesce((SELECT min(po.property_id)::text FROM property_offers po WHERE po.offer_id = o.offer_id), o.offer_id)
      FROM offer_inferred_price_range r JOIN sale_offers o ON o.offer_id = r.offer_id
     WHERE r.kind = 'sale' AND r.nhan = 'gia-tot-suy-ra' AND r.duoi_trung_vi_pct BETWEEN 5 AND 50 AND o.last_seen >= now() - interval '45 days'
  )
  SELECT offer_id FROM (SELECT DISTINCT ON (can) * FROM tin ORDER BY can, suy, last_seen DESC, offer_id) x WHERE suy`);
const kySuy = new Set(docLap.map((r) => r.offer_id as string));
const coSuy = new Set(dong.filter((d) => d.suy).map((d) => d.id));
const lechDem = [...kySuy].filter((x) => !coSuy.has(x)).concat([...coSuy].filter((x) => !kySuy.has(x)));

// Mốc giờ đã cố định nên tập không đổi theo giờ; phép đọc lại số trên dòng (doi-chieu.mjs) vẫn giữ và đếm riêng, mong 0.
const { ketQua, soCan } = await chayManh(dong, SO_TT, nha, lenhCon);
const bang = bangSo(ketQua);
const { lech, viDu, doiTap, tren20 } = bang;

console.log(`\n### Pha: ${ten}\n\n| Ô | Số |\n|---|---:|`);
console.log(`| Căn trên danh sách bán không lọc | ${dong.length} |`);
console.log(`| Căn từng tiến trình · tổng | ${soCan.join(" · ")} · ${soCan.reduce((x: number, y: number) => x + y, 0)} |`);
console.log(`| Căn suy ra trên danh sách · đếm độc lập | ${coSuy.size} · ${kySuy.size}${lechDem.length ? ` (lệch: ${lechDem.slice(0, 10).join(", ")})` : " (không mã lệch)"} |`);
console.log(`| Lượt tab có số > 20 (căn × chế độ) | ${tren20} |`);
console.log(`| Căn lệch trước hàng · cùng tiêu chí / chỉ phường | ${lech.truoc.tieuChi} / ${lech.truoc.phuong} |`);
console.log(`| Căn lệch sau hàng${doiChung ? " (đối chứng: bản trước hàng)" : ""} · cùng tiêu chí / chỉ phường | ${lech.sau.tieuChi} / ${lech.sau.phuong} |`);
console.log(`| Căn × chế độ tập đổi giữa lượt (đọc lại số trên dòng rồi khớp) | ${doiTap.length} |`);
console.log(`| Thời gian | ${Math.round((Date.now() - bdPha) / 1000)} s |`);
if (viDu.length) console.log(`Ví dụ lệch: ${viDu.join(" · ")}`);
if (doiTap.length) console.log(`Tập đổi giữa lượt DÙ MỐC CỐ ĐỊNH (phải xem lại): ${doiTap.join(" · ")}`);
// Thoát khác 0 khi còn căn lệch, đếm độc lập lệch, danh sách đi trang không trọn, tập căn đổi giữa chừng, hay phép đo mù (pha có nhãn bật
// mà không căn suy ra nào lên danh sách, hoặc bản trước hàng không lệch căn nào — S4 vòng 1). Với --truoc-hang, pha có căn suy ra phải lệch.
const ly = lyDoHong({ ma: dong.map((d) => d.id), tongTrang, bang, lechDem: lechDem.length, phaiCo, coSuy: coSuy.size }) as string[];
if (ly.length) console.error(`do-may-thu: ĐỎ — pha «${ten}»: ${ly.join("; ")}`);
return ly.length > 0;
}
if (demMoc) {
  for (const m of demMoc) {
    await datMoc(c, m);
    console.log(`mốc ${m}: ${(await sau.getDealsTrang(TS))!.trang.tong} căn`);
  }
  rmSync(nha, { recursive: true, force: true });
  process.exit(0);
}
// ĐO NHỎ (không phải lượt chấm): cùng một danh sách mẫu, 1 tiến trình rồi K tiến trình, hai lần mỗi loại; so từng căn.
if (soSanh) {
  const tai = () => loadavg()[0].toFixed(1);
  if (loadavg()[0] >= 10) { console.error(`do-may-thu: tải ${tai()} ≥ 10, không đo`); process.exit(3); }
  const { dong: ds } = await docDanhSach();
  // Mẫu: tối đa 1/4 là căn suy ra (chúng đứng cuối danh sách), phần còn lại lấy cách đều; giữ thứ tự danh sách.
  const suy = ds.filter((d) => d.suy).slice(0, Math.floor(mau / 4));
  const thuong = ds.filter((d) => !d.suy);
  const can = Math.min(mau - suy.length, thuong.length);
  const chon = new Set([...suy, ...Array.from({ length: can }, (_, i) => thuong[Math.floor(i * thuong.length / can)])]);
  const dsMau = ds.filter((d) => chon.has(d));
  console.log(`ĐO NHỎ, KHÔNG PHẢI LƯỢT CHẤM: ${dsMau.length}/${ds.length} căn, trong đó ${dsMau.filter((d) => d.suy).length} căn suy ra`);
  const lan: { K: number; giay: number; ketQua: KetQua[]; cacPhan: KetQua[][] }[] = [];
  for (const K of [1, soSanh, 1, soSanh]) {
    const t0 = Date.now(), taiDau = tai();
    const { ketQua, cacPhan, soCan } = await chayManh(dsMau, K, nha, lenhCon);
    const giay = (Date.now() - t0) / 1000;
    lan.push({ K, giay, ketQua, cacPhan });
    const b = bangSo(ketQua);
    console.log(`${K} tiến trình: ${giay.toFixed(1)} s · căn ${soCan.join("+")}=${ketQua.length} · tải ${taiDau}→${tai()} · lệch trước ${b.lech.truoc.tieuChi}/${b.lech.truoc.phuong} · lệch sau ${b.lech.sau.tieuChi}/${b.lech.sau.phuong} · đổi tập ${b.doiTap.length} · >20 ${b.tren20}`);
  }
  let hongNho = dsMau.length === 0;
  if (lan.some((l) => bangSo(l.ketQua).doiTap.length)) { hongNho = true; console.error("do-may-thu: ĐỎ — còn căn đổi tập dù mốc giờ cố định"); }
  // Đối chứng của mốc: đọc lại cùng mốc phải ra đúng danh sách ấy; dời mốc một ngày phải ra danh sách khác.
  const dauDs = (x: typeof ds) => JSON.stringify(x);
  const { dong: lai } = await docDanhSach();
  const moc1 = (await c.query("SELECT ($1::timestamptz + interval '1 day')::text AS m", [MOC])).rows[0].m as string;
  await datMoc(c, moc1);
  const { dong: sau1Ngay } = await docDanhSach();
  // Chiều đỏ của «tập căn đổi giữa chừng»: danh sách đọc ở mốc cũ, mở tab ở mốc sau một ngày — luật hỏng phải bắt được.
  process.env.CG22_MOC = moc1;
  const doiGio = bangSo((await chayManh(dsMau, soSanh, nha, lenhCon)).ketQua);
  process.env.CG22_MOC = MOC;
  await datMoc(c, MOC);
  const lyDoi = lyDoHong({ ma: dsMau.map((d) => d.id), tongTrang: [dsMau.length], bang: doiGio, lechDem: 0, phaiCo: false, coSuy: 0 }) as string[];
  const batDoi = lyDoi.some((x) => x.startsWith("tập căn đổi giữa chừng"));
  console.log(`Chiều đỏ (dời giờ giữa lượt): ${doiGio.doiTap.length} căn × chế độ đổi tập — ${batDoi ? "luật hỏng bắt được, đúng" : "KHÔNG bắt được"}`);
  if (!batDoi) hongNho = true;
  console.log(`Đối chứng mốc giờ: cùng mốc ${dauDs(lai) === dauDs(ds) ? "y hệt" : "KHÁC"} (${lai.length} căn) · dời một ngày ${dauDs(sau1Ngay) === dauDs(ds) ? "KHÔNG ĐỔI" : "khác"} (${sau1Ngay.length} căn)`);
  if (dauDs(lai) !== dauDs(ds) || dauDs(sau1Ngay) === dauDs(ds)) { hongNho = true; console.error("do-may-thu: ĐỎ — đối chứng mốc giờ không đạt"); }
  for (const l of lan.slice(1)) {
    const khac = khacNhau(lan[0].ketQua, l.ketQua);
    if (khac.length) { hongNho = true; console.error(`do-may-thu: ĐỎ — ${l.K} tiến trình khác lượt đầu ở ${khac.length} căn`); }
  }
  // Chiều đỏ: bỏ một phần của lượt K tiến trình thì phép cộng phải ném.
  let batDuoc = false;
  try { gopPhan(dsMau, lan[1].cacPhan.slice(1)); } catch { batDuoc = true; }
  console.log(`Chiều đỏ (bỏ một phần): ${batDuoc ? "phép cộng báo lỗi, đúng" : "KHÔNG báo lỗi"}`);
  const tb = (K: number) => { const x = lan.filter((l) => l.K === K); return x.reduce((t, l) => t + l.giay, 0) / x.length; };
  console.log(`Nhanh hơn: ${(tb(1) / tb(soSanh)).toFixed(2)} lần · ước một pha ${ds.length} căn bằng ${soSanh} tiến trình: ${Math.round(tb(soSanh) / dsMau.length * ds.length / 60)} phút`);
  console.log(hongNho || !batDuoc ? "ĐO NHỎ: KHÔNG KHỚP" : "ĐO NHỎ: khớp từng căn");
  rmSync(nha, { recursive: true, force: true });
  process.exit(hongNho || !batDuoc ? 1 : 0);
}
// Pha 1: nhãn suy ra như bước chấm vừa ghi (kiểm ngược quyết bật hay tắt). Pha 2 (chỉ khi pha 1 không có nhãn nào): giả lập nhãn bật
// trên DB thử — gắn nhãn cho mọi tin bán đạt ngưỡng — để đo đường có căn suy ra (GS 01/12: ghi cả hai trạng thái).
const { rows: [n1] } = await c.query(`SELECT count(*)::int AS n FROM offer_inferred_price_range WHERE nhan = 'gia-tot-suy-ra'`);
console.log(`Nhãn suy ra sau chấm: ${n1.n} tin (${n1.n ? "bật" : "tắt"})`);
let hong = await pha(`nhãn như bước chấm (${n1.n ? "bật" : "tắt"})`, n1.n > 0);
if (!n1.n) {
  const { rowCount } = await c.query(`UPDATE offer_inferred_price_range SET nhan = 'gia-tot-suy-ra' WHERE kind = 'sale' AND dat_nguong`);
  console.log(`\nGiả lập nhãn bật trên DB thử: gắn ${rowCount} tin bán đạt ngưỡng`);
  hong = (await pha("giả lập nhãn bật", true)) || hong;
}
rmSync(nha, { recursive: true, force: true });
await c.end();
await appPool.end().catch(() => {});
process.exit(hong ? 1 : 0);
