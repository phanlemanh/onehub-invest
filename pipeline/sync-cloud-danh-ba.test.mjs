// sync-cloud-danh-ba.test.mjs — DN4 danh bạ lên cloud AC-2, AC-8: sync-cloud chở năm bảng chiếu, soát bản chiếu trước khi gửi.
// Chạy: bash db/db-thu.sh oneinvest_suite_dn4s --chay node --test --test-concurrency=1 pipeline/sync-cloud-danh-ba.test.mjs
// DB của riêng lượt (chép máy thu) + migration 173. Ca phá dựng lược đồ phủ riêng (dn4s<n>) chứa BẢNG cùng tên với view chiếu và đọc
// bằng đúng đường đọc của sync (search_path phủ trước public). Cloud là exec GIẢ (khuôn sync-cloud-gan-tin.test.mjs): trả catalog dựng
// từ catalog máy thu, ghi lại câu nạp đầu rồi dừng. Không ca nào gọi cloud thật; thông điệp không in mã hay khoá.
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { after, before, test } from "node:test";
import pg from "pg";
import { apDanhBaCloud } from "./lib/ap-danh-ba-cloud.mjs";
import { kiemBangDay } from "./lib/s16-soat.mjs";
import {
  BAN_CHIEU_MOI, BANG_TUY_CHON, COT_BAN_CHIEU, FILL, RENAME, banChieuVangMayThu, localTypes, soatBanChieu, syncOnce,
} from "./sync-cloud.mjs";

const DB = process.env.DATABASE_URL;
const coDb = { skip: DB ? false : "thiếu DATABASE_URL — chạy qua db/db-thu.sh oneinvest_suite_dn4s --chay" };
const CATCHUP = "docs/ops/cloud-schema-catchup-2026-12-16-danh-ba-api.sql";
const NAM = ["registry_buildings", ...BAN_CHIEU_MOI];
const KHOA = randomBytes(24).toString("hex");

let c;
before(async () => {
  if (!DB) return;
  if (!/\/oneinvest_suite_[a-z0-9_]+$/.test(DB)) throw new Error("DATABASE_URL phải là DB của riêng lượt oneinvest_suite_* (db/db-thu.sh --chay)");
  await apDanhBaCloud(DB);
  c = new pg.Client({ connectionString: DB, types: localTypes });
  await c.connect();
});
after(async () => { await c?.end(); });

let soPhu = 0;
/** Lược đồ phủ: mỗi mục là một BẢNG dựng bằng câu SELECT (đọc public, khoá thử đặt trong phiên dựng). */
async function dungPhu(bang) {
  const schema = `dn4s${process.pid}_${++soPhu}`;
  await c.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE; CREATE SCHEMA ${schema}`);
  await c.query("SELECT set_config('onehub.danh_ba_khoa', $1, false)", [KHOA]);
  for (const [t, sel] of Object.entries(bang)) await c.query(`CREATE TABLE ${schema}.${t} AS ${sel}`);
  return schema;
}
async function moPhu(schema) {
  const sp = schema ? `${schema},public` : "public";
  const l = new pg.Client({ connectionString: DB, types: localTypes, options: `-c search_path=${sp} -c onehub.danh_ba_khoa=${KHOA}` });
  await l.connect();
  return l;
}
async function soat(schema) {
  const l = await moPhu(schema);
  try { await soatBanChieu(l); return null; } catch (e) { return e; } finally { await l.end(); }
}

/** Cloud GIẢ: catalog cột lấy từ public của DB lượt; câu nạp staging đầu tiên ghi lại rồi ném để dừng lượt. */
// `quaStage`: nhận MỌI câu nạp (ghi dòng theo bảng vào `theoBang`) và dừng ở câu tráo — đo lượt chép trọn (E4).
function cloudGia({ quaStage = false } = {}) {
  const staged = [];
  const theoBang = new Map();
  const exec = async (sql) => {
    if (/INSERT INTO sync_stage\.rows/.test(sql)) {
      const m = sql.match(/(\$sync_[A-Za-z0-9]+\$)([\s\S]*)\1::jsonb/);
      const dong = JSON.parse(m[2]);
      staged.push(...dong);
      const tbl = sql.match(/SELECT '[^']*', '([^']+)', x FROM/)[1];
      theoBang.set(tbl, [...(theoBang.get(tbl) ?? []), ...dong]);
      if (quaStage) return [];
      throw new Error("DN4-DUNG-O-STAGE");
    }
    if (quaStage && /sync_stage\.swaps/.test(sql) && /INSERT INTO sync_stage\.swaps/.test(sql)) throw new Error("DN4-DUNG-O-SWAP");
    if (sql.includes("to_regclass('sync_stage.rows')")) return [{ r: "sync_stage.rows", s: "sync_stage.swaps" }];
    if (sql.includes("SELECT c.relname AS t, c.relkind::text AS kind")) return [...sql.matchAll(/'([a-z0-9_]+)'/g)].map((x) => ({ t: x[1], kind: "r" }));
    if (sql.includes("is_generated")) {
      const names = [...sql.matchAll(/'([a-z0-9_]+)'/g)].map((x) => x[1]);
      const { rows } = await c.query(`SELECT table_name AS t, column_name AS c FROM information_schema.columns
         WHERE table_schema = 'public' AND table_name = ANY($1) ORDER BY table_name, ordinal_position`, [names]);
      return rows.map((r) => ({ t: RENAME(r.t), c: r.c, gen: false }));
    }
    if (sql.includes("FROM pg_roles WHERE rolname = 'anon'")) return [{ n: 1 }];
    if (/to_regclass\('public\./.test(sql)) return [{ r: null }];
    return [];
  };
  return { exec, staged, theoBang };
}
async function chayLuot(schema, opts = {}) {
  const l = await moPhu(schema);
  const cg = cloudGia(opts);
  const log = [];
  let loi = null;
  try {
    await syncOnce({ local: l, exec: cg.exec, log: (s) => log.push(String(s)), fill: NAM, kieu: "tron", ghiSoBat: false });
  } catch (e) {
    loi = e;
  } finally {
    await l.end();
  }
  return { loi, staged: cg.staged, theoBang: cg.theoBang, log };
}

// ───── AC-2 (E3): danh sách bảng ─────
test("DN4-AC-2/trong-fill: bốn bảng chiếu mới đứng ngay sau registry_buildings, là bảng tuỳ chọn trỏ tệp DDL", () => {
  const i = FILL.indexOf("registry_buildings");
  assert.deepEqual(FILL.slice(i, i + 5), NAM, "DN4-AC-2 thứ tự FILL");
  for (const t of BAN_CHIEU_MOI) assert.equal(BANG_TUY_CHON.get(t), CATCHUP, `DN4-AC-2 ${t} phải là bảng tuỳ chọn trỏ ${CATCHUP}`);
  assert.equal(kiemBangDay(FILL), null, "DN4-AC-2 bảng chiếu không được trúng danh sách cấm S16");
  for (const t of ["registry_aliases", "field_assertions", "units", "buildings"]) assert.ok(!FILL.includes(t), `DN4-AC-2 ${t} không được vào FILL`);
  assert.deepEqual(Object.keys(COT_BAN_CHIEU).sort(), [...NAM].sort(), "DN4-AC-2 COT_BAN_CHIEU phủ đúng năm bảng");
});

test("DN4-AC-2/may-thu-chua-ap: máy thu chưa có view 173 → bỏ qua đúng bảng vắng", async () => {
  const gia = { query: async (_s, [ds]) => ({ rows: ds.filter((t) => t !== "registry_units").map((t) => ({ t })) }) };
  assert.deepEqual(await banChieuVangMayThu(gia), BAN_CHIEU_MOI.filter((t) => t !== "registry_units"));
  assert.deepEqual(await banChieuVangMayThu(gia, ["sale_offers"]), [], "DN4-AC-2 fill không có bảng chiếu thì không hỏi máy thu");
});

// ───── AC-2, AC-8 (E4, E9): soát bản chiếu ─────
test("DN4-AC-2/lanh: bản chiếu thật (có khoá) qua soát", coDb, async () => {
  assert.equal(await soat(null), null);
});

test("DN4-AC-2/cot-la: thêm một cột ngoài danh sách → dừng ở pha ban-chieu", coDb, async () => {
  const s = await dungPhu({ registry_units: "SELECT *, 'x'::text AS ghi_chu FROM public.registry_units LIMIT 5" });
  const e = await soat(s);
  assert.equal(e?.phase, "ban-chieu", `DN4-AC-2 cột lạ phải dừng ở ban-chieu, nhận ${e?.phase} ${e?.message}`);
  assert.match(e.message, /registry_units\.ghi_chu/);
});

test("DN4-AC-2/khoa-vang: code_hmac NULL → dừng, thông điệp không chứa giá trị", coDb, async () => {
  const s = await dungPhu({ registry_code_hashes: "SELECT NULL::text AS code_hmac, unit_code_hmac, object_key, building_key FROM public.registry_code_hashes LIMIT 3" });
  const e = await soat(s);
  assert.equal(e?.phase, "ban-chieu", `DN4-AC-2 khoá vắng phải dừng, nhận ${e?.phase}`);
  assert.match(e.message, /code_hmac: 3 dòng NULL/);
});

test("DN4-AC-2/ma-chu-ro: tên toà trùng một mã nguồn sống → dừng, không in mã", coDb, async () => {
  const { rows: [m] } = await c.query(`SELECT value FROM registry_aliases WHERE kind = 'ma_nguon' AND retired_at IS NULL ORDER BY id LIMIT 1`);
  assert.ok(m, "DN4-AC-2 tiền đề: DB lượt có mã nguồn sống");
  const s = await dungPhu({ registry_building_names: `SELECT building_key, ${c.escapeLiteral(` ${m.value.toLowerCase()} `)}::text AS name
      FROM public.registry_building_names LIMIT 1` });
  const e = await soat(s);
  assert.equal(e?.phase, "ban-chieu", `DN4-AC-2 mã chữ rõ phải dừng, nhận ${e?.phase}`);
  assert.match(e.message, /registry_building_names\.name 1 dòng/);
  assert.ok(!e.message.includes(m.value), "DN4-AC-2 thông điệp không được chứa mã");
});

test("DN4-AC-8/l4-sync: toà L4 lọt vào registry_buildings → dừng trước khi gửi", coDb, async () => {
  const s = await dungPhu({ v_toa_l4: "SELECT building_key FROM public.registry_buildings ORDER BY building_key LIMIT 1" });
  const e = await soat(s);
  assert.equal(e?.phase, "ban-chieu", `DN4-AC-8 toà L4 phải dừng, nhận ${e?.phase}`);
  assert.match(e.message, /1 toà vi phạm luật L4/);
});

// ───── Cả lượt: soát chạy trong syncOnce ─────
test("DN4-AC-2/luot: lượt sync với bản chiếu lành tới pha nạp; bản chiếu hỏng dừng ở ban-chieu, không câu nạp nào", coDb, async () => {
  const lanh = await chayLuot(await dungPhu({
    registry_buildings: "SELECT * FROM public.registry_buildings ORDER BY building_key LIMIT 3",
    registry_building_names: "SELECT * FROM public.registry_building_names ORDER BY building_key LIMIT 3",
    registry_units: "SELECT * FROM public.registry_units ORDER BY unit_key LIMIT 3",
    registry_code_hashes: "SELECT * FROM public.registry_code_hashes ORDER BY object_key LIMIT 3",
    registry_building_listing_counts: "SELECT * FROM public.registry_building_listing_counts ORDER BY building_key LIMIT 3",
  }));
  assert.ok(lanh.loi && /DN4-DUNG-O-STAGE/.test(lanh.loi.message), `DN4-AC-2 lượt lành phải tới pha nạp, dừng ở ${lanh.loi?.phase}: ${lanh.loi?.message}`);
  assert.ok(lanh.staged.length > 0, "DN4-AC-2 lượt lành có dòng nạp");
  const hong = await chayLuot(await dungPhu({ registry_code_hashes: "SELECT NULL::text AS code_hmac, unit_code_hmac, object_key, building_key FROM public.registry_code_hashes LIMIT 1" }));
  assert.equal(hong.loi?.phase, "ban-chieu", `DN4-AC-2 lượt hỏng phải dừng ở ban-chieu, nhận ${hong.loi?.phase}`);
  assert.equal(hong.staged.length, 0, "DN4-AC-2 lượt hỏng không được nạp dòng nào");
});

// ───── AC-3 (E4): chép trọn — số dòng gửi lên cloud = số dòng bảng chiếu máy thu, đúng tập khoá ─────
test("DN4-AC-3/chep-tron: registry_units, registry_code_hashes gửi đủ mọi dòng, đúng tập khoá; đối chứng bớt một dòng thì lệch", coDb, async () => {
  const phu = await dungPhu({
    registry_buildings: "SELECT * FROM public.registry_buildings ORDER BY md5(building_key) LIMIT 40",
    registry_building_names: "SELECT * FROM public.registry_building_names ORDER BY md5(building_key || name) LIMIT 40",
    registry_units: "SELECT * FROM public.registry_units ORDER BY md5(unit_key) LIMIT 700",
    registry_code_hashes: "SELECT * FROM public.registry_code_hashes ORDER BY md5(object_key || code_hmac) LIMIT 900",
    registry_building_listing_counts: "SELECT * FROM public.registry_building_listing_counts ORDER BY building_key LIMIT 40",
  });
  const r = await chayLuot(phu, { quaStage: true });
  assert.ok(r.loi && /DN4-DUNG-O-SWAP/.test(r.loi.message), `DN4-AC-3 lượt phải nạp xong và tới pha tráo, dừng ở ${r.loi?.phase}: ${r.loi?.message}`);
  for (const [t, khoa] of [["registry_units", ["unit_key"]], ["registry_code_hashes", ["code_hmac", "object_key"]]]) {
    const { rows } = await c.query(`SELECT ${khoa.join(" || '|' || ")} AS k FROM ${phu}.${t}`);
    const may = rows.map((x) => x.k).sort();
    const len = (r.theoBang.get(RENAME(t)) ?? []).map((x) => khoa.map((k) => x[k]).join("|")).sort();
    assert.ok(may.length >= 100, `DN4-AC-3 tiền đề: ${t} cần ≥ 100 dòng, có ${may.length}`);
    assert.equal(len.length, may.length, `DN4-AC-3 ${t}: gửi ${len.length} dòng ≠ máy thu ${may.length}`);
    assert.deepEqual(len, may, `DN4-AC-3 ${t}: tập khoá gửi lên khác tập khoá máy thu`);
    // Đối chứng cùng dữ liệu: bớt một dòng phía gửi thì phép so phải đỏ.
    assert.notDeepEqual(len.slice(1), may, `DN4-AC-3 ${t} chiều đỏ: bớt một dòng mà phép so vẫn bằng`);
  }
});
