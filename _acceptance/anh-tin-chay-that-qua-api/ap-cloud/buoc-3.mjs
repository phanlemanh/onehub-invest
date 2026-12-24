#!/usr/bin/env node
// PB40 anh-tin-chay-that-qua-api — bước 3: lượt đủ dựng ảnh công khai S03 (3b) và phép đo chi phí (E11, cả 3a lẫn 3b).
//
// Lượt đủ gọi đúng hàm dựng của AC1 (`dungAnhCongKhai`, đích `supabase`, model haiku, nguồn S03) nhưng THEO LÔ: mỗi lô N tin một
// giao dịch riêng trên DB chung máy thu, xếp theo offer_id (con trỏ đi tới, không quay lại tin `loi_model` trong cùng lượt). Lý do:
// chạy nguyên lệnh dựng là một giao dịch dài nhiều giờ trên DB chung và không có chỗ nào dừng theo tiền. Sau mỗi lô đọc chi phí thật
// từ sổ `ai_calls` của chính DB đó (viec `cong-anh-cong-khai`, từ lúc lượt bắt đầu) và dừng khi lô kế có thể vượt trần.
//
// Trần chỉ có hiệu lực khi Mạnh gõ lời ở phiên giữ việc PB40; tệp `tran.json` cạnh lệnh này ghi trần đã ký (bước, USD, lời nguyên
// văn, giờ). Tệp `luot-<bước>.json` ghi cửa sổ của lượt (tên DB, giờ đầu, giờ cuối, con trỏ) — không ghi số tiền: tiền luôn đọc
// lại từ sổ lời gọi. Giá: bảng `ai_model_prices` chưa có dòng cho model qua Gateway (đo 16/12), nên dùng giá niêm yết ở GIA dưới;
// model không có giá → đỏ, không đoán.
//
//   node buoc-3.mjs chi-phi [--buoc 3a|3b]          đọc chi phí thật của lượt, so trần đã ký; vượt → thoát 1 «vượt trần: a > b»;
//                                                   không --buoc → mọi bước đã có tệp lượt
//   node buoc-3.mjs chay --da-co-loi-manh [--lo 500] [--toi-da-lo K]
//                                                   lượt đủ 3b (Mac mini, khoá s4, DATABASE_URL = DB chung máy thu); nối tiếp
//                                                   từ con trỏ của luot-3b.json nếu có; trước mỗi lô đọc chỗ trống ổ DB
//                                                   (`df` trong container one-invest-db), dưới 8 GB → thoát 4 ở ranh giới lô
//   node buoc-3.mjs to-ghep --hat H [--n 30]         tờ ghép N ảnh công khai lấy theo md5(media_key||hạt) từ DB chung (chỉ đọc),
//                                                   ghi HTML ngoài kho (~/onehub-anh-cong-khai/to-ghep-<hạt>.html) để soát AC-5
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const DIR = dirname(fileURLToPath(import.meta.url));
const ROOT = join(DIR, "../../..");
export const TEP_TRAN = join(DIR, "tran.json");
export const tepLuot = (buoc) => join(DIR, `luot-${buoc}.json`);
export const VIEC = "cong-anh-cong-khai";
/** Giá niêm yết, USD mỗi triệu token (Haiku 5.5: 0,10 vào, 0,50 ra). */
export const GIA = { "gateway:anthropic/claude-haiku-5.5": { vao: 0.1, ra: 0.5 } };
export const DB_DUOC = { "3a": "oneinvest_suite_act_mau", "3b": "oneinvest" };
/** Sàn chỗ trống ổ chứa DB máy thu (GB): dưới sàn thì dừng ở ranh giới lô (giám sát 18/12: ổ colima mỏng). */
export const SAN_O_GB = 8;

/** Chỗ trống (GB) từ dòng cuối của `df -Pk`; đọc không ra → null. */
export function gbTrong(dfText) {
  const cot = String(dfText).trim().split("\n").at(-1)?.trim().split(/\s+/) ?? [];
  const kb = Number(cot[3]);
  return Number.isFinite(kb) && cot.length >= 6 ? kb / 1024 / 1024 : null;
}
const docTrongThat = () => gbTrong(execFileSync("docker", ["exec", "one-invest-db", "df", "-Pk", "/var/lib/postgresql"], { encoding: "utf8" }));

/** Chi phí USD từ các dòng gom theo model. Model không có trong GIA → nêu trong `thieuGia` (bên gọi coi là đỏ). */
export function tinhChiPhi(dong, gia = GIA) {
  let usd = 0, goi = 0;
  const thieuGia = [];
  for (const d of dong) {
    goi += Number(d.goi);
    const g = gia[d.model];
    if (!g) { thieuGia.push(d.model); continue; }
    usd += (Number(d.tok_vao ?? 0) * g.vao + Number(d.tok_ra ?? 0) * g.ra) / 1e6;
  }
  return { usd, goi, thieuGia };
}

/** Trần đã ký của một bước; thiếu hay sai khuôn → ném lỗi nêu lý do. */
export function trancua(tranJson, buoc) {
  const m = (Array.isArray(tranJson) ? tranJson : []).filter((x) => x?.buoc === buoc).at(-1);
  if (!m) throw new Error(`chưa có trần đã ký cho bước ${buoc} trong tran.json`);
  if (!(typeof m.tran_usd === "number" && m.tran_usd > 0)) throw new Error(`trần bước ${buoc} sai khuôn: ${JSON.stringify(m.tran_usd)}`);
  if (typeof m.loi !== "string" || !m.loi.trim()) throw new Error(`trần bước ${buoc} thiếu lời nguyên văn của Mạnh`);
  return m.tran_usd;
}

/** Sau một lô: đi tiếp hay dừng. Ước lô kế = chi phí trung bình mỗi tin đã xét × cỡ lô; vượt trần là dừng TRƯỚC khi gọi. */
export function quyetDinh({ usd, tinDaXet, lo, tran, conTin }) {
  if (usd > tran) return { dung: true, ma: 1, ly_do: `vượt trần: ${usd.toFixed(4)} > ${tran}` };
  if (!conTin) return { dung: true, ma: 0, ly_do: "hết tin" };
  const uoc = tinDaXet > 0 ? (usd / tinDaXet) * lo : 0;
  if (usd + uoc > tran) return { dung: true, ma: 3, ly_do: `dừng trước trần: đã ${usd.toFixed(4)} + ước lô kế ${uoc.toFixed(4)} > ${tran}` };
  return { dung: false };
}

const CAU_CHI_PHI = `SELECT model, count(*)::int AS goi, sum(input_tokens)::bigint AS tok_vao, sum(output_tokens)::bigint AS tok_ra
  FROM ai_calls WHERE viec = $1 AND at >= $2 AND ($3::timestamptz IS NULL OR at <= $3) GROUP BY model ORDER BY model`;
const CAU_TIN_KE = `SELECT DISTINCT o.offer_id FROM sale_offers o JOIN media m ON m.resource_record_key = o.offer_id
  WHERE o.source = 'S03' AND o.offer_id > $1
    AND NOT EXISTS (SELECT 1 FROM media_public p WHERE p.resource_record_key = o.offer_id)
  ORDER BY o.offer_id LIMIT $2`;

const urlDb = (ten) => `postgres://oneinvest:oneinvest@localhost:5433/${ten}`;
const tenDb = (url) => { try { return new URL(url).pathname.replace(/^\//, ""); } catch { return null; } };
const docJson = (tep, macDinh) => (existsSync(tep) ? JSON.parse(readFileSync(tep, "utf8")) : macDinh);

async function moPg(url) {
  const { createRequire } = await import("node:module");
  const pg = createRequire(join(ROOT, "pipeline/package.json"))("pg");
  const c = new pg.Client({ connectionString: url });
  await c.connect();
  return c;
}

/** HTML tờ ghép: chỉ ảnh qua đường công khai của thùng + số thứ tự + khoá ảnh mờ; không tên, SĐT, chữ bài, tên nguồn. */
export function htmlToGhep(dong, { goc, hat }) {
  const o = dong.map((r, i) => `<figure><img src="${goc}/${r.object_key}" loading="lazy" width="240"><figcaption>${i + 1} · ${r.media_key}</figcaption></figure>`).join("\n");
  return `<!doctype html><meta charset="utf-8"><title>PB40 tờ ghép ${hat}</title><style>body{font:13px system-ui;margin:16px}main{display:grid;grid-template-columns:repeat(auto-fill,240px);gap:8px}figure{margin:0}img{display:block;background:#eee}</style><h1>PB40 tờ ghép ${dong.length} ảnh · hạt ${hat}</h1><p>Soát: 0 ảnh giấy tờ, hợp đồng; 0 ảnh lộ tên nguồn (logo, chữ in của nguồn).</p><main>\n${o}\n</main>`;
}

/** Đường lệnh; `d` tiêm được cho test (log, pg, hàm dựng, đích, giờ, đọc/ghi tệp). Trả mã thoát. */
export async function chay(argv, d = {}) {
  const log = d.log ?? console.log;
  const lay = (k) => { const i = argv.indexOf(`--${k}`); return i >= 0 ? argv[i + 1] : undefined; };
  const doc = d.docJson ?? docJson;
  const ghi = d.ghiJson ?? ((tep, v) => writeFileSync(tep, `${JSON.stringify(v, null, 2)}\n`));
  const moDb = d.moPg ?? moPg;
  const lenh = argv[0];

  const chiPhiBuoc = async (buoc) => {
    let tran;
    try { tran = trancua(doc(TEP_TRAN, []), buoc); } catch (e) { log(`chi-phi: ${e.message}`); return 1; }
    const luot = doc(tepLuot(buoc), null);
    if (!luot?.tu) { log(`chi-phi: chưa có luot-${buoc}.json (lượt chưa chạy)`); return 1; }
    if (luot.db !== DB_DUOC[buoc]) { log(`chi-phi: luot-${buoc}.json trỏ DB «${luot.db}», bước ${buoc} phải là «${DB_DUOC[buoc]}»`); return 1; }
    const c = await moDb(urlDb(luot.db));
    let dong;
    try {
      await c.query("BEGIN READ ONLY");
      dong = (await c.query(CAU_CHI_PHI, [VIEC, luot.tu, luot.den ?? null])).rows;
      await c.query("ROLLBACK");
    } finally { await c.end(); }
    const { usd, goi, thieuGia } = tinhChiPhi(dong);
    log(`chi-phi ${buoc}: ${goi} lời gọi · ${usd.toFixed(5)} USD (giá niêm yết) · trần ${tran} USD · cửa sổ ${luot.tu} → ${luot.den ?? "đang chạy"}`);
    if (thieuGia.length) { log(`chi-phi: model không có giá: ${thieuGia.join(", ")}`); return 1; }
    if (goi === 0) { log("chi-phi: 0 lời gọi trong cửa sổ — không có gì để so"); return 1; }
    if (usd > tran) { log(`vượt trần: ${usd.toFixed(5)} > ${tran}`); return 1; }
    return 0;
  };

  if (lenh === "chi-phi") {
    // Không --buoc → đo mọi bước đã có tệp lượt (3a, 3b); cần ít nhất một. Một bước đỏ là cả lệnh đỏ.
    const chon = lay("buoc");
    if (chon !== undefined && !DB_DUOC[chon]) { log("dùng: chi-phi [--buoc 3a|3b]"); return 2; }
    const ds = chon ? [chon] : Object.keys(DB_DUOC).filter((b) => doc(tepLuot(b), null) !== null);
    if (!ds.length) { log("chi-phi: chưa có tệp lượt nào (luot-3a.json, luot-3b.json)"); return 1; }
    let ma = 0;
    for (const buoc of ds) ma = Math.max(ma, await chiPhiBuoc(buoc));
    return ma;
  }

  if (lenh === "to-ghep") {
    const hat = lay("hat");
    const n = Number(lay("n") ?? 30);
    if (!hat || !/^[A-Za-z0-9_-]+$/.test(hat) || !(n > 0)) { log("dùng: to-ghep --hat <chữ, số> [--n 30]"); return 2; }
    const env = d.env ?? process.env;
    const goc = `${env.SUPABASE_URL ?? "https://smqpqiigzulwpmrsrhci.supabase.co"}/storage/v1/object/public/${env.SUPABASE_BUCKET_ANH ?? "anh-tin"}`;
    const c = await moDb(urlDb("oneinvest"));
    let dong;
    try {
      await c.query("BEGIN READ ONLY");
      dong = (await c.query(`SELECT DISTINCT ON (object_key) media_key, object_key FROM media_public ORDER BY object_key, media_key`)).rows;
      await c.query("ROLLBACK");
    } finally { await c.end(); }
    const { createHash } = await import("node:crypto");
    const chon = dong.map((r) => ({ ...r, k: createHash("md5").update(r.media_key + hat).digest("hex") })).sort((a, b) => (a.k < b.k ? -1 : 1)).slice(0, n);
    if (chon.length < n) { log(`to-ghep: chỉ có ${chon.length} ảnh công khai, cần ${n}`); return 1; }
    const thuMuc = d.thuMuc ?? join(homedir(), "onehub-anh-cong-khai");
    (d.mkdir ?? mkdirSync)(thuMuc, { recursive: true });
    const tep = join(thuMuc, `to-ghep-${hat}.html`);
    (d.ghiTep ?? writeFileSync)(tep, htmlToGhep(chon, { goc, hat }));
    log(`to-ghep: ${chon.length} ảnh · hạt ${hat} · ${tep}`);
    return 0;
  }

  if (lenh === "chay") {
    if (!argv.includes("--da-co-loi-manh")) { log("chay: thiếu --da-co-loi-manh (lượt đủ chỉ chạy sau lời Mạnh gõ ở phiên giữ việc PB40)"); return 2; }
    const env = d.env ?? process.env;
    if (tenDb(env.DATABASE_URL ?? "") !== "oneinvest") { log("chay: DATABASE_URL phải trỏ DB chung máy thu «oneinvest»"); return 2; }
    if (!env.AI_GATEWAY_API_KEY) { log("chay: thiếu khoá Gateway trong môi trường (chạy với node --env-file=<gốc kho>/.env)"); return 2; }
    let tran;
    try { tran = trancua(doc(TEP_TRAN, []), "3b"); } catch (e) { log(`chay: ${e.message}`); return 2; }
    const lo = Number(lay("lo") ?? 500);
    const toiDaLo = lay("toi-da-lo") ? Number(lay("toi-da-lo")) : Infinity;
    if (!(lo > 0)) { log("chay: --lo phải là số dương"); return 2; }
    const bay = d.bay ?? (await import(join(ROOT, "pipeline/anh-cong-khai.mjs")));
    const dich = d.dich ?? (await import(join(ROOT, "pipeline/lib/day-anh.mjs"))).taoDich({ loai: "supabase", env });
    const bayGio = d.bayGio ?? (() => new Date().toISOString());
    const luot = doc(tepLuot("3b"), null) ?? { db: "oneinvest", tu: bayGio(), con_tro: "", lo: [] };
    const runId = luot.run_id ?? `pb40-3b-${luot.tu}`;
    luot.run_id = runId; delete luot.den;
    ghi(tepLuot("3b"), luot);
    const c = await moDb(env.DATABASE_URL);
    let ma = 0, tinDaXet = (luot.lo ?? []).reduce((s, x) => s + x.tin, 0);
    try {
      for (let k = 0; k < toiDaLo; k++) {
        // Rào ổ: đọc trước mỗi lô; không đọc được hay dưới sàn → dừng ở ranh giới lô (thoát 4), không bắt đầu lô mới.
        let gb;
        try { gb = (d.docTrong ?? docTrongThat)(); } catch { gb = null; }
        if (gb === null) { log("chay: không đọc được chỗ trống ổ DB — dừng ở ranh giới lô"); ma = 4; break; }
        if (gb < SAN_O_GB) { log(`chay: ổ DB còn ${gb.toFixed(1)} GB < ${SAN_O_GB} GB — dừng ở ranh giới lô`); ma = 4; break; }
        const ids = (await c.query(CAU_TIN_KE, [luot.con_tro, lo])).rows.map((r) => r.offer_id);
        if (!ids.length) { log("chay: hết tin"); break; }
        await c.query("BEGIN");
        let dem;
        try {
          dem = await bay.dungAnhCongKhai(c, { nguon: ["S03"], offerIds: ids, dich, goiModel: async (t) => bay.goiModelQuaAgent(t), model: "haiku", runId });
          await c.query("COMMIT");
        } catch (e) {
          await c.query("ROLLBACK").catch(() => {});
          log(`chay: lô ${luot.lo.length + 1} lỗi, đã lùi giao dịch của lô: ${e.message}`);
          ma = 1;
          break;
        }
        tinDaXet += dem.tin;
        if (!dem.dung) luot.con_tro = ids.at(-1); // hết trần chung giữa lô (HT87): lượt sau xét lại phần còn lại của lô
        luot.lo.push({ luc: bayGio(), o_trong_gb: Math.round(gb * 10) / 10, tin: dem.tin, cong_khai: dem.cong_khai, loi_model: dem.loi_model, day_loi: dem.day_loi, goi_model: dem.goi_model });
        ghi(tepLuot("3b"), luot);
        if (dem.dung) { log(`chay: ${dem.dung} — dừng giữa lô`); ma = dem.ma_dung; break; }
        const { usd, thieuGia } = tinhChiPhi((await c.query(CAU_CHI_PHI, [VIEC, luot.tu, null])).rows);
        log(`chay: lô ${luot.lo.length} · ổ còn ${gb.toFixed(1)} GB · ${dem.tin} tin · công khai ${dem.cong_khai} · loi_model ${dem.loi_model} · đẩy lỗi ${dem.day_loi} · tổng ${usd.toFixed(4)} / ${tran} USD`);
        if (thieuGia.length) { log(`chay: model không có giá: ${thieuGia.join(", ")} — dừng`); ma = 1; break; }
        const q = quyetDinh({ usd, tinDaXet, lo, tran, conTin: ids.length === lo });
        if (q.dung) { log(`chay: ${q.ly_do}`); ma = q.ma; break; }
      }
    } finally {
      await c.end();
      luot.den = bayGio();
      ghi(tepLuot("3b"), luot);
    }
    return ma;
  }

  log("dùng: buoc-3.mjs chi-phi [--buoc 3a|3b] | chay --da-co-loi-manh [--lo N] [--toi-da-lo K] | to-ghep --hat H [--n 30]");
  return 2;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  chay(process.argv.slice(2)).then((m) => { process.exitCode = m; }, (e) => { console.error(`buoc-3: ${e.message}`); process.exitCode = 1; });
}
