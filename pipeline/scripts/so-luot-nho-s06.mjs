// so-luot-nho-s06.mjs — PL38 AC-8 trên bản chép DB máy thu: chạy lượt nhỏ tới hết tin chờ, đo giây, rồi so với lượt đầy đủ từng cột.
// GHI vào DATABASE_URL. Chỉ chạy qua pl38-that.sh (bản chép dùng một lần); tên DB khác khuôn thì từ chối.
import pg from "pg";
import { chayLuotNho, chonTinMoi, runTransformChotot, TRAN_LUOT_NHO } from "../transform-chotot.mjs";

const url = new URL(process.env.DATABASE_URL ?? "postgres://x/x");
if (!/^\/oneinvest_p2_pl38_[a-z0-9_]+$/.test(url.pathname)) { console.error(`so-luot-nho-s06: từ chối DB ${url.pathname}`); process.exit(2); }
const TRAN_GIAY = 60;
const CAY = 500;
const COT_SO = ["seller_phone", "seller_phone_hash"];
const c = new pg.Client({ connectionString: process.env.DATABASE_URL });
await c.connect();
let loi = 0;
const dat = (ok, cau) => { console.log(`${ok ? "đạt" : "ĐỎ"}: ${cau}`); if (!ok) loi++; };
const dem = async (sql, p = []) => (await c.query(sql, p)).rows[0].n;
/** Câu băm một dòng tin: bỏ giờ ghi, bỏ ids của xuất xứ; `boSo`: bỏ luôn các cột số. */
const BAM = (boSo) => `md5((to_jsonb(r) - 'created_at' - 'updated_at' - 'field_provenance'${boSo ? COT_SO.map((k) => ` - '${k}'`).join("") : ""})::text
  || coalesce((SELECT string_agg(e.key || (e.value - 'ids')::text, '|' ORDER BY e.key) FROM jsonb_each(r.field_provenance) e
      WHERE jsonb_typeof(e.value) = 'object'${boSo ? " AND e.key <> 'seller_phone'" : ""}), ''))`;
const PB = `(SELECT md5(coalesce(string_agg(concat_ws('~', f.field, f.value, f.evidence_tier, f.method, f.method_version, f.rule_id, f.evidence::text, f.observed_at::text), '|'
  ORDER BY f.field, f.value, f.method, f.rule_id), '')) FROM field_assertions f WHERE f.retracted_at IS NULL AND f.subject_key = 'S06:' || r.originating_system_key)`;
const chup = (ten, boSo, dk) => c.query(`CREATE TABLE ${ten} AS SELECT r.offer_id, ${BAM(boSo)} AS bam, ${PB} AS pb FROM sale_offer_records r WHERE r.source = 'S06' AND ${dk}`);
const lech = (a, b) => dem(`SELECT count(*)::int n FROM ${a} a FULL JOIN ${b} b USING (offer_id) WHERE (a.bam, a.pb) IS DISTINCT FROM (b.bam, b.pb)`);
const giay = async (fn) => { const t = Date.now(); const kq = await fn(); return [(Date.now() - t) / 1000, kq]; };

let cho = (await chonTinMoi(c, { tran: 10_000_000 })).map(String);
const cay = cho.length === 0;
let soCay = 0;
if (cay) {
  // Chép tin thô sang khoá mới: không xoá bản ghi tin nào (nhiều bảng trỏ vào), không đụng field_assertions.
  const { rows: cot } = await c.query(`SELECT string_agg(quote_ident(column_name), ', ') AS c FROM information_schema.columns
     WHERE table_schema = 'public' AND table_name = 'stg_chotot_ads' AND column_name <> 'list_id'`);
  // Chốt: khoá chép = khoá lớn nhất ở cả tin thô lẫn bản ghi tin + thứ tự, nên không trùng khoá nào có sẵn.
  const { rows: [{ goc }] } = await c.query(`SELECT greatest(
      (SELECT coalesce(max(list_id), 0) FROM stg_chotot_ads),
      (SELECT coalesce(max(originating_system_key::bigint), 0) FROM sale_offer_records WHERE source = 'S06' AND originating_system_key ~ '^[0-9]{1,18}$'))::text AS goc`);
  await c.query("SELECT setseed(0.38)");
  const { rowCount } = await c.query(`INSERT INTO stg_chotot_ads (list_id, ${cot[0].c})
     SELECT $1::bigint + row_number() OVER (ORDER BY list_id), ${cot[0].c} FROM (SELECT * FROM stg_chotot_ads WHERE price > 0 AND size_m2 > 0 AND ad_type IN ('s', 'u') ORDER BY random() LIMIT ${CAY}) x`, [goc]);
  soCay = rowCount;
  const trung = await dem(`SELECT count(*)::int n FROM sale_offer_records WHERE source = 'S06' AND originating_system_key ~ '^[0-9]{1,18}$' AND originating_system_key::bigint > $1`, [goc]);
  dat(trung === 0, `khoá chép không trùng khoá có sẵn (${trung} trùng)`);
  cho = (await chonTinMoi(c, { tran: 10_000_000 })).map(String);
}
console.log(cay ? `NHÁNH CẤY: bản chép có 0 tin chờ, đã chép ${soCay} tin thô sang khoá mới` : `NHÁNH TIN CHỜ THẬT: ${cho.length} tin, không cấy`);
if (cay) dat(cho.length === soCay, `tin chờ sau cấy ${cho.length} bằng số tin chép ${soCay}`);
dat(cho.length > 0, `${cho.length} tin chờ trước khi chạy`);
await c.query("CREATE TEMP TABLE tap AS SELECT unnest($1::text[]) AS k", [cho]);
const NGOAI = "NOT EXISTS (SELECT 1 FROM tap WHERE tap.k = r.originating_system_key)";
const TRONG = "EXISTS (SELECT 1 FROM tap WHERE tap.k = r.originating_system_key)";
await chup("pl38_ngoai_truoc", true, NGOAI);
const so = Math.ceil(cho.length / TRAN_LUOT_NHO);
for (let i = 1; i <= so; i++) {
  const [s, kq] = await giay(() => chayLuotNho(c, { ghi: () => {} }));
  dat(kq.ket === "xong" && s <= TRAN_GIAY, `lượt ${i}/${so}: ${kq.tin} tin, ${s.toFixed(1)} s (trần ${TRAN_GIAY} s)`);
}
dat((await chonTinMoi(c)).length === 0, "hết tin chờ");
await chup("pl38_ngoai_sau", true, NGOAI);
dat((await lech("pl38_ngoai_truoc", "pl38_ngoai_sau")) === 0, "tin ngoài tập giữ nguyên (trừ cột số)");
await chup("pl38_tap_nho", false, TRONG);
await c.query("SET lock_timeout = 0");
await c.query("SET statement_timeout = 0");
const [sd] = await giay(() => runTransformChotot(c));
await chup("pl38_tap_du", false, TRONG);
const soTin = await dem("SELECT count(*)::int n FROM pl38_tap_nho");
const l = await lech("pl38_tap_nho", "pl38_tap_du");
dat(soTin === cho.length && l === 0, `so với lượt đầy đủ (${sd.toFixed(0)} s): ${soTin} tin, ${l} lệch`);
await c.end();
process.exit(loi ? 1 : 0);
