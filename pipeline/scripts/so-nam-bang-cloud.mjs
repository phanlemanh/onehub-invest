#!/usr/bin/env node
// so-nam-bang-cloud.mjs — HT109: so NỘI DUNG từng dòng năm bảng danh bạ giữa cloud và máy thu, sau một lượt đồng bộ. CHỈ ĐỌC ở cả hai phía.
//   node pipeline/scripts/so-nam-bang-cloud.mjs --chay
// Máy thu đổi suốt ngày nên không so cloud với máy thu lúc này một cách mù: sổ băm nói lượt gần nhất đã gửi gì.
//   · khoá trên cloud phải bằng khoá trong sổ;
//   · dòng máy thu còn đúng băm trong sổ (chưa đổi từ lượt ấy) thì nội dung trên cloud phải bằng nó. Khác nghĩa là có cột đổi mà không được gửi,
//     và phép so nêu bảng.cột;
//   · dòng máy thu đã khác sổ thì hoặc đổi sau lượt, hoặc bị lượt ấy bỏ sót. Một lần đo không phân biệt được, nên chỉ đếm và nhớ băm của nó (tệp ở
//     ngoài kho: số khuôn, mã lượt, tên bảng, băm khoá, băm dòng, băm sổ, băm mã lượt). Lần đo ở lượt sau mà dòng ấy vẫn y nguyên, sổ cũng y nguyên (cùng nội dung, cùng mã lượt
//     đã ghi), thì lượt giữa hai lần đo đã bỏ sót nó: lệch. Dòng vắng sổ không mang mã lượt: chỉ một lượt ở giữa thì mới chắc là bỏ sót, nhiều lượt thì
//     có thể nó đã được gửi, xoá, rồi thêm lại, nên chưa kết luận.
//     Chưa có lần đo ở lượt trước để đối chiếu (lần đầu, mất tệp, đo hai lần cùng một lượt, hay lần trước có bảng không so được) thì không kết luận.
//     Sổ y nguyên mà dòng đã đổi tiếp thì cũng có thể là bỏ sót: chưa kết luận, không nói khớp.
//     Lượt chép trọn (mỗi đêm một lần, và sau lượt hỏng) ghi lại cả sổ nên xoá dấu vết: có nó ở giữa thì không biết các lượt tăng dần trước nó có bỏ sót
//     dòng khác sổ ở lần đo trước hay không, cũng chưa kết luận. Muốn soi bỏ sót thì đo hai lần trong cùng khoảng giữa hai lượt chép trọn.
//     Báo oan được trong hai ca. Một: dòng đổi, đổi về, rồi đổi lại đúng giá trị cũ giữa hai lần đo mà không lượt nào bắt được. Hai: giữa hai lần đo chỉ có
//     lượt đẩy riêng tin S03 (PL22, nấc «day»), lượt ấy đổi mã lượt trong sổ mà không gửi năm bảng; hàng HT123 sửa ca này. Gặp «bỏ sót» thì đối chiếu tay dòng
//     ấy trước khi kết luận.
// Chỉ in tên bảng, tên cột, số đếm; không in giá trị. Thoát 0 khớp · 1 lệch · 2 gõ sai hay lỗi · 3 có lượt đồng bộ chen vào, hay từ điển che đổi sau lượt:
// đo lại · 4 chưa kết luận: có bảng chưa có lần đo ở lượt trước, có dòng chưa loại được là bị bỏ sót, hay cả bảng khác sổ; đo lại sau lượt kế.
import { createHash } from "node:crypto";
import { chmodSync, mkdirSync, readFileSync, realpathSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import { isDeepStrictEqual } from "node:util";
import { fileURLToPath } from "node:url";
import { tachDong } from "../lib/dong-json.mjs";
import { COT_GIO_CHUNG, khoaVaBam } from "../lib/so-bam-cloud.mjs";

/** Năm bảng và khoá chính trên cloud (docs/ops/cloud-schema-catchup-*). Máy thu giữ chúng dưới dạng view, không có khoá. */
export const KHOA = Object.freeze({
  registry_projects: "project_node_id", registry_buildings: "building_key", offer_registry_link: "offer_id", offer_area_band: "offer_id", project_public_profiles: "project_node_id",
});
export const NAM_BANG = Object.freeze(Object.keys(KHOA));
const TRANG = 10000;
const LO = 500;
const q = (id) => `"${String(id).replace(/"/g, '""')}"`;
const lit = (s) => `'${String(s).replace(/'/g, "''")}'`;
const md5 = (s) => createHash("md5").update(s).digest("hex");

/** Tên cột khác nhau giữa hai dòng row_to_json; cùng giá trị mà khác cách viết (4.70 và 4.7) thì không tính. */
export function cotKhac(a, b) {
  const doc = (j) => new Map(tachDong(j).map(({ k, a: x, b: y }) => [k, j.slice(x, y)]));
  const [x, y] = [doc(a), doc(b)];
  return [...new Set([...x.keys(), ...y.keys()])].filter((k) => {
    if (x.get(k) === y.get(k)) return false;
    return !x.has(k) || !y.has(k) || !isDeepStrictEqual(JSON.parse(x.get(k)), JSON.parse(y.get(k)));
  });
}

/**
 * @param {{ sc: object, local: object, exec: Function, sourceEntries?: any[], boCot?: object }} o
 *   sc: mô-đun sync-cloud · local: kết nối máy thu mở bằng sc.localTypes · exec(sql): một câu gửi cloud, trả dòng của câu cuối
 *   nho: { khuon, luot, doi: { [bảng]: [[băm khoá, băm dòng, băm sổ]] }, ma: { [bảng]: [băm mã lượt] } } của lần đo trước, để nhận ra dòng bị bỏ sót; băm sổ gồm cả
 *   mã lượt đã ghi dòng ấy; ma là các mã lượt có trong sổ khi ấy, để nhận ra lượt chép trọn ở giữa
 * @returns {{ luot, chen: boolean, tuDien?: boolean, bang: { [ten]: { cloud, daSo, doiSau, sot, ngo, chepLai, gui, cot: { [cột]: số dòng }, thieu, thua, boQua? } }, lech: string[], soi: boolean, chuaMoc: string[], nho }}
 */
export async function soNamBang({ sc, local, exec, sourceEntries, boCot = COT_GIO_CHUNG, nho = null }) {
  const { rows: [{ TimeZone: tz }] } = await local.query("SHOW TimeZone");
  const cloud = (sql) => exec(`BEGIN READ ONLY; SET LOCAL TimeZone = ${lit(tz)}; ${sql}`);
  // Từ chối chạy khi một phía không chỉ đọc: hỏi chính kết nối và chính lớp bọc mà mọi câu sau đi qua.
  const { rows: [{ v: may }] } = await local.query("SELECT current_setting('default_transaction_read_only') AS v");
  const tren = (await cloud("SELECT current_setting('transaction_read_only') AS v"))[0]?.v;
  if (may !== "on" || tren !== "on") throw new Error(`kết nối không ở chế độ chỉ đọc (máy thu ${may}, cloud ${tren ?? "không đọc được"}), từ chối chạy`);
  const maCloud = async () => (await cloud(sc.DAU_CLOUD_SQL))[0]?.run_id ?? null;
  // Lượt chép trọn khi công tắc là «trọn», và lượt đẩy riêng, không để dấu trong sổ lúc đang đọc máy thu; nhưng lượt nào cũng giữ khoá tư vấn từ đầu.
  const maSo = async () => (await local.query(`SELECT k, v FROM cloud_sync_ledger_meta WHERE k IN ('luot_nhan', 'dang_chay', 'thu_lai', 'hong')
    UNION ALL SELECT 'dang_giu_khoa', '1' WHERE EXISTS (SELECT 1 FROM pg_locks WHERE locktype = 'advisory' AND granted AND objsubid = 1
      AND database = (SELECT oid FROM pg_database WHERE datname = current_database()) AND (classid::bigint << 32) | objid::bigint = ${sc.KHOA_CLOUD_MAY_THU}::bigint)`)).rows;
  const nhan = (rows) => rows.find((r) => r.k === "luot_nhan")?.v ?? null;
  const truoc = await maSo();
  const luot = nhan(truoc);
  const chen = { luot, chen: true, bang: {}, lech: [] };
  // Đang có lượt chạy, lượt cuối hỏng, hay cloud đã nhận lượt mà sổ chưa ghi: sổ chưa tả đúng cloud, không kết luận gì.
  if (!luot || truoc.some((r) => r.k !== "luot_nhan") || (await maCloud()) !== luot) return chen;

  const so = new Map(NAM_BANG.map((b) => [b, new Map()]));
  const gui = Object.fromEntries(NAM_BANG.map((b) => [b, 0]));
  for (const r of (await local.query("SELECT tbl, pk, encode(h, 'base64') AS h, run_id FROM cloud_sync_ledger WHERE tbl = ANY($1)", [NAM_BANG])).rows) {
    so.get(r.tbl).set(r.pk, { h: r.h, l: r.run_id });
    if (r.run_id === luot) gui[r.tbl]++;
  }
  // Đúng một lượt xong kể từ lần đo trước? Cloud giữ dấu lượt 7 ngày; không còn dấu thì coi như không biết.
  const motLuot = !!nho && nho.luot !== luot
    && Number((await cloud(`SELECT (SELECT count(*) FROM sync_stage.swaps x WHERE x.read_at > m.read_at) AS n FROM sync_stage.swaps m WHERE m.run_id = ${lit(nho.luot)}`))[0]?.n) === 1;
  // Dòng máy thu đọc bằng chính lượt khô của đồng bộ (cùng câu đọc, cùng bộ lọc, cùng bước che). Sổ băm dòng THÔ trước che nên giữ cả bản thô.
  const tho = new Map();
  const moc = new Proxy(local, {
    get(o, k) {
      if (k !== "query") return typeof o[k] === "function" ? o[k].bind(o) : o[k];
      return async (sql, ...p) => {
        const r = await o.query(sql, ...p);
        const b = /^SELECT row_to_json\(x\)::text AS j FROM \(SELECT/.test(String(sql)) ? NAM_BANG.find((t) => String(sql).includes(` FROM ${q(t)}`)) : null;
        if (b) tho.set(b, r.rows.map((x) => x.j));
        return r;
      };
    },
  });
  const kho = await sc.syncOnce({ local: moc, exec: sc.execKho, log: () => {}, kho: true, kieu: "tron", so: { trangThai: "rong", bang: new Map() }, fill: [...NAM_BANG], env: {}, ...(sourceEntries ? { sourceEntries } : {}) });

  // Bản che trên cloud dùng từ điển lúc lượt chạy; từ điển đã đổi thì so ra khác mà không lượt nào sai. Lượt kế tự chép trọn.
  if ((await local.query("SELECT v FROM cloud_sync_ledger_meta WHERE k = 'tu_dien'")).rows[0]?.v !== kho.tuDien) return { ...chen, tuDien: true };

  const cotCloud = new Map(NAM_BANG.map((b) => [b, []]));
  for (const r of await cloud(`SELECT table_name AS t, column_name AS c FROM information_schema.columns WHERE table_schema = 'public' AND table_name IN (${NAM_BANG.map(lit).join(", ")})`)) cotCloud.get(r.t).push(r.c);

  const bang = {};
  const lech = [];
  // Mốc tính riêng từng bảng: bảng không so được ở lần đo nào thì lần ấy không để lại mốc cho nó, không ghi thành «0 dòng khác sổ».
  const doi = {};
  const ma = {};
  const coMoc = (b) => !!nho && nho.luot !== luot && Array.isArray(nho.doi[b]);
  const chuaMoc = NAM_BANG.filter((b) => !coMoc(b));
  for (const b of NAM_BANG) {
    const khoa = KHOA[b];
    const cols = kho.columns[b];
    if (!cols || !tho.has(b)) {
      bang[b] = { boQua: true };
      lech.push(`${b}: lượt khô bỏ qua bảng này, không so được`);
      continue;
    }
    const thieuCot = [...cols.filter((c) => !cotCloud.get(b).includes(c)), ...cotCloud.get(b).filter((c) => !cols.includes(c))];
    if (thieuCot.length) {
      bang[b] = { boQua: true };
      lech.push(`${b}: hai phía không cùng cột (${thieuCot.join(", ")})`);
      continue;
    }
    const khoaCua = (j) => khoaVaBam(j, [khoa], boCot[b] ?? []);
    const bamTho = new Map(tho.get(b).map((j) => { const x = khoaCua(j); return [x.pk, x.h]; }));
    const dong = new Map(kho.data.get(b).map((j) => [khoaCua(j).pk, j]));
    const trong = `SELECT ${cols.map(q).join(", ")} FROM public.${q(b)}`;
    const tren = new Map();
    for (let cuoi = null; ;) {
      const r = await cloud(`SELECT to_json(x.${q(khoa)})::text AS k, x.${q(khoa)}::text AS c, md5(row_to_json(x)::text) AS m FROM (${trong}${cuoi === null ? "" : ` WHERE ${q(khoa)} > ${lit(cuoi)}`} ORDER BY ${q(khoa)} LIMIT ${TRANG}) x ORDER BY x.${q(khoa)}`);
      for (const x of r) tren.set(`{${JSON.stringify(khoa)}:${x.k}}`, { m: x.m, c: x.c });
      if (r.length < TRANG) break;
      cuoi = r.at(-1).c;
    }
    const s = so.get(b);
    const thieu = [...s.keys()].filter((pk) => !tren.has(pk)).length;
    const thua = [...tren.keys()].filter((pk) => !s.has(pk)).length;
    let daSo = 0;
    const khacSo = [...bamTho.keys()].filter((pk) => !s.has(pk));
    const nghi = [];
    for (const [pk, { h }] of s) {
      if (bamTho.get(pk) !== h) { khacSo.push(pk); continue; }
      if (!tren.has(pk)) continue;
      daSo++;
      if (tren.get(pk).m !== md5(dong.get(pk))) nghi.push(pk);
    }
    // Băm dòng gồm cả hai phía. Sổ tính cả mã lượt đã ghi: dòng đổi, đổi về, rồi đổi lại qua nhiều lượt thì sổ mang mã lượt khác, không phải bỏ sót.
    doi[b] = khacSo.map((pk) => [md5(pk), md5(JSON.stringify([bamTho.get(pk) ?? null, s.get(pk) ?? null])), md5(JSON.stringify(s.get(pk) ?? null))]);
    const vang = new Set(khacSo.filter((pk) => !s.has(pk)).map(md5));
    const cu = new Map(coMoc(b) ? nho.doi[b].map(([k, h, so]) => [k, { h, so }]) : []);
    const yNguyen = doi[b].filter(([k, , so]) => cu.get(k)?.so === so); // sổ không cho thấy lượt nào ở giữa đã gửi dòng ấy
    // Không dòng sổ nào còn mã lượt có ở lần đo trước: cả bảng đã được chép trọn lại.
    const lay = [...new Set([...s.values()].map((x) => md5(x.l)))];
    ma[b] = lay;
    const chepLai = cu.size && !nho.ma[b].some((x) => lay.includes(x)) ? cu.size : 0;
    const sot = yNguyen.filter(([k, h]) => cu.get(k).h === h && (motLuot || !vang.has(k))).length;
    const ngo = yNguyen.length - sot; // dòng đổi tiếp, hay dòng vắng sổ qua nhiều lượt: không chắc
    const cot = {};
    let docLai = 0;
    for (let i = 0; i < nghi.length; i += LO) {
      const lo = nghi.slice(i, i + LO);
      for (const { j } of await cloud(`SELECT row_to_json(x)::text AS j FROM (${trong} WHERE ${q(khoa)} IN (${lo.map((pk) => lit(tren.get(pk).c)).join(", ")})) x`)) {
        docLai++;
        for (const c of cotKhac(dong.get(khoaCua(j).pk), j)) cot[c] = (cot[c] ?? 0) + 1;
      }
    }
    bang[b] = { cloud: tren.size, daSo, doiSau: khacSo.length, sot, ngo, chepLai, gui: gui[b], cot, thieu, thua };
    for (const [c, n] of Object.entries(cot)) lech.push(`${b}.${c}: ${n} dòng khác nội dung`);
    if (docLai < nghi.length) lech.push(`${b}: ${nghi.length - docLai} dòng khác nội dung nhưng đọc lại không thấy`);
    if (sot) lech.push(`${b}: lượt đồng bộ bỏ sót ${sot} dòng đã đổi từ trước lần đo trước`);
    if (thieu) lech.push(`${b}: cloud thiếu ${thieu} dòng của sổ`);
    if (thua) lech.push(`${b}: cloud thừa ${thua} dòng ngoài sổ`);
    if (!s.size) lech.push(`${b}: không dòng nào so được (${s.size} dòng trong sổ), không kết luận được`);
  }
  const sau = await maSo();
  if (nhan(sau) !== luot || sau.length !== 1 || (await maCloud()) !== luot) return { ...chen, bang };
  return { luot, chen: false, bang, lech, soi: !chuaMoc.length, chuaMoc, nho: { khuon: KHUON_NHO, luot, doi, ma } };
}

/** Đổi cách tính băm trong tệp nhớ thì tăng số này: tệp của bản cũ bị coi như không có, không bị so nhầm. */
const KHUON_NHO = 3;
const laNho = (o) => o?.khuon === KHUON_NHO && typeof o.luot === "string" && !!o.doi && Object.entries(o.doi).every(([b, x]) => NAM_BANG.includes(b) && Array.isArray(x) && x.every((d) => Array.isArray(d) && d.length === 3 && d.every((h) => /^[0-9a-f]{32}$/.test(h))))
  && !!o.ma && Object.keys(o.ma).sort().join() === Object.keys(o.doi).sort().join() && Object.values(o.ma).every((x) => Array.isArray(x) && x.every((h) => /^[0-9a-f]{32}$/.test(h)));
/** Phần nhớ của lần đo trước; vắng hay hỏng → null (lần đo ấy không kết luận). */
export function docNho(tep) {
  try {
    const o = JSON.parse(readFileSync(tep, "utf8"));
    return laNho(o) ? o : null;
  } catch (e) {
    if (e.code === "ENOENT" || e instanceof SyntaxError) return null;
    throw e;
  }
}
/** Ghi qua tệp tạm rồi đổi tên, quyền 600: đứt giữa chừng vẫn còn bản cũ. */
export function ghiNho(tep, nho) {
  if (!laNho(nho)) throw new Error("phần nhớ sai khuôn, không ghi");
  mkdirSync(path.dirname(tep), { recursive: true, mode: 0o700 });
  writeFileSync(`${tep}.tam`, JSON.stringify(nho), { mode: 0o600 });
  chmodSync(`${tep}.tam`, 0o600);
  renameSync(`${tep}.tam`, tep);
}

/** In kết quả, trả mã thoát. */
export function inKetQua(r, out = console.log) {
  if (r.chen) {
    out(r.tuDien ? "KHÔNG KẾT LUẬN: từ điển che đã đổi sau lượt gần nhất. Đo lại sau lượt kế." : "KHÔNG KẾT LUẬN: có lượt đồng bộ đang chạy, vừa hỏng, hay chen vào lúc đo. Đo lại sau khi lượt xong.");
    return 3;
  }
  out(`lượt ${r.luot}`);
  for (const [b, x] of Object.entries(r.bang)) {
    if (x.boQua) out(`  ${b}: không so được`);
    else out(`  ${b}: cloud ${x.cloud} dòng · đã so ${x.daSo} · đổi sau lượt ${x.doiSau} · lượt này gửi ${x.gui}${x.gui ? "" : " (chưa thử ở lượt này)"}`);
  }
  for (const l of r.lech) out(`LỆCH ${l}`);
  const cho = Object.values(r.bang).reduce((n, x) => n + (x.doiSau ?? 0), 0);
  if (r.lech.length) return 1;
  const co = (f) => Object.entries(r.bang).filter(([, x]) => f(x)).map(([b, x]) => `${b} ${f(x)} dòng`).join(", ");
  const [ngo, chepLai, caBang] = [co((x) => x.ngo), co((x) => x.chepLai), co((x) => (x.daSo === 0 ? x.doiSau : 0))];
  if (!r.soi || ngo || chepLai || caBang) {
    const vi = [];
    if (!r.soi) vi.push(`chưa có lần đo ở lượt trước để soi dòng bị bỏ sót${r.chuaMoc?.length ? ` (${r.chuaMoc.join(", ")})` : ""}`);
    if (ngo) vi.push(`có thể bị bỏ sót: ${ngo} khác sổ từ lần đo trước, và sổ không cho biết các lượt ở giữa có gửi chúng hay không`);
    if (chepLai) vi.push(`có lượt chép trọn ở giữa đã ghi lại sổ của ${chepLai} khác sổ ở lần đo trước, nên không biết lượt tăng dần nào trước nó có bỏ sót chúng không`);
    if (caBang) vi.push(`không dòng nào so được: ${caBang} đều khác sổ`);
    out(`CHƯA KẾT LUẬN ĐƯỢC: ${vi.join("; ")}; ${cho} dòng đang khác sổ, đo lại sau lượt kế${ngo ? ", vẫn thế thì đối chiếu tay" : ""}.${caBang ? "" : " Mọi dòng so được thì bằng nhau."}`);
    return 4;
  }
  out(`khớp: năm bảng, từng dòng so được, mọi cột; không dòng nào khác sổ ở lần đo trước còn bị bỏ sót${cho ? `; ${cho} dòng đang khác sổ, lần đo kế soi tiếp` : ""}`);
  return 0;
}

async function main() {
  if (process.argv.slice(2).join(" ") !== "--chay") {
    console.error("dùng: node pipeline/scripts/so-nam-bang-cloud.mjs --chay   (chỉ đọc máy thu và cloud thật)");
    return 2;
  }
  const { readFile } = await import("node:fs/promises");
  const { homedir } = await import("node:os");
  const { default: pg } = await import("pg");
  const sc = await import("../sync-cloud.mjs");
  const tep = await readFile(`${homedir()}/.oneinvest/cloud.env`, "utf8");
  const token = process.env.SUPABASE_MGMT_TOKEN ?? tep.match(/SUPABASE_MGMT_TOKEN=(\S+)/)?.[1];
  if (!token) throw new Error("thiếu SUPABASE_MGMT_TOKEN trong ~/.oneinvest/cloud.env");
  const local = new pg.Client({ connectionString: process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest", types: sc.localTypes, options: "-c default_transaction_read_only=on" });
  await local.connect();
  try {
    const { execFileSync } = await import("node:child_process");
    const g = (...a) => execFileSync("git", a, { cwd: fileURLToPath(new URL(".", import.meta.url)), encoding: "utf8" }).trim();
    const sua = g("status", "--porcelain", "--", "so-nam-bang-cloud.mjs", "../sync-cloud.mjs", "../lib");
    if (sua) throw new Error("lệnh so hay mã đồng bộ có sửa chưa commit, từ chối chạy");
    console.log(`so năm bảng ${new Date().toISOString()} · mã ${g("rev-parse", "HEAD")}`);
    const t = Date.now();
    const NHO = `${homedir()}/.local/share/onehub/so-nam-bang/khac-so.json`;
    const nho = docNho(NHO);
    console.log(nho ? `lần đo trước ở lượt ${nho.luot}: ${Object.values(nho.doi).reduce((n, x) => n + x.length, 0)} dòng khác sổ khi ấy` : "không có phần nhớ của lần đo trước (lần đầu, mất hay hỏng tệp)");
    const kq = await soNamBang({ sc, local, exec: sc.mgmtExec(token), nho });
    const ma = inKetQua(kq);
    if (kq.nho) ghiNho(NHO, kq.nho);
    console.log(`mất ${((Date.now() - t) / 1000).toFixed(1)} s`);
    return ma;
  } finally {
    await local.end();
  }
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  main().then((ma) => { process.exitCode = ma; }, (e) => { console.error(`so-nam-bang-cloud: ${e.message}`); process.exitCode = 2; });
}
