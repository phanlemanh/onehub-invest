// ap.test.mjs — E11 (AC-10): áp 183 hai lần, nạp lại tiền tháng đúng một lần, ai_calls không đổi, lùi thì lược đồ về như cũ.
// Chạy trên DB của riêng lượt (rang/chay.sh ap). Bản chép đã có 183 thì lùi trước rồi mới chụp.
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";

import { apMigration } from "../../../pipeline/lib/ap-172-neu-cu.mjs";

const GOC = fileURLToPath(new URL("../../../", import.meta.url));
const pg = createRequire(join(GOC, "app/package.json"))("pg");
const URL_DB = process.env.DATABASE_URL ?? "";
const TEP = join(GOC, "db/migrations/183_tran_chung_tien_model.sql");
const LUI = join(GOC, "db/migrations/lui/lui-183.sql");
const NGUON_CAC_BANG = ["ai_calls", "ai_model_prices"];
const tam = mkdtempSync(join(tmpdir(), "ht87-ap-"));
let c;
let truoc;

// Giá viết tay trong phép đo, không đọc từ bảng: [vào, ra, vào trên 100.000, ra trên 100.000].
const giaTay = (m) => (/haiku/.test(m) ? [0.1, 0.5, 0.5, 2.5] : /glm/.test(m) ? [0.15, 0.5, 0.15, 0.5] : /deepseek/.test(m) ? [0.3, 1.2, 0.3, 1.2] : /qwen/.test(m) ? [0, 0, 0, 0] : null);

async function luocDo() {
  const ra = {};
  for (const b of NGUON_CAC_BANG) {
    ra[b] = {
      cot: (await c.query(`SELECT a.attname, format_type(a.atttypid, a.atttypmod) AS kieu, a.attnotnull, pg_get_expr(d.adbin, d.adrelid) AS mac_dinh
        FROM pg_attribute a LEFT JOIN pg_attrdef d ON d.adrelid = a.attrelid AND d.adnum = a.attnum
        WHERE a.attrelid = $1::regclass AND a.attnum > 0 AND NOT a.attisdropped ORDER BY a.attnum`, [b])).rows,
      rangBuoc: (await c.query("SELECT conname, pg_get_constraintdef(oid) AS d FROM pg_constraint WHERE conrelid = $1::regclass ORDER BY 1", [b])).rows,
      chiMuc: (await c.query("SELECT indexdef FROM pg_indexes WHERE schemaname = 'public' AND tablename = $1 ORDER BY 1", [b])).rows,
      chuThich: (await c.query("SELECT obj_description($1::regclass, 'pg_class') AS d", [b])).rows[0].d,
    };
  }
  ra.gia = (await c.query("SELECT model, gia_vao, gia_ra, don_vi, ghi_chu FROM ai_model_prices ORDER BY 1")).rows;
  return ra;
}
const bam = async () => (await c.query("SELECT count(*)::int AS n, md5(string_agg(md5(t::text), '' ORDER BY id)) AS h FROM ai_calls t")).rows[0];
const coBang = async () => (await c.query("SELECT to_regclass('public.ai_spend') IS NOT NULL AS co")).rows[0].co;
const tongNapLai = async () => {
  const { rows: [r] } = await c.query("SELECT count(*)::int AS dong, coalesce(sum(coalesce(chi_usd, giu_usd)), 0)::float8 AS usd FROM ai_spend WHERE trang_thai = 'nap-lai'");
  return r;
};
/** Tiền tháng này theo giờ Việt Nam, cộng từng lời trong JS. */
async function tinhTay() {
  const { rows } = await c.query("SELECT at, viec, model, input_tokens AS vao, output_tokens AS ra FROM ai_calls WHERE at >= now() - interval '40 days'");
  const thang = (d) => new Date(d.getTime() + 7 * 3600_000).toISOString().slice(0, 7);
  const nay = thang((await c.query("SELECT now() AS n")).rows[0].n);
  const ra = { usd: 0, docGop: 0, loi: 0 };
  for (const r of rows) {
    const g = giaTay(r.model);
    if (thang(r.at) !== nay || !g) continue;
    const tren = (r.vao ?? 0) > 100_000;
    const usd = ((r.vao ?? 0) * g[tren ? 2 : 0] + (r.ra ?? 0) * g[tren ? 3 : 1]) / 1e6;
    ra.usd += usd;
    if (r.viec === "doc-gop-s03") ra.docGop += usd;
    ra.loi++;
  }
  return ra;
}
const gan = (a, b, sai = 1e-6) => Math.abs(a - b) <= sai;
/** Áp tệp hai lần rồi so tổng nạp lại với tổng tính tay. */
async function apHaiLan(tep) {
  await apMigration(URL_DB, tep);
  const mot = await tongNapLai();
  await apMigration(URL_DB, tep);
  const hai = await tongNapLai();
  const cho = await tinhTay();
  assert.ok(gan(mot.usd, cho.usd), `nạp lại lần một ${mot.usd} USD, tính tay ${cho.usd}`);
  assert.ok(gan(hai.usd, mot.usd) && hai.dong === mot.dong, `tổng gấp đôi: ${hai.usd} USD sau lần áp thứ hai, chờ ${mot.usd}`);
  return { ...cho, dong: mot.dong };
}

before(async () => {
  c = new pg.Client({ connectionString: URL_DB });
  await c.connect();
  const ten = (await c.query("SELECT current_database() AS d")).rows[0].d;
  assert.match(ten, /^oneinvest_suite_/, `chỉ chạy trên DB của lượt, đang ở ${ten}`);
  if (await coBang()) await apMigration(URL_DB, LUI);
  // Ca dựng tay: bậc giá trên, lời lỗi không token, model không giá, lời của tháng trước.
  await c.query(`INSERT INTO ai_calls (at, viec, model, input_tokens, output_tokens, latency_ms, ok, loi) VALUES
    (now(), 'ht87-thu', 'anthropic:claude-haiku-5-5', 100000, 1000, 1, true, null),
    (now(), 'ht87-thu', 'anthropic:claude-haiku-5-5', 100001, 1000, 1, true, null),
    (now(), 'doc-gop-s03', 'gateway:anthropic/claude-haiku-5.5', null, null, 1, false, 'het-tien:402:-:X'),
    (now(), 'ht87-thu', 'gateway:khong/co-gia', 1000, 1000, 1, true, null),
    (date_trunc('month', now() AT TIME ZONE 'Asia/Ho_Chi_Minh') AT TIME ZONE 'Asia/Ho_Chi_Minh' - interval '1 second', 'ht87-thu', 'anthropic:claude-haiku-5-5', 90000, 90000, 1, true, null)`);
  truoc = { luocDo: await luocDo(), bam: await bam() };
});
after(async () => {
  await c?.end();
  rmSync(tam, { recursive: true, force: true });
});

test("E11 áp hai lần: tiền tháng nạp lại đúng một lần, ai_calls không đổi, bảng giá bằng USD", async () => {
  const r = await apHaiLan(TEP);
  console.log(`E11 nạp lại ${r.dong} dòng, ${r.usd.toFixed(4)} USD từ ${r.loi} lời tháng này (đọc gộp ${r.docGop.toFixed(4)})`);
  assert.deepEqual(await bam(), truoc.bam);
  assert.deepEqual((await c.query("SELECT DISTINCT don_vi FROM ai_model_prices")).rows, [{ don_vi: "USD/1M token" }]);
  const { rows: thu } = await c.query("SELECT chi_usd::float8 AS usd, nhom FROM ai_spend WHERE viec = 'ht87-thu'");
  // 100.000 token vào giá thường 0,0105; 100.001 token giá bậc trên 0,0525005. Tháng trước và model không giá không có mặt.
  assert.equal(thu.length, 1);
  assert.ok(gan(thu[0].usd, 0.0105 + 0.0525005, 1e-9), `ca dựng tay ${thu[0].usd}`);
  assert.equal(thu[0].nhom, "viec_khac");
  const { rows: nhom } = await c.query("SELECT DISTINCT nhom FROM ai_spend WHERE viec = 'doc-gop-s03'");
  assert.deepEqual(nhom, [{ nhom: "doc_lan_mot" }]);
});

test("E11 áp lần ba sau khi đã có lời gọi mới: tổng nạp lại không đổi, dòng mới còn nguyên", async () => {
  const mot = await tongNapLai();
  await c.query("INSERT INTO ai_spend (luc, viec, nhom, model, trang_thai, giu_usd) VALUES (now(), 'ht87-moi', 'viec_khac', 'm', 'giu', 1)");
  await c.query("INSERT INTO ai_calls (viec, model, input_tokens, output_tokens, latency_ms, ok) VALUES ('ht87-moi', 'anthropic:claude-haiku-5-5', 5000, 5000, 1, true)");
  await apMigration(URL_DB, TEP);
  assert.deepEqual(await tongNapLai(), mot);
  assert.equal((await c.query("SELECT count(*)::int AS n FROM ai_spend WHERE viec = 'ht87-moi'")).rows[0].n, 1);
  await c.query("DELETE FROM ai_calls WHERE viec = 'ht87-moi'");
});

test("E11 lùi: lược đồ và bảng giá bằng trước khi áp, không còn ai_spend, ai_calls không đổi", async () => {
  await apMigration(URL_DB, LUI);
  assert.equal(await coBang(), false);
  assert.deepEqual(await luocDo(), truoc.luocDo);
  assert.deepEqual(await bam(), truoc.bam);
});

test("E11 chiều đỏ: bỏ điều kiện nạp một lần thì phép đo đỏ «tổng gấp đôi»", async () => {
  const goc = readFileSync(TEP, "utf8");
  const hong = goc.replace("  AND NOT EXISTS (SELECT 1 FROM ai_spend)\n", "");
  assert.notEqual(hong, goc, "không tìm thấy điều kiện nạp một lần để bỏ");
  const tep = join(tam, "183-hong.sql");
  writeFileSync(tep, hong);
  await assert.rejects(apHaiLan(tep), /tổng gấp đôi/);
  await apMigration(URL_DB, LUI);
});
