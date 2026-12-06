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
  assert.deepEqual(canhBao, [], `buocGhepToa in cảnh báo: ${canhBao.join(" | ")}`);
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

/** id nút dự án theo slug. */
const idCua = async (slug) => {
  const { rows } = await c.query(`SELECT id::text AS id FROM asset_nodes WHERE node_type = 'project' AND slug = $1`, [slug]);
  assert.equal(rows.length, 1, `bản chép phải có đúng một dự án ${slug}`);
  return rows[0].id;
};
/** Dòng mức toà ĐANG SỐNG trong field_assertions của bài thuộc tin dự án `chaId`, trỏ toà thuộc cây `gocId` (dự án hay dự án con). */
const dongToaCua = async (chaId, gocId) => (await c.query(
  `WITH RECURSIVE con AS (SELECT $2::bigint AS id UNION ALL SELECT n.id FROM asset_nodes n JOIN con ON n.parent_id = con.id),
        bai AS (SELECT DISTINCT 'S03:' || p AS sk FROM sale_offers o JOIN offer_project op USING (offer_id) CROSS JOIN LATERAL unnest(o.post_ids) p
                 WHERE o.source = 'S03' AND o.property_type = 'apartment' AND op.project_node_id = $1::bigint)
   SELECT f.subject_key, f.value, f.rule_id FROM field_assertions f JOIN bai ON bai.sk = f.subject_key
     JOIN buildings b ON b.upi = f.value AND b.status = 'active' JOIN v_toa_nut_vung v USING (building_key)
    WHERE f.retracted_at IS NULL AND f.field = 'universal_property_id' AND f.rule_id = ANY ($3::text[]) AND v.region_node_id IN (SELECT id FROM con)`,
  [chaId, gocId, [...TAT_CA_NGUON]])).rows;

/** Ba phép đếm trên dòng ĐÃ GHI, từng hệ một; mỗi hệ thiếu thì một câu đỏ riêng. Trả số dòng của từng hệ. */
async function kiemDaGhi() {
  const ra = {};
  for (const [ten, cha, goc] of [["Smart City", "vinhomes-smart-city", "vinhomes-smart-city"],
    ["OP1 ← Masteri Waterfront", DU_AN_GAN[0], HE_DU_AN_CON[DU_AN_GAN[0]][0]],
    ["Smart City ← Lumière Evergreen", "vinhomes-smart-city", HE_DU_AN_CON["vinhomes-smart-city"][0]]]) {
    const dong = await dongToaCua(await idCua(cha), await idCua(goc));
    assert.ok(dong.length > 0, `thiếu dòng ${ten}`);
    const la = [...new Set(dong.map((r) => r.rule_id))].filter((r) => !["ghep-toa-chu-model", "ghep-toa-cot", "ghep-toa-cot-chuan"].includes(r));
    assert.deepEqual(la, [], `${ten}: rule_id lạ`);
    ra[ten] = dong.length;
  }
  return ra;
}

test("BDT-7: lần một ghi phát biểu toà vào DB cho từng hệ: Smart City, OP1 ← Masteri Waterfront, Smart City ← Lumière Evergreen", async () => {
  assert.ok(upiCon.length >= 6, `cần toà của dự án con trên bản chép, có ${upiCon.length}`);
  const so = await kiemDaGhi();
  // Số dòng mức toà của tin Smart City đọc từ DB bằng đúng số bài luật tính ra (dòng ghi, không phải số trong bộ nhớ, là vế trái).
  const idSc = await idCua("vinhomes-smart-city");
  const tinh = [...dau.kq.ketQuaBai.values()].filter((x) => x.du_an === idSc && x.muc === "toa" && x.rule_id).length;
  const trongDb = new Set([...await dongToaCua(idSc, idSc), ...await dongToaCua(idSc, await idCua(HE_DU_AN_CON["vinhomes-smart-city"][0]))].map((r) => `${r.subject_key}|${r.value}`));
  assert.equal(trongDb.size, tinh,
    "số dòng Smart City trong DB khác số bài luật tính");
  console.log(`BDT-7 dòng đã ghi: ${JSON.stringify(so)}`);
});

test("BDT-7: chiều đỏ — bước ghi bỏ dòng Smart City thì thước đỏ «thiếu dòng Smart City»", async () => {
  const idSc = await idCua("vinhomes-smart-city");
  const { buocGhepToa: boSc } = await napDotBien("ghep-tin-danh-muc-ghi.mjs", [["const dong = dongPhatBieu(ketQuaBai, vao.danhBa);",
    `const dong = dongPhatBieu(new Map([...ketQuaBai].filter(([, x]) => x.du_an !== "${idSc}")), vao.danhBa);`]]);
  await luot(boSc);
  await assert.rejects(kiemDaGhi(), /thiếu dòng Smart City/);
  await luot();
  await kiemDaGhi();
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

test("BDT-2 trên DB: con khai trong hằng VÀ nằm dưới một phân khu của cha vẫn vào danh bạ đúng một lần; bỏ DISTINCT thì đỏ", async () => {
  const cha = await idCua(DU_AN_GAN[0]), con = await idCua(HE_DU_AN_CON[DU_AN_GAN[0]][0]);
  const { rows: pk } = await c.query(`SELECT id FROM asset_nodes WHERE parent_id = $1::bigint AND node_type = 'subzone' ORDER BY id LIMIT 1`, [cha]);
  assert.equal(pk.length, 1, "dự án cha phải có phân khu trên bản chép");
  const kiem = (vao) => {
    const d = vao.danhBa.get(cha), m = new Map();
    for (const x of [...d.mauVung, ...d.mauToa]) m.set(x.k, (m.get(x.k) ?? 0) + 1);
    assert.equal(m.get(con), 1, `con vào hai lần: dự án con vào danh bạ ${m.get(con)} lần`);
    for (const [k, n] of m) assert.equal(n, 1, `${k} vào danh bạ ${n} lần`);
    assert.equal(d.cha.get(con), null, "con khai trong hằng phải treo thẳng dưới cha");
  };
  const pha = await napDotBien("ghep-tin-danh-muc-doc.mjs", [["SELECT DISTINCT id::text, parent_id::text", "SELECT id::text, parent_id::text"]]);
  await c.query("BEGIN");
  try {
    await c.query(`UPDATE asset_nodes SET parent_id = $1::bigint WHERE id = $2::bigint`, [pk[0].id, con]);
    kiem(await docDauVao(c, { offerIds: [] }));
    await assert.rejects(async () => kiem(await pha.docDauVao(c, { offerIds: [] })), /con vào hai lần/);
  } finally { await c.query("ROLLBACK"); }
});

test("BDT-2 trên DB: hệ của cha không chạm danh bạ của chính dự án con — kết quả từng bài của tin dự án con không đổi", async () => {
  const slugCon = Object.values(HE_DU_AN_CON).flat(), duAnGan = [...DU_AN_GAN, ...slugCon];
  // Tin cấy cho mỗi dự án con: một bài nêu toà của chính nó, một bài nêu toà của dự án con kia. Danh bạ đọc bằng câu SQL thật.
  const chay = async (doc, heDuAn) => {
    const vao = await doc(c, { duAnGan, heDuAn });
    const id = Object.fromEntries(await Promise.all(slugCon.map(async (s) => [s, await idCua(s)])));
    for (const [i, s] of slugCon.entries()) {
      for (const [j, t] of slugCon.entries()) {
        const ten = [...(gocTen.get(t))][0], p = `thu-da75-${i}-${j}`;
        vao.tin.push({ offer_id: p, kind: "sale", property_type: "apartment", post_ids: [p], du_an: id[s] });
        vao.bai.set(p, { cot: [ten], chu: null, banDoc: null });
      }
    }
    const idCon = new Set(Object.values(id));
    return [...tinhGan(vao).ketQuaBai].filter(([, x]) => idCon.has(x.du_an)).map(([p, x]) => [p, x.muc ?? null, String(x.k ?? ""), x.ly_do ?? null]).sort();
  };
  // Tên toà chỉ có ở một dự án con, để bài nêu toà của con kia phải ra «ngoài danh bạ».
  const { rows: ten } = await c.query(
    `WITH RECURSIVE con AS (SELECT id, slug FROM asset_nodes WHERE node_type = 'project' AND slug = ANY ($1) UNION ALL SELECT n.id, con.slug FROM asset_nodes n JOIN con ON n.parent_id = con.id)
     SELECT con.slug, a.value FROM con JOIN v_toa_nut_vung v ON v.region_node_id = con.id JOIN buildings b USING (building_key)
       JOIN registry_aliases a ON a.object_key = b.building_key AND a.kind = 'ten' AND a.retired_at IS NULL WHERE b.status = 'active'`, [slugCon]);
  const gocTen = new Map(slugCon.map((s) => [s, new Set(ten.filter((r) => r.slug === s && !ten.some((q) => q.slug !== s && q.value === r.value)).map((r) => r.value).sort())]));
  for (const [s, v] of gocTen) assert.ok(v.size > 0, `${s}: cần ít nhất một tên toà riêng`);

  const tat = await chay(docDauVao, {}), bat = await chay(docDauVao, HE_DU_AN_CON);
  const cay = new Map(bat.filter(([p]) => p.startsWith("thu-da75-")).map((x) => [x[0], x]));
  assert.equal(cay.size, slugCon.length ** 2, "mọi bài cấy phải có kết quả");
  for (const i of slugCon.keys()) for (const j of slugCon.keys()) {
    assert.equal(cay.get(`thu-da75-${i}-${j}`)[1], i === j ? "toa" : null, `bài cấy ${i}-${j}: chỉ toà của chính dự án con được gắn`);
  }
  const kiem = (a, b) => assert.deepEqual(a, b, "tin dự án con đổi kết quả");
  kiem(bat, tat);
  // Chiều đỏ: hệ chạm mọi dự án thay vì chỉ dự án cha của nó.
  const pha = await napDotBien("ghep-tin-danh-muc-doc.mjs", [["[[...(heDuAn[slug] ?? [])], id]", "[Object.values(heDuAn).flat(), id]"]]);
  await assert.rejects(async () => kiem(await chay(pha.docDauVao, HE_DU_AN_CON), tat), /tin dự án con đổi kết quả/);
});

test("BDT-5 trên DB: một bài chỉ nêu dự án con không làm hỏng lượt gắn; bỏ chặn thì cả lượt lùi", async () => {
  const cha = await idCua(DU_AN_GAN[0]), con = await idCua(HE_DU_AN_CON[DU_AN_GAN[0]][0]);
  const { rows: [{ name: tenCon }] } = await c.query(`SELECT name FROM asset_nodes WHERE id = $1::bigint`, [con]);
  // Hai bài OP1 đang gắn bằng ô tên toà: bài đầu cấy thành «chỉ nêu dự án con», bài sau rút tay dòng sống để lượt phải ghi lại.
  const { rows: hai } = await c.query(
    `SELECT DISTINCT ON (f.subject_key) f.id, f.subject_key, split_part(f.subject_key, ':', 2) AS post_id FROM field_assertions f
       JOIN sale_offers o ON o.source = 'S03' AND o.property_type = 'apartment' AND f.subject_key = 'S03:' || o.post_ids[1] AND cardinality(o.post_ids) = 1
       JOIN offer_project op ON op.offer_id = o.offer_id AND op.project_node_id = $1::bigint
       JOIN field_assertions b ON b.subject_key = f.subject_key AND b.field = 'block_raw' AND b.retracted_at IS NULL
      WHERE f.retracted_at IS NULL AND f.rule_id = 'ghep-toa-cot' AND f.field = 'universal_property_id' ORDER BY f.subject_key LIMIT 2`, [cha]);
  assert.equal(hai.length, 2, "bản chép phải có hai bài OP1 gắn bằng ô tên toà");
  const [cay, thuong] = hai;
  await c.query(`INSERT INTO field_assertions (subject_key, field, value, evidence_tier, method, method_version, rule_id, evidence, observed_at)
    SELECT subject_key, field, $2, evidence_tier, method, 'thu-da75', rule_id, evidence, now() FROM field_assertions
     WHERE subject_key = $1 AND field = 'block_raw' AND retracted_at IS NULL ORDER BY id LIMIT 1`, [cay.subject_key, tenCon]);
  await c.query(`UPDATE field_assertions SET retracted_at = clock_timestamp(), retract_reason = 'thu-da75' WHERE subject_key = $1 AND field = 'block_raw'
    AND retracted_at IS NULL AND method_version IS DISTINCT FROM 'thu-da75'`, [cay.subject_key]);
  await c.query(`UPDATE stg_zalo_posts SET text = 'Bán căn hộ' WHERE post_id = $1`, [cay.post_id]);
  await c.query(`UPDATE field_assertions SET retracted_at = clock_timestamp(), retract_reason = 'thu-da75' WHERE id = $1`, [thuong.id]);
  const songCua = async (sk) => (await c.query(`SELECT field FROM field_assertions WHERE subject_key = $1 AND retracted_at IS NULL AND rule_id = ANY ($2::text[])`, [sk, [...TAT_CA_NGUON]])).rows;

  // Chiều đỏ: bản bỏ chặn (mọi nút là đích) — đúng lỗi của bản trước — cả lượt lùi, bài bình thường không được ghi.
  const { buocGhepToa: boChan } = await napDotBien("ghep-tin-danh-muc-ghi.mjs", [],
    { "ghep-tin-danh-muc-doc.mjs": [['dich: !(n.node_type === "project" || conIds.has(n.id))', "dich: true"]] });
  await assert.rejects(luot(boChan), /subzone_node_id phải là id nút phân khu/);
  assert.deepEqual(await songCua(thuong.subject_key), [], "bản bỏ chặn: cả lượt phải bị lùi");
  // Bản thật: bài cấy không có dòng nào, bài bình thường được ghi.
  await luot();
  assert.deepEqual(await songCua(cay.subject_key), [], "bài chỉ nêu dự án con không được có dòng");
  assert.equal((await songCua(thuong.subject_key)).length, 1, "bài bình thường phải được ghi");
  assert.equal(tinhGan(await docDauVao(c)).ketQuaBai.get(cay.post_id).ly_do, "du-an-con");
});
