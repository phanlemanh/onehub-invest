#!/usr/bin/env node
// noi-du-an-nguon-that.mjs — DA3 bang-noi-ma-du-an, phép đo trên bản chép DB máy thu (DB của riêng lượt oneinvest_suite_*):
//   bo-chuyen          E1/AC-1: số bản ghi, tỉnh, xã, điểm của năm nguồn so với bộ đo S1 đóng băng (probes/s1/do.mjs, đếm độc
//                      lập với mã của hàng); bảng 63 tỉnh đủ mã trong area_aliases; tỉnh cũ của một bản ghi S07 thật ra null khi bỏ
//                      dòng alias; số trường bị quy ước rỗng giả đổi về trống theo nguồn × trường.
//   ben-doc [--cay-do] E7/AC-7: băm đầu ra các bên đọc ở ba mốc (trước áp, sau áp S07 S10 S16, sau đảo đủ luật; S09 do DA42 nối, DA3 không áp), mọi ghi trong
//                      một giao dịch ROLLBACK. --cay-do cấy một bí danh S09 dạng toà trỏ node:<id> sau áp — phép so phải đỏ.
//   ben-doc-that --moc <truoc|ap|dao> [--cay-do]
//                      E7/AC-7 bên đọc THẬT: chạy dung() của danh-ba-vat-the.mjs (gọi luôn buocS09DanhBa của lib/s09-dung.mjs) trên
//                      DB thử dùng một lần của mốc — truoc: không áp; ap: áp S07 S10 S16; dao: áp rồi đảo đủ luật lệnh áp trả về. Lệnh
//                      dựng vật thể tự COMMIT nên mỗi mốc một bản chép riêng (probes/ben-doc.sh dựng). In «TOM_TAT <json>»: bản tóm tắt
//                      dung() trả về (toàn số đếm, không khoá ngẫu nhiên). --cay-do (mốc ap): cho nghỉ một bí danh toà S09
//                      «danh-ba-toa/…» mà buocS09DanhBa đọc — tóm tắt phải khác mốc trước.
// Thoát 1 khi lệch, gọi tên nguồn hay bên đọc.
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import pg from "pg";

import { docBanGhi, docVung, chuyenS07, NGUON_DANH_MUC, SQL_NGUON, trongGia } from "../lib/ban-ghi-nguon.mjs";
import { napS16TheoKhu } from "../lib/s16-dung.mjs";
import { chuanTen } from "../lib/noi-du-an-s06-lop.mjs";
import { boTienToTinh, maTinhCu, TINH_CU } from "../lib/tinh-cu.mjs";
import { apThe, daoLuat, dungThe } from "../noi-du-an-nguon.mjs";
import { dung } from "../danh-ba-vat-the.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..");
const DO_S1 = join(ROOT, "_acceptance/bang-noi-ma-du-an/probes/s1/do.mjs");
const DB_URL = process.env.DATABASE_URL ?? "";
if (!/\/oneinvest_suite_[a-z0-9_]+$/.test(DB_URL)) {
  console.error("noi-du-an-nguon-that: cần DATABASE_URL trỏ DB của riêng lượt oneinvest_suite_* (db/db-thu.sh --chay)");
  process.exit(2);
}
const NGUON_AP = ["S07", "S10", "S16"];
const VIEW = ["v_toa_nut_vung", "offer_building", "s06_offer_project", "v_s16_toa", "v_s09_toa"];

/** Chạy bộ đo S1 đóng băng trên cùng DB, trả JSON kết quả. */
export function chayDoS1() {
  const r = spawnSync(process.execPath, [DO_S1], { env: { ...process.env, DATABASE_URL: DB_URL }, encoding: "utf8", maxBuffer: 1 << 28 });
  if (r.status !== 0) throw new Error(`bộ đo S1 lỗi: ${r.stderr.slice(-400)}`);
  return JSON.parse(r.stdout);
}

async function boChuyen(c) {
  const s1 = chayDoS1();
  const ctx = await docVung(c);
  let loi = 0;
  console.log("| Nguồn | Trường | DA3 | Bộ đo S1 | Hiệu |\n|---|---|---|---|---|");
  for (const n of NGUON_DANH_MUC) {
    const ds = await docBanGhi(c, n, ctx);
    const p = s1.phu[n];
    const cap = [["ban_ghi", ds.length, p.ban_ghi], ["tinh", ds.filter((b) => b.tinh).length, p.tinh_cuoi],
      ["xa", ds.filter((b) => b.xa).length, p.xa_cuoi], ["diem", ds.filter((b) => b.diem).length, p.diem]];
    for (const [t, a, b] of cap) {
      console.log(`| ${n} | ${t} | ${a} | ${b} | ${a - b} |`);
      if (a !== b) { loi++; console.error(`LỆCH ${n} ${t}: DA3 ${a}, bộ đo S1 ${b}`); }
    }
    if (n === "S10" && ds.some((b) => b.tinh || b.ly_do_trong !== "khong-vi-tri")) { loi++; console.error("LỆCH S10: phải toàn khong-vi-tri"); }
  }
  // Bảng 63 tỉnh: mỗi mã có dòng area_aliases.
  const { rows } = await c.query("SELECT DISTINCT old_province_code AS o FROM area_aliases");
  const coMa = new Set(rows.map((r) => r.o));
  const thieu = [...TINH_CU.values()].filter((m) => !coMa.has(m));
  console.log(`bảng tỉnh cũ: ${TINH_CU.size} dòng, mã thiếu trong area_aliases: ${thieu.length}`);
  if (TINH_CU.size !== 63 || thieu.length) { loi++; console.error(`LỆCH bảng tỉnh cũ: ${thieu.join(",")}`); }
  // Tỉnh cũ của một bản ghi S07 thật: bỏ dòng alias của mã ấy thì tỉnh null, không ra tỉnh khác.
  const { rows: s07 } = await c.query(SQL_NGUON.S07);
  const cuoi = (r) => String(r.dia_chi ?? "").split(",").at(-1);
  const cu = s07.find((r) => !r.tinh_diem && !ctx.mktByName.has(chuanTen(boTienToTinh(cuoi(r)))) && maTinhCu(cuoi(r))
    && chuyenS07(r, ctx).tinh_tu === "chu");
  const ma = cu ? maTinhCu(cuoi(cu)) : null;
  if (!cu) { loi++; console.error("LỆCH: không tìm được bản ghi S07 thật mang tên tỉnh cũ"); }
  else {
    await c.query("BEGIN");
    try {
      await c.query("DELETE FROM area_aliases WHERE old_province_code = $1", [ma]);
      const b = chuyenS07(cu, await docVung(c));
      console.log(`tỉnh cũ mã ${ma}: có alias → ${chuyenS07(cu, ctx).tinh}; bỏ alias → ${b.tinh ?? "null"} (${b.ly_do_trong})`);
      if (b.tinh !== null || b.ly_do_trong !== "tinh-cu-khong-anh-xa") { loi++; console.error("LỆCH: bỏ alias mà tỉnh không về null"); }
    } finally { await c.query("ROLLBACK"); }
  }
  // Quy ước rỗng giả đổi bao nhiêu trường (giá trị thô có mà trongGia trả null).
  const TRUONG = { S07: ["ten", "dia_chi", "cdt", "loai"], S08: ["ten", "dia_chi", "cdt", "loai"], S09: ["ten", "dia_chi", "cdt", "loai"], S10: ["ten", "cha_ten"], S16: ["ten", "dia_chi"] };
  for (const n of NGUON_DANH_MUC) {
    const { rows: tho } = await c.query(SQL_NGUON[n]);
    const doi = Object.fromEntries(TRUONG[n].map((t) => [t, tho.filter((r) => r[t] != null && trongGia(r[t]) === null).length]));
    console.log(`rỗng giả ${n}: ${JSON.stringify(doi)}`);
  }
  return loi;
}

/** Băm có sắp xếp đầu ra các bên đọc; in số giây mỗi câu. */
async function chup(c, nhan) {
  const kq = {};
  const bam = async (sql) => (await c.query(`SELECT md5(coalesce(string_agg(x::text, '|' ORDER BY x::text), '')) AS h FROM (${sql}) x`)).rows[0].h;
  for (const v of VIEW) {
    const t0 = Date.now();
    kq[v] = await bam(`SELECT * FROM ${v}`);
    console.log(`${nhan} ${v}: ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  }
  const { rows: khu } = await c.query("SELECT id::int FROM asset_nodes WHERE node_type = 'project'");
  const s16 = await napS16TheoKhu(c, khu.map((r) => r.id));
  kq.napS16TheoKhu = JSON.stringify([...s16].sort((a, b) => a[0] - b[0]).map(([k, m]) => [k, [...m.toa].sort(), [...m.truc].sort(), [...m.can].map(([x, y]) => [x, y.unit_key]).sort()]));
  // Bản đồ bí danh mã nguồn toà, trục, căn của S09, S08 (SQL của probe, không phải bên đọc): phép chặn rẻ trong một giao dịch. Bên
  // đọc thật (dung() của danh-ba-vat-the, buocS09DanhBa của s09-dung) đo ở lệnh ben-doc-that trên bản chép riêng từng mốc.
  for (const [ten, nguon] of [["bi-danh-toa-S09 (SQL)", "S09"], ["bi-danh-toa-S08 (SQL)", "S08"]]) {
    kq[ten] = await bam(`SELECT value, object_key FROM registry_aliases WHERE retired_at IS NULL AND kind = 'ma_nguon' AND source = '${nguon}' AND value NOT LIKE 'du\\_an/%'`);
  }
  return kq;
}

async function benDoc(c, cayDo) {
  await c.query("BEGIN");
  try {
    const truoc = await chup(c, "trước áp");
    const luat = [];
    for (const n of NGUON_AP) {
      const the = await dungThe(c, n);
      const r = await apThe(c, { nguon: n, bam: the.bam, nguoi: "do-ben-doc", giaoDich: "ngoai" });
      luat.push(...r.rules.map((x) => x.id));
    }
    if (cayDo) {
      const { rows: [n] } = await c.query("SELECT id FROM asset_nodes WHERE node_type = 'project' ORDER BY id LIMIT 1");
      await c.query("INSERT INTO registry_aliases (object_key, kind, value, source) VALUES ($1, 'ma_nguon', 'da3-cay-do/toa-x', 'S09')", [`node:${n.id}`]);
    }
    const sauAp = await chup(c, "sau áp");
    for (const id of luat) await daoLuat(c, { ruleId: id, nguoi: "do-ben-doc", giaoDich: "ngoai" });
    const sauDao = await chup(c, "sau đảo");
    let loi = 0;
    for (const k of Object.keys(truoc)) {
      const ok = truoc[k] === sauAp[k] && truoc[k] === sauDao[k];
      console.log(`${ok ? "bằng" : "ĐỔI"} ${k}`);
      if (!ok) { loi++; console.error(`LỆCH bên đọc ${k}: đầu ra đổi qua áp/đảo`); }
    }
    return loi;
  } finally { await c.query("ROLLBACK"); }
}

/** E7 bên đọc thật trên DB thử dùng một lần: áp/đảo theo mốc (COMMIT, DB bỏ sau mốc), rồi chạy dung() thật và in bản tóm tắt. */
async function benDocThat(c, moc, cayDo) {
  if (!["truoc", "ap", "dao"].includes(moc)) { console.error("ben-doc-that: --moc truoc|ap|dao"); return -1; }
  if (moc !== "truoc") {
    const luat = [];
    for (const n of NGUON_AP) {
      const the = await dungThe(c, n);
      luat.push(...(await apThe(c, { nguon: n, bam: the.bam, nguoi: "do-ben-doc-that" })).rules.map((x) => x.id));
    }
    if (moc === "dao") for (const id of luat) await daoLuat(c, { ruleId: id, nguoi: "do-ben-doc-that" });
  }
  if (cayDo) {
    // Chiều đỏ GIÁ TRỊ (S4 vòng 3): trỏ một bí danh toà S09 mà bên đọc đọc sang đích của một bí danh toà S09 khác — số bí danh, số
    // toà giữ nguyên, chỉ ánh xạ khoá → đích đổi. Phép so số đếm không thấy; phép so giá trị phải thấy.
    // Bảng bí danh chỉ thêm (trigger danh_ba_chi_them không cho đổi object_key): nghỉ bí danh rồi thêm bí danh cùng giá trị trỏ đích mới.
    const { rows: [doi] } = await c.query(`SELECT a.id, a.kind, a.value, a.source, b.object_key AS dich
      FROM (SELECT * FROM registry_aliases WHERE source = 'S09' AND kind = 'ma_nguon' AND retired_at IS NULL AND value LIKE 'danh-ba-toa/%'
             ORDER BY id LIMIT 1) a,
           (SELECT object_key FROM registry_aliases WHERE source = 'S09' AND kind = 'ma_nguon' AND retired_at IS NULL AND value LIKE 'danh-ba-toa/%'
             ORDER BY id DESC LIMIT 1) b
      WHERE a.object_key <> b.object_key`);
    if (!doi) { console.error("ben-doc-that --cay-do: không có hai bí danh toà S09 khác đích để trỏ lại"); return 1; }
    await c.query("UPDATE registry_aliases SET retired_at = now() WHERE id = $1", [doi.id]);
    await c.query("INSERT INTO registry_aliases (object_key, kind, value, source) VALUES ($1, $2, $3, $4)", [doi.dich, doi.kind, doi.value, doi.source]);
  }
  // Giá trị bên đọc đọc vào: bản đồ bí danh mã nguồn toà, trục, căn S09, S08 (khoá → đích), băm có sắp xếp.
  const bamSql = async (sql) => (await c.query(`SELECT md5(coalesce(string_agg(h, '|' ORDER BY h), '')) AS h FROM (${sql}) x`)).rows[0].h;
  const biDanh = {};
  for (const n of ["S09", "S08"]) {
    biDanh[n] = await bamSql(`SELECT value || '>' || object_key AS h FROM registry_aliases
      WHERE retired_at IS NULL AND kind = 'ma_nguon' AND source = '${n}' AND value NOT LIKE 'du\\_an/%'`);
  }
  // Giá trị bên đọc ghi ra: phần chênh (thêm, bớt) do dung() ghi trên các bảng vật thể, mỗi dòng băm theo giá trị — bỏ id, giờ thay
  // bằng nhãn (giữ có/không) — để hai bản chép so được với nhau.
  // field_assertions: dung() chỉ ghi và rút phát biểu của Building (builder_name, area_id) — băm phần ấy, không quét 2,5 triệu dòng.
  const BANG_RA = { asset_nodes: "", buildings: "", stacks: "", units: "", registry_aliases: "", project_links: "", review_queue: "",
    field_assertions: " WHERE resource_name = 'Building'" };
  const GIO_SQL = String.raw`\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}(\.\d+)?([+-]\d{2}(:?\d{2})?|Z)?`;
  const chupBang = async (ten) => {
    await c.query(`DROP TABLE IF EXISTS ${ten}`);
    await c.query(`CREATE TEMP TABLE ${ten} AS ${Object.entries(BANG_RA).map(([b, w]) =>
      `SELECT '${b}'::text AS bang, md5(regexp_replace((to_jsonb(t) - 'id')::text, '${GIO_SQL}', '<giờ>', 'g')) AS h FROM ${b} t${w}`).join(" UNION ALL ")}`);
  };
  await chupBang("da3_e7_truoc_dung");
  const tt = await dung(c, { runId: "da3-e7-ben-doc-that", log: () => {} });
  await chupBang("da3_e7_sau_dung");
  const { rows: chenh } = await c.query(`
    SELECT bang, dau, count(*)::int AS n, md5(string_agg(h, '|' ORDER BY h)) AS bam FROM (
      SELECT bang, '+' AS dau, h FROM (SELECT bang, h FROM da3_e7_sau_dung EXCEPT ALL SELECT bang, h FROM da3_e7_truoc_dung) a
      UNION ALL SELECT bang, '-', h FROM (SELECT bang, h FROM da3_e7_truoc_dung EXCEPT ALL SELECT bang, h FROM da3_e7_sau_dung) b) x
    GROUP BY bang, dau ORDER BY bang, dau`);
  const dauRa = Object.fromEntries(chenh.map((r) => [`${r.bang}${r.dau}`, { n: r.n, bam: r.bam }]));
  console.log(`GIA_TRI ${JSON.stringify({ biDanh, dauRa })}`);
  // Giờ chạy (vd s16.moc = lúc lượt dựng) khác ở mỗi mốc mà không phải đầu ra của bên đọc: thay bằng nhãn trước khi so.
  const GIO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/;
  console.log(`TOM_TAT ${JSON.stringify(tt, (_k, v) => (typeof v === "string" && GIO.test(v) ? "<giờ chạy>" : v))}`);
  return 0;
}

const [lenh, ...co] = process.argv.slice(2);
const coGt = (k) => { const i = co.indexOf(k); return i >= 0 ? co[i + 1] : undefined; };
const c = new pg.Client({ connectionString: DB_URL });
await c.connect();
try {
  const loi = lenh === "bo-chuyen" ? await boChuyen(c) : lenh === "ben-doc" ? await benDoc(c, co.includes("--cay-do"))
    : lenh === "ben-doc-that" ? await benDocThat(c, coGt("--moc"), co.includes("--cay-do")) : -1;
  if (loi < 0) { console.error("dùng: bo-chuyen | ben-doc [--cay-do] | ben-doc-that --moc truoc|ap|dao [--cay-do]"); process.exitCode = 2; }
  else process.exitCode = loi ? 1 : 0;
} finally { await c.end(); }
