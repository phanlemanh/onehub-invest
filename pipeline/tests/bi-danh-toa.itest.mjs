// bi-danh-toa.itest.mjs — DA75 bi-danh-toa-con-thieu AC-7: bước ghi PL20 với Smart City và hệ dự án con trên DB của riêng lượt.
// Chạy: bash db/db-thu.sh oneinvest_suite_bdt --chay node --test --test-concurrency=1 pipeline/tests/bi-danh-toa.itest.mjs
// DB chép từ máy thu (dữ liệu S03 thật); các ca chạy nối tiếp trên cùng DB, DB bị xoá khi lệnh kết thúc.
import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { after, before, test as testGoc } from "node:test";

import pg from "pg";

import { sqlNapLaiDayDu } from "../lib/nap-view-song.mjs";
import { TAT_CA_NGUON } from "../lib/ghep-tin-danh-muc.mjs";
import { DU_AN_GAN, HE_DU_AN_CON, docDauVao, tinhGan } from "../lib/ghep-tin-danh-muc-doc.mjs";
import { buocGhepToa } from "../lib/ghep-tin-danh-muc-ghi.mjs";
import { napDotBien } from "../scripts/bi-danh-toa/dot-bien.mjs";

const DB_URL = process.env.DATABASE_URL ?? "";
if (!/\/oneinvest_suite_[a-z0-9_]+$/.test(DB_URL)) throw new Error("bi-danh-toa.itest: cần DATABASE_URL trỏ DB của riêng lượt oneinvest_suite_*");

const mig = (t) => readFileSync(new URL(`../../db/migrations/${t}`, import.meta.url), "utf8");
let c, upiCon, dau;

// Trần thời gian: chờ khoá hay một câu quá lâu thì ca ĐỎ có tên, không treo lượt chấm (bài học GCQ2 02/12, treo 13 giờ).
const TRAN_KET_NOI = { lock_timeout: 60_000, statement_timeout: 5 * 60_000 };
const test = (ten, fn) => testGoc(ten, { timeout: 15 * 60_000 }, fn);

/** Chạy chính bước cuối lượt nạp (`buocGhepToa`, không gọi ghiGan thẳng); cảnh báo nào cũng làm ca đỏ. Trả { chen, rut } của dòng in. */
async function luot(buoc = buocGhepToa) {
  const in_ = [], canhBao = [], goc = console.log;
  console.log = (...a) => in_.push(a.join(" "));
  try { await buoc(c, { log: (m) => canhBao.push(m) }); } finally { console.log = goc; }
  assert.deepEqual(canhBao, [], "buocGhepToa in cảnh báo");
  const m = in_.join("\n").match(/^ghep-toa: .*chèn (\d+) · rút (\d+)$/m);
  assert.ok(m, `buocGhepToa không in dòng ghep-toa: ${in_.join(" | ")}`);
  return { chen: Number(m[1]), rut: Number(m[2]) };
}
// Gỡ hệ: cùng bước, chỉ đổi đầu vào «không khai dự án con nào».
const GO_HE = ["const vao = await docDauVao(client);", "const vao = await docDauVao(client, { heDuAn: {} });"];
const buocGoHe = async (...pha) => (await napDotBien("ghep-tin-danh-muc-ghi.mjs", [GO_HE, ...pha])).buocGhepToa;
const songTheoUpi = async (upis) => (await c.query(
  `SELECT id, subject_key, value, rule_id FROM field_assertions WHERE retracted_at IS NULL AND rule_id = ANY ($1::text[]) AND field = 'universal_property_id' AND value = ANY ($2::text[])`,
  [[...TAT_CA_NGUON], upis])).rows;
const song = async () => (await c.query(`SELECT id, value FROM field_assertions WHERE retracted_at IS NULL AND rule_id = ANY ($1::text[])`, [[...TAT_CA_NGUON]])).rows;

before(async () => {
  c = new pg.Client({ connectionString: DB_URL, ...TRAN_KET_NOI });
  await c.connect();
  // Cùng lối của ghep-tin-danh-muc-ghi.itest: nạp lại 113, 118, 117 giữ trục phát biểu sống trên bản chép.
  for (const t of ["113_thuoc_tinh_can_s16.sql", "118_v_s16_gia_cdt_loai_mo_ho.sql", "117_ghep_toa_tren_tin.sql"]) await c.query(await sqlNapLaiDayDu(c, mig(t)));
  await c.query(`UPDATE field_assertions SET retracted_at = now(), retract_reason = 'thu-da75-dau' WHERE retracted_at IS NULL AND rule_id = ANY ($1::text[])`, [[...TAT_CA_NGUON]]);
  // UPI của mọi toà thuộc dự án con khai trong hệ (Masteri Waterfront, Lumière Evergreen).
  const { rows } = await c.query(
    `WITH RECURSIVE con AS (SELECT id FROM asset_nodes WHERE node_type = 'project' AND slug = ANY ($1)
                            UNION ALL SELECT n.id FROM asset_nodes n JOIN con ON n.parent_id = con.id)
     SELECT b.upi FROM buildings b JOIN v_toa_nut_vung v USING (building_key) WHERE b.status = 'active' AND v.region_node_id IN (SELECT id FROM con)`,
    [Object.values(HE_DU_AN_CON).flat()]);
  upiCon = rows.map((r) => r.upi);
  const r = await luot();
  dau = { r, kq: tinhGan(await docDauVao(c)) };
});
after(async () => { await c?.end(); });

test("BDT-7: lần một ghi phát biểu toà của dự án con cho tin của dự án cha, và cho tin Smart City", async () => {
  assert.ok(upiCon.length >= 6, `cần toà của dự án con trên bản chép, có ${upiCon.length}`);
  const conDong = await songTheoUpi(upiCon);
  assert.ok(conDong.length > 0, "lần một phải có dòng trỏ toà của dự án con");
  // Dòng trỏ toà của con phải thuộc tin của DỰ ÁN CHA (tra id theo slug), với rule_id ghep-toa-chu-model hoặc ghep-toa-cot.
  const idCua = async (slugs) => new Map((await c.query(
    `SELECT slug, id::text AS id FROM asset_nodes WHERE node_type = 'project' AND slug = ANY ($1)`, [slugs])).rows.map((r) => [r.slug, r.id]));
  const cha = await idCua(Object.keys(HE_DU_AN_CON));
  const idCha = new Set(cha.values());
  assert.equal(idCha.size, Object.keys(HE_DU_AN_CON).length, "mọi dự án cha của hệ phải có trên bản chép");
  const duAnCuaBai = (sk) => dau.kq.ketQuaBai.get(String(sk).split(":")[1])?.du_an;
  const chaDong = conDong.filter((r) => idCha.has(duAnCuaBai(r.subject_key)));
  assert.ok(chaDong.length > 0, "lần một phải có dòng của tin dự án cha trỏ toà của dự án con");
  const luatLa = chaDong.filter((r) => !["ghep-toa-chu-model", "ghep-toa-cot"].includes(r.rule_id)).map((r) => r.rule_id);
  assert.deepEqual([...new Set(luatLa)], [], "dòng của tin dự án cha trỏ toà con phải mang rule_id ghep-toa-chu-model hoặc ghep-toa-cot");
  const idSc = cha.get("vinhomes-smart-city");
  assert.ok(dau.kq.dem.theo_khu[idSc] > 0, "phải có tin Smart City được gắn");
});

test("BDT-7: chạy lại lần hai không đổi dòng nào", async () => {
  const truoc = (await song()).map((x) => x.id).sort();
  assert.deepEqual(await luot(), { chen: 0, rut: 0 });
  assert.deepEqual((await song()).map((x) => x.id).sort(), truoc, "lần hai đổi tập dòng sống");
});

test("BDT-7: gỡ dự án con khỏi hệ thì lượt kế rút đúng các dòng trỏ toà của dự án con, dòng khác giữ", async () => {
  const truoc = await song();
  const con = new Set((await songTheoUpi(upiCon)).map((r) => r.id));
  const kiemHet = async () => assert.deepEqual(await songTheoUpi(upiCon), [], "dong cua du an con con song");
  // Chiều đỏ trước: chính bước ghi nhưng bỏ phần rút → dòng của dự án con còn sống, thước phải đỏ.
  await luot(await buocGoHe(["if (rutId.length) {", "if (false) {"]));
  await assert.rejects(kiemHet(), /dong cua du an con con song/);
  await luot(await buocGoHe());
  await kiemHet();
  const sau = new Set((await song()).map((r) => r.id));
  const mat = truoc.filter((r) => !con.has(r.id) && !sau.has(r.id));
  assert.deepEqual(mat.map((r) => r.id), [], "dòng không trỏ toà của dự án con không được rút");
  // Bật lại hệ: lượt kế ghi lại đủ dòng của dự án con.
  await luot();
  assert.equal((await songTheoUpi(upiCon)).length, con.size);
});

test("BDT-2 trên DB: dự án con có parent_id trỏ cha — kèm hằng hay không hằng — cho cùng danh bạ, không vào hai lần", async () => {
  const id = async (slug) => (await c.query(`SELECT id::text FROM asset_nodes WHERE node_type = 'project' AND slug = $1`, [slug])).rows[0].id;
  const cha = await id(DU_AN_GAN[0]), con = await id(HE_DU_AN_CON[DU_AN_GAN[0]][0]);
  const tom = async (opts) => {
    const d = (await docDauVao(c, opts)).danhBa.get(cha);
    const dem = (ds) => { const m = {}; for (const x of ds) m[x.k] = (m[x.k] ?? 0) + 1; return m; };
    return { vung: dem(d.mauVung), toa: dem(d.mauToa), chaCuaCon: d.cha.get(con), ten: [...d.tenToa].map(([t, k]) => [t, [...k].sort()]).sort() };
  };
  const hang = await tom({});
  assert.equal(hang.chaCuaCon, null);
  await c.query("BEGIN");
  try {
    await c.query(`UPDATE asset_nodes SET parent_id = $1::bigint WHERE id = $2::bigint`, [cha, con]);
    const caHai = await tom({});
    assert.deepEqual(caHai, hang, "hằng và parent_id cùng trỏ một con: danh bạ phải y như chỉ có hằng");
    assert.deepEqual(await tom({ heDuAn: {} }), hang, "chỉ parent_id, không hằng: danh bạ phải y như có hằng");
    for (const [k, n] of [...Object.entries(caHai.vung), ...Object.entries(caHai.toa)]) assert.equal(n, 1, `${k} vào danh bạ ${n} lần`);
  } finally { await c.query("ROLLBACK"); }
  assert.notDeepEqual(await tom({ heDuAn: {} }), hang, "đối chứng: bỏ hệ thì danh bạ phải khác");
});
