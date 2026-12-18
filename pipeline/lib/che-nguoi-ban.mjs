// che-nguoi-ban.mjs — che hai cột người bán (sale_offers.seller_name, seller_phone) khi mang định danh nguồn (tầng A, ADR-0007).
// HT10 cloud-sync-tang-dan-va-tran AC-3: bản SQL (maskedSourceExpr, chạy trong câu đọc) tốn 401 s trên 168.590 tin, câu đếm riêng
// thêm 360 s. Bản JS cheNguoiBan cùng luật, chạy trên dòng đã đọc; hai bản ở cùng tệp này để không lệch nhau, và
// `--doi-chieu` so hai bản trên DB thật (chỉ đọc). Luật: gập như foldSql (NFC → chữ thường → bảng gập), biến thể ≥ 4 ký tự trúng
// ở mọi chỗ, biến thể ngắn hơn phải đứng riêng một từ, tên nhiều từ khai cờ match_whole so thêm trên bản bỏ dấu phân tách. Trúng →
// NULL. Từ điển rỗng → NULL hết (đóng chặt).

import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { fold, nameVariants } from "./mask-source-names.mjs";
import { entriesFromTokens, tokensFromEntries } from "./tier-a-guard.mjs";

const q = (id) => `"${String(id).replace(/"/g, '""')}"`;
const lit = (s) => `'${String(s).replace(/'/g, "''")}'`;

// Bảng gập dấu cho translate(), sinh từ chính fold() để câu đọc, bản JS và bộ soát không lệch nhau.
const FOLD_FROM = [];
const FOLD_TO = [];
for (const [lo, hi] of [[0xc0, 0x24f], [0x1e00, 0x1eff]]) {
  for (let cp = lo; cp <= hi; cp++) {
    const ch = String.fromCodePoint(cp);
    const b = fold(ch);
    if (b !== ch && b.length === 1) {
      FOLD_FROM.push(ch);
      FOLD_TO.push(b);
    }
  }
}
export const FOLD_MAP = new Map(FOLD_FROM.map((c, i) => [c, FOLD_TO[i]]));
export const foldSql = (expr) => `translate(lower(normalize(${expr}, NFC)), ${lit(FOLD_FROM.join(""))}, ${lit(FOLD_TO.join(""))})`;

/** Bản JS của foldSql: NFC → chữ thường → bảng gập (cùng bảng). */
export function gapNhuSql(s) {
  let o = "";
  for (const ch of s.normalize("NFC").toLowerCase()) o += FOLD_MAP.get(ch) ?? ch;
  return o;
}

/** Biến thể và cụm liền của một từ điển { realName, wholeOnly }[] — cùng cách dựng cho bản SQL và bản JS. */
function dungLuat(entries) {
  const variants = [...new Set(entries.flatMap((e) => nameVariants(e.realName, { wholeOnly: e.wholeOnly })))];
  // Dòng khớp nguyên cụm, tên nhiều từ: so trên bản đã bỏ dấu phân tách để bắt «ten-hai», «ten_hai», «ten  hai». Sai thì che thừa.
  const lien = [...new Set(entries.filter((e) => e.wholeOnly && /[\s.\-_/]/.test(e.realName.trim())).map((e) => fold(e.realName.trim()).replace(/[\s.\-_/]+/g, "")))].filter((v) => v.length >= 4);
  const dai = variants.filter((v) => v.length >= 4);
  const ngan = variants.filter((v) => v.length < 4).map((v) => ` ${v.replace(/[^\p{L}\p{N}]+/gu, " ")} `);
  return { variants, lien, dai, ngan };
}

/** Biểu thức SQL trả giá trị cột, hoặc NULL khi mang định danh nguồn. Thiếu token thì NULL hết (đóng chặt). */
export function maskedSourceExpr(col, tokens) {
  // Token trần (cũ) hoặc { token, wholeOnly } (cờ match_whole, migration 112): dòng khai cờ không sinh biến thể từ đầu.
  const { variants, lien } = dungLuat(entriesFromTokens(tokens));
  if (!variants.length) return "NULL::text";
  const boDau = `regexp_replace(f, '(%[0-9a-f]{2}|[^[:alnum:]])+', '', 'g')`;
  const whole = `' ' || regexp_replace(f, '[^[:alnum:]]', ' ', 'g') || ' '`;
  const hit = variants
    .map((v) => (v.length >= 4 ? `position(${lit(v)} in f) > 0` : `position(${lit(` ${v.replace(/[^\p{L}\p{N}]+/gu, " ")} `)} in ${whole}) > 0`))
    .concat(lien.map((v) => `position(${lit(v)} in ${boDau}) > 0`))
    .join(" OR ");
  return `(SELECT CASE WHEN ${hit} THEN NULL ELSE ${q(col)} END FROM (SELECT ${foldSql(q(col))} AS f) m)`;
}

const DA_DUNG = new WeakMap();
const KHONG_CHU = /[^\p{L}\p{N}]/gu;
const BO_DAU = /(?:%[0-9a-f]{2}|[^\p{L}\p{N}])+/gu;

/**
 * Bản JS của maskedSourceExpr trên một giá trị: NULL khi trúng (hoặc từ điển rỗng), không thì trả nguyên giá trị.
 * `entries`: [{ realName, wholeOnly }] (docSourceNameEntries). `dotBien` chỉ cho lối thử chiều đỏ: "ngan-moi-cho" bỏ luật đứng riêng.
 */
export function cheNguoiBan(giaTri, entries, { dotBien } = {}) {
  if (giaTri == null) return null;
  let l = DA_DUNG.get(entries);
  if (!l || l.n !== entries.length) {
    l = { n: entries.length, ...dungLuat(entries) };
    DA_DUNG.set(entries, l);
  }
  if (!l.variants.length) return null;
  const f = gapNhuSql(String(giaTri));
  for (const v of l.dai) if (f.includes(v)) return null;
  if (l.ngan.length) {
    if (dotBien === "ngan-moi-cho") {
      for (const v of l.ngan) if (f.includes(v.trim())) return null;
    } else {
      const whole = ` ${f.replace(KHONG_CHU, " ")} `;
      for (const v of l.ngan) if (whole.includes(v)) return null;
    }
  }
  if (l.lien.length) {
    const bo = f.replace(BO_DAU, "");
    for (const v of l.lien) if (bo.includes(v)) return null;
  }
  return giaTri;
}

/**
 * Đối chiếu hai bản trên `sale_offers` của DB `c` trong một snapshot chỉ đọc: mỗi ô khác NULL, bản SQL che ⇔ bản JS che.
 * Trả { tong, biChe: { ten, so }, lech: { ten, so } } — chỉ số đếm, không giá trị.
 */
export async function doiChieu(c, entries) {
  const tok = tokensFromEntries(entries);
  await c.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
  try {
    const { rows } = await c.query(
      `SELECT seller_name AS n, seller_phone AS p, ${maskedSourceExpr("seller_name", tok)} IS NULL AS sn, ${maskedSourceExpr("seller_phone", tok)} IS NULL AS sp FROM sale_offers`,
    );
    const r = { tong: rows.length, biChe: { ten: 0, so: 0 }, lech: { ten: 0, so: 0 } };
    for (const x of rows) {
      for (const [v, sql, k] of [[x.n, x.sn, "ten"], [x.p, x.sp, "so"]]) {
        if (v == null) continue;
        const js = cheNguoiBan(v, entries) === null;
        if (js) r.biChe[k]++;
        if (js !== sql) r.lech[k]++;
      }
    }
    return r;
  } finally {
    await c.query("ROLLBACK").catch(() => {});
  }
}

/** CLI: `node pipeline/lib/che-nguoi-ban.mjs --doi-chieu` — DB DATABASE_URL (mặc định máy thu :5433), chỉ đọc. Thoát 1 khi lệch. */
async function main(argv) {
  if (!argv.includes("--doi-chieu")) {
    console.error("dùng: node pipeline/lib/che-nguoi-ban.mjs --doi-chieu");
    return 2;
  }
  const { default: pg } = await import("pg");
  const { docSourceNameEntries } = await import("./source-name-entries.mjs");
  const c = new pg.Client({ connectionString: process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest" });
  await c.connect();
  try {
    const entries = await docSourceNameEntries(c);
    if (!entries.length) {
      console.error("doi-chieu: từ điển tên nguồn rỗng — không đối chiếu được");
      return 1;
    }
    const t0 = performance.now();
    const r = await doiChieu(c, entries);
    const giay = ((performance.now() - t0) / 1000).toFixed(1);
    console.log(`doi-chieu: ${r.tong} tin; bị che tên ${r.biChe.ten}, số ${r.biChe.so}; lệch tên ${r.lech.ten}, số ${r.lech.so}; ${giay}s`);
    // DB rỗng (0 tin) thì «0 lệch» không chứng gì — đỏ (M5.MSA S4 vòng 1 #10).
    if (!r.tong) {
      console.error("doi-chieu: 0 tin — DB không có dữ liệu để đối chiếu");
      return 1;
    }
    return r.lech.ten || r.lech.so ? 1 : 0;
  } finally {
    await c.end();
  }
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).then(
    (code) => process.exit(code),
    (e) => {
      console.error(`doi-chieu: lỗi ${e.message}`);
      process.exit(1);
    },
  );
}
