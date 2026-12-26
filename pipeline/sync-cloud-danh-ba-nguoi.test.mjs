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
import { dungNguoi } from "./lib/danh-ba-nguoi.mjs";
import { dungLienLac } from "./lib/lien-lac-nguoi.mjs";
import { docSourceNameEntries } from "./lib/source-name-entries.mjs";
import { SQL_MA_ANH, dongMangMa, oLaiTinAnh } from "./scripts/do-danh-ba-nguoi-cloud.mjs";
import {
  BANG_NGUOI, BANG_TUY_CHON, CLOUD_ALLOW, DDL_NGUOI, FILL, LOCAL_ONLY_ROWS, MAU_COT_CAM_RE, MIGRATION_PARTY_ALIASES, NHANH_COT_CAM, RENAME,
  CONG_TAC_NGUOI, COT_SOAT_NGUOI, LEAK_GATE_TRAN_S, congTacNguoi, ghiCongTacNguoi, leakGate, localReadSql, localTypes, nguonNguoi, piiColumnLeaks,
  soatNguoiTinAnh, syncOnce,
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
async function phuNguoi({ thay = {}, bo = [], congTac = [{ bat: true, ly_do: "ng5" }] } = {}) {
  const bang = BANG_NGUOI.filter((t) => !bo.includes(t));
  const S = await phuRong(bang);
  await c.query(`CREATE TABLE ${S}.sale_offers AS SELECT * FROM public.sale_offers ORDER BY offer_id LIMIT 3`);
  // Sổ băm đi cùng ba tin của lược đồ phủ, không phải sổ thật ở public: sổ thật thì lớp chặn xoá (HT85 AC-11) hiểu là máy thu mất cả bảng
  // và dừng lượt, đúng thiết kế. Tình huống ấy có ca riêng: HT85-AC-11/so-day trong sync-cloud-bat-lai-pg.test.mjs.
  for (const t of ["cloud_sync_ledger", "cloud_sync_ledger_meta"]) await c.query(`CREATE TABLE ${S}.${t} (LIKE public.${t} INCLUDING ALL)`);
  // AC-10: công tắc đi qua đúng đường đọc của lượt thật (bảng ops_audit), không ép bằng tham số. Mảng = các dòng theo thứ tự ghi.
  await c.query(`CREATE TABLE ${S}.ops_audit AS SELECT * FROM public.ops_audit LIMIT 0`);
  for (const [i, detail] of congTac.entries()) await chen(S, "ops_audit", { id: i + 1, actor: "ng5", action: CONG_TAC_NGUOI, env: "local", detail: JSON.stringify(detail) });
  const goc = {
    parties: [{ party_key: P1, source: "S06", status: "active" }, { party_key: P2, source: "S05", status: "active" }], // P2 không phải người S03: luật AC-9 giữ người S03 không truy được nguồn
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
  const goi = [];
  const exec = async (sql) => {
    goi.push(sql);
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
  return { exec, theoBang, goi, soStage: () => soStage };
}

async function chayLuot(S, { fill = [...BANG_NGUOI, "sale_offers"], che = true, sync = syncOnce, ...gia } = {}) {
  const l = new pg.Client({ connectionString: DB, types: localTypes, options: `-c search_path=${S},public` });
  await l.connect();
  const cg = cloudGia(gia);
  const log = [];
  let loi = null;
  try {
    await sync({ local: l, exec: cg.exec, log: (s) => log.push(String(s)), fill, kieu: "tron", ghiSoBat: false, che });
  } catch (e) {
    loi = e;
  } finally {
    await l.end();
  }
  return { loi, theoBang: cg.theoBang, soStage: cg.soStage(), log, goi: cg.goi };
}
/** Bản sao sync-cloud.mjs với một dòng bị đổi, xoá sau khi nạp. */
async function banDotBien(ten, tu, sang) {
  const goc = readFileSync(new URL("./sync-cloud.mjs", import.meta.url), "utf8");
  assert.equal(goc.split(tu).length, 2, `đột biến ${ten}: dòng cần đổi phải có đúng một lần trong sync-cloud.mjs`);
  const tep = new URL(`./.ng5-dot-bien-${ten}-${process.pid}.mjs`, import.meta.url);
  writeFileSync(tep, goc.replace(tu, () => sang));
  try {
    return await import(tep.href);
  } finally {
    rmSync(tep, { force: true });
  }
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
]) {
  test(`NG5-AC-2/chieu-do: ${ten} → «${thongDiep}»`, coDb, async () => {
    const r = await luotDotBien(bangLuat, khoa);
    toiTrao(r);
    const loi = kiemPayload(r.theoBang);
    assert.ok(loi.includes(thongDiep), `NG5-AC-2 chiều đỏ «${ten}» không ra thông điệp ghim; ra: ${loi.join("; ") || "(không lỗi)"}`);
  });
}

test("NG5-AC-2/chieu-do: bỏ CLOUD_ALLOW.party_roles → bộ soát dừng nêu run_id chưa khai; khai cả ở đó thì «NG5-AC-2 run_id lọt payload»", coDb, async () => {
  const chan = await luotDotBien(CLOUD_ALLOW, "party_roles");
  assert.equal(chan.loi?.phase, "scan", "NG5-AC-2 cột chưa khai phải dừng ở pha scan");
  assert.match(chan.loi.message, /party_roles\.run_id chưa khai/, "NG5-AC-2 thông điệp phải nêu run_id chưa khai");
  assert.equal((chan.theoBang.get("party_roles") ?? []).length, 0, "NG5-AC-2 dừng thì 0 dòng vai được nạp");
  COT_SOAT_NGUOI.party_roles.cot.push("run_id");
  try {
    const r = await luotDotBien(CLOUD_ALLOW, "party_roles");
    toiTrao(r);
    assert.ok(kiemPayload(r.theoBang).includes("NG5-AC-2 run_id lọt payload"), "NG5-AC-2 phép soát payload không thấy run_id");
  } finally {
    COT_SOAT_NGUOI.party_roles.cot.pop();
  }
});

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
    // Danh sách nhánh ở lib/cot-cam-cloud.mjs (HT85 AC-8): bỏ nhánh trong bản sao của tệp ấy, rồi cho bản sao sync-cloud.mjs nạp nó.
    const phan = readFileSync(new URL("./lib/cot-cam-cloud.mjs", import.meta.url), "utf8").split(`"${nhanh}"`);
    assert.equal(phan.length, 2, `đột biến: "${nhanh}" phải có đúng một chỗ trong lib/cot-cam-cloud.mjs`);
    const nap = readFileSync(new URL("./sync-cloud.mjs", import.meta.url), "utf8").split('"./lib/cot-cam-cloud.mjs"');
    assert.equal(nap.length, 2, "đột biến: sync-cloud.mjs phải nạp lib/cot-cam-cloud.mjs ở đúng một chỗ");
    const mau = new URL(`./.ng5-cot-cam-${nhanh}-${process.pid}.mjs`, import.meta.url);
    const tep = new URL(`./.ng5-dot-bien-${nhanh}-${process.pid}.mjs`, import.meta.url);
    writeFileSync(mau, phan.join('"ng5_khong_bao_gio_khop"'));
    writeFileSync(tep, nap.join(`"./.ng5-cot-cam-${nhanh}-${process.pid}.mjs"`));
    try {
      const { piiColumnLeaks: dotBien } = await import(tep.href);
      for (const [viTri, [cay, mong]] of nhan(VI_TRI)) {
        assert.deepEqual(await caCloud((S) => cay(S, khoa)), [mong(khoa)], `NG5-AC-4 ${nhanh} × ${viTri} không bị bắt`);
        assert.deepEqual(await caCloud((S) => cay(S, khoa), dotBien), [], `NG5-AC-4 chiều đỏ ${nhanh} × ${viTri}: bỏ nhánh mà vẫn bắt — ô không phân biệt`);
      }
    } finally {
      rmSync(tep, { force: true });
      rmSync(mau, { force: true });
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
  const dong = 'import { MAU_COT_CAM, MAU_COT_CAM_RE, NHANH_COT_CAM } from "./lib/cot-cam-cloud.mjs";';
  assert.ok(goc.includes(dong), "đột biến: không thấy câu nạp mẫu cột cấm trong sync-cloud.mjs");
  const tep = new URL(`./.ng5-dot-bien-${process.pid}.mjs`, import.meta.url);
  writeFileSync(tep, goc.replace(dong, 'const NHANH_COT_CAM = []; const MAU_COT_CAM = "(ng5_khong_bao_gio_khop)"; const MAU_COT_CAM_RE = new RegExp(MAU_COT_CAM, "i");'));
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

// ───── AC-9 (E12): dữ liệu Người chỉ lên cloud khi chứng được nguồn ngoài tin S03 đọc từ ảnh ─────
const soE = (n) => `+8459100${String(n).padStart(4, "0")}`;
/**
 * Ma trận viết trước số chạy: mỗi hàng một cảnh, `len` là số dòng phải lên ở [parties, party_aliases, party_roles, party_contacts,
 * party_activity_stats, party_activity_weeks]. `tin`: các bản ghi tin { anh, nghi?, so?, tk?, ten?, sub?, sau? }; `sau`: tin tới sau lượt gộp.
 * `doi`: [vị trí tin, số mới] — số đọc trên tin đổi ở lượt cuối. Người, bí danh, vai, liên hệ do bộ dựng thật (dungNguoi, dungLienLac) ghi.
 */
const CANH = [
  { ten: "chỉ tin ảnh", n: 1, tin: [{ anh: true, tk: "a1", ten: "t1", so: 1 }], len: [0, 0, 0, 0, 0, 0] },
  { ten: "chỉ tin ảnh đã nghỉ", n: 2, tin: [{ anh: true, nghi: true, tk: "a2", ten: "t2", so: 2 }], len: [0, 0, 0, 0, 0, 0] },
  { ten: "chuỗi gộp chỉ tin ảnh", n: 3, gopSo: true, tin: [{ anh: true, tk: "a3", ten: "t3", so: 3 }], len: [0, 0, 0, 0, 0, 0] },
  { ten: "tin ảnh không người gửi, chỉ có số", n: 4, tin: [{ anh: true, so: 4 }], len: [0, 0, 0, 0, 0, 0] },
  // Người theo tài khoản và người theo SĐT, chưa gộp.
  { ten: "chỉ tin chữ", n: 5, tin: [{ tk: "a5", ten: "t5", so: 5 }], len: [2, 2, 1, 1, 2, 2] },
  // Tin ảnh (tên cũ, số 6) gộp số 6 vào người gửi; tin chữ tới sau (tên mới, số 7): tên cũ, số 6, vai và liên hệ của tin ảnh ở lại.
  { ten: "tin ảnh và tin chữ", n: 6, gopSo: true, tin: [{ anh: true, tk: "a6", ten: "t6cu", so: 6 }, { sau: true, tk: "a6", ten: "t6moi", so: 7 }], len: [3, 2, 1, 1, 2, 2] },
  // Bản ghi chữ đã nghỉ, bản ghi ảnh đang sống, cùng chủ thể và người: vai lên, bộ dựng ghi bằng chứng từ bản ảnh nên mã phải được gỡ.
  { ten: "một chủ thể, bản ghi chữ đã nghỉ", n: 8, tin: [{ nghi: true, tk: "a8", ten: "t8", so: 8, sub: "s8" }, { anh: true, tk: "a8", ten: "t8", so: 8, sub: "s8" }], len: [2, 2, 1, 1, 2, 2] },
  // Vai S06 chèn tay: bộ dựng không nối người khác nguồn, cảnh này giữ vế «nguồn khác S03 là chứng cứ».
  { ten: "tin ảnh, người có vai S06", n: 9, vaiS06: true, tin: [{ anh: true, tk: "a9", ten: "t9", so: 9 }], len: [1, 0, 1, 0, 1, 1] },
  // Số trên tin chữ đổi: người theo số cũ mất nguồn (vai rút) → ở lại; người theo số mới lên.
  { ten: "không truy được nguồn, không dính tin ảnh", n: 10, tin: [{ so: 10 }], doi: [0, 110], len: [1, 1, 1, 0, 1, 1] },
  // Số trên tin ảnh đổi: cả người theo số cũ (không còn dấu tin ảnh nào) lẫn người theo số mới ở lại.
  { ten: "số trên tin ảnh đổi", n: 11, tin: [{ anh: true, so: 11 }], doi: [0, 111], len: [0, 0, 0, 0, 0, 0] },
  // Cùng chủ thể nhưng bản ảnh của người gửi khác: người ấy chỉ có tin ảnh, dù chủ thể từng là tin chữ.
  { ten: "một chủ thể, bản ảnh của người gửi khác", n: 12, tin: [{ nghi: true, tk: "a12", ten: "t12", so: 12, sub: "s12" }, { anh: true, tk: "b12", ten: "u12", so: 112, sub: "s12" }], len: [2, 2, 1, 1, 2, 2] },
  { ten: "cùng số, tin ảnh có người gửi và tin chữ không người gửi", n: 13, tin: [{ anh: true, tk: "a13", ten: "t13", so: 13 }, { so: 13 }], len: [1, 1, 1, 0, 1, 1] },
];
let idA = 910000000;
const maTin = (x, i) => `ng5off${HAT}_${x.n}_${i}`, maBai = (x, i) => `ng5bai${HAT}_${x.n}_${i}`;
/** Dựng cảnh vào lược đồ phủ: chèn tin, bài, sổ bài ảnh; phần Người do dungNguoi, dungLienLac ghi qua đúng câu lệnh của đường nạp. */
async function phuAnh(canh = CANH) {
  const S = await phuNguoi({ thay: Object.fromEntries(BANG_NGUOI.map((t) => [t, []])) });
  for (const t of ["sale_offer_records", "stg_zalo_posts", "s03_image_post_reads"]) await c.query(`CREATE TABLE ${S}.${t} AS SELECT * FROM public.${t} LIMIT 0`);
  // Bảng bộ dựng ghi: chép cả mặc định và chỉ mục (câu ghi dựa vào ON CONFLICT, id tự sinh). party_aliases là view 177 trên bảng phủ.
  await c.query(`DROP TABLE ${["parties", "party_aliases", "party_roles", "party_contacts"].map((t) => `${S}.${t}`).join(", ")}`);
  for (const t of ["parties", "registry_aliases", "registry_events", "party_roles", "party_contacts", "review_queue"]) await c.query(`CREATE TABLE ${S}.${t} (LIKE public.${t} INCLUDING ALL)`);
  const l = new pg.Client({ connectionString: DB, types: localTypes, options: `-c search_path=${S},public` });
  await l.connect();
  const themTin = async (x, i) => {
    const t = x.tin[i], sub = `ng5${t.sub ?? `${x.n}_${i}`}${HAT}`;
    await chen(S, "sale_offer_records", { offer_id: maTin(x, i), source: "S03", originating_system_key: sub, seller_ref: t.tk ? `ng5${HAT}${t.tk}` : null,
      seller_phone: soE(t.so), post_ids: [maBai(x, i)], first_seen: `2026-12-0${i + 1}`, retired_at: t.nghi ? "2026-12-09" : null });
    if (t.tk) await chen(S, "stg_zalo_posts", { post_id: maBai(x, i), agent_id: "openclaw-hook", sender_id: `ng5${HAT}${t.tk}`, sender_name: `ng5 ${t.ten}`, captured_at: "2026-12-01" });
    if (t.anh) await chen(S, "s03_image_post_reads", { post_id: maBai(x, i), outcome: "accepted" });
  };
  const dung = async (gop) => {
    await l.query("BEGIN");
    await dungNguoi(l, { gop, runId: "ng5", out: () => {} });
    await dungLienLac(l, { runId: "ng5", out: () => {} });
    await l.query("COMMIT");
  };
  const cua = new Map(); // party_key → tên cảnh
  try {
    await l.query(MIG);
    assert.equal((await l.query("SELECT schemaname FROM pg_views WHERE viewname = 'party_aliases' AND schemaname = $1", [S])).rows.length, 1, "view 177 phải nằm trong lược đồ phủ");
    // Lượt một: chỉ cảnh gộp, công tắc gộp bật. Lượt hai: mọi tin còn lại. Lượt ba: sau khi số trên tin đổi.
    for (const x of canh.filter((y) => y.gopSo)) for (const i of x.tin.keys()) if (!x.tin[i].sau) await themTin(x, i);
    await dung(true);
    for (const x of canh) for (const i of x.tin.keys()) if (!x.gopSo || x.tin[i].sau) await themTin(x, i);
    await dung(false);
    for (const x of canh.filter((y) => y.doi)) await c.query(`UPDATE ${S}.sale_offer_records SET seller_phone = $2 WHERE offer_id = $1`, [maTin(x, x.doi[0]), soE(x.doi[1])]);
    await dung(false);
    const canhCua = new Map(canh.flatMap((x) => [...x.tin.flatMap((t) => [t.tk && `ng5${HAT}${t.tk}`, soE(t.so)]), x.doi && soE(x.doi[1])].filter(Boolean).map((v) => [v, x.ten])));
    for (const r of (await l.query("SELECT object_key, value FROM registry_aliases WHERE kind <> 'ten'")).rows) cua.set(r.object_key, canhCua.get(r.value));
    for (const x of canh.filter((y) => y.vaiS06)) {
      const { rows: [r] } = await l.query("SELECT object_key FROM registry_aliases WHERE kind = 'tai_khoan_nguon' AND value = $1", [`ng5${HAT}${x.tin[0].tk}`]);
      await l.query("INSERT INTO party_roles (party_key, role, subject_key, method, evidence_tier, evidence, run_id) VALUES ($1, 'nguoi_dang', $2, 'source_field', 'fact', '{\"offer_id\":\"x\"}', 'ng5')", [r.object_key, `S06:ng5${HAT}`]);
    }
    // Hai bảng tổng hợp chỉ có số đếm theo người (430): một dòng mỗi người chưa gộp, khoá JSON như 430 ghi.
    for (const r of (await l.query("SELECT party_key FROM parties WHERE status <> 'merged'")).rows) {
      await chen(S, "party_activity_stats", { party_key: r.party_key, source: "S03", potential_evidence: { luat: "tiem-nang-v1", evidence_tier: "inferred", method: "e1_rule", hoat_dong: 0.1, lien_he: 1, n_offers_new_30d: 1, active_weeks_13: 1, contact_level: "xac_minh" } });
      await chen(S, "party_activity_weeks", { party_key: r.party_key, week_start: "2026-12-14" });
    }
  } finally {
    await l.end();
  }
  return { S, cua };
}
/** Số dòng lên của từng cảnh, theo thứ tự BANG_NGUOI. */
const demCanh = (theoBang, cua) => Object.fromEntries(CANH.map(({ ten }) => [ten,
  BANG_NGUOI.map((t) => (theoBang.get(t) ?? []).filter((d) => cua.get(d.party_key ?? d.object_key) === ten).length)]));
const HANG_LOC = "      const oLai = nguonN ? Object.entries(locNguoiTinAnh(data, nguonN)) : []; // NG5:loc-tin-anh";
/** Client đọc lược đồ phủ như lượt sync. */
async function voiPhu(S, viec) {
  const l = new pg.Client({ connectionString: DB, types: localTypes, options: `-c search_path=${S},public` });
  await l.connect();
  try {
    return await viec(l);
  } finally {
    await l.end();
  }
}
/** Một dòng của người mang định danh `gia` (tài khoản hay SĐT), đúng các cột lên cloud. */
const layDong = async (l, t, gia) => (await l.query(`SELECT row_to_json(y)::text AS j FROM (SELECT ${CLOUD_ALLOW[t].join(", ")} FROM ${t} x WHERE ${t === "party_aliases" ? "object_key" : "party_key"}
    = (SELECT object_key FROM registry_aliases WHERE kind <> 'ten' AND value = $1)${t === "party_aliases" ? " AND kind = 'ten'" : ""} LIMIT 1) y`, [gia])).rows.map((r) => r.j);

test("NG5-AC-9/nap-that: bộ dựng thật ghi đúng hai tình thế cần đo (bằng chứng vai lấy bản ảnh đang sống; số đổi thì vai cũ bị rút)", coDb, async () => {
  const { S, cua } = await phuAnh();
  const vai = (await c.query(`SELECT party_key, evidence, retracted_at FROM ${S}.party_roles`)).rows;
  const cuaCanh = (n) => vai.filter((v) => cua.get(v.party_key) === CANH.find((x) => x.n === n).ten);
  assert.deepEqual(cuaCanh(8).map((v) => v.evidence.offer_id), [maTin({ n: 8 }, 1)], "NG5-AC-9 tiền đề: vai của chủ thể hai bản ghi mang mã tin ảnh");
  assert.equal(cuaCanh(11).filter((v) => v.retracted_at != null).length, 1, "NG5-AC-9 tiền đề: vai của số cũ trên tin ảnh đã rút");
  assert.equal((await c.query(`SELECT count(*)::int AS n FROM ${S}.parties WHERE status = 'merged'`)).rows[0].n, 2, "NG5-AC-9 tiền đề: hai chuỗi gộp");
});

test("NG5-AC-9/ma-tran: chỉ dòng chứng được nguồn ngoài tin ảnh mới lên; người không truy được nguồn ở lại", coDb, async () => {
  const { S, cua } = await phuAnh();
  const r = await chayLuot(S);
  toiTrao(r);
  assert.deepEqual(demCanh(r.theoBang, cua), Object.fromEntries(CANH.map((x) => [x.ten, x.len])), "NG5-AC-9 số dòng lên theo cảnh × bảng");
  assert.ok(r.log.some((x) => /danh bạ Người không có nguồn ngoài tin ảnh, ở lại máy: parties \d+/.test(x)), "NG5-AC-9 lượt phải in số dòng ở lại");
  // Phép đếm SQL riêng của lệnh đo (E7) ra đúng tập dòng vắng khỏi payload; mã tài khoản S03 không bao giờ lên nên không so.
  const payload = new Map([...r.theoBang].map(([t, ds]) => [t, ds.map((d) => JSON.stringify(d))]));
  await voiPhu(S, async (l) => {
    const hoi = async (sql) => (await l.query(sql)).rows;
    const oLai = await oLaiTinAnh(hoi);
    const khoa = { parties: "party_key", party_activity_stats: "party_key", party_activity_weeks: "party_key || week_start" };
    for (const t of BANG_NGUOI) {
      const tat = (await hoi(`SELECT ${khoa[t] ?? "id::text"} AS k FROM ${t}${t === "party_aliases" ? " WHERE kind <> 'tai_khoan_nguon'" : ""}`)).map((x) => x.k);
      const len = new Set((r.theoBang.get(t) ?? []).map((d) => (t === "party_activity_weeks" ? d.party_key + d.week_start : String(d.id ?? d.party_key))));
      assert.deepEqual(oLai[t].filter((k) => tat.includes(k)).sort(), tat.filter((k) => !len.has(k)).sort(), `NG5-AC-9 ${t}: đếm SQL riêng lệch payload`);
    }
    // Không ô nào của sáu bảng mang mã tin, mã bài ảnh; mã tin chữ vẫn còn.
    const ma = new Set((await hoi(SQL_MA_ANH)).map((x) => x.ma));
    assert.equal(ma.size, 2 * CANH.flatMap((x) => x.tin).filter((t) => t.anh).length, "NG5-AC-9 số mã phải dò: một mã tin và một mã bài mỗi tin ảnh");
    assert.deepEqual(dongMangMa(payload, ma), {}, "NG5-AC-9 payload còn mã tin ảnh");
  });
  const chu = [...payload.values()].flat().join("\n");
  for (const m of [maTin({ n: 8 }, 0), maTin({ n: 5 }, 0)]) assert.ok(chu.includes(`"${m}"`), "NG5-AC-9 đối chứng: mã tin chữ phải còn trong bằng chứng");
});

test("NG5-AC-9/chieu-do: bỏ bước lọc → bộ soát trước khi gửi dừng ở pha scan, nêu bảng và số dòng, không câu nạp nào", coDb, async () => {
  const { S } = await phuAnh();
  const m = await banDotBien("loc-anh", HANG_LOC, "      const oLai = [];");
  const r = await chayLuot(S, { sync: m.syncOnce });
  assert.equal(r.loi?.phase, "scan", `NG5-AC-9 dòng tin ảnh không bị bộ soát bắt: ${r.loi?.phase}: ${r.loi?.message}`);
  for (const t of BANG_NGUOI) assert.match(r.loi.message, new RegExp(`\\b${t} = \\d+`), `NG5-AC-9 bộ soát phải nêu ${t}`);
  assert.equal(r.soStage, 0, "NG5-AC-9 không câu nạp nào khi soát dừng");
});
test("NG5-AC-9/chieu-do: bỏ bước gỡ mã → bộ soát dừng, nêu party_roles.evidence và party_contacts.evidence", coDb, async () => {
  const { S } = await phuAnh();
  const m = await banDotBien("go-ma", "      for (const c of mang) o[c] = boMaAnh(o[c], n);\n", "");
  const r = await chayLuot(S, { sync: m.syncOnce });
  assert.equal(r.loi?.phase, "scan", `NG5-AC-9 mã tin ảnh trong bằng chứng không bị bắt: ${r.loi?.phase}: ${r.loi?.message}`);
  assert.match(r.loi.message, /party_roles\.evidence = 1/);
  assert.match(r.loi.message, /party_contacts\.evidence = 1/);
  assert.equal(r.soStage, 0);
});
test("NG5-AC-9/chieu-do: bỏ luật mặc định ở lại → người có số đổi trên tin ảnh lọt lên, ma trận đỏ đúng cảnh ấy", coDb, async () => {
  const { S, cua } = await phuAnh();
  const m = await banDotBien("mac-dinh", "  if (!n.ngoai.has(cuoi)) return true;\n", "");
  const r = await chayLuot(S, { sync: m.syncOnce });
  toiTrao(r);
  assert.ok(demCanh(r.theoBang, cua)["số trên tin ảnh đổi"][0] > 0, "NG5-AC-9 chiều đỏ: bỏ luật mà cảnh «số trên tin ảnh đổi» vẫn ở lại — ma trận không phân biệt");
});

test("NG5-AC-9/cay-mot-dong: cấy một dòng vào payload từng bảng → đúng một vi phạm nêu bảng ấy; đối chứng dòng của người tin chữ → 0", coDb, async () => {
  const { S } = await phuAnh();
  await voiPhu(S, async (l) => {
    const n = await nguonNguoi(l);
    for (const t of BANG_NGUOI) {
      const cay = await layDong(l, t, `ng5${HAT}a1`);
      assert.equal(cay.length, 1, `NG5-AC-9 ${t}: phải có dòng để cấy`);
      assert.deepEqual(soatNguoiTinAnh(new Map([[t, cay]]), n), [`${t} = 1`], `NG5-AC-9 ${t}: một dòng cấy phải đỏ`);
      const sach = await layDong(l, t, `ng5${HAT}a5`);
      assert.equal(sach.length, 1, `NG5-AC-9 ${t}: đối chứng phải có dòng`);
      assert.deepEqual(soatNguoiTinAnh(new Map([[t, sach]]), n), [], `NG5-AC-9 ${t}: đối chứng tin chữ`);
    }
  });
});

test("NG5-AC-9/tung-cot: danh sách cột khai đúng bằng CLOUD_ALLOW; cấy mã tin ảnh vào từng cột → đỏ nêu đúng bảng; cột, khoá JSON chưa khai → dừng", coDb, async () => {
  for (const t of BANG_NGUOI) assert.deepEqual([...COT_SOAT_NGUOI[t].cot, ...Object.keys(COT_SOAT_NGUOI[t].json)].sort(), [...CLOUD_ALLOW[t]].sort(), `NG5-AC-9 ${t}: danh sách cột soát lệch CLOUD_ALLOW`);
  const { S } = await phuAnh();
  await voiPhu(S, async (l) => {
    const n = await nguonNguoi(l);
    for (const t of BANG_NGUOI) {
      const [j] = await layDong(l, t, `ng5${HAT}a5`);
      const soat = (thay) => soatNguoiTinAnh(new Map([[t, [JSON.stringify({ ...JSON.parse(j), ...thay })]]]), n);
      for (const ma of [maTin({ n: 1 }, 0), maBai({ n: 1 }, 0), `S03:ng51_0${HAT}`]) {
        for (const cot of COT_SOAT_NGUOI[t].cot) {
          const loi = soat({ [cot]: ma });
          assert.ok(loi.length === 1 && [`${t} = 1`, `${t}.${cot} = 1`].includes(loi[0]), `NG5-AC-9 ${t}.${cot}: cấy mã tin ảnh phải ra đúng một vi phạm, ra ${loi.length}`);
        }
        for (const [cot, khoa] of Object.entries(COT_SOAT_NGUOI[t].json)) for (const k of khoa) {
          assert.deepEqual(soat({ [cot]: { ...JSON.parse(j)[cot], [k]: [{ sau: ma }] } }), [`${t}.${cot} = 1`], `NG5-AC-9 ${t}.${cot}.${k}: cấy mã lồng sâu`);
        }
      }
      assert.deepEqual(soat({ cot_moi: 1 }), [`${t}.cot_moi chưa khai`], `NG5-AC-9 ${t}: cột mới chưa khai`);
      for (const cot of Object.keys(COT_SOAT_NGUOI[t].json)) assert.deepEqual(soat({ [cot]: { ...JSON.parse(j)[cot], trich: "x" } }), [`${t}.${cot}.trich chưa khai`], `NG5-AC-9 ${t}.${cot}: khoá mới chưa khai`);
    }
  });
});

test("NG5-AC-9/chua-ap-119: máy thu chưa có sổ bài ảnh → lượt chạy như cũ; có sổ mà thiếu view → dừng trước khi gửi", coDb, async () => {
  const { S } = await phuAnh(CANH.filter((x) => x.n === 5));
  await c.query(`DROP TABLE ${S}.s03_image_post_reads`);
  await c.query("ALTER VIEW public.s03_image_offer_ids RENAME TO ng5_view_119");
  try {
    const dung = await chayLuot(S);
    assert.match(dung.loi?.message ?? "", /thiếu view s03_image_offer_ids/, "NG5-AC-9 thiếu view phải dừng");
    assert.equal(dung.soStage, 0);
    await c.query("ALTER TABLE public.s03_image_post_reads RENAME TO ng5_so_119");
    const r = await chayLuot(S);
    toiTrao(r);
    assert.equal((r.theoBang.get("parties") ?? []).length, 2, "NG5-AC-9 chưa áp 119 thì chép như cũ");
  } finally {
    await c.query("ALTER TABLE IF EXISTS public.ng5_so_119 RENAME TO s03_image_post_reads");
    await c.query("ALTER VIEW public.ng5_view_119 RENAME TO s03_image_offer_ids");
  }
});

// ───── AC-10 (E13): công tắc mặc định tắt ─────
const loiTat = (r) => {
  const loi = [];
  if (BANG_NGUOI.some((t) => r.theoBang.has(t))) loi.push("NG5-AC-10 tắt mà vẫn gửi bảng Người");
  if (r.log.filter((x) => x.includes(`công tắc ${CONG_TAC_NGUOI} đang tắt`)).length !== 1) loi.push("NG5-AC-10 phải có đúng một dòng nêu công tắc");
  if (r.log.some((x) => x.includes("cloud chưa có bảng"))) loi.push("NG5-AC-10 tắt mà vẫn hỏi bảng Người ở cloud");
  if (!(r.theoBang.get("sale_offers") ?? []).length) loi.push("NG5-AC-10 bảng khác phải chép như cũ");
  return loi;
};
for (const [ten, congTac] of [
  ["chưa có dòng nào", []],
  ["dòng mới nhất tắt", [{ bat: true, ly_do: "x" }, { bat: false, ly_do: "y" }]],
  ["bat không phải boolean", [{ bat: "true", ly_do: "x" }]],
]) {
  for (const cloud of ["có bảng", "chưa có bảng"]) {
    test(`NG5-AC-10/tat/${ten}/cloud ${cloud}: không gửi, không thêm lời gọi, một dòng nêu công tắc`, coDb, async () => {
      const vang = cloud === "có bảng" ? [] : [...BANG_NGUOI];
      const r = await chayLuot(await phuNguoi({ congTac }), { vang });
      toiTrao(r);
      assert.deepEqual(loiTat(r), []);
      const nen = await chayLuot(await phuNguoi({ congTac }), { vang, fill: ["sale_offers"] });
      toiTrao(nen);
      assert.equal(r.goi.length, nen.goi.length, "NG5-AC-10 số lời gọi cloud phải bằng lượt không có sáu bảng");
    });
  }
}
test("NG5-AC-10/bat: dòng mới nhất bật → sáu bảng được gửi, không dòng công tắc", coDb, async () => {
  const r = await chayLuot(await phuNguoi({ congTac: [{ bat: false, ly_do: "x" }, { bat: true, ly_do: "y" }] }));
  toiTrao(r);
  for (const t of BANG_NGUOI) assert.ok((r.theoBang.get(t) ?? []).length > 0, `NG5-AC-10 bật mà ${t} không được gửi`);
  assert.ok(!r.log.some((x) => x.includes(CONG_TAC_NGUOI)));
});
test("NG5-AC-10/tat-van-soat: công tắc tắt, cloud có cột cấm → lượt vẫn dừng ở pha gate", coDb, async () => {
  const r = await chayLuot(await phuNguoi({ congTac: [] }), { camThem: [{ t: "market_metrics", c: "birth_date" }] });
  assert.equal(r.loi?.phase, "gate", "NG5-AC-10 bộ soát cột cấm không được theo công tắc");
});
test("NG5-AC-10/chieu-do: bỏ vế đọc công tắc → «NG5-AC-10 tắt mà vẫn gửi bảng Người»", coDb, async () => {
  const m = await banDotBien("cong-tac", "if (nguoi.length && !(batNguoi ?? (local ? await congTacNguoi(local) : false))) {", "if (false) {");
  const r = await chayLuot(await phuNguoi({ congTac: [] }), { sync: m.syncOnce });
  toiTrao(r);
  assert.ok(loiTat(r).includes("NG5-AC-10 tắt mà vẫn gửi bảng Người"));
});
test("NG5-AC-10/ghi: bật, tắt mỗi lần một dòng ops_audit có lý do; thiếu lý do hay giá trị lạ → từ chối, không ghi", coDb, async () => {
  const S = await phuNguoi({ congTac: [] });
  // Bảng phủ không có chuỗi id; câu ghi thật chạy trên bảng thật trong giao dịch ROLLBACK.
  await c.query("BEGIN");
  try {
    await c.query("DELETE FROM public.ops_audit WHERE action = $1", [CONG_TAC_NGUOI]);
    const dong = async () => (await c.query("SELECT detail FROM public.ops_audit WHERE action = $1 ORDER BY id", [CONG_TAC_NGUOI])).rows.map((r) => r.detail);
    assert.equal(await congTacNguoi(c), false, "NG5-AC-10 mặc định tắt");
    await ghiCongTacNguoi(c, { bat: true, lyDo: " lời riêng " });
    assert.equal(await congTacNguoi(c), true);
    await ghiCongTacNguoi(c, { bat: false, lyDo: "dừng" });
    assert.equal(await congTacNguoi(c), false);
    assert.deepEqual(await dong(), [{ bat: true, ly_do: "lời riêng" }, { bat: false, ly_do: "dừng" }]);
    for (const sai of [{ bat: true }, { bat: true, lyDo: " " }, { bat: true, lyDo: "--tron" }, { bat: null, lyDo: "x" }]) await assert.rejects(ghiCongTacNguoi(c, sai), /--cong-tac-nguoi/);
    assert.equal((await dong()).length, 2, "NG5-AC-10 lần bị từ chối không ghi dòng nào");
  } finally {
    await c.query("ROLLBACK");
    await c.query(`DROP SCHEMA IF EXISTS ${S} CASCADE`);
  }
});

test("NG5-AC-10/ap-md: tờ áp ghi bước bật công tắc cần lời riêng của Mạnh, kèm lệnh bật và lệnh tắt", () => {
  const ap = readFileSync(new URL("../_acceptance/danh-ba-nguoi-len-cloud/ap.md", import.meta.url), "utf8");
  assert.match(ap, /\| 4 \| Máy thu: \*\*bật công tắc\*\* `cloud-sync:danh-ba-nguoi`[^\n]*\*\*lời riêng của Mạnh\*\*/, "NG5-AC-10 ap.md thiếu bước bật cần lời riêng");
  for (const gt of ["bat", "tat"]) assert.match(ap, new RegExp(`sync-cloud\\.mjs --cong-tac-nguoi ${gt} --ly-do `), `NG5-AC-10 ap.md thiếu lệnh ${gt}`);
});

// ───── AC-11 (E14): số lời gọi của bước soát rò rỉ ─────
/** leakGate trên lược đồ cloud thử sau khi cấy; `boDong(k)` true → câu gộp «quên» trả dòng k. */
async function soatDem(cay, { gate = leakGate, boDong = () => false } = {}) {
  CL ??= await cloudLuocDo();
  await batDau();
  let goi = 0;
  try {
    if (cay) await cay(CL.S);
    const leaks = await gate(async (sql) => { goi++; return (await CL.exec(sql)).filter((r) => !("k" in r && "v" in r && boDong(r.k))); });
    return { leaks, goi };
  } finally {
    await c.query("ROLLBACK");
  }
}
const BANG_SOAT = ["source_registry", "airbnb_snapshots", "data_flow_snapshot", "media", "media_anh_kiem", "field_assertions", "registry_aliases",
  "offer_project", "offer_building", "offer_unit"];
const TANG_A = ["user_events", "user_profile", "review_queue"];
const cayMoi = (them = []) => async (S) => {
  for (const t of [...BANG_SOAT, ...TANG_A, "stg_ng5_a", ...them]) { await c.query(`CREATE TABLE ${S}.${t} (x int)`); await c.query(`INSERT INTO ${S}.${t} VALUES (1)`); }
  await c.query(`INSERT INTO ${S}.party_contacts (id, party_key, kind, value, evidence) VALUES (1, '${P1}', 'chat_profile', 'x', '{"dob": "x"}')`);
  await c.query(`INSERT INTO ${S}.party_aliases (id, object_key, kind, value, source) VALUES (1, '${P2}', 'tai_khoan_nguon', 'x', 'S03')`);
  await c.query(`INSERT INTO ${S}.party_roles (id, party_key, evidence) VALUES (1, '${P1}', '{"zalo_uid": "x"}')`);
};
const MONG_LEAK = [...BANG_SOAT.map((t) => `${t}=1`), "stg_ng5_a=1", ...TANG_A.map((t) => `bảng tầng A có dòng: ${t}=1`),
  "dòng chỉ ở máy thu có trên cloud: party_contacts (liên hệ không phải SĐT) = 1", "dòng chỉ ở máy thu có trên cloud: party_aliases (mã tài khoản S03) = 1",
  "khoá json cấm lên cloud (luật 6): party_contacts.evidence.dob = 1 dòng", "khoá json cấm lên cloud (luật 6): party_roles.evidence.zalo_uid = 1 dòng"].sort();
/** Vi phạm do cấy: bỏ dòng nền của lược đồ thử (DB lượt không có role anon). */
const boNen = async (leaks) => { const nen = (await soatDem()).leaks; return leaks.filter((x) => !nen.includes(x)).sort(); };

test("NG5-AC-11/du-vi-pham: mỗi bảng, mỗi luật cấy một dòng → câu gộp nêu đủ như soát từng bảng; trần giữ 45 giây", coDb, async () => {
  assert.equal(LEAK_GATE_TRAN_S, 45, "NG5-AC-11 trần không được nâng");
  assert.deepEqual(await boNen((await soatDem(cayMoi())).leaks), MONG_LEAK);
});
test("NG5-AC-11/so-loi-goi: thêm mười hai bảng thô vẫn đúng ngần ấy lời gọi, không quá 14", coDb, async () => {
  const it = await soatDem(cayMoi());
  const nhieu = await soatDem(cayMoi(Array.from({ length: 12 }, (_, i) => `stg_ng5_them_${i}`)));
  assert.equal(nhieu.goi, it.goi, "NG5-AC-11 số lời gọi tăng theo số bảng");
  assert.ok(it.goi <= 14, `NG5-AC-11 bước soát gọi ${it.goi} lần, quá 14`);
});
test("NG5-AC-11/thieu-dong: câu gộp quên trả một bảng → hỏi riêng bảng ấy, vi phạm vẫn nêu; chiều đỏ: bỏ bước hỏi riêng thì mất", coDb, async () => {
  const quen = new Set(["media", "review_queue", "party_aliases (mã tài khoản S03)"]);
  const boDong = (k) => quen.has(k);
  assert.deepEqual(await boNen((await soatDem(cayMoi(), { boDong })).leaks), MONG_LEAK, "NG5-AC-11 thiếu dòng trả lời bị đọc thành sạch");
  const m = await banDotBien("hoi-rieng", "for (const { k } of muc) if (!ra.has(k)) ra.set(k, await rieng(k));", "");
  const con = await boNen((await soatDem(cayMoi(), { boDong, gate: m.leakGate })).leaks);
  assert.deepEqual(MONG_LEAK.filter((x) => !con.includes(x)), ["bảng tầng A có dòng: review_queue=1", "dòng chỉ ở máy thu có trên cloud: party_aliases (mã tài khoản S03) = 1", "media=1"].sort(),
    "NG5-AC-11 chiều đỏ: bản bỏ bước hỏi riêng phải mất đúng ba vi phạm");
});
