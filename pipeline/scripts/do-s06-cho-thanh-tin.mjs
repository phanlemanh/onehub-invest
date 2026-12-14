// do-s06-cho-thanh-tin.mjs — PL38 AC-10: tin của lượt thu đuôi S06 đã thu quá 15 phút mà chưa thành tin, và thu → thành tin.
// Chỉ đọc DB và nhật ký lượt (transform-chotot.mjs `soLuot`). Chạy: node pipeline/scripts/do-s06-cho-thanh-tin.mjs [--tu <mốc, ISO>]
// Mốc bắt đầu: --tu; không có thì lượt nhỏ đầu tiên trong nhật ký.
// Kẹt và mẫu đều theo giờ thu ĐẦU TIÊN trong các snapshot thu đuôi trên đĩa (THU_DUOI_S06_GOC); không dựa snapshot_id, captured_at của stg:
// lượt thu đủ ghi đè cả hai. Kẹt: mọi tin đuôi, không theo mốc; tin chưa nạp vào stg xét giá, m², loại trên đĩa. Mẫu: tin gặp lần đầu từ mốc, nay đã là tin. Giờ thành tin: dòng lượt nhỏ của nhật ký; tin không có tên ở đó là tin lượt đầy đủ VỚT, lấy giờ phát biểu đầu tiên.
// Bản thu hỏng: bộ thu đã ghi dấu (bo-qua-hong.json) thì đếm và in riêng, thu sau mốc thì không đạt (mẫu thiếu tin của nó); chưa có dấu thì thoát 4.
// Tin bộ nạp cố ý bỏ (thiếu region_v2) không phải tin kẹt, in riêng; luật hỏi chính importDir của bộ nạp, không chép.
// Thoát 0 đạt · 1 không đạt (nói rõ vì sao) · 3 chưa đủ mẫu · 2 gọi sai · 4 lệnh hỏng.
import { existsSync, readdirSync, readFileSync, realpathSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";
import { importDir, readSnapshot, UPSERT_SQL } from "../import-chotot.mjs";
import { soLuot } from "../transform-chotot.mjs";

export const NEN = 859; // 02/12 22:29Z
export const MAU_IT_NHAT = 20;
export const TRAN_P90_PHUT = 10;
export const PHUT_KET = 15;
export const GIO_CACH = 1;

export const SQL_KET = `
  SELECT count(*)::int AS n FROM unnest($1::bigint[]) AS t(id) LEFT JOIN stg_chotot_ads s ON s.list_id = t.id
   WHERE CASE WHEN s.list_id IS NULL THEN t.id = ANY($2::bigint[]) ELSE s.price > 0 AND s.size_m2 > 0 AND s.ad_type IN ('s', 'u') END
     AND NOT EXISTS (SELECT 1 FROM sale_offer_records r WHERE r.source = 'S06' AND r.originating_system_key = t.id::text)`;

/** Đọc nhật ký lượt; dòng hỏng thì bỏ. Tệp vắng → rỗng. */
export function docSoLuot(tep = soLuot()) {
  if (!existsSync(tep)) return [];
  return readFileSync(tep, "utf8").split("\n").filter(Boolean).flatMap((l) => {
    try { const d = JSON.parse(l); return Number.isNaN(Date.parse(d.luc)) ? [] : [{ ...d, ms: Date.parse(d.luc) }]; } catch { return []; }
  });
}

export const gocThuDuoi = () => process.env.THU_DUOI_S06_GOC ?? fileURLToPath(new URL("../../state/thu-duoi-s06", import.meta.url));
/** Tên các bản thu hỏng bộ thu đã ghi dấu. Tệp vắng hay hỏng → chưa dấu bản nào, như scripts/thu-duoi-s06.sh. */
function docDau(goc) {
  try { return new Set(Object.keys(JSON.parse(readFileSync(join(goc, "bo-qua-hong.json"), "utf8")))); } catch { return new Set(); }
}
/** Giờ thu đọc từ tên thư mục (UTC tới giây, bộ thu đặt lúc ghi xong); tên lạ → null. */
export function gioTuTen(ten) {
  const x = /__(\d{4}-\d{2}-\d{2}T)(\d{2})(\d{2})(\d{2})(-\d+)?$/.exec(ten);
  const ms = x ? Date.parse(`${x[1]}${x[2]}:${x[3]}:${x[4]}Z`) : NaN;
  return Number.isNaN(ms) ? null : ms;
}
/** list_id bộ nạp sẽ ghi vào stg: chạy chính importDir với client giả chỉ ghi lại lời gọi, không nối DB. */
async function boNapGhi(dir) {
  const ghi = new Set();
  const { log, warn } = console;
  console.log = console.warn = () => {}; // dòng in của bộ nạp không phải của lệnh đo
  try {
    await importDir({ query: async (q, v) => { if (q === UPSERT_SQL) ghi.add(String(v[0])); return { rows: [] }; } }, dir);
  } finally { Object.assign(console, { log, warn }); }
  return ghi;
}
async function docBan(dir) {
  const m = JSON.parse(readFileSync(join(dir, "manifest.json"), "utf8"));
  if (m.source !== "chotot-ads") throw new Error(`manifest.source lạ: ${dir}`); // readSnapshot thoát 0 ở nhánh này, lệnh đo sẽ trông như đạt
  const ms = Date.parse(m.finishedAt);
  if (Number.isNaN(ms)) throw new Error(`manifest thiếu finishedAt: ${dir}`);
  return { ms, items: (await readSnapshot(dir)).items, nap: await boNapGhi(dir) };
}
/**
 * Mọi snapshot thu đuôi. `tin`: list_id → giờ thu đầu tiên, `nap`: có bản thu nào bộ nạp chịu ghi, `du`: bản thu mới nhất trong số đó đủ giá, m², loại.
 * `hong`: bản đọc không được mà bộ thu đã ghi dấu. Bản hỏng chưa có dấu thì ném (không đo trên mẫu thiếu).
 */
export async function docThuDuoi(goc = gocThuDuoi()) {
  const tin = new Map(), hong = [];
  const muc = join(goc, "snapshots");
  if (!existsSync(muc)) return { tin, hong };
  const dau = docDau(goc);
  for (const vung of readdirSync(muc)) for (const ten of readdirSync(join(muc, vung)).filter((n) => n.includes("__chotot-ads__")).sort()) {
    let ban;
    try { ban = await docBan(join(muc, vung, ten)); } catch (e) {
      if (!dau.has(ten)) throw e;
      hong.push({ ten, ms: gioTuTen(ten), lyDo: String(e?.message ?? e) });
      continue;
    }
    for (const it of ban.items) {
      const p = it.payload;
      const id = String(p.list_id);
      const x = tin.get(id) ?? { ms: ban.ms, cuoi: -Infinity, nap: false, du: false };
      x.ms = Math.min(x.ms, ban.ms);
      if (ban.nap.has(id) && ban.ms >= x.cuoi)
        Object.assign(x, { cuoi: ban.ms, nap: true, du: Number(p.price) > 0 && Number(p.size) > 0 && ["s", "u"].includes(p.type ?? it.meta?.st) });
      tin.set(id, x);
    }
  }
  return { tin, hong };
}

/**
 * Đo trên một phiên chỉ đọc.
 * @returns {Promise<{ ket: number, boNapBo: number, banHong: {ten: string, ms: number|null, lyDo: string}[], hongSauMoc: number, mau: number, nho: number, vot: number, votTre: number, p50: number|null, p90: number|null, gioDayDu: number|null,
 *   tu: Date|null, lyDo: string|null, hong: string[], ma: 0|1|3 }>}
 */
export async function do_(client, { tu = null, so = docSoLuot(), goc = gocThuDuoi(), bayGio = Date.now() } = {}) {
  await client.query("BEGIN READ ONLY");
  try {
    const { tin: thuDau, hong: banHong } = await docThuDuoi(goc);
    const quaHan = [...thuDau].filter(([, x]) => bayGio - x.ms > PHUT_KET * 60_000);
    const ket = (await client.query(SQL_KET, [quaHan.map(([id]) => id), quaHan.filter(([, x]) => x.du).map(([id]) => id)])).rows[0].n;
    const nho = so.filter((d) => d.loai === "nho");
    const moc = tu ?? (nho.length ? new Date(Math.min(...nho.map((d) => d.ms))) : null);
    // Bản hỏng không rõ giờ tính là sau mốc; nới một phút vì giờ trong tên sớm hơn giờ ghi xong.
    const hongSauMoc = moc ? banHong.filter((x) => x.ms === null || x.ms + 60_000 >= moc.getTime()) : [];
    const boNapBo = quaHan.filter(([, x]) => !x.nap).length;
    const gioThanh = new Map();
    for (const d of nho) for (const id of d.list_ids ?? []) if (!gioThanh.has(String(id))) gioThanh.set(String(id), d.ms);
    const duoi = new Map(moc ? [...thuDau].filter(([, x]) => x.ms >= moc.getTime()).map(([id, x]) => [id, x.ms]) : []);
    const { rows } = duoi.size ? await client.query(`
      SELECT r.originating_system_key AS id, (SELECT min(f.created_at) FROM field_assertions f WHERE f.subject_key = 'S06:' || r.originating_system_key) AS dau
        FROM sale_offer_records r WHERE r.source = 'S06' AND r.originating_system_key = ANY($1::text[])`, [[...duoi.keys()]]) : { rows: [] };
    // Tin đã có từ trước khi thu đuôi gặp lần đầu (thu lại) không phải việc của lượt nhỏ.
    const d = rows.map(({ id, dau }) => ({ id, vot: !gioThanh.has(id), ms: gioThanh.get(id) ?? (dau ? dau.getTime() : bayGio) }))
      .filter((x) => x.ms >= duoi.get(x.id)).map((x) => ({ ...x, phut: (x.ms - duoi.get(x.id)) / 60000 }));
    const phut = d.map((x) => x.phut).sort((a, b) => a - b);
    const pc = (p) => (phut.length ? phut[Math.min(phut.length - 1, Math.ceil(p * phut.length) - 1)] : null);
    const p90 = pc(0.9);
    const soNho = d.filter((x) => !x.vot).length;
    const cacVot = d.filter((x) => x.vot);
    const votTre = cacVot.filter((x) => x.phut > PHUT_KET).length;
    // Dấu lượt đầy đủ: nhật ký, cộng giờ của tin được vớt (lượt đầy đủ chạy ngoài main() không có dòng nhật ký).
    const day = so.filter((x) => x.loai === "day-du");
    const cacGio = [...day.map((x) => x.ms), ...cacVot.map((x) => x.ms)];
    const gioDayDu = cacGio.length ? (bayGio - Math.max(...cacGio)) / 3_600_000 : null;
    const cuoi = day.reduce((a, x) => (!a || x.ms >= a.ms ? x : a), null);
    const lyDo = !moc || !nho.length ? "nhật ký chưa có lượt nhỏ nào"
      : soNho < MAU_IT_NHAT ? `cần ít nhất ${MAU_IT_NHAT} tin do lượt nhỏ ghi, mới có ${soNho}`
        : cuoi?.moc === "bat-dau" ? "lượt đầy đủ gần nhất đã bắt đầu mà chưa có dòng xong"
          : gioDayDu !== null && gioDayDu < GIO_CACH ? "lượt đầy đủ chạy trong 1 giờ qua" : null;
    const hong = [];
    if (hongSauMoc.length) hong.push(`${hongSauMoc.length} bản thu hỏng sau mốc, mẫu thiếu tin của nó`);
    if (ket > 0) hong.push(`${ket} tin kẹt quá ${PHUT_KET}′`);
    if (votTre > 0) hong.push(`${votTre} tin chờ quá ${PHUT_KET}′ rồi lượt đầy đủ mới vớt`);
    if (p90 !== null && p90 > TRAN_P90_PHUT) hong.push(`p90 ${p90.toFixed(1)}′ vượt trần ${TRAN_P90_PHUT}′`);
    return { ket, boNapBo, banHong, hongSauMoc: hongSauMoc.length, mau: d.length, nho: soNho, vot: cacVot.length, votTre, p50: pc(0.5), p90, gioDayDu, tu: moc, lyDo, hong, ma: lyDo ? 3 : hong.length ? 1 : 0 };
  } finally {
    await client.query("ROLLBACK");
  }
}

async function main() {
  const i = process.argv.indexOf("--tu");
  const tu = i > 0 ? new Date(process.argv[i + 1]) : null;
  if (tu && Number.isNaN(tu.getTime())) { console.error("dùng: do-s06-cho-thanh-tin.mjs [--tu <mốc, ISO>]"); process.exit(2); }
  const c = new pg.Client({ connectionString: process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest" });
  await c.connect();
  const k = await do_(c, { tu });
  await c.end();
  const ph = (x) => (x === null ? "không có" : `${x.toFixed(1)}′`);
  console.log(`mốc bắt đầu: ${k.tu ? k.tu.toISOString() : "không có"}`);
  console.log(`tin thu đuôi quá ${PHUT_KET}′ chưa thành tin: ${k.ket} (nền ${NEN})`);
  console.log(`tin bộ nạp cố ý bỏ (thiếu region_v2), không tính kẹt: ${k.boNapBo}`);
  console.log(`bản thu hỏng đã có dấu: ${k.banHong.length} (sau mốc ${k.hongSauMoc})`);
  for (const x of k.banHong) console.log(`  ${x.ten}: ${x.lyDo}`);
  console.log(`thu → thành tin: ${k.mau} tin (lượt nhỏ ${k.nho}, lượt đầy đủ vớt ${k.vot}), trung vị ${ph(k.p50)}, p90 ${ph(k.p90)} (trần ${TRAN_P90_PHUT}′)`);
  console.log(`lượt đầy đủ gần nhất: ${k.gioDayDu === null ? "không thấy" : `${k.gioDayDu.toFixed(1)} giờ trước`}`);
  if (k.lyDo) console.log(`chưa đủ mẫu: ${k.lyDo}`);
  else console.log(k.hong.length ? `không đạt: ${k.hong.join("; ")}` : "đạt");
  process.exit(k.ma);
}
if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) main().catch((e) => { console.error("lệnh hỏng:", e); process.exit(4); });
