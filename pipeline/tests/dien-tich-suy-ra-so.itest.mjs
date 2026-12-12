// dien-tich-suy-ra-so.itest.mjs — HT64 sync-khong-ket-vi-dai (E1, E7, E10, E11): sổ `dtsr:dai` của bước dải và rào tụt đọc sổ ấy.
// Chạy trong cụm PostGIS dùng một lần, DB trống từ migration, CÙNG lệnh với ca GC2 (tệp này chạy trước):
//   bash db/db-thu.sh oneinvest_suite_ht64 --chay-trong node --test --test-concurrency=1 pipeline/tests/dien-tich-suy-ra-so.itest.mjs pipeline/tests/dien-tich-suy-ra.itest.mjs
// Dữ liệu cấy như ca GC2 (tin qua sale_offer_records, ghép toà bằng bộ ghi PL20); dòng sổ KHÔNG viết tay — chỉ do ghiDai sinh.
// Fixture nhỏ nên ca cần phán ô truyền toiThieuMuc 1 và ngưỡng đặt quanh tỉ lệ thật đo bằng thuNguoc (thay cho đổi mẫu): cùng một
// phép so tỉ lệ với ngưỡng, cùng sổ thật giữa hai lượt. `after` cho tin cấy nghỉ và rút dải, xoá sổ — ca GC2 chạy sau không thấy gì.
import { strict as assert } from "node:assert";
import { after, before, test } from "node:test";
import pg from "pg";

import { buocDienTichSuyRa, ghiDai, HANH_DONG_SO, LY_DO_CHAN, thuNguoc } from "../lib/dien-tich-suy-ra.mjs";
import { ghiGan as ghiGanToa } from "../lib/ghep-tin-danh-muc-ghi.mjs";
import { docSoCo, shrinkVerdict } from "../sync-cloud.mjs";

const DB_URL = process.env.DATABASE_URL ?? "";
const TRONG_CUM = !!process.env.DB_THU_CONTAINER && /\/oneinvest_suite_[a-z0-9_]+$/.test(DB_URL);
const t = (ten, fn) => test(ten, { skip: !TRONG_CUM && "chỉ chạy dưới db/db-thu.sh oneinvest_suite_ht64 --chay-trong" }, fn);

let c;
const CROCK = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
let dem = 0;
const khoa = (tien) => `${tien}_${String(++dem).padStart(26, "0").split("").map((d) => CROCK[Number(d)]).join("")}`;
const toaRows = new Map();
let soTin = 0;
let toaKey;
const O = "sale:toa"; // ô được phán trong các ca

async function tin({ pn = 2, a = null } = {}) {
  const i = ++soTin;
  const x = { offer_id: `ht64-${i}`, post: `ht64p${i}` };
  await c.query(`INSERT INTO sale_offer_records (offer_id, kind, first_seen, last_seen, source, property_type, bedrooms, area_m2, post_ids)
                 VALUES ($1, 'sale', now(), now(), 'S03', 'apartment', $2, $3, ARRAY[$4])`, [x.offer_id, pn, a, x.post]);
  toaRows.set(x.post, { subject_key: `S03:${x.post}`, field: "universal_property_id", value: `urn:onehub:upi:1:VN:VN-HN:${toaKey}`,
    evidence_tier: "inferred", method: "e1_rule", method_version: "ghep-toa@1", rule_id: "ghep-toa-cot", evidence: {} });
  await ghiGanToa(c, [...toaRows.values()]);
  return x;
}
const soDong = async () => (await c.query("SELECT count(*)::int AS n FROM ops_audit WHERE action = $1", [HANH_DONG_SO])).rows[0].n;
const moiNhat = async () => (await c.query("SELECT detail FROM ops_audit WHERE action = $1 ORDER BY at DESC, id DESC LIMIT 1", [HANH_DONG_SO])).rows[0]?.detail;
const demView = async () => (await c.query("SELECT count(*)::int AS n FROM offer_area_band")).rows[0].n;
const demViewToa = async () => (await c.query("SELECT count(*)::int AS n FROM offer_area_band WHERE muc = 'toa' AND offer_id LIKE 'ht64-%'")).rows[0].n;
const xoaSo = () => c.query("DELETE FROM ops_audit WHERE action = $1", [HANH_DONG_SO]);
/** Tỉ lệ trúng thật của ô sale:toa trong fixture, đo bằng chính câu thử ngược. */
async function tiLe() {
  const r = (await thuNguoc(c)).bang.find((b) => `${b.kind}:${b.muc}` === O);
  assert.ok(r && Number(r.n_thu) > 0, `fixture không có ô ${O} trong thử ngược`);
  return Number(r.trung) / Number(r.n_thu);
}
const phan = (nguong, extra = {}) => ({ write: true, toiThieuMuc: 1, nguong, ...extra });

before(async () => {
  if (!TRONG_CUM) return;
  c = new pg.Client({ connectionString: DB_URL });
  await c.connect();
  const { rows: [p] } = await c.query(`INSERT INTO asset_nodes (node_type, name, slug, parent_id) VALUES ('project', 'du-an-ht64', 'du-an-ht64', NULL) RETURNING id`);
  toaKey = khoa("bld");
  await c.query(`INSERT INTO buildings (building_key, region_node_id, upi, iso_region, catalog_tier) VALUES ($1, $2, $3, 'VN-HN', 'xac_minh')`,
    [toaKey, p.id, `urn:onehub:upi:1:VN:VN-HN:${toaKey}`]);
  // Toà, 2 PN: 8 tin có số (một tin lệch để tỉ lệ trúng < 1) + 6 tin đích không số → dải toà phát cho 6 tin.
  for (const a of [50, 52, 55, 56, 58, 60, 62, 90]) await tin({ a });
  for (let i = 0; i < 6; i++) await tin({});
});
after(async () => {
  if (!c) return;
  // Rào chỉ-thêm của field_assertions (045/059) đòi lý do rút; c.end() đứng trong finally để lỗi dọn không giữ tiến trình treo.
  try {
    await c.query("UPDATE sale_offer_records SET retired_at = now() WHERE offer_id LIKE 'ht64-%'");
    await c.query("UPDATE field_assertions SET retracted_at = now(), retract_reason = 'thu-ht64-don' WHERE retracted_at IS NULL AND subject_key LIKE 'S03:ht64p%'");
    await xoaSo();
  } finally {
    await c.end();
  }
});

test("HT64-AC-0 chạy trong cụm dùng một lần", () => {
  assert.ok(TRONG_CUM, "chạy bằng bash db/db-thu.sh oneinvest_suite_ht64 --chay-trong …");
});

t("HT64-AC-1/mot-dong: một lượt --write → đúng một dòng sổ, remaining = count view đọc độc lập sau commit, đủ khoá detail", async () => {
  const r0 = await tiLe();
  const truoc = await soDong();
  const r = await ghiDai(c, phan(r0 + 0.005, { runId: "ht64-e1" }));
  assert.equal(await soDong(), truoc + 1);
  const d = await moiNhat();
  assert.equal(d.remaining, await demView(), "remaining lệch count view sau commit");
  assert.equal(d.remaining, r.remaining);
  assert.equal(d.luat, "B");
  assert.equal(d.run_id, "ht64-e1");
  assert.ok(Array.isArray(d.bang) && d.bang.some((b) => `${b.kind}:${b.muc}` === O), "detail.bang thiếu bảng thử ngược");
  assert.deepEqual(d.chan.map((x) => x.o), [O]);
  for (const x of d.chan) assert.ok(Object.values(LY_DO_CHAN).includes(x.ly_do), `lý do lạ ${x.ly_do}`);
  assert.equal(d.chan[0].ly_do, LY_DO_CHAN.duoi);
});

t("HT64-AC-1/kho-va-khong-doi: chạy khô không ghi sổ; --write không đổi dải vẫn ghi đúng một dòng", async () => {
  const r0 = await tiLe();
  const n = await soDong();
  await ghiDai(c, { ...phan(r0 + 0.005), write: false });
  assert.equal(await soDong(), n, "chạy khô ghi sổ");
  const r = await ghiDai(c, phan(r0 + 0.005));
  assert.deepEqual([r.chen, r.rut], [0, 0], "lượt này phải không đổi dải");
  assert.equal(await soDong(), n + 1);
});

t("HT64-AC-1/rollback: lượt ghi khác giữ khoá → ghiDai ném, không thêm dòng sổ", async () => {
  const n = await soDong();
  const khac = new pg.Client({ connectionString: DB_URL });
  await khac.connect();
  try {
    await khac.query("BEGIN");
    await khac.query("SELECT pg_advisory_xact_lock(hashtext('dien-tich-suy-ra'))");
    await assert.rejects(ghiDai(c, phan(0)), /lượt ghi dải khác đang chạy/);
  } finally {
    await khac.query("ROLLBACK");
    await khac.end();
  }
  assert.equal(await soDong(), n);
  assert.equal((await c.query("SELECT 1 AS ok")).rows[0].ok, 1);
});

t("HT64-AC-4/dau-cuoi: chặn → vùng đệm đọc từ sổ thật → mở; chiều đỏ xoá sổ thì lượt hai phát", async () => {
  const r0 = await tiLe();
  await xoaSo();
  await ghiDai(c, phan(r0 + 0.005));                          // lượt một: tỉ lệ dưới ngưỡng → chặn
  assert.deepEqual((await moiNhat()).chan.map((x) => [x.o, x.ly_do]), [[O, LY_DO_CHAN.duoi]]);
  assert.equal(await demViewToa(), 0, "ô bị chặn mà view còn dải toà");
  await ghiDai(c, phan(r0 - 0.005));                          // lượt hai: ngưỡng ≤ tỉ lệ < ngưỡng + 2 điểm → giữ chặn
  assert.deepEqual((await moiNhat()).chan.map((x) => [x.o, x.ly_do]), [[O, LY_DO_CHAN.dem]]);
  assert.equal(await demViewToa(), 0, "vùng đệm mà view có dải toà");
  await ghiDai(c, phan(r0 - 0.03));                           // lượt ba: tỉ lệ ≥ ngưỡng + 2 điểm → mở
  assert.deepEqual((await moiNhat()).chan, []);
  assert.ok((await demViewToa()) > 0, "ô mở mà view không có dải toà");
  // Chiều đỏ trên cùng fixture: lượt một chặn, xoá sổ, lượt hai cùng ngưỡng vùng đệm → ô phát (không còn gì để nhớ).
  await ghiDai(c, phan(r0 + 0.005));
  await xoaSo();
  await ghiDai(c, phan(r0 - 0.005));
  assert.deepEqual((await moiNhat()).chan, [], "không sổ mà vẫn giữ vùng đệm — trạng thái không đến từ sổ");
  assert.ok((await demViewToa()) > 0);
});

t("HT64-AC-7/dong-log: dòng log nêu luật, ô, lý do, trúng/thử, ô chưa đủ mẫu, còn N dòng = count view", async () => {
  const r0 = await tiLe();
  await xoaSo();
  const log = [];
  const r = await buocDienTichSuyRa(c, { log: (s) => log.push(s), toiThieuMuc: 1, nguong: r0 + 0.005 });
  assert.ok(r);
  const dong = log.find((s) => s.includes("luật"));
  assert.match(dong, /^dien-tich-suy-ra: luật B, vùng đệm 2 điểm; ô bị chặn \(dưới ngưỡng 80 %\): sale:toa \d+\/\d+ \(duoi-nguong\); ô chưa đủ mẫu: (không|[a-z_:, ]+); còn \d+ dòng offer_area_band$/);
  assert.equal(Number(dong.match(/còn (\d+) dòng/)[1]), await demView());
  // Không ô nào bị chặn (ngưỡng mặc định, fixture dưới 30 tin thử): «không ô nào bị chặn» và ô nhỏ được liệt kê.
  const log2 = [];
  await xoaSo();
  await buocDienTichSuyRa(c, { log: (s) => log2.push(s) });
  assert.match(log2.find((s) => s.includes("luật")), /luật B, vùng đệm 2 điểm; không ô nào bị chặn; ô chưa đủ mẫu: [^;]*sale:toa[^;]*; còn \d+ dòng offer_area_band$/);
  assert.match(log2.at(-1), /^dien-tich-suy-ra: chèn \d+, rút \d+/, "dòng chèn/rút của GC2-AC-8 phải còn là dòng cuối");
});

t("HT64-AC-2/dau-cuoi: hai lượt ghi thật làm view co dưới 50 % → câu tải sổ của sync + shrinkVerdict cho qua; xoá sổ lượt hai → dừng", async () => {
  const r0 = await tiLe();
  await xoaSo();
  await ghiDai(c, phan(r0 - 0.03));                           // lượt một: ô phát, view đủ
  const L1 = await demView();
  await ghiDai(c, phan(r0 + 0.005));                          // lượt hai: ô bị chặn, view co
  const L2 = await demView();
  assert.ok(L1 > 0 && L2 < 0.5 * L1, `fixture phải co dưới 50 %: ${L1} → ${L2}`);
  const v = shrinkVerdict({ table: "offer_area_band", local: L2, cloud: L1, audits: await docSoCo(c), now: new Date() });
  assert.equal(v.ok, true, v.reason);
  assert.match(v.reason, /có sổ dtsr:dai mới nhất/);
  // Chiều đỏ: xoá dòng sổ lượt hai — dòng còn lại (lượt một, remaining L1) không giải thích được L2.
  await c.query("DELETE FROM ops_audit WHERE id = (SELECT id FROM ops_audit WHERE action = $1 ORDER BY at DESC, id DESC LIMIT 1)", [HANH_DONG_SO]);
  const v2 = shrinkVerdict({ table: "offer_area_band", local: L2, cloud: L1, audits: await docSoCo(c), now: new Date() });
  assert.equal(v2.ok, false);
  assert.match(v2.reason, /local tụt offer_area_band/);
});
