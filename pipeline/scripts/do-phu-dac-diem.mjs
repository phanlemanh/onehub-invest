#!/usr/bin/env node
// do-phu-dac-diem.mjs — hồ sơ huong-view-noi-that (CG12) E9 · AC-9: độ phủ hướng, view, nội thất, pháp lý trên dữ liệu thật.
//   node pipeline/scripts/do-phu-dac-diem.mjs --ban-chep [--giu-db oneinvest_suite_hvndo] [--kiem]
//     --ban-chep  chép DB máy thu (nguồn theo vai máy như quy-uoc-nhom-db.sh: M5 → oneinvest_may_thu, còn lại → oneinvest) sang DB
//                 của lượt, áp 159, 169 (khi vắng), 170, chạy transform S06 + S03 (gồm phân xử) trên DB của lượt rồi đo. Không cờ này: chỉ đo DB của lượt
//                 có sẵn (--giu-db), chỉ đọc.
//     --giu-db    tên DB của lượt (oneinvest_suite_*), giữ lại sau lệnh (E8 dựng màn trên nó). Vắng → oneinvest_suite_hvndo, xoá khi xong.
//     --kiem      so ngưỡng: căn hộ bán S06 nội thất ≥ 50%, pháp lý ≥ 40%; mỗi trường của căn hộ bán S06 ≥ 20%; view, nội thất của
//                 tin bán S03 ≥ 20% (hướng, pháp lý S03 chỉ in — giới hạn đã biết, lối (a) 02/12); lệch ≠ 0 đỏ.
// Lệch = số tin có cột − số tin có ít nhất một phát biểu sống (lớp sự thật hay quan sát) của trường trên chủ thể của tin — câu đếm
// độc lập với trigger chiếu cột. DB chung (nguồn chép) không bị ghi: băm field_assertions + sale_offer_records trước/sau phải bằng.
// Không in tên nguồn thật, không in chữ bài.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

import pg from "pg";

import { ASSERTION_FIELD as F } from "../lib/vocab.generated.mjs";

const GOC = join(import.meta.dirname, "..", "..");
const a = process.argv.slice(2);
const banChep = a.includes("--ban-chep");
const kiem = a.includes("--kiem");
const iGiu = a.indexOf("--giu-db");
const TEN = iGiu >= 0 ? a[iGiu + 1] : "oneinvest_suite_hvndo";
const giu = iGiu >= 0;
if (!/^oneinvest_suite_[a-z0-9_]+$/.test(TEN ?? "")) { console.error(`do-phu-dac-diem: DB đích phải dạng oneinvest_suite_*, có «${TEN}»`); process.exit(2); }

const DX = ["exec", "-i", "-e", "PGPASSWORD=oneinvest", "one-invest-db"];
const docker = (args, opts = {}) => execFileSync("docker", [...DX, ...args], { encoding: "utf8", maxBuffer: 1 << 26, ...opts });
const URL = (db) => `postgres://oneinvest:oneinvest@localhost:5433/${db}`;
const COT = [F.direction_faces, F.view, F.furnished, F.documents_available];
const NHAN = Object.fromEntries([[F.direction_faces, "hướng"], [F.view, "view"], [F.furnished, "nội thất"], [F.documents_available, "pháp lý"]]);

function chonNguon() {
  if (process.env.HVN_NGUON) return process.env.HVN_NGUON;
  const tep = process.env.HAI_MAY_ENV ?? join(homedir(), ".config/onehub/hai-may.env");
  const vai = existsSync(tep) ? (readFileSync(tep, "utf8").match(/^VAI=["']?([\w-]+)/m)?.[1] ?? "") : "";
  const co = docker(["psql", "-U", "oneinvest", "-h", "localhost", "-At", "-d", "postgres", "-c",
    "SELECT 1 FROM pg_database WHERE datname = 'oneinvest_may_thu'"]).trim() === "1";
  return vai === "may-phat-trien" && co ? "oneinvest_may_thu" : "oneinvest";
}

async function bamChung(db) {
  const c = new pg.Client({ connectionString: URL(db) });
  await c.connect();
  try {
    await c.query("SET default_transaction_read_only = on");
    const { rows: [r] } = await c.query(`SELECT (SELECT count(*) || ':' || coalesce(max(id), 0) || ':' || count(retracted_at) FROM field_assertions)
      || '|' || (SELECT count(*) || ':' || coalesce(max(last_seen)::text, '') FROM sale_offer_records) AS b`);
    return r.b;
  } finally { await c.end(); }
}

async function doPhu(db) {
  const c = new pg.Client({ connectionString: URL(db) });
  await c.connect();
  try {
    const cot = COT.map((k) => `count(*) FILTER (WHERE o."${k}" IS NOT NULL) AS "${k}"`).join(", ");
    const pb = COT.map((k) => `count(*) FILTER (WHERE EXISTS (SELECT 1 FROM field_assertions f WHERE f.subject_key = ANY (offer_subject_keys(o.source, o.originating_system_key, o.post_ids))
      AND f.field = '${k}' AND f.retracted_at IS NULL AND f.evidence_tier <> 'inferred')) AS "pb_${k}"`).join(", ");
    const { rows } = await c.query(`SELECT o.source, coalesce(o.property_type, 'unknown') AS loai, o.kind, count(*)::int AS y, ${cot}, ${pb}
      FROM sale_offers o WHERE o.source IN ('S03', 'S06') GROUP BY 1, 2, 3 ORDER BY 1, 2, 3`);
    return rows.map((r) => ({ ...r, ...Object.fromEntries(Object.keys(r).filter((k) => k !== "source" && k !== "loai" && k !== "kind").map((k) => [k, Number(r[k])])) }));
  } finally { await c.end(); }
}

/** Pháp lý theo nguồn của phát biểu: từ chữ (trước map), từ mã nguồn, sau map; chữ lệch mã. Chỉ đếm, không in chữ bài. */
async function doPhapLy(db) {
  const c = new pg.Client({ connectionString: URL(db) });
  await c.connect();
  try {
    // Gom phát biểu pháp lý trước rồi nối bằng khoá chủ thể — nối thẳng bằng = ANY(hàm) lặp cả bảng phát biểu theo từng tin (đo 03/12: > 15 phút).
    const { rows } = await c.query(`WITH f AS MATERIALIZED (
        SELECT subject_key, rule_id, value FROM field_assertions
         WHERE field = '${F.documents_available}' AND retracted_at IS NULL AND evidence_tier <> 'inferred'
      ), o AS MATERIALIZED (
        SELECT offer_id, source, kind, coalesce(property_type, 'unknown') AS loai, ("${F.documents_available}" IS NOT NULL) AS co,
               offer_subject_keys(source, originating_system_key, post_ids) AS khoa
          FROM sale_offers WHERE source IN ('S03', 'S06')
      ), g AS (
        SELECT k.offer_id, bool_or(f.rule_id LIKE 'chu-%') AS chu, bool_or(f.rule_id = 'payload.property_legal_document') AS ma,
               array_agg(DISTINCT f.value) FILTER (WHERE f.rule_id LIKE 'chu-%') AS vchu,
               array_agg(DISTINCT f.value) FILTER (WHERE f.rule_id = 'payload.property_legal_document') AS vma
          FROM (SELECT offer_id, unnest(khoa) AS khoa FROM o) k JOIN f ON f.subject_key = k.khoa GROUP BY k.offer_id
      ), t AS (
        SELECT o.source, o.kind, o.loai, o.co, coalesce(g.chu, false) AS chu, coalesce(g.ma, false) AS ma, g.vchu, g.vma
          FROM o LEFT JOIN g USING (offer_id))
      SELECT source, kind, loai, count(*)::int y, count(*) FILTER (WHERE chu)::int chu, count(*) FILTER (WHERE ma)::int ma,
             count(*) FILTER (WHERE chu AND ma)::int hai, count(*) FILTER (WHERE chu AND ma AND NOT (vchu && vma))::int lech, count(*) FILTER (WHERE co)::int sau
        FROM t GROUP BY GROUPING SETS ((source, kind, loai), (source)) ORDER BY source, kind NULLS FIRST, loai`);
    return ["pháp lý theo nguồn phát biểu: nguồn | kind | loại | tin | từ chữ (trước map) | từ mã | cả hai | chữ lệch mã | có cột (sau map)",
      ...rows.filter((r) => r.y).map((r) => `  ${r.source} | ${r.kind ?? "gộp"} | ${r.loai ?? "gộp"} | ${r.y} | ${r.chu} ${f1(pct(r.chu, r.y))}% | ${r.ma} ${f1(pct(r.ma, r.y))}% | ${r.hai} | ${r.lech} | ${r.sau} ${f1(pct(r.sau, r.y))}%`)];
  } finally { await c.end(); }
}

const pct = (x, y) => (y ? (100 * x) / y : 0);
const f1 = (v) => v.toFixed(1).replace(".", ",");

async function main() {
  let nguon = null, truoc = null;
  if (banChep) {
    nguon = chonNguon();
    if (nguon === TEN) { console.error("do-phu-dac-diem: DB đích trùng nguồn chép"); process.exit(2); }
    console.log(`do-phu-dac-diem: nguồn chép ${nguon} → ${TEN}`);
    truoc = await bamChung(nguon);
    docker(["dropdb", "-U", "oneinvest", "-h", "localhost", "--if-exists", TEN]);
    docker(["createdb", "-U", "oneinvest", "-h", "localhost", TEN]);
    docker(["bash", "-c", `set -o pipefail; pg_dump -U oneinvest -h localhost --no-owner --exclude-extension=pg_cron --exclude-schema=cron \
      --exclude-table-data=stg_calendar --exclude-table-data=stg_abnb_nights ${nguon} | psql -U oneinvest -h localhost -q -v ON_ERROR_STOP=1 ${TEN}`]);
    const apMig = (ten) => docker(["psql", "-U", "oneinvest", "-h", "localhost", "-q", "-v", "ON_ERROR_STOP=1", "-d", TEN],
      { input: readFileSync(join(GOC, "db/migrations", ten), "utf8") });
    // Nguồn chép chưa áp 159 (PL37), 169 (TS1: hướng, nội thất, pháp lý) thì áp trước theo thứ tự: 170 thêm cột view lên view của 169.
    const coCot = (cot) => String(docker(["psql", "-U", "oneinvest", "-h", "localhost", "-At", "-d", TEN, "-c",
      `SELECT count(*) FROM pg_attribute WHERE attrelid = 'sale_offers'::regclass AND attname = '${cot}' AND NOT attisdropped`])).trim() !== "0";
    if (!coCot("building_name_post")) apMig("159_nguyen_van_theo_tin.sql");
    if (!coCot(F.documents_available)) apMig("169_thuoc_tinh_nguon_s06.sql");
    apMig("170_view_cua_tin.sql");
    const env = { ...process.env, DATABASE_URL: URL(TEN) };
    for (const t of ["transform-chotot.mjs", "transform-zalo.mjs"]) {
      const ra = execFileSync("node", [join(GOC, "pipeline", t)], { env, encoding: "utf8", maxBuffer: 1 << 26 });
      for (const dong of ra.split("\n").filter((l) => /^(đặc điểm|phát biểu S06)/.test(l))) console.log(`  ${t}: ${dong}`);
    }
  }
  const bang = await doPhu(TEN);
  console.log("nguồn | loại | kind | tin | " + COT.map((k) => `${NHAN[k]} (lệch)`).join(" | "));
  let lech = 0;
  for (const r of bang) {
    const o = COT.map((k) => { const d = r[k] - r[`pb_${k}`]; lech += Math.abs(d); return `${r[k]} ${f1(pct(r[k], r.y))}% (${d})`; });
    console.log(`${r.source} | ${r.loai} | ${r.kind} | ${r.y} | ${o.join(" | ")}`);
  }
  const gom = (loc) => bang.filter(loc).reduce((s, r) => { s.y += r.y; for (const k of COT) s[k] = (s[k] ?? 0) + r[k]; return s; }, { y: 0 });
  const canHoS06 = gom((r) => r.source === "S06" && r.loai === "apartment" && r.kind === "sale");
  const banS03 = gom((r) => r.source === "S03" && r.kind === "sale");
  const dong = [];
  const xet = (ten, s, k, nguong) => { const p = pct(s[k] ?? 0, s.y); dong.push([`HVN-AC-9 ${ten}: ${NHAN[k]} ${f1(p)}% ≥ ${nguong}`, p >= nguong]); };
  xet("căn hộ bán S06", canHoS06, "furnished", 50);
  xet("căn hộ bán S06", canHoS06, F.documents_available, 40);
  for (const k of COT) xet("căn hộ bán S06", canHoS06, k, 20);
  // Hướng và pháp lý của tin bán S03: giới hạn đã biết (Mạnh chọn lối (a) 02/12 — luật chữ không phủ được, vòng đọc bằng model
  // là hàng riêng theo Hỏi-3). Vẫn in tỉ lệ, không xét ngưỡng.
  const S03_GIOI_HAN = new Set([F.direction_faces, F.documents_available]);
  for (const k of COT) if (!S03_GIOI_HAN.has(k)) xet("tin bán S03", banS03, k, 20);
  for (const k of COT) if (S03_GIOI_HAN.has(k)) console.log(`HVN-AC-9 tin bán S03: ${NHAN[k]} ${f1(pct(banS03[k] ?? 0, banS03.y))}% — giới hạn đã biết, không xét ngưỡng`);
  for (const [d, ok] of dong) console.log(`${d}${ok ? "" : " — ĐỎ"}`);
  console.log(`lệch cột so phát biểu: ${lech}`);
  for (const d of await doPhapLy(TEN)) console.log(d);
  let ok = dong.every(([, x]) => x) && lech === 0;
  if (banChep) {
    const sau = await bamChung(nguon);
    console.log(sau === truoc ? "DB chung không đổi" : "DB chung ĐỔI trong lúc đo");
    if (sau !== truoc) ok = false;
    if (!giu) docker(["dropdb", "-U", "oneinvest", "-h", "localhost", "--if-exists", TEN]);
  }
  if (kiem && !ok) process.exit(1);
}

main().catch((e) => { console.error(`do-phu-dac-diem: ${e.message}`); process.exit(2); });
