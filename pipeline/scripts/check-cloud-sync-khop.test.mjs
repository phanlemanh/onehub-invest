// HT107 AC-8: thước của bộ soát đồng bộ cloud còn khớp đường đẩy. Bộ soát chỉ chạy trên M5 nên lệch thì phải đỏ ở đây, ngay trong PR gây lệch.
// Năm phép, mỗi phép kèm một bản phá. Cần một DB có lược đồ từ migration (npm test và CI đều có), không cần dữ liệu; chỉ đọc.
// Chạy riêng: bash db/db-thu.sh oneinvest_suite_ht107k --chay-trong node --test pipeline/scripts/check-cloud-sync-khop.test.mjs
import assert from "node:assert/strict";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import pg from "pg";
import { BAN_GHI, BANG_THONG_KE, cauCoHan, cayTepNap, FK_BO, kemThongKe, moKhoiTrao, QUAN_HE_DOC_THEM, quanHeDoc, tachCauTrao, tepLenhBang, TRIGGER_BO, VANG_CO_CHU_Y } from "../lib/check-cloud-sync-khai.mjs";
import { BANG_TUY_CHON, buildSwapSql, FILL, planTables, RENAME } from "../sync-cloud.mjs";
import { localDbUrl } from "./capture-ops-facts.mjs";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "../..");
const KHAI = "pipeline/lib/check-cloud-sync-khai.mjs";
const DAY = "pipeline/sync-cloud.mjs";
const doc = (f) => readFileSync(path.join(ROOT, f), "utf8");

test("tệp nạp: mọi tệp mà đường đẩy nạp đều lần ra được, nên bản sao đột biến không thiếu tệp", () => {
  const cay = cayTepNap(ROOT, [DAY]);
  const nap = [...doc(DAY).matchAll(/^import .* from "\.\/([^"]+)"/gm)].map((m) => `pipeline/${m[1]}`);
  assert.ok(nap.length > 5);
  assert.deepEqual(nap.filter((f) => !cay.includes(f)), []);
  // Bản phá: thêm một lệnh nạp thì cây có tệp mới; tệp ấy vắng thì gọi tên.
  const tam = mkdtempSync(path.join(tmpdir(), "ccs-khop-"));
  try {
    for (const f of cay) { mkdirSync(path.dirname(path.join(tam, f)), { recursive: true }); cpSync(path.join(ROOT, f), path.join(tam, f)); }
    writeFileSync(path.join(tam, DAY), `import "./tep-moi.mjs";\n${doc(DAY)}`);
    assert.throws(() => cayTepNap(tam, [DAY]), /pipeline\/sync-cloud\.mjs nạp tệp không có: pipeline\/tep-moi\.mjs/);
    writeFileSync(path.join(tam, "pipeline/tep-moi.mjs"), "");
    assert.deepEqual(cayTepNap(tam, [DAY]).filter((f) => !cay.includes(f)), ["pipeline/tep-moi.mjs"]);
  } finally {
    rmSync(tam, { recursive: true, force: true });
  }
});

/** Bảng nào của kế hoạch tráo không có câu chèn mở ra được từ khối tráo. */
function bangKhongMo(sql, bang) {
  const khoi = tachCauTrao(sql).filter((x) => x.startsWith("DO $chk$"));
  assert.equal(khoi.length, 1, `đúng một khối tráo — đổi hình thì sửa tachCauTrao, moKhoiTrao ở ${KHAI}`);
  const cau = moKhoiTrao(khoi[0]);
  return bang.filter((t) => !cau.some((x) => x.startsWith(`INSERT INTO public."${t}" `)) || !cau.some((x) => x.startsWith(`DELETE FROM public."${t}"`)));
}
test("khối tráo: đối chứng của ca atomic, fail mở được câu xoá và câu chèn của mọi bảng", () => {
  const bang = FILL.map(RENAME);
  const plan = planTables({ fill: bang, fks: [{ src: "ngoai_fill", dst: "areas" }], pks: { areas: ["id"] } });
  const sql = buildSwapSql({ runId: "khop", readAt: "2026-12-01T00:00:00Z", plan, counts: {}, columns: Object.fromEntries(bang.map((t) => [t, ["id", "ten"]])), pause: 1 });
  assert.deepEqual(bangKhongMo(sql, bang), []);
  // Bản phá: câu chèn đổi hình trong khối thì phép mở ném, gọi tên khối và tệp phải sửa.
  assert.throws(() => bangKhongMo(sql.replaceAll("  INSERT INTO public.", "  EXECUTE $x$INSERT INTO public."), bang), new RegExp(`khối tráo đổi hình.*${KHAI}`));
});

/** Bảng của BANG_THONG_KE mà câu chèn mở từ khối tráo không nhận được ANALYZE đi kèm. */
const thieuThongKe = (sql) => {
  const cau = moKhoiTrao(tachCauTrao(sql).find((x) => x.startsWith("DO $chk$"))).map(kemThongKe);
  return BANG_THONG_KE.filter((t) => cau.filter((x) => x.startsWith(`INSERT INTO public."${t}" `) && x.endsWith(`;\nANALYZE public."${t}";`)).length !== 1);
};
test("thống kê: bản cấy tráo từng câu cập nhật thống kê ngay trong câu chèn của ba bảng mà luồng đọc đếm qua view", () => {
  const sql = buildSwapSql({ runId: "khop", readAt: "2026-12-01T00:00:00Z", plan: planTables({ fill: FILL.map(RENAME), fks: [], pks: {} }), counts: {}, columns: Object.fromEntries(FILL.map((t) => [RENAME(t), ["id", "ten"]])), pause: 1 });
  assert.deepEqual(thieuThongKe(sql), []);
  // Bản phá: đường đẩy đổi lối viết tên bảng thì gọi tên bảng mất thống kê.
  assert.deepEqual(thieuThongKe(sql.replace('INSERT INTO public."properties" ', 'INSERT INTO public.properties ')), ["properties"]);
});
test("câu có hạn: DB thật cắt đúng hạn và lỗi nói TREO, không chờ tới trần của ca", async () => {
  const c = new pg.Client({ connectionString: process.env.DATABASE_URL ?? localDbUrl() });
  await c.connect();
  try {
    await assert.rejects(cauCoHan(c, "SELECT pg_sleep(20)", 0.3, "câu đếm"), /TREO: câu đếm chạy quá 0\.3 giây/);
    assert.equal((await cauCoHan(c, "SELECT 1 AS n", 5, "câu đếm")).rows[0].n, 1);
  } finally {
    await c.end();
  }
});

/** Quan hệ mà đường đẩy đọc nhưng DB mô phỏng không dựng và cũng không khai là vắng có chủ ý. */
const docNgoai = (tep) => Object.entries(tep).flatMap(([f, chu]) => quanHeDoc(chu)
  .filter((t) => !FILL.includes(t) && !QUAN_HE_DOC_THEM.includes(t) && !Object.values(BAN_GHI).includes(t) && !Object.hasOwn(VANG_CO_CHU_Y, t))
  .map((t) => `${f} đọc ${t}: khai ở QUAN_HE_DOC_THEM hay VANG_CO_CHU_Y của ${KHAI}`));
test("quan hệ đọc: đường đẩy chỉ đọc bảng mà bộ soát dựng, hoặc bảng đã khai là vắng có chủ ý", () => {
  const tep = Object.fromEntries(cayTepNap(ROOT, [DAY]).map((f) => [f, doc(f)]));
  assert.deepEqual(docNgoai(tep), []);
  assert.deepEqual(docNgoai({ ...tep, [DAY]: `${tep[DAY]}\nawait local.query("SELECT count(*) FROM bang_moi_doc");` }),
    [`${DAY} đọc bang_moi_doc: khai ở QUAN_HE_DOC_THEM hay VANG_CO_CHU_Y của ${KHAI}`]);
  // Tên bọc nháy hay bọc bằng hàm q() cũng phải thấy: sync-cloud.mjs viết nhiều câu đọc theo lối q("tên").
  for (const ten of ['public."bang_moi_doc"', '"bang_moi_doc"', '${q("bang_moi_doc")}', 'public.${q("bang_moi_doc")}', "${q('bang_moi_doc')}"])
    assert.deepEqual(docNgoai({ [DAY]: `x(\`SELECT 1 FROM ${ten} b\`)` }), [`${DAY} đọc bang_moi_doc: khai ở QUAN_HE_DOC_THEM hay VANG_CO_CHU_Y của ${KHAI}`], ten);
});

/** Bảng gửi cloud không có trong danh mục cloud đã ghim (HT47) mà cũng không khai tệp lệnh tạo nó. */
const GHIM = new Set(JSON.parse(doc("_acceptance/sync-cloud-swap-vuot-tran-cong-mgmt/probes/catalog-cloud.json")).bang.map((b) => b.bang));
const bangKhongKhai = (fill, khai, tao) => fill.map(RENAME).filter((t) => !GHIM.has(t) && !(khai.has(t) && tao[t]?.includes(khai.get(t))))
  .map((t) => `${t}: gửi cloud mà không khai tệp lệnh tạo bảng ở BANG_TUY_CHON của ${DAY}`);
test("bảng gửi cloud: bảng thêm sau danh mục ghim phải khai tệp lệnh, và tệp ấy tạo đúng bảng", () => {
  const tao = tepLenhBang(ROOT);
  assert.deepEqual(bangKhongKhai(FILL, BANG_TUY_CHON, tao), []);
  const cau = (t) => [`${t}: gửi cloud mà không khai tệp lệnh tạo bảng ở BANG_TUY_CHON của ${DAY}`];
  assert.deepEqual(bangKhongKhai([...FILL, "bang_moi_gui"], BANG_TUY_CHON, tao), cau("bang_moi_gui"));
  assert.deepEqual(bangKhongKhai([...FILL, "bang_moi_gui"], new Map([...BANG_TUY_CHON, ["bang_moi_gui", BANG_TUY_CHON.get("media_public")]]), tao), cau("bang_moi_gui"));
});

test("trigger, khoá ngoại: bảng mà bộ soát dựng không có trigger hay khoá ngoại ra ngoài nào chưa khai", async () => {
  const url = process.env.DATABASE_URL ?? localDbUrl();
  const c = new pg.Client({ connectionString: url });
  await c.connect();
  const bang = [...FILL, ...QUAN_HE_DOC_THEM].map((t) => BAN_GHI[t] ?? t);
  const la = async () => {
    const trg = (await c.query(`SELECT c.relname || '.' || t.tgname AS x FROM pg_trigger t JOIN pg_class c ON c.oid = t.tgrelid
      WHERE NOT t.tgisinternal AND c.relnamespace = 'public'::regnamespace AND c.relname = ANY ($1) ORDER BY 1`, [bang])).rows.map((r) => r.x);
    const fk = (await c.query(`SELECT s.relname || '.' || (SELECT string_agg(a.attname, ', ' ORDER BY k.i) FROM unnest(o.conkey) WITH ORDINALITY k (n, i)
        JOIN pg_attribute a ON a.attrelid = o.conrelid AND a.attnum = k.n) || ' -> ' || d.relname AS x
      FROM pg_constraint o JOIN pg_class s ON s.oid = o.conrelid JOIN pg_class d ON d.oid = o.confrelid
      WHERE o.contype = 'f' AND s.relnamespace = 'public'::regnamespace AND s.relname = ANY ($1) AND NOT d.relname = ANY ($1) ORDER BY 1`, [bang])).rows.map((r) => r.x);
    return { so: trg.length, la: [...trg.filter((x) => !TRIGGER_BO.includes(x)).map((x) => `trigger ${x}: khai ở TRIGGER_BO của ${KHAI}`),
      ...fk.filter((x) => !FK_BO.includes(x)).map((x) => `khoá ngoại ${x}: khai ở FK_BO của ${KHAI}`)] };
  };
  try {
    const nay = await la();
    assert.ok(nay.so >= 3, "tiền đề: DB có trigger lịch sử giá (migration 059)");
    assert.deepEqual(nay.la, []);
    // Bản phá, trong giao dịch lùi lại; chỉ trên DB dùng một lần.
    if (!/\/oneinvest_suite_\w+$/.test(url) && !process.env.CI) return;
    await c.query("BEGIN");
    await c.query(`CREATE FUNCTION ccs_khop_fn() RETURNS trigger LANGUAGE plpgsql AS 'BEGIN RETURN NEW; END';
      CREATE TRIGGER ccs_khop_trg BEFORE INSERT ON area_sources FOR EACH ROW EXECUTE FUNCTION ccs_khop_fn();
      CREATE TABLE ccs_khop_ngoai (id int PRIMARY KEY);
      ALTER TABLE area_sources ADD COLUMN ccs_khop_id int REFERENCES ccs_khop_ngoai (id);`);
    assert.deepEqual((await la()).la, [`trigger area_sources.ccs_khop_trg: khai ở TRIGGER_BO của ${KHAI}`, `khoá ngoại area_sources.ccs_khop_id -> ccs_khop_ngoai: khai ở FK_BO của ${KHAI}`]);
  } finally {
    await c.query("ROLLBACK").catch(() => {});
    await c.end();
  }
});
