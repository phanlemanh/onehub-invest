// so-that.mjs — gọi qua so-that.sh, trên DB của riêng lượt (DATABASE_URL do db-thu.sh --chay đặt). Kỳ vọng viết tay theo sổ thật 27/12; chỉ in số đếm.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { COT_XUAT_XU, xuatXu } from "../../../pipeline/lib/xuat-xu-nhan.mjs";

const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const pg = createRequire(path.join(GOC, "pipeline/package.json"))("pg");
const url = process.env.DATABASE_URL ?? "";
if (!/\/oneinvest_suite_[a-z0-9_]+(\?|$)/.test(url)) { console.error("so-that: chỉ chạy trên DB của riêng lượt"); process.exit(2); }
const MAY = 564, NGUOI = 134, CO_GIO = 105;

const c = new pg.Client({ connectionString: url });
await c.connect();
const mot = async (sql) => (await c.query(sql)).rows[0];
const chaySql = (tep) => c.query(readFileSync(path.join(GOC, "db/migrations", tep), "utf8"));
const luocDo = async () => JSON.stringify(await Promise.all([
  "SELECT table_name, column_name, data_type, is_nullable, column_default FROM information_schema.columns WHERE table_schema = 'public' AND table_name LIKE 'eval_label%' ORDER BY 1, 2",
  "SELECT conrelid::regclass::text AS bang, conname, pg_get_constraintdef(oid) AS d FROM pg_constraint WHERE conrelid::regclass::text LIKE 'eval_label%' ORDER BY 1, 2",
  "SELECT indexname, indexdef FROM pg_indexes WHERE schemaname = 'public' AND tablename LIKE 'eval_label%' ORDER BY 1",
  "SELECT viewname, definition FROM pg_views WHERE schemaname = 'public' AND viewname LIKE 'eval_label%' ORDER BY 1",
].map(async (s) => (await c.query(s)).rows)));
const cotCu = () => mot(`SELECT count(*)::int AS n, count(DISTINCT item_id)::int AS the, md5(coalesce(string_agg(md5(jsonb_build_array(id, item_id, labeler_id, field, value, not_stated,
  basis, labeled_at)::text), '' ORDER BY id), '')) AS bam FROM eval_labels`);
const ghi = () => {
  const r = spawnSync(process.execPath, [path.join(GOC, "pipeline/label-xuat-xu-ghi.mjs"), "--tep", process.env.NB2_TEP_RUT_GON, "--bam", process.env.NB2_BAM_RUT_GON, "--ghi"], { encoding: "utf8", env: { ...process.env, DATABASE_URL: url } });
  assert.equal(r.status, 0, `lệnh ghi dừng: ${r.stderr}`);
  return r.stdout.trim();
};

let ma = 0;
try {
  // Bản chép lấy sau ngày áp thật thì đã có 188: lùi về trước đã.
  if ((await mot("SELECT to_regclass('eval_label_batches') IS NOT NULL AS co")).co) await chaySql("lui/lui-188.sql");
  const ld0 = await luocDo(), cu0 = await cotCu();
  console.log(`trước khi áp: ${cu0.the} thẻ có nhãn, ${cu0.n} dòng nhãn`);
  await chaySql("188_xuat_xu_nhan.sql");
  const lan1 = ghi();
  console.log(lan1);
  assert.match(lan1, new RegExp(`máy lưu ${MAY} thẻ · người lưu ${NGUOI} thẻ · không rõ ${cu0.the - MAY - NGUOI} thẻ · [1-9]\\d* dòng đổi`), "số thẻ theo người lưu");
  const gio = await mot(`SELECT count(DISTINCT item_id) FILTER (WHERE saved_by = 'machine' AND reviewed_at IS NOT NULL)::int AS may_co, count(DISTINCT item_id) FILTER (WHERE saved_by = 'machine' AND reviewed_at IS NULL)::int AS may_rong,
    count(DISTINCT item_id) FILTER (WHERE saved_by = 'human' AND reviewed_at = labeled_at)::int AS nguoi_bang, count(*) FILTER (WHERE saved_by = 'human' AND reviewed_at IS DISTINCT FROM labeled_at)::int AS nguoi_lech,
    count(*) FILTER (WHERE autonomy_level IS NOT NULL OR batch_id IS NOT NULL)::int AS nac_hay_lo FROM eval_labels WHERE provenance_basis = 'ledger'`);
  console.log(`giờ duyệt: máy có ${gio.may_co}, máy rỗng ${gio.may_rong}, người bằng giờ lưu ${gio.nguoi_bang}`);
  assert.deepEqual(gio, { may_co: CO_GIO, may_rong: MAY - CO_GIO, nguoi_bang: NGUOI, nguoi_lech: 0, nac_hay_lo: 0 });
  const mu = (await c.query(`SELECT ${COT_XUAT_XU} FROM eval_labels l WHERE provenance_basis = 'ledger'`)).rows.filter((d) => xuatXu(d) === "human_blind").length;
  assert.equal(mu, 0, "thẻ có trong sổ mà ra nhãn người gắn mù");
  assert.deepEqual(await cotCu(), cu0, "cột cũ của nhãn đổi");
  const lan2 = ghi();
  assert.match(lan2, / · 0 dòng đổi$/, "chạy lần hai còn đổi dòng");
  await chaySql("lui/lui-188.sql");
  assert.equal(await luocDo(), ld0, "lùi không trả đúng lược đồ trước khi áp");
  assert.deepEqual(await cotCu(), cu0, "lùi làm đổi nhãn cũ");
  console.log("cột cũ không đổi, chạy lần hai 0 dòng đổi, lùi về đúng lược đồ cũ: ĐẠT");
} catch (e) {
  console.error(`so-that: ĐỎ — ${e.message}`);
  ma = 1;
} finally {
  await c.end();
}
process.exit(ma);
