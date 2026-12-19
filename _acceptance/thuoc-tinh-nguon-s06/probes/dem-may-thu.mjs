// dem-may-thu.mjs — E3 của TS1 (thuoc-tinh-nguon-s06), AC-7: đếm bốn trường của tin S06 hiện được trên một DB ghim bằng --db.
// Chỉ đọc: một kết nối, BEGIN READ ONLY, statement_timeout. Không ghi, không gọi cloud.
//   node _acceptance/thuoc-tinh-nguon-s06/probes/dem-may-thu.mjs --db "$TS1_DB_URL"            # đo
//   node _acceptance/thuoc-tinh-nguon-s06/probes/dem-may-thu.mjs --db "$TS1_DB_URL" --pha bo-ban-cong   # chiều đỏ
// Hai số cho mỗi trường:
//   (a) cột chuẩn: số tin S06 hiện được có cột `sale_offers` (floor_raw, direction_faces, furnished, documents_available) khác NULL;
//   (b) đếm độc lập: câu SQL riêng trên bản thô cùng ảnh chụp (dòng stg của chính tin), viết lại luật của AC-1–5 bằng SQL, không gọi
//       bộ đọc. Chữ nguồn hợp lệ đọc từ bảng «Giá trị viết trước» (bang-gia-tri.mjs), khoảng đích đọc từ bảng của AC-7 trong contract.md.
// Probe đỏ (thoát 1) khi (a) ≠ (b), số ngoài khoảng đích, tầng bằng 0, hoặc tờ áp máy thu thiếu mục. Chữ lạ chỉ cảnh báo.
// --pha bo-ban-cong: (a) thay bằng bộ đọc thật chạy trên cùng bản thô nhưng bỏ phát biểu hướng ban công — số hướng phải lệch đúng
// bằng số căn hộ có mã ban công và probe đỏ gọi tên «hướng».
// Tập «hiện được»: điều kiện P0 của docs/research/audit-truong-tin-invest-3011.md (cùng tập đã đếm ra khoảng đích ở bang-phu-ca.md).
import { readFileSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";

import { bangGiaTri } from "./bang-gia-tri.mjs";

const HO_SO = join(import.meta.dirname, "..");
const ROOT = join(HO_SO, "..", "..");
const pg = createRequire(join(ROOT, "app/package.json"))("pg");

const arg = (ten) => {
  const i = process.argv.indexOf(ten);
  return i > 0 ? process.argv[i + 1] : undefined;
};
const DB = arg("--db");
const PHA = arg("--pha");
if (!DB) {
  console.error("dem-may-thu: thiếu --db <url> (bản chép DB máy thu đã áp 169 và chạy lại transform S06)");
  process.exit(2);
}
if (PHA && PHA !== "bo-ban-cong") {
  console.error(`dem-may-thu: --pha chỉ nhận bo-ban-cong, nhận «${PHA}»`);
  process.exit(2);
}

// Bảng stg của S06 và bộ đọc: lấy từ tệp transform gọi docDacTrungS06 (không viết tên bảng nguồn vào hồ sơ).
const tepTransform = readdirSync(join(ROOT, "pipeline")).filter((f) => /^transform-.*\.mjs$/.test(f))
  .filter((f) => readFileSync(join(ROOT, "pipeline", f), "utf8").includes("docDacTrungS06(ad"));
if (tepTransform.length !== 1) throw new Error(`dem-may-thu: cần đúng một tệp transform gọi docDacTrungS06, thấy ${tepTransform.length}`);
const STG = /FROM (stg_[a-z0-9_]+) WHERE price > 0/.exec(readFileSync(join(ROOT, "pipeline", tepTransform[0]), "utf8"))?.[1];
if (!STG) throw new Error("dem-may-thu: không đọc được bảng stg của S06 từ tệp transform");

const BANG = bangGiaTri();
const TRUONG = [
  { ten: "tầng", cot: "floor_raw" },
  { ten: "hướng", cot: "direction_faces" },
  { ten: "nội thất", cot: "furnished" },
  { ten: "pháp lý", cot: "documents_available" },
];

/** Khoảng đích của bảng AC-7: `| tầng | 3.669 | 3.486–3.852 |`. */
function khoangDich() {
  const hd = readFileSync(join(HO_SO, "contract.md"), "utf8");
  const so = (s) => Number(s.replace(/\./g, ""));
  return Object.fromEntries(TRUONG.map(({ ten }) => {
    const m = new RegExp(`^\\s*\\|\\s*${ten}(?=[\\s|(])[^|]*\\|\\s*([\\d.]+)\\s*\\|\\s*([\\d.]+)–([\\d.]+)\\s*\\|`, "m").exec(hd);
    if (!m) throw new Error(`dem-may-thu: contract.md thiếu dòng khoảng đích «${ten}»`);
    return [ten, { dich: so(m[1]), tu: so(m[2]), den: so(m[3]) }];
  }));
}

/** Tờ áp máy thu đủ năm mục; trả danh sách mục thiếu. */
function soTo() {
  let ap;
  try { ap = readFileSync(join(HO_SO, "ap-may-thu", "ap.md"), "utf8"); } catch { return ["(không có tệp ap-may-thu/ap.md)"]; }
  return ["## Lệnh áp", "## Số chạy thử", "## Sao lưu trước", "## Cách lùi", "## Lệnh kiểm sau"].filter((m) => !ap.includes(m));
}

const P0 = `o.kind IN ('sale','rent_lt') AND o.property_type IS NOT NULL AND o.property_type <> 'unknown'
   AND o.price_vnd > 0 AND o.area_m2 > 0 AND o.area_id IS NOT NULL
   AND (o.kind <> 'sale' OR o.price_vnd >= 500000000)
   AND (o.kind <> 'rent_lt' OR (o.price_vnd >= 500000 AND o.price_vnd < 500000000))
   AND o.last_seen >= now() - interval '30 days'`;

/** Chữ nguồn của khoá $k trên tin (luật AC-4/5): phần tử đầu có id = khoá và value là chuỗi, ở compare.items rồi params. */
const chu = (k) => `(SELECT NULLIF(btrim(regexp_replace(normalize(x.e->>'value', NFC), '\\s+', ' ', 'g')), '')
   FROM (SELECT 1 AS g, a.e, a.ord FROM jsonb_array_elements(CASE WHEN jsonb_typeof(s.payload #> '{feature_params,compare,items}') = 'array'
           THEN s.payload #> '{feature_params,compare,items}' ELSE '[]'::jsonb END) WITH ORDINALITY AS a(e, ord)
         UNION ALL
         SELECT 2, b.e, b.ord FROM jsonb_array_elements(CASE WHEN jsonb_typeof(s.payload -> 'params') = 'array'
           THEN s.payload -> 'params' ELSE '[]'::jsonb END) WITH ORDINALITY AS b(e, ord)) x
  WHERE jsonb_typeof(x.e) = 'object' AND x.e->>'id' = '${k}' AND jsonb_typeof(x.e->'value') = 'string'
  ORDER BY x.g, x.ord LIMIT 1)`;
const co = (k) => `(s.payload ? '${k}' AND jsonb_typeof(s.payload -> '${k}') <> 'null')`;
// Tầng (AC-1): số JSON, hay chuỗi số (dấu phẩy thập phân, đuôi m/mét/tầng/t); số nguyên 1–100.
const TANG = `(CASE jsonb_typeof(s.payload -> 'floornumber')
    WHEN 'number' THEN (s.payload ->> 'floornumber')::numeric
    WHEN 'string' THEN replace((regexp_match(s.payload ->> 'floornumber', '^\\s*(\\d+(?:[.,]\\d+)?)\\s*(?:m|mét|tầng|t)?\\s*$', 'i'))[1], ',', '.')::numeric
  END)`;

const SQL = `
WITH v AS (
  SELECT o.originating_system_key AS k, o.floor_raw, o.direction_faces, o.furnished, o.documents_available
    FROM sale_offers o WHERE o.source = 'S06' AND ${P0}
), s AS (
  SELECT v.*, (t.category::text = '1010') AS can_ho, t.payload FROM v JOIN ${STG} t ON t.list_id::text = v.k
), c AS (
  SELECT s.*, ${TANG} AS tang, btrim(s.payload ->> 'balconydirection') AS ban_cong,
         ${co("direction")} AS co_huong, ${chu("direction")} AS chu_huong,
         ${co("furnishing_sell")} AS co_nts, ${chu("furnishing_sell")} AS chu_nts,
         ${co("furnishing_rent")} AS co_ntr, ${chu("furnishing_rent")} AS chu_ntr,
         ${co("property_legal_document")} AS co_pl, ${chu("property_legal_document")} AS chu_pl
    FROM s
)
SELECT
  (SELECT count(*) FROM v)::int AS tin, count(*)::int AS noi_tho,
  count(*) FILTER (WHERE floor_raw IS NOT NULL)::int AS a_tang,
  count(*) FILTER (WHERE direction_faces IS NOT NULL)::int AS a_huong,
  count(*) FILTER (WHERE furnished IS NOT NULL)::int AS a_noi_that,
  count(*) FILTER (WHERE documents_available IS NOT NULL)::int AS a_phap_ly,
  count(*) FILTER (WHERE tang = trunc(tang) AND tang BETWEEN 1 AND 100)::int AS b_tang,
  count(*) FILTER (WHERE (can_ho AND ban_cong ~ '^[1-8]$') OR (NOT can_ho AND co_huong AND chu_huong = ANY($1::text[])))::int AS b_huong,
  count(*) FILTER (WHERE (co_nts AND chu_nts = ANY($2::text[])) OR (co_ntr AND chu_ntr = ANY($2::text[])))::int AS b_noi_that,
  count(*) FILTER (WHERE co_pl AND chu_pl = ANY($3::text[]))::int AS b_phap_ly,
  count(*) FILTER (WHERE can_ho AND ban_cong ~ '^[1-8]$')::int AS ban_cong_can_ho,
  count(*) FILTER (WHERE NOT can_ho AND co_huong AND chu_huong IS NOT NULL AND NOT chu_huong = ANY($1::text[]))::int AS la_huong,
  count(*) FILTER (WHERE (co_nts AND chu_nts IS NOT NULL AND NOT chu_nts = ANY($2::text[]))
                      OR (co_ntr AND chu_ntr IS NOT NULL AND NOT chu_ntr = ANY($2::text[])))::int AS la_noi_that,
  count(*) FILTER (WHERE co_pl AND chu_pl IS NOT NULL AND NOT chu_pl = ANY($3::text[]))::int AS la_phap_ly
FROM c`;

// Chiều đỏ: bộ đọc thật trên cùng bản thô (chỉ các khoá TS1), bỏ phát biểu hướng ban công.
const SQL_THO = `
SELECT t.category, jsonb_build_object(
    'floornumber', t.payload -> 'floornumber', 'balconydirection', t.payload -> 'balconydirection',
    'direction', t.payload -> 'direction', 'furnishing_sell', t.payload -> 'furnishing_sell',
    'furnishing_rent', t.payload -> 'furnishing_rent', 'property_legal_document', t.payload -> 'property_legal_document',
    'feature_params', jsonb_build_object('compare', jsonb_build_object('items', jsonb_path_query_array(t.payload,
      '$.feature_params.compare.items[*] ? (@.id == "direction" || @.id == "furnishing_sell" || @.id == "furnishing_rent" || @.id == "property_legal_document")'))),
    'params', jsonb_path_query_array(t.payload,
      '$.params[*] ? (@.id == "direction" || @.id == "furnishing_sell" || @.id == "furnishing_rent" || @.id == "property_legal_document")')
  ) AS payload
  FROM sale_offers o JOIN ${STG} t ON t.list_id::text = o.originating_system_key
 WHERE o.source = 'S06' AND ${P0}`;

async function demBoDocPha(c) {
  const { docDacTrungS06 } = await import(join(ROOT, "pipeline/lib/dac-trung-s06.mjs"));
  const { rows } = await c.query(SQL_THO);
  const dem = { floor_raw: 0, direction_faces: 0, furnished: 0, documents_available: 0 };
  for (const r of rows) {
    const out = docDacTrungS06({ payload: r.payload }, { nhom: Number(r.category) })
      .filter((x) => x.rule_id !== "payload.balconydirection"); // bản phá: bỏ luật ban công
    for (const f of Object.keys(dem)) if (out.some((x) => x.field === f)) dem[f]++;
  }
  return dem;
}

const c = new pg.Client({ connectionString: DB, application_name: "ts1-dem-may-thu" });
await c.connect();
let loi = [];
try {
  await c.query("BEGIN READ ONLY");
  await c.query("SET LOCAL statement_timeout = '600s'");
  const r = (await c.query(SQL, [BANG.huong.map((x) => x.chu), BANG.noiThat.map((x) => x.chu), BANG.phapLy.map((x) => x.chu)])).rows[0];
  const a = PHA ? await demBoDocPha(c) : { floor_raw: r.a_tang, direction_faces: r.a_huong, furnished: r.a_noi_that, documents_available: r.a_phap_ly };
  const b = { floor_raw: r.b_tang, direction_faces: r.b_huong, furnished: r.b_noi_that, documents_available: r.b_phap_ly };
  const la = { direction_faces: r.la_huong, furnished: r.la_noi_that, documents_available: r.la_phap_ly };
  const khoang = khoangDich();
  await c.query("COMMIT");

  console.log(`tin S06 hiện được: ${r.tin} · nối được bản thô: ${r.noi_tho}${PHA ? ` · chế độ phá: ${PHA}` : ""}`);
  console.log("trường | cột chuẩn | đếm độc lập trên bản thô | khoảng đích | kết");
  if (r.noi_tho !== r.tin) loi.push(`${r.tin - r.noi_tho} tin S06 hiện được không nối được bản thô`);
  for (const { ten, cot } of TRUONG) {
    const k = khoang[ten];
    const ket = [];
    if (a[cot] !== b[cot]) ket.push(`lệch ${a[cot] - b[cot]}`);
    if (b[cot] < k.tu || b[cot] > k.den) ket.push(`ngoài khoảng ${k.tu}–${k.den}`);
    if (cot === "floor_raw" && a[cot] === 0) ket.push("tầng bằng 0");
    console.log(`${ten} | ${a[cot]} | ${b[cot]} | ${k.tu}–${k.den} | ${ket.length ? `ĐỎ: ${ket.join(", ")}` : "khớp"}`);
    for (const x of ket) loi.push(`${ten}: ${x}`);
  }
  console.log(`căn hộ có mã ban công 1–8: ${r.ban_cong_can_ho}`);
  console.log(`chữ lạ (cảnh báo, không chặn): hướng ${la.direction_faces} · nội thất ${la.furnished} · pháp lý ${la.documents_available}`);
  const thieu = soTo();
  if (thieu.length) loi.push(`tờ áp máy thu thiếu: ${thieu.join(", ")}`);
  else console.log("tờ áp máy thu: đủ năm mục");
} finally {
  await c.query("ROLLBACK").catch(() => {});
  await c.end();
}
if (loi.length) {
  console.log(`KẾT: ĐỎ — ${loi.join(" | ")}`);
  process.exit(1);
}
console.log("KẾT: XANH");
