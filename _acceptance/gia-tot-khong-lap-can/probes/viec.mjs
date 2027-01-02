// viec.mjs — việc nhỏ trên DB của lượt cho các phép đo GT19 (khung.sh gọi). Chỉ nhận DB oneinvest_suite_gt19_*. Chỉ in số đếm và mã tin.
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import path from "node:path";
const pg = createRequire(path.resolve("pipeline/package.json"))("pg");
if (!/@localhost:5433\/oneinvest_suite_gt19_[a-z_]+_\d+$/.test(process.env.DATABASE_URL ?? "")) { console.error("ĐỎ: không phải DB của lượt"); process.exit(2); }
const c = new pg.Client({ connectionString: process.env.DATABASE_URL });
await c.connect();
await c.query("SET jit = off");
const rows = async (q, v) => (await c.query(q, v)).rows;
const [viec, ...a] = process.argv.slice(2);
const doc = (t) => JSON.parse(readFileSync(t, "utf8"));
const coCot = async () => (await rows(`SELECT 1 FROM pg_attribute WHERE attrelid = to_regclass('offer_price_rank') AND attname = 'same_home_group' AND NOT attisdropped`)).length === 1;
const sai = (s) => { console.log(`ĐỎ: ${s}`); process.exitCode = 1; };
const dau = (x) => createHash("md5").update(x).digest("hex");

const VIEC = {
  ap: async (tep) => { await c.query(readFileSync(tep, "utf8")); },
  /** Hạng từng tin (trừ giờ chạy, mã lượt, mã nhóm) và mã nhóm; `rong` thêm các bảng khác mà GT19 không được đổi. */
  chup: async (tep, rong) => {
    const hang = Object.fromEntries((await rows(`SELECT offer_id, (to_jsonb(h) - 'computed_at' - 'run_id' - 'same_home_group')::text AS r FROM offer_price_rank h`)).map((r) => [r.offer_id, dau(r.r)]));
    const nhom = (await coCot()) ? Object.fromEntries((await rows(`SELECT offer_id, same_home_group AS g FROM offer_price_rank WHERE same_home_group IS NOT NULL`)).map((r) => [r.offer_id, r.g])) : {};
    const khac = {};
    if (rong) {
      for (const t of ["property_offers", "sale_offers", "offer_price_rank_toa", "project_area_band", "project_source_baseline", "offer_inferred_price_range"]) {
        khac[t] = (await rows(`SELECT count(*)::int AS n, coalesce(sum(hashtextextended((to_jsonb(t) - 'computed_at' - 'run_id')::text, 0)::numeric), 0)::text AS bam FROM ${t} t`))[0];
      }
      khac["bậc dữ liệu"] = await rows(`SELECT data_level, count(*)::int AS n FROM data_level_units() GROUP BY 1 ORDER BY 1`);
      khac["công tắc gom tin"] = await rows(`SELECT DISTINCT ON (action) action, id, detail FROM ops_audit WHERE action LIKE 'gom-tin:%' ORDER BY action, id DESC`);
    }
    writeFileSync(tep, JSON.stringify({ hang, nhom, khac }));
  },
  "so-hang": (x, y) => {
    const [A, B] = [doc(x), doc(y)];
    const ids = [...new Set([...Object.keys(A.hang), ...Object.keys(B.hang)])].sort();
    if (!ids.length) return sai("bảng hạng rỗng, không có gì để so");
    const lech = ids.filter((i) => A.hang[i] !== B.hang[i]);
    if (lech.length) sai(`${lech.length} tin đổi hạng: ${lech.slice(0, 5).join(", ")}`);
    for (const k of new Set([...Object.keys(A.khac), ...Object.keys(B.khac)])) if (JSON.stringify(A.khac[k]) !== JSON.stringify(B.khac[k])) sai(`${k} đổi: ${JSON.stringify(A.khac[k])} → ${JSON.stringify(B.khac[k])}`.slice(0, 400));
    if (!process.exitCode) console.log(`  bằng nhau: ${ids.length} dòng hạng${Object.keys(A.khac).length ? `; ${Object.entries(A.khac).map(([k, v]) => `${k} ${v.n ?? v.map((r) => r.n ?? r.detail?.bat).join("/")}`).join(" · ")}` : ""}`);
  },
  "so-nhom": (x, y) => {
    const [A, B] = [doc(x).nhom, doc(y).nhom];
    const lech = [...new Set([...Object.keys(A), ...Object.keys(B)])].filter((i) => A[i] !== B[i]);
    if (!Object.keys(A).length) return sai("lượt đầu không có nhóm nào, không có gì để so");
    if (lech.length) return sai(`${lech.length} tin đổi mã nhóm: ${lech.slice(0, 5).join(", ")}`);
    console.log(`  0 mã đổi trên ${Object.keys(A).length} tin trong nhóm`);
  },
  /** Mã nhóm là mã tin nhỏ nhất của nhóm, nhóm từ hai tin, chỉ tin bán S03 có nhãn, giá trị chỉ là mã tin (không tên nguồn, không chữ). */
  "hinh-nhom": async () => {
    const r = await rows(`SELECT h.same_home_group AS g, array_agg(h.offer_id ORDER BY h.offer_id COLLATE "C") AS tin, bool_and(o.source = 'S03' AND h.kind = 'sale' AND h.nhan IS NOT NULL) AS dung
      FROM offer_price_rank h JOIN sale_offers o USING (offer_id) WHERE h.same_home_group IS NOT NULL AND h.kind = 'sale' GROUP BY 1`);
    if (!r.length) return sai("không có nhóm nào");
    for (const x of r) {
      if (x.tin.length < 2) sai(`nhóm ${x.g} chỉ có một tin`);
      if (x.tin[0] !== x.g) sai(`nhóm ${x.g} không mang mã nhỏ nhất ${x.tin[0]}`);
      if (!x.dung) sai(`nhóm ${x.g} có tin ngoài tập bán S03 có nhãn`);
      if (!/^offer_[0-9a-z]+$/.test(x.g)) sai(`mã nhóm lạ hình: ${x.g}`);
    }
    if (!process.exitCode) console.log(`  ${r.length} nhóm đúng hình, giá trị chỉ là mã tin`);
  },
  "nhom-trong": async () => {
    const [{ n }] = await rows(`SELECT count(*)::int AS n FROM offer_price_rank WHERE same_home_group IS NOT NULL`);
    if (n) sai(`${n} tin vẫn mang mã nhóm`);
  },
  "xoa-trang": async () => { await c.query(`UPDATE offer_price_rank SET same_home_group = NULL`); },
  giay: (...x) => {
    const tran = Number(x.pop());
    const ms = x.map((t) => Number(/nhóm cùng căn: .*\((\d+) ms\)/.exec(readFileSync(t, "utf8"))?.[1] ?? NaN));
    console.log(`  phần gom thêm ${ms.join(", ")} mili giây (trần ${tran})`);
    if (!ms.every((m) => m <= tran)) sai("quá trần, hoặc nhật ký không có số");
  },
  /** Một lượt xếp hạng mà phần gom hỏng bằng lỗi SQL thật, lỗi làm hỏng giao dịch. */
  "xep-nem": async (tep) => {
    const { xepHangGia } = await import(pathToFileURL(path.resolve(tep)).href);
    try { await xepHangGia(c, { gomNhom: async (k) => { await k.query("SELECT 1 / 0"); } }); } catch (e) { sai(`bước xếp hạng ném lỗi: ${e.message}`); }
  },
  "bo-boc": (ra) => {
    const tep = pathToFileURL(path.resolve("pipeline/xep-hang-gia.mjs"));
    let s = readFileSync(tep, "utf8");
    for (const cau of ["SAVEPOINT", "ROLLBACK TO SAVEPOINT", "RELEASE SAVEPOINT"].map((x) => `await c.query("${x} nhom_cung_can");`)) {
      if (!s.includes(cau)) throw new Error(`đột biến rỗng: không thấy «${cau}»`);
      s = s.replaceAll(cau, "");
    }
    writeFileSync(ra, s.replace(/from "(\.[^"]+)"/g, (_, x) => `from "${new URL(x, tep).href}"`).replace(/import\("(\.[^"]+)"\)/g, (_, x) => `import("${new URL(x, tep).href}")`)
      .replaceAll("import.meta.url", JSON.stringify(tep.href)).replace('from "pg"', `from "${pathToFileURL(createRequire(path.resolve("pipeline/package.json")).resolve("pg")).href}"`));
  },
  /** Đồng hồ cố định cho mọi câu đếm chạy sau: cổng chỉ hiện tin thấy trong 30 ngày, nên đếm hai lần cách một phút là lệch vài tin hết hạn. */
  "dong-ho": async () => { await c.query(`CREATE SCHEMA IF NOT EXISTS dong_ho; CREATE OR REPLACE FUNCTION dong_ho.now() RETURNS timestamptz LANGUAGE sql STABLE AS $$ SELECT '${new Date().toISOString()}'::timestamptz $$`); },
  "doi-mot-hang": async (tep) => {
    const [r] = await rows(`UPDATE offer_price_rank SET hang_pct = hang_pct + 1 WHERE offer_id = (SELECT min(offer_id) FROM offer_price_rank WHERE hang_pct BETWEEN 1 AND 50) RETURNING offer_id`);
    if (!r) throw new Error("không có tin nào để đổi");
    writeFileSync(tep, r.offer_id);
  },
  /** Cấy hai tin chưa vào nhóm, cùng dự án, mã căn khác nhau vào một nhóm; ghi mẫu dòng đỏ phải thấy. */
  "cay-trai": async (tep) => {
    const { docTruong } = await import("./kiem-nhom.mjs");
    const ds = (await docTruong(c, { moiTin: true })).filter((t) => !t.nhom && t.maCan.size === 1 && t.duAn);
    for (let i = 0; i < ds.length; i++) for (let j = i + 1; j < ds.length; j++) {
      const [x, y] = [ds[i], ds[j]].sort((p, q) => (p.id < q.id ? -1 : 1));
      const [m, n] = [[...x.maCan][0], [...y.maCan][0]].map((k) => k.replace(/[^A-Z0-9]/g, ""));
      if (x.duAn !== y.duAn || m === n || ![m, n].every((k) => /^[A-Z]+\d{4,}$/.test(k) && !/20[23]\d$/.test(k))) continue;
      await c.query(`UPDATE offer_price_rank SET same_home_group = $1 WHERE offer_id = ANY($2)`, [x.id, [x.id, y.id]]);
      writeFileSync(tep, `${x.id} × ${y.id}: .*mã căn`);
      return;
    }
    throw new Error("không có cặp nào trái mã căn");
  },
};
try {
  if (!VIEC[viec]) throw new Error(`không có việc «${viec}»`);
  await VIEC[viec](...a);
} catch (e) { console.log(`ĐỎ: ${viec}: ${e.message}`); process.exitCode = 2; } finally { await c.end(); }
