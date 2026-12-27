// may-thu.mjs <việc> <cây cũ> <cây mới> — PL22 E2, E3, E5. Gọi qua may-thu.sh. Không in mã tin, mã bài hay chữ bài.
import { execFile } from "node:child_process";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { performance } from "node:perf_hooks";

const [VIEC, CU, MOI] = process.argv.slice(2);
const pg = createRequire(path.join(CU, "pipeline/package.json"))("pg");
const URL_GOC = process.env.DATABASE_URL ?? "";
if (!/\/oneinvest_suite_pl22_mt$/.test(URL_GOC)) { console.error("sai DB"); process.exit(2); }
const url = (db) => URL_GOC.replace(/[^/]+$/, db);
const A = "oneinvest_pl22_a", B = "oneinvest_pl22_b"; // A chạy mã trước vòng, B chạy lượt nhanh
const lam = (v) => VIEC === "tat-ca" || VIEC === v;
const TRAN_SAN_SANG = 120, TRAN_TAI = 12, LO = 200;
let doDo = 0;
const dat = (ok, chu) => { console.log(`${ok ? "ĐẠT" : "ĐỎ "} ${chu}`); if (!ok) doDo++; };
const voi = async (db, fn) => { const c = new pg.Client({ connectionString: url(db) }); await c.connect(); try { return await fn(c); } finally { await c.end(); } };
const giua = (ds) => [...ds].sort((a, b) => a - b)[Math.floor(ds.length / 2)];
const tai = () => os.loadavg().map((x) => x.toFixed(1)).join(" ");

const chay = (cay, tep, args, db) => new Promise((ok, hong) => {
  const t = performance.now();
  execFile(process.execPath, [path.join(cay, "pipeline", tep), ...args], { cwd: path.join(cay, "pipeline"), env: { ...process.env, DATABASE_URL: url(db) }, maxBuffer: 256e6 }, (e, ra, loi) => {
    const w = (ra + loi).match(/JOB WARN \[[a-z0-9-]+\]/g);
    if (e || w) return hong(new Error(`${tep}: ${e ? `mã ${e.code} · ${(loi.match(/^\s*(?:error|\w*Error): .*/m)?.[0] ?? "").slice(0, 200)}` : w.join(", ")}`));
    ok({ giay: (performance.now() - t) / 1000, ra });
  });
});
const PHUONG_DU_AN = ["scripts/phuong-tu-du-an.mjs", ["--ghi", "--noi-tiep"]];
async function luotCu(db) {
  const tin = await chay(CU, "transform-zalo.mjs", [], db);
  const ph = await chay(CU, ...PHUONG_DU_AN, db);
  return { giay: tin.giay + ph.giay, phuong: ph.giay };
}
async function luotMoi(db) {
  const tin = await chay(MOI, "lan-nhanh-s03.mjs", ["luot"], db);
  const ph = await chay(MOI, ...PHUONG_DU_AN, db);
  return { giay: tin.giay + ph.giay, phuong: ph.giay, dong: tin.ra.match(/LƯỢT NHANH S03 xong.*/)?.[0] ?? "" };
}

// ---- so hai DB ----
const TRU = "- 'field_provenance' - 'created_at' - 'updated_at' - 'modification_timestamp' - 'retired_at'";
const CAU = {
  tin: `SELECT offer_id AS k, md5((to_jsonb(r) ${TRU})::text || (retired_at IS NULL)) AS h FROM sale_offer_records r WHERE source = 'S03'`,
  "phát biểu": `SELECT subject_key AS k, md5(string_agg(concat_ws('|', field, value, method, rule_id, method_version, evidence_tier, evidence::text, retract_reason, retracted_at IS NULL), chr(10)
      ORDER BY field, value, method, rule_id, method_version, evidence::text, retract_reason, retracted_at IS NULL)) AS h FROM field_assertions GROUP BY 1`,
  "lịch sử giá": `SELECT resource_record_key AS k, md5(string_agg(concat_ws('|', field_name, previous_value, new_value, change_type), chr(10) ORDER BY field_name, previous_value, new_value, change_type)) AS h
      FROM history_transactional GROUP BY 1`,
  "tin trên cổng": "SELECT offer_id AS k, md5((to_jsonb(o) - 'field_provenance' - 'created_at' - 'updated_at' - 'modification_timestamp')::text) AS h FROM sale_offers o WHERE source = 'S03'",
};
const chup = (db) => voi(db, async (c) => Object.fromEntries(await Promise.all(Object.entries(CAU).map(async ([t, q]) => [t, new Map((await c.query(q)).rows.map((r) => [r.k, r.h]))]))));
const khac = (a, b) => { const ra = []; for (const [k, h] of a) if (b.get(k) !== h) ra.push(k); for (const k of b.keys()) if (!a.has(k)) ra.push(k); return ra; };
async function moTaLech(ten, ds) {
  if (ten === "tin") {
    const q = "SELECT offer_id, to_jsonb(r) AS j FROM sale_offer_records r WHERE offer_id = ANY ($1)";
    const [a, b] = await Promise.all([A, B].map((db) => voi(db, async (c) => new Map((await c.query(q, [ds])).rows.map((r) => [r.offer_id, r.j])))));
    const cot = new Map();
    for (const k of ds) for (const f of new Set([...Object.keys(a.get(k) ?? { "(vắng ở bên cũ)": 1 }), ...Object.keys(b.get(k) ?? { "(vắng ở bên mới)": 1 })])) {
      if (["field_provenance", "created_at", "updated_at", "modification_timestamp"].includes(f)) continue;
      if (JSON.stringify(a.get(k)?.[f]) !== JSON.stringify(b.get(k)?.[f])) cot.set(f, (cot.get(f) ?? 0) + 1);
    }
    return [...cot].map(([f, n]) => `${f} ${n}`).join(", ");
  }
  if (ten !== "phát biểu") return "";
  const q = `SELECT field || ' · ' || method || ' · ' || coalesce(rule_id, '-') || ' · ' || coalesce(retract_reason, 'sống') AS k, count(*)::int AS n FROM field_assertions WHERE subject_key = ANY ($1) GROUP BY 1`;
  const [a, b] = await Promise.all([A, B].map((db) => voi(db, async (c) => new Map((await c.query(q, [ds])).rows.map((r) => [r.k, r.n])))));
  return [...new Set([...a.keys(), ...b.keys()])].filter((k) => a.get(k) !== b.get(k)).map((k) => `${k}: cũ ${a.get(k) ?? 0}, mới ${b.get(k) ?? 0}`).slice(0, 12).join("; ") || "cùng số dòng theo trường, khác giá trị hay căn cứ";
}
let banTruoc = null;
async function so(ten, { phaiDoi = true } = {}) {
  const [a, b] = await Promise.all([chup(A), chup(B)]);
  for (const t of Object.keys(CAU)) {
    const ds = khac(a[t], b[t]);
    dat(ds.length === 0, `${ten}: ${t} ${b[t].size} khoá, ${ds.length} khác${ds.length ? ` (${await moTaLech(t, ds)})` : ""}`);
  }
  if (banTruoc && phaiDoi) { const n = khac(banTruoc.tin, b.tin).length; dat(n > 0, `${ten}: ${n} tin đổi trong khoảng`); }
  banTruoc = b;
  return { a, b };
}

// ---- dựng hai DB ----
const S03 = "agent_id IS DISTINCT FROM 'apify-facebook'";
const { cot, moc } = await voi(A, async (c) => {
  await c.query("ANALYZE");
  const { rows: [g] } = await c.query(`SELECT count(DISTINCT post_id)::int AS bai FROM stg_zalo_posts WHERE ${S03}`);
  console.log(`bài S03: ${g.bai} · tải máy ${tai()} trên ${os.cpus().length} nhân`);
  dat(g.bai > 550_000, `bản chép có hơn 550.000 bài`);
  // Ba khoảng 5 phút, 15 phút, 2 giờ của E2 đứng trước ba lô ${LO} bài mới nhất của E5.
  const { rows: [m] } = await c.query(`SELECT captured_at AS cuoi FROM stg_zalo_posts WHERE ${S03} ORDER BY captured_at DESC, post_id DESC OFFSET ${3 * LO} LIMIT 1`);
  const cuoi = m.cuoi.getTime(), t0 = cuoi - 140 * 60_000;
  const { rows } = await c.query("SELECT attname FROM pg_attribute WHERE attrelid = 'public.stg_zalo_posts'::regclass AND attnum > 0 AND NOT attisdropped AND attgenerated = '' ORDER BY attnum");
  await c.query(`CREATE TABLE pl22_giu AS SELECT *, row_number() OVER (ORDER BY captured_at, post_id) AS pl22_tt FROM stg_zalo_posts WHERE ${S03} AND captured_at > '${new Date(t0).toISOString()}'`);
  await c.query(`DELETE FROM stg_zalo_posts p USING pl22_giu g WHERE p.post_id = g.post_id`);
  return { cot: rows.map((r) => `"${r.attname}"`).join(", "), moc: [t0, t0 + 5 * 60_000, t0 + 20 * 60_000, cuoi].map((x) => new Date(x).toISOString()) };
});
/** Thả bài của một khoảng vào cả hai DB; trả giây của lần thả lâu hơn và số bài. */
async function tha(dk) {
  const ra = await Promise.all([A, B].map((db) => voi(db, async (c) => { const t = performance.now(); const r = await c.query(`INSERT INTO stg_zalo_posts (${cot}) SELECT ${cot} FROM pl22_giu WHERE ${dk}`); return { n: r.rowCount, giay: (performance.now() - t) / 1000 }; })));
  return { n: ra[0].n, giay: Math.max(...ra.map((r) => r.giay)) };
}
// ---- E3 ----
if (lam("do-phuong")) {
  const cu = await import(path.join(CU, "pipeline/transform-zalo.mjs"));
  const moi = await import(path.join(MOI, "pipeline/lib/do-phuong.mjs"));
  const osm = await import(path.join(CU, "pipeline/lib/osm.mjs"));
  const { khoaNhomThat } = await import(path.join(CU, "pipeline/lib/eval-labels.mjs"));
  await voi(A, async (c) => {
    const { rows: bai } = await c.query(`SELECT text, conversation_id FROM stg_zalo_posts WHERE ${S03} UNION ALL SELECT text, conversation_id FROM pl22_giu`);
    const { rows: [{ n }] } = await c.query(`SELECT (SELECT count(*) FROM stg_zalo_posts WHERE ${S03})::int + (SELECT count(*) FROM pl22_giu)::int AS n`);
    const coXa = await osm.docThiTruongCoXa(c);
    const moiTT = await osm.docThiTruongCoPhuong(c), areas = await osm.docPhuongHopLe(c, coXa), nhom = await cu.docThiTruongNhom(c);
    const ds = new Map();
    const lay = (m) => { const k = [...m].sort().join(","); if (!ds.has(k)) { const s = new Set(m), e = areas.filter((a) => s.has(a.parent_id)).map((a) => ({ id: a.id, name: a.name, market: a.parent_id })); ds.set(k, { e, d: moi.dungDsPhuong(e) }); } return ds.get(k); };
    const vao = bai.map((b) => { const k = nhom.get(b.conversation_id == null ? null : khoaNhomThat(b.conversation_id)); return { chu: cu.chuDocS03(b.text), khai: k, l: lay(k?.length ? k : moiTT) }; });
    let t = performance.now();
    const ra = vao.map((v) => cu.matchPhuongThiTruong(v.chu, v.l.e)?.id ?? null);
    const giayCu = (performance.now() - t) / 1000;
    t = performance.now();
    const rb = vao.map((v) => moi.doPhuong(v.chu, v.l.d)?.id ?? null);
    const giayMoi = (performance.now() - t) / 1000;
    const lech = ra.filter((x, i) => x !== rb[i]).length;
    dat(vao.length === n && lech === 0, `dò phường: ${vao.length} trên ${n} bài, ${ds.size} danh sách, ${ra.filter(Boolean).length} bài khớp, ${lech} lệch · cũ ${giayCu.toFixed(1)} s, mới ${giayMoi.toFixed(1)} s`);
    // Trọn đường gắn phường của lượt thật, cả nhánh tên xã cũ: hai cây, mỗi cây dùng hàm và danh sách bí danh của mình.
    const cay = [];
    for (const goc of [CU, MOI]) {
      const tz = await import(path.join(goc, "pipeline/transform-zalo.mjs")), bd = await import(path.join(goc, "pipeline/lib/osm.mjs"));
      const o = { entries: (m) => lay(m).e, moiThiTruong: moiTT, biDanhCua: await bd.docBiDanhAnToan(c, coXa) };
      t = performance.now();
      const ds = vao.map((v) => tz.ganPhuongS03(v.chu, v.khai, o));
      cay.push({ ds, giay: (performance.now() - t) / 1000 });
    }
    const [g1, g2] = cay;
    const lechGan = g1.ds.filter((x, i) => JSON.stringify(x) !== JSON.stringify(g2.ds[i])).length, xaCu = g1.ds.filter((x) => x.cach === "bi-danh").length;
    dat(lechGan === 0 && xaCu > 0, `gắn phường trọn đường: ${g1.ds.length} bài, ${g1.ds.filter((x) => x.cach === "ten").length} theo tên, ${xaCu} theo tên xã cũ, ${lechGan} lệch · cũ ${g1.giay.toFixed(1)} s, mới ${g2.giay.toFixed(1)} s`);
    // Bài cấy trên một danh sách nhỏ, đáp án tính tay.
    const e = [["m1-tay-nam", "Phường Tây Nam", "m1"], ["m1-lang", "Phường Láng", "m1"], ["m1-hoa-binh", "Xã Hoà Bình", "m1"], ["m2-hoa-binh", "Phường Hoà Bình", "m2"], ["m2-an-a", "Phường An (A.1)", "m2"]].map(([id, name, market]) => ({ id, name, market }));
    const d = moi.dungDsPhuong(e);
    const CAY = [["Bán nhà hướng Tây Nam", null], ["p.tây nam", "m1-tay-nam"], ["phường láng".normalize("NFD"), "m1-lang"], ["phường an (a.1) gần chợ", "m2-an-a"], ["Hoà Bình", null]];
    dat(CAY.every(([b, x]) => (moi.doPhuong(b, d)?.id ?? null) === x && (cu.matchPhuongThiTruong(b, e)?.id ?? null) === x), `dò phường: ${CAY.length} bài cấy đúng đáp án ở cả hai bản`);
    const khongNfc = (chu) => moi.doPhuong({ normalize: () => chu }, d)?.id ?? null;
    dat(khongNfc(CAY[2][0]) !== CAY[2][1], "chiều đỏ: bỏ chuẩn hoá dấu thì bài dấu tổ hợp lệch");
  });
}

if (lam("bang-nhau") || lam("thoi-gian")) {
  const t = performance.now();
  await luotCu(A);
  console.log(`lượt lùi về mốc bằng mã cũ: ${((performance.now() - t) / 1000).toFixed(0)} s`);
  await voi("postgres", (c) => c.query(`CREATE DATABASE ${B} TEMPLATE ${A}`));
  const [, m] = await Promise.all([luotCu(A), luotMoi(B)]);
  console.log(`  ${m.dong}`);
  await so("lượt mốc", { phaiDoi: false });
}
if (lam("bang-nhau")) {
  for (const [i, ten] of ["5 phút", "15 phút", "2 giờ"].entries()) {
    const r = await tha(`captured_at > '${moc[i]}' AND captured_at <= '${moc[i + 1]}'`);
    console.log(`thả ${ten}: ${r.n} bài · tải máy ${tai()}`);
    const [, m] = await Promise.all([luotCu(A), luotMoi(B)]);
    console.log(`  ${m.dong}`);
    await so(ten);
  }
  const { rows: [{ offer_id: id, bedrooms }] } = await voi(B, (c) => c.query("SELECT offer_id, bedrooms FROM sale_offer_records WHERE source = 'S03' AND retired_at IS NULL ORDER BY offer_id LIMIT 1"));
  await voi(B, (c) => c.query("UPDATE sale_offer_records SET bedrooms = 97 WHERE offer_id = $1", [id]));
  const lech = khac((await chup(A)).tin, (await chup(B)).tin).length;
  dat(lech === 1, `chiều đỏ: sửa một ô ở một DB thì phép so thấy ${lech} tin khác`);
  await voi(B, (c) => c.query("UPDATE sale_offer_records SET bedrooms = $2 WHERE offer_id = $1", [id, bedrooms]));
}
if (lam("thoi-gian")) {
  if (!lam("bang-nhau")) { await tha(`captured_at <= '${moc[3]}'`); await Promise.all([luotCu(A), luotMoi(B)]); }
  const moi = [], cu = [];
  for (let i = 0; i < 3; i++) {
    const dau = (await voi(A, (c) => c.query(`SELECT min(pl22_tt)::int AS n FROM pl22_giu WHERE captured_at > '${moc[3]}'`))).rows[0].n + i * LO;
    const r = await tha(`pl22_tt >= ${dau} AND pl22_tt < ${dau + LO}`);
    if (os.loadavg()[0] > TRAN_TAI) { console.log(`máy bận, đo lại · tải máy ${tai()}`); process.exit(3); }
    const tm = tai(), m = await luotMoi(B), tc = tai(), k = await luotCu(A);
    moi.push(r.giay + m.giay); cu.push(r.giay + k.giay);
    console.log(`lô ${i + 1}: ${r.n} bài · lượt nhanh tới lúc sẵn sàng ${moi.at(-1).toFixed(1)} s (nạp ${r.giay.toFixed(1)}, phường từ dự án ${m.phuong.toFixed(1)}), tải ${tm} · mã trước vòng ${cu.at(-1).toFixed(1)} s, tải ${tc}`);
    console.log(`  ${m.dong}`);
  }
  await so("sau ba lô");
  dat(giua(moi) <= TRAN_SAN_SANG, `sẵn sàng, trung vị ba lượt: ${giua(moi).toFixed(1)} s, trần ${TRAN_SAN_SANG} · mã trước vòng ${giua(cu).toFixed(1)} s`);
}
console.log(doDo ? `ĐỎ: ${doDo} phép` : "ĐẠT: mọi phép");
process.exit(doDo ? 1 : 0);
