// sync-cloud-danh-ba-nguoi.test.mjs — NG5 danh-ba-nguoi-len-cloud E2 (AC-2), E3 (AC-3), E4 (AC-4): sáu bảng Người lên cloud.
// Chạy: bash db/db-thu.sh oneinvest_suite_ng5s --chay node --test --test-concurrency=1 pipeline/sync-cloud-danh-ba-nguoi.test.mjs
// DB của riêng lượt (chép máy thu) + migration 177. Máy thu: lược đồ phủ ng5s<pid>_<n> chứa BẢNG cùng tên với bảng Người, đọc bằng đúng
// đường đọc của sync (search_path phủ trước public); dòng cấy viết tay, khoá thử. Cloud của E2, E3: exec GIẢ (khuôn
// sync-cloud-danh-ba.test.mjs) trả catalog dựng từ public lọc theo CLOUD_ALLOW, ghi lại mọi câu nạp rồi dừng ở câu tráo. Cloud của E4:
// lược đồ thật ng5c<pid> trên DB lượt, exec đổi «public» thành tên lược đồ; mỗi ca trong BEGIN … ROLLBACK.
// Không ca nào gọi cloud thật. Thông điệp không in tên nguồn, tên người hay SĐT thật — chỉ mã và số đếm.
import assert from "node:assert/strict";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { after, before, test } from "node:test";
import pg from "pg";

import { findSourceNames, nameVariants } from "./lib/mask-source-names.mjs";
import { docSourceNameEntries } from "./lib/source-name-entries.mjs";
import {
  BANG_NGUOI, BANG_TUY_CHON, CLOUD_ALLOW, DDL_NGUOI, FILL, LOCAL_ONLY_ROWS, MAU_COT_CAM_RE, MIGRATION_PARTY_ALIASES, NHANH_COT_CAM, RENAME,
  leakGate, localReadSql, localTypes, piiColumnLeaks, syncOnce,
} from "./sync-cloud.mjs";

const DB = process.env.DATABASE_URL;
const coDb = { skip: DB ? false : "thiếu DATABASE_URL — chạy qua db/db-thu.sh oneinvest_suite_ng5s --chay" };
const MIG = readFileSync(new URL(`../${MIGRATION_PARTY_ALIASES}`, import.meta.url), "utf8");

let c;
before(async () => {
  if (!DB) return;
  if (!/\/oneinvest_suite_[a-z0-9_]+$/.test(DB)) throw new Error("DATABASE_URL phải là DB của riêng lượt oneinvest_suite_* (db/db-thu.sh --chay)");
  c = new pg.Client({ connectionString: DB, types: localTypes });
  await c.connect();
  await c.query(MIG); // 177 lên DB lượt (áp lại được)
});
after(async () => { await c?.end(); });

// ───── fixture máy thu: lược đồ phủ ─────
const HAT = String(process.pid % 100000).padStart(5, "0");
const P1 = `pty_01NG5S${HAT}000000000000001`;
const P2 = `pty_01NG5S${HAT}000000000000002`;
let soPhu = 0;

/** Lược đồ phủ rỗng + bảng rỗng cùng cột với public cho từng tên trong `bang`. */
async function phuRong(bang) {
  const S = `ng5s${process.pid}_${++soPhu}`;
  await c.query(`DROP SCHEMA IF EXISTS ${S} CASCADE; CREATE SCHEMA ${S}`);
  for (const t of bang) await c.query(`CREATE TABLE ${S}.${t} AS SELECT * FROM public.${t} LIMIT 0`);
  return S;
}
const chen = (S, t, dong) => c.query(`INSERT INTO ${S}.${t} (${Object.keys(dong).join(", ")}) VALUES (${Object.keys(dong).map((_, i) => `$${i + 1}`).join(", ")})`,
  Object.values(dong));

/** Bộ dòng chuẩn của sáu bảng Người; `thay`: { bảng: [dòng] } thay bộ mặc định của bảng đó. */
async function phuNguoi({ thay = {}, bo = [] } = {}) {
  const bang = BANG_NGUOI.filter((t) => !bo.includes(t));
  const S = await phuRong(bang);
  await c.query(`CREATE TABLE ${S}.sale_offers AS SELECT * FROM public.sale_offers ORDER BY offer_id LIMIT 3`);
  const goc = {
    parties: [{ party_key: P1, source: "S06", status: "active" }, { party_key: P2, source: "S03", status: "active" }],
    party_aliases: [
      { id: 900000001, object_key: P1, kind: "ten", value: "ng5 tên thường", source: "S06" },
      { id: 900000002, object_key: P1, kind: "tai_khoan_nguon", value: `ng5-tk06-${HAT}`, source: "S06" },
      { id: 900000003, object_key: P2, kind: "tai_khoan_nguon", value: `ng5-tk03-${HAT}`, source: "S03" },
      { id: 900000004, object_key: P1, kind: "sdt", value: "+84590000001", source: "S06" },
    ],
    party_roles: [{ id: 900000001, party_key: P1, role: "nguoi_dang", subject_key: `S06:ng5-${HAT}`, evidence_tier: "observed",
      method: "source_field", evidence: { post_ids: ["1"] }, run_id: "ng5-run" }],
    party_contacts: [
      { id: 900000001, party_key: P1, kind: "sdt", value: "+84590000001", evidence_tier: "observed", method: "source_field", rule_id: "so_tren_tin", evidence: {}, run_id: "ng5-run" },
      { id: 900000002, party_key: P1, kind: "sdt", value: "+84590000002", evidence_tier: "observed", method: "source_field", rule_id: "so_tren_tin", evidence: {}, run_id: "ng5-run" },
      { id: 900000003, party_key: P2, kind: "chat_profile", value: `ng5chat${HAT}`, evidence_tier: "observed", method: "source_field", rule_id: "so_tren_tin", evidence: {}, run_id: "ng5-run" },
    ],
    party_activity_stats: [{ party_key: P1, source: "S06", n_offers_active: 1, n_offers_unknown: 0, n_offers_retired: 0, n_sale_active: 1,
      n_rent_active: 0, n_offers_new_30d: 1, active_weeks_13: 1, contact_level: "xac_minh", potential_score: 0.5,
      potential_evidence: { ng5: 1 }, as_of: "2026-12-20", run_id: "ng5-run" }],
    party_activity_weeks: [{ party_key: P1, week_start: "2026-12-14", n_new_offers: 1, n_new_sale: 1, n_new_rent: 0, as_of: "2026-12-20", run_id: "ng5-run" }],
  };
  for (const t of bang) for (const d of thay[t] ?? goc[t]) await chen(S, t, d);
  return S;
}

// ───── cloud giả ─────
/** `vang`: bảng cloud chưa có · `camThem`: [{ t, c }] trả cho câu dò cột cấm (gate). Dừng ở câu tráo (mọi câu nạp được ghi). */
function cloudGia({ vang = [], camThem = [] } = {}) {
  const theoBang = new Map();
  let soStage = 0;
  const exec = async (sql) => {
    if (/INSERT INTO sync_stage\.rows/.test(sql)) {
      const m = sql.match(/(\$sync_[A-Za-z0-9]+\$)([\s\S]*)\1::jsonb/);
      const tbl = sql.match(/SELECT '[^']*', '([^']+)', x FROM/)[1];
      theoBang.set(tbl, [...(theoBang.get(tbl) ?? []), ...JSON.parse(m[2])]);
      soStage++;
      return [];
    }
    if (/INSERT INTO sync_stage\.swaps/.test(sql)) throw new Error("NG5-DUNG-O-SWAP");
    if (sql.includes("to_regclass('sync_stage.rows')")) return [{ r: "sync_stage.rows", s: "sync_stage.swaps" }];
    if (sql.includes("SELECT c.relname AS t, c.relkind::text AS kind")) return [...sql.matchAll(/'([a-z0-9_]+)'/g)].map((x) => ({ t: x[1], kind: "r" }));
    if (sql.includes("column_name ~*")) return camThem;
    if (sql.includes("is_generated")) {
      const names = [...sql.matchAll(/'([a-z0-9_]+)'/g)].map((x) => x[1]);
      const { rows } = await c.query(`SELECT table_name AS t, column_name AS c FROM information_schema.columns
         WHERE table_schema = 'public' AND table_name = ANY($1) ORDER BY table_name, ordinal_position`, [names]);
      // Cloud đã áp DDL đúng CLOUD_ALLOW: bảng có danh sách thì chỉ mang cột trong danh sách.
      return rows.filter((r) => !vang.includes(RENAME(r.t)) && (!CLOUD_ALLOW[r.t] || CLOUD_ALLOW[r.t].includes(r.c)))
        .map((r) => ({ t: RENAME(r.t), c: r.c, gen: false }));
    }
    if (sql.includes("FROM pg_roles WHERE rolname = 'anon'")) return [{ n: 1 }];
    if (/to_regclass\('public\./.test(sql)) return [{ r: null }];
    return [];
  };
  return { exec, theoBang, soStage: () => soStage };
}

async function chayLuot(S, { fill = [...BANG_NGUOI, "sale_offers"], che = true, ...gia } = {}) {
  const l = new pg.Client({ connectionString: DB, types: localTypes, options: `-c search_path=${S},public` });
  await l.connect();
  const cg = cloudGia(gia);
  const log = [];
  let loi = null;
  try {
    await syncOnce({ local: l, exec: cg.exec, log: (s) => log.push(String(s)), fill, kieu: "tron", ghiSoBat: false, che });
  } catch (e) {
    loi = e;
  } finally {
    await l.end();
  }
  return { loi, theoBang: cg.theoBang, soStage: cg.soStage(), log };
}
const toiTrao = (r) => assert.ok(r.loi && /NG5-DUNG-O-SWAP/.test(r.loi.message), `lượt phải nạp xong và tới câu tráo, dừng ở ${r.loi?.phase}: ${r.loi?.message}`);

/** Mọi lỗi của payload Người, mỗi lỗi một thông điệp ghim. */
function kiemPayload(theoBang) {
  const loi = [];
  const dong = (t) => theoBang.get(t) ?? [];
  for (const t of BANG_NGUOI) {
    const ngoai = dong(t).flatMap((d) => Object.keys(d)).filter((k) => !(CLOUD_ALLOW[t] ?? []).includes(k));
    if (ngoai.includes("run_id")) loi.push("NG5-AC-2 run_id lọt payload");
    if (ngoai.includes("birth_note")) loi.push("NG5-AC-2 cột chưa duyệt lọt payload");
    if (ngoai.some((k) => k !== "run_id" && k !== "birth_note")) loi.push(`NG5-AC-2 ${t} có cột ngoài CLOUD_ALLOW`);
  }
  if (dong("party_contacts").some((d) => d.kind !== "sdt")) loi.push("NG5-AC-2 chat_profile lọt payload");
  if (dong("party_aliases").some((d) => d.kind === "tai_khoan_nguon" && d.source === "S03")) loi.push("NG5-AC-2 mã tài khoản S03 lọt payload");
  return loi;
}

// ───── AC-2 (E2): danh sách bảng, payload, bỏ qua ─────
test("NG5-AC-2/trong-fill: sáu bảng Người trong FILL sau bản chiếu, là bảng tuỳ chọn trỏ tệp DDL, có CLOUD_ALLOW không run_id", () => {
  const i = FILL.indexOf("registry_building_listing_counts");
  assert.deepEqual(FILL.slice(i + 1, i + 7), [...BANG_NGUOI], "NG5-AC-2 thứ tự FILL");
  assert.equal(BANG_NGUOI[0], "parties", "NG5-AC-2 parties đứng trước năm bảng con");
  for (const t of BANG_NGUOI) {
    assert.equal(BANG_TUY_CHON.get(t), DDL_NGUOI, `NG5-AC-2 ${t} phải là bảng tuỳ chọn trỏ ${DDL_NGUOI}`);
    assert.ok(Array.isArray(CLOUD_ALLOW[t]) && CLOUD_ALLOW[t].length, `NG5-AC-2 CLOUD_ALLOW thiếu ${t}`);
    assert.deepEqual(CLOUD_ALLOW[t].filter((x) => MAU_COT_CAM_RE.test(x)), [], `NG5-AC-2 CLOUD_ALLOW.${t} có cột khớp mẫu cấm`);
  }
  assert.match(DDL_NGUOI, /^docs\/ops\/cloud-schema-catchup-.*-danh-ba-nguoi\.sql$/);
  for (const t of ["party_roles", "party_contacts"]) assert.ok(!CLOUD_ALLOW[t].includes("run_id"), `NG5-AC-2 CLOUD_ALLOW.${t} có run_id`);
  assert.ok(CLOUD_ALLOW.sale_offers.includes("originating_system_key"), "NG5-AC-6 CLOUD_ALLOW.sale_offers thiếu originating_system_key");
  for (const t of ["registry_aliases", "field_assertions", "offer_project"]) assert.ok(!FILL.includes(t), `NG5-AC-2 ${t} không được vào FILL`);
  assert.match(localReadSql("party_contacts", "1"), /"kind" = 'sdt'/, "NG5-AC-2 câu đọc party_contacts thiếu mệnh đề LOCAL_ONLY_ROWS");
  assert.match(localReadSql("party_aliases", "1"), /NOT \("kind" = 'tai_khoan_nguon' AND "source" = 'S03'\)/, "NG5-AC-2 câu đọc party_aliases thiếu mệnh đề S03");
});

test("NG5-AC-2/payload: mỗi bảng chỉ cột CLOUD_ALLOW, chỉ dòng SĐT, không mã tài khoản S03, cột mới cấy ở máy thu không lên", coDb, async () => {
  await c.query("ALTER TABLE public.parties ADD COLUMN IF NOT EXISTS birth_note text");
  try {
    const r = await chayLuot(await phuNguoi());
    toiTrao(r);
    assert.deepEqual(kiemPayload(r.theoBang), [], "NG5-AC-2 payload Người");
    const n = (t) => (r.theoBang.get(t) ?? []).length;
    assert.deepEqual(BANG_NGUOI.map((t) => [t, n(t)]),
      [["parties", 2], ["party_aliases", 3], ["party_roles", 1], ["party_contacts", 2], ["party_activity_stats", 1], ["party_activity_weeks", 1]],
      "NG5-AC-2 số dòng gửi mỗi bảng");
    assert.ok((r.theoBang.get("party_aliases") ?? []).some((d) => d.kind === "tai_khoan_nguon" && d.source === "S06"),
      "NG5-AC-2 đối chứng: mã tài khoản S06 phải lên");
    assert.ok(r.log.some((x) => /cột chưa duyệt lên cloud, ở lại máy: parties\.birth_note/.test(x)), "NG5-AC-2 thiếu cảnh báo cột chưa duyệt");
    assert.ok((r.theoBang.get("sale_offers") ?? []).every((d) => "originating_system_key" in d) && n("sale_offers") > 0,
      "NG5-AC-6 payload sale_offers thiếu originating_system_key");
  } finally {
    await c.query("ALTER TABLE public.parties DROP COLUMN IF EXISTS birth_note");
  }
});

/** Chạy một lượt với một mục của bảng luật bị gỡ tạm (đột biến tại chỗ, trả lại trong finally). */
async function luotDotBien(bangLuat, khoa) {
  const cu = bangLuat[khoa];
  delete bangLuat[khoa];
  try {
    return await chayLuot(await phuNguoi());
  } finally {
    bangLuat[khoa] = cu;
  }
}
for (const [ten, bangLuat, khoa, thongDiep] of [
  ["bỏ LOCAL_ONLY_ROWS.party_contacts", LOCAL_ONLY_ROWS, "party_contacts", "NG5-AC-2 chat_profile lọt payload"],
  ["bỏ LOCAL_ONLY_ROWS.party_aliases", LOCAL_ONLY_ROWS, "party_aliases", "NG5-AC-2 mã tài khoản S03 lọt payload"],
  ["bỏ CLOUD_ALLOW.party_roles", CLOUD_ALLOW, "party_roles", "NG5-AC-2 run_id lọt payload"],
]) {
  test(`NG5-AC-2/chieu-do: ${ten} → «${thongDiep}»`, coDb, async () => {
    const r = await luotDotBien(bangLuat, khoa);
    toiTrao(r);
    const loi = kiemPayload(r.theoBang);
    assert.ok(loi.includes(thongDiep), `NG5-AC-2 chiều đỏ «${ten}» không ra thông điệp ghim; ra: ${loi.join("; ") || "(không lỗi)"}`);
  });
}

test("NG5-AC-2/bo-qua-cloud: cloud chưa có sáu bảng Người → sáu dòng nêu tệp DDL, sale_offers vẫn nạp", coDb, async () => {
  const r = await chayLuot(await phuNguoi(), { vang: [...BANG_NGUOI] });
  toiTrao(r);
  const dongBo = r.log.filter((x) => x.includes(`cloud chưa có bảng (áp ${DDL_NGUOI}`));
  assert.deepEqual(dongBo.map((x) => x.match(/bỏ qua (\S+)/)[1]).sort(), [...BANG_NGUOI].sort(), "NG5-AC-2 mỗi bảng Người đúng một dòng bỏ qua");
  for (const t of BANG_NGUOI) assert.ok(!r.theoBang.has(t), `NG5-AC-2 ${t} không được nạp khi cloud chưa có bảng`);
  assert.ok((r.theoBang.get("sale_offers") ?? []).length > 0, "NG5-AC-2 bảng khác vẫn phải nạp");
});

test("NG5-AC-2/bo-qua-may-thu: máy thu chưa có view party_aliases → một dòng nêu migration, năm bảng Người khác vẫn nạp", coDb, async () => {
  const S = await phuNguoi({ bo: ["party_aliases"] });
  await c.query("DROP VIEW IF EXISTS public.party_aliases");
  try {
    const r = await chayLuot(S);
    toiTrao(r);
    const dongBo = r.log.filter((x) => /bỏ qua party_aliases/.test(x));
    assert.deepEqual(dongBo.map((x) => x.trim()), [`bỏ qua party_aliases — máy thu chưa áp ${MIGRATION_PARTY_ALIASES}`], "NG5-AC-2 đúng một dòng nêu migration");
    assert.ok(!r.theoBang.has("party_aliases"), "NG5-AC-2 party_aliases không được nạp");
    for (const t of BANG_NGUOI.filter((x) => x !== "party_aliases")) assert.ok((r.theoBang.get(t) ?? []).length > 0, `NG5-AC-2 ${t} vẫn phải nạp`);
    assert.ok((r.theoBang.get("sale_offers") ?? []).length > 0, "NG5-AC-2 sale_offers vẫn phải nạp");
  } finally {
    await c.query(MIG);
  }
});

// ───── AC-3 (E3): tên nguồn ─────
/** Một mục sổ nguồn (ưu tiên dạng tên miền) và một biến thể viết khác của nó. Không in giá trị nào. */
async function mucNguon() {
  const entries = await docSourceNameEntries(c);
  assert.ok(entries.length, "NG5-AC-3 tiền đề: DB lượt có sổ nguồn");
  const e = entries.find((x) => x.realName.includes(".")) ?? entries[0];
  const bien = nameVariants(e.realName, { wholeOnly: e.wholeOnly }).find((v) => v !== e.realName.toLowerCase()) ?? e.realName;
  return { entries, e, bien: bien.toUpperCase() };
}

test("NG5-AC-3/che: bí danh tên chứa tên nguồn → NULL (hai dạng), json mang mã S0x, không tên nguồn nào trong payload", coDb, async () => {
  const { entries, e, bien } = await mucNguon();
  const S = await phuNguoi({ thay: {
    party_aliases: [
      { id: 900000011, object_key: P1, kind: "ten", value: `Chị A ${e.realName}`, source: "S06" },
      { id: 900000012, object_key: P1, kind: "ten", value: `${bien} B`, source: "S06" },
      { id: 900000013, object_key: P1, kind: "ten", value: "ng5 tên sạch", source: "S06" },
    ],
    party_roles: [{ id: 900000011, party_key: P1, role: "nguoi_dang", subject_key: `S06:ng5-${HAT}`, evidence_tier: "observed",
      method: "source_field", evidence: { ghi: `từ ${e.realName}`, [e.realName]: 1 }, run_id: "ng5-run" }],
  } });
  const r = await chayLuot(S);
  toiTrao(r);
  const al = new Map((r.theoBang.get("party_aliases") ?? []).map((d) => [d.id, d.value]));
  assert.equal(al.get(900000011), null, "NG5-AC-3 bí danh tên dạng đầy đủ phải gửi NULL");
  assert.equal(al.get(900000012), null, "NG5-AC-3 bí danh tên dạng biến thể phải gửi NULL");
  assert.equal(al.get(900000013), "ng5 tên sạch", "NG5-AC-3 đối chứng: bí danh tên sạch gửi nguyên văn");
  const ev = JSON.stringify((r.theoBang.get("party_roles") ?? [])[0]?.evidence ?? {});
  assert.ok(ev.includes(e.code), "NG5-AC-3 ô json phải mang mã S0x thay tên nguồn");
  const hit = findSourceNames(JSON.stringify([...r.theoBang.values()]), entries).length;
  assert.equal(hit, 0, `NG5-AC-3 payload còn ${hit} chỗ tên nguồn`);
});

test("NG5-AC-3/tat-che: tắt bước che → dừng ở pha soát nêu bảng.cột, không câu nạp nào", coDb, async () => {
  const { e, bien } = await mucNguon();
  const s1 = await phuNguoi({ thay: { party_aliases: [{ id: 900000021, object_key: P1, kind: "ten", value: `${bien} B`, source: "S06" }] } });
  const r1 = await chayLuot(s1, { che: false });
  assert.equal(r1.loi?.phase, "scan", `NG5-AC-3 phải dừng ở pha scan, nhận ${r1.loi?.phase}: ${r1.loi?.message}`);
  assert.match(r1.loi.message, /party_aliases\.value/);
  assert.equal(r1.soStage, 0, "NG5-AC-3 không câu nạp nào khi soát dừng");
  const s2 = await phuNguoi({ thay: { party_roles: [{ id: 900000021, party_key: P1, role: "nguoi_dang", subject_key: `S06:ng5-${HAT}`,
    evidence_tier: "observed", method: "source_field", evidence: { ghi: `từ ${e.realName}` }, run_id: "ng5-run" }] } });
  const r2 = await chayLuot(s2, { che: false });
  assert.equal(r2.loi?.phase, "scan", `NG5-AC-3 ca json phải dừng ở pha scan, nhận ${r2.loi?.phase}: ${r2.loi?.message}`);
  assert.match(r2.loi.message, /party_roles\.evidence/);
  assert.equal(r2.soStage, 0, "NG5-AC-3 ca json không câu nạp nào");
});

// ───── AC-4 (E4): bộ soát đường cloud trên lược đồ cloud thật của DB lượt ─────
let soCloud = 0;
/** Lược đồ cloud: sáu bảng Người đúng CLOUD_ALLOW, market_metrics, sale_offers (cột seller_ref cho leakGate). */
async function cloudLuocDo() {
  const S = `ng5c${process.pid}_${++soCloud}`;
  await c.query(`DROP SCHEMA IF EXISTS ${S} CASCADE; CREATE SCHEMA ${S}`);
  for (const t of BANG_NGUOI) await c.query(`CREATE TABLE ${S}.${t} AS SELECT ${CLOUD_ALLOW[t].join(", ")} FROM public.${t} LIMIT 0`);
  await c.query(`CREATE TABLE ${S}.market_metrics AS SELECT * FROM public.market_metrics LIMIT 0`);
  await c.query(`CREATE TABLE ${S}.sale_offers AS SELECT seller_ref FROM public.sale_offers LIMIT 0`);
  const exec = async (sql) => (await c.query(sql.replace(/'public'/g, `'${S}'`).replace(/'public\./g, `'${S}.`).replace(/public\."/g, `${S}."`))).rows;
  return { S, exec };
}
let CL;
/** Mở giao dịch với search_path là lược đồ cloud thử: câu dò không ghi lược đồ (to_regclass('t')) cũng nhìn đúng «cloud». */
const batDau = async () => { await c.query("BEGIN"); await c.query(`SET LOCAL search_path TO ${CL.S}`); };
async function caCloud(cay, soat = piiColumnLeaks) {
  CL ??= await cloudLuocDo();
  await batDau();
  try {
    if (cay) await cay(CL.S);
    return await soat(CL.exec);
  } finally {
    await c.query("ROLLBACK");
  }
}
const nhan = (o) => Object.entries(o).map(([k, v]) => [k, v]);

test("NG5-AC-4/sach: cloud sạch → 0 vi phạm", coDb, async () => {
  assert.deepEqual(await caCloud(), []);
});

for (const [o, cay, mong] of [
  ["a cột ngoài CLOUD_ALLOW ở parties", (S) => c.query(`ALTER TABLE ${S}.parties ADD COLUMN x_moi text`), ["cột ngoài danh sách cho phép: parties.x_moi"]],
  ["b birth_date ở market_metrics", (S) => c.query(`ALTER TABLE ${S}.market_metrics ADD COLUMN birth_date date`), ["cột cấm lên cloud (luật 6): market_metrics.birth_date"]],
  ["c gioi_tinh ở market_metrics", (S) => c.query(`ALTER TABLE ${S}.market_metrics ADD COLUMN gioi_tinh text`), ["cột cấm lên cloud (luật 6): market_metrics.gioi_tinh"]],
  ["d zalo_uid ở market_metrics", (S) => c.query(`ALTER TABLE ${S}.market_metrics ADD COLUMN zalo_uid text`), ["cột cấm lên cloud (luật 6): market_metrics.zalo_uid"]],
  ["e party_contacts chat_profile", (S) => c.query(`INSERT INTO ${S}.party_contacts (id, party_key, kind, value) VALUES (1, '${P1}', 'chat_profile', 'x')`),
    ["dòng chỉ ở máy thu có trên cloud: party_contacts (liên hệ không phải SĐT) = 1"]],
  ["f2 party_aliases mã tài khoản S03", (S) => c.query(`INSERT INTO ${S}.party_aliases (id, object_key, kind, value, source) VALUES (1, '${P2}', 'tai_khoan_nguon', 'x', 'S03')`),
    ["dòng chỉ ở máy thu có trên cloud: party_aliases (mã tài khoản S03) = 1"]],
  ["f3 party_aliases sdt_bam", (S) => c.query(`INSERT INTO ${S}.party_aliases (id, object_key, kind, value, source) VALUES (1, '${P2}', 'sdt_bam', 'abcdef01', 'S03')`),
    ["dòng chỉ ở máy thu có trên cloud: party_aliases (bí danh ngoài ba loại, như sdt_bam) = 1"]],
  ["g khoá json cấm ở evidence", async (S) => {
    await c.query(`INSERT INTO ${S}.party_contacts (id, party_key, kind, value, evidence) VALUES (1, '${P1}', 'sdt', '+84590000001', '{"dob": "x"}')`);
    await c.query(`INSERT INTO ${S}.party_roles (id, party_key, evidence) VALUES (1, '${P1}', '{"nguon": {"zalo_uid": "x"}}')`);
  }, ["khoá json cấm lên cloud (luật 6): party_roles.evidence.zalo_uid = 1 dòng", "khoá json cấm lên cloud (luật 6): party_contacts.evidence.dob = 1 dòng"]],
]) {
  test(`NG5-AC-4/${o}: đúng một vi phạm có tên`, coDb, async () => {
    assert.deepEqual((await caCloud(cay)).sort(), [...mong].sort(), `NG5-AC-4 ca ${o}`);
  });
}

// Ma trận nhánh × vị trí của mẫu cấm. Bảng nhánh viết tay ở đây, không đọc từ mã: nhánh nào chỉ có một bên là đỏ. Mỗi ô chạy hai chiều:
// mã thật bắt đúng một vi phạm có tên; bản đột biến bỏ đúng nhánh ấy thì ô không còn bị bắt.
const NHANH = {
  birth: "birth_note", dob: "dob", gender: "gender", ngay_sinh: "ngay_sinh", gioi_tinh: "gioi_tinh", zalo_uid: "zalo_uid", zalo_id: "zalo_id",
  zalo_user_id: "zalo_user_id", zalo_account: "zalo_account", ma_tai_khoan: "ma_tai_khoan",
};
const VI_TRI = {
  "tên cột": [(S, k) => c.query(`ALTER TABLE ${S}.market_metrics ADD COLUMN ${k} text`), (k) => `cột cấm lên cloud (luật 6): market_metrics.${k}`],
  "party_roles.evidence": [(S, k) => c.query(`INSERT INTO ${S}.party_roles (id, party_key, evidence) VALUES (1, '${P1}', $1)`, [JSON.stringify({ offer_id: "x", [k]: "x" })]),
    (k) => `khoá json cấm lên cloud (luật 6): party_roles.evidence.${k} = 1 dòng`],
  "party_contacts.evidence": [(S, k) => c.query(`INSERT INTO ${S}.party_contacts (id, party_key, kind, value, evidence) VALUES (1, '${P1}', 'sdt', '+84590000001', $1)`,
    [JSON.stringify({ offer_id: "x", [k]: "x" })]), (k) => `khoá json cấm lên cloud (luật 6): party_contacts.evidence.${k} = 1 dòng`],
};

test("NG5-AC-4/ma-tran đủ nhánh: bảng nhánh của test bằng NHANH_COT_CAM của mã", () => {
  assert.deepEqual([...NHANH_COT_CAM].sort(), Object.keys(NHANH).sort(), "NG5-AC-4 nhánh mẫu cấm chưa có hàng trong ma trận");
});

for (const [nhanh, khoa] of nhan(NHANH)) {
  test(`NG5-AC-4/ma-tran ${nhanh}: ba vị trí đều bị bắt; bỏ nhánh thì cả ba lọt`, coDb, async () => {
    const goc = readFileSync(new URL("./sync-cloud.mjs", import.meta.url), "utf8");
    const phan = goc.split(`"${nhanh}"`);
    assert.equal(phan.length, 2, `đột biến: "${nhanh}" phải có đúng một chỗ trong sync-cloud.mjs`);
    const tep = new URL(`./.ng5-dot-bien-${nhanh}-${process.pid}.mjs`, import.meta.url);
    writeFileSync(tep, phan.join('"ng5_khong_bao_gio_khop"'));
    try {
      const { piiColumnLeaks: dotBien } = await import(tep.href);
      for (const [viTri, [cay, mong]] of nhan(VI_TRI)) {
        assert.deepEqual(await caCloud((S) => cay(S, khoa)), [mong(khoa)], `NG5-AC-4 ${nhanh} × ${viTri} không bị bắt`);
        assert.deepEqual(await caCloud((S) => cay(S, khoa), dotBien), [], `NG5-AC-4 chiều đỏ ${nhanh} × ${viTri}: bỏ nhánh mà vẫn bắt — ô không phân biệt`);
      }
    } finally {
      rmSync(tep, { force: true });
    }
  });
}

test("NG5-AC-4/h: has_zalo, zalo_display_name, khoá post_ids → 0 vi phạm", coDb, async () => {
  const leaks = await caCloud(async (S) => {
    await c.query(`ALTER TABLE ${S}.market_metrics ADD COLUMN has_zalo boolean, ADD COLUMN zalo_display_name text`);
    await c.query(`INSERT INTO ${S}.party_roles (id, party_key, evidence) VALUES (1, '${P1}', '{"post_ids": ["1"]}')`);
  });
  assert.deepEqual(leaks, [], `NG5-AC-4 hồ sơ Zalo không là trường cấm: ${leaks.join("; ")}`);
});

test("NG5-AC-4/f: một dòng registry_aliases trên cloud → leakGate thêm đúng một vi phạm", coDb, async () => {
  CL ??= await cloudLuocDo();
  await batDau();
  try {
    const nen = await leakGate(CL.exec); // nền của lược đồ thử (DB lượt không có role anon → một dòng cố định)
    await c.query(`CREATE TABLE ${CL.S}.registry_aliases AS SELECT * FROM public.registry_aliases LIMIT 1`);
    const sau = await leakGate(CL.exec);
    assert.deepEqual(sau.filter((x) => !nen.includes(x)), ["registry_aliases=1"], "NG5-AC-4 ca f");
  } finally {
    await c.query("ROLLBACK");
  }
});

test("NG5-AC-4/gate: cột cấm trên cloud → lượt dừng ở pha gate, không câu nạp nào", coDb, async () => {
  const r = await chayLuot(await phuNguoi(), { camThem: [{ t: "market_metrics", c: "birth_date" }] });
  assert.equal(r.loi?.phase, "gate", `NG5-AC-4 phải dừng ở pha gate, nhận ${r.loi?.phase}: ${r.loi?.message}`);
  assert.match(r.loi.message, /market_metrics\.birth_date/);
  assert.equal(r.soStage, 0, "NG5-AC-4 không câu nạp nào khi gate dừng");
});

test("NG5-AC-4/chieu-do: gỡ mẫu tên cột cấm khỏi piiColumnLeaks → ca b đỏ «NG5-AC-4 cột cấm không bị bắt»", coDb, async () => {
  const goc = readFileSync(new URL("./sync-cloud.mjs", import.meta.url), "utf8");
  const dong = 'export const MAU_COT_CAM = `(${NHANH_COT_CAM.join("|")})`;';
  assert.ok(goc.includes(dong), "đột biến: không thấy dòng MAU_COT_CAM trong sync-cloud.mjs");
  const tep = new URL(`./.ng5-dot-bien-${process.pid}.mjs`, import.meta.url);
  writeFileSync(tep, goc.replace(dong, 'export const MAU_COT_CAM = "(ng5_khong_bao_gio_khop)";'));
  try {
    const { piiColumnLeaks: piiDotBien } = await import(tep.href);
    CL ??= await cloudLuocDo();
    await batDau();
    let leaks;
    try {
      await c.query(`ALTER TABLE ${CL.S}.market_metrics ADD COLUMN birth_date date`);
      leaks = await piiDotBien(CL.exec);
    } finally {
      await c.query("ROLLBACK");
    }
    const loi = leaks.some((x) => x.includes("market_metrics.birth_date")) ? [] : ["NG5-AC-4 cột cấm không bị bắt"];
    assert.deepEqual(loi, ["NG5-AC-4 cột cấm không bị bắt"], "NG5-AC-4 chiều đỏ: bản đột biến vẫn bắt được cột cấm — phép đo không phân biệt");
  } finally {
    rmSync(tep, { force: true });
  }
});
