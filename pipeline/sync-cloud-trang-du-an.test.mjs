// sync-cloud-trang-du-an.test.mjs — DA13 trang-du-an-invest E14 (AC-10): sync-cloud chở hồ sơ công khai dự án lên cloud.
// Chạy: bash db/db-thu.sh oneinvest_suite_da13s --chay node --test --test-concurrency=1 pipeline/sync-cloud-trang-du-an.test.mjs
// DB của riêng lượt (chép máy thu) + migration 164 (view). Cloud là exec GIẢ (khuôn sync-cloud-gan-tin.test.mjs): trả catalog dựng
// từ catalog máy thu, ghi lại câu nạp đầu rồi dừng — không ca nào gọi cloud thật. Ca cấy tên nguồn dựng lược đồ phủ riêng (da13s<n>)
// chứa BẢNG cùng tên với view và đọc bằng đúng đường đọc của sync (search_path phủ trước public). Thông điệp ca không in tên nguồn.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import pg from "pg";
import { findSourceNames } from "./lib/mask-source-names.mjs";
import { docSourceNameEntries } from "./lib/source-name-entries.mjs";
import { tepLenhBang } from "./lib/check-cloud-sync-khai.mjs";
import { BANG_TUY_CHON, CHILD_OF_LIVE, CLOUD_ALLOW, FILL, RENAME, localTypes, syncOnce } from "./sync-cloud.mjs";

const DB = process.env.DATABASE_URL;
const coDb = { skip: DB ? false : "thiếu DATABASE_URL — chạy qua db/db-thu.sh oneinvest_suite_da13s --chay" };
const MIG = readFileSync(new URL("../db/migrations/164_project_public_profiles.sql", import.meta.url), "utf8");
const BANG = "project_public_profiles";
const CATCHUP = "docs/ops/cloud-schema-catchup-2026-12-05-trang-du-an.sql";
// Bảng nối của danh bạ thuộc DN4 (mục 38: bảng stg_* thô không sync nguyên bảng) — hàng này không được thêm vào FILL.
const CAM = ["project_links", "s08_project_links"];

let c;
before(async () => {
  if (!DB) return;
  c = new pg.Client({ connectionString: DB, types: localTypes });
  await c.connect();
  const { rows: [{ db }] } = await c.query("SELECT current_database() AS db");
  if (db === "oneinvest") throw new Error("DATABASE_URL trỏ DB oneinvest dùng chung — chạy qua db/db-thu.sh (DB của lượt)");
  await c.query(MIG);
});
after(async () => { await c?.end(); });

/** Cloud GIẢ: `vang` = tên bảng cloud coi như chưa áp DDL (không có cột trong catalog). */
function cloudGia({ vang = [] } = {}) {
  const calls = [];
  const staged = [];
  const exec = async (sql) => {
    calls.push(sql);
    if (/INSERT INTO sync_stage\.rows/.test(sql)) {
      const m = sql.match(/(\$sync_[A-Za-z0-9]+\$)([\s\S]*)\1::jsonb/);
      staged.push(...JSON.parse(m[2]));
      throw new Error("DA13-DUNG-O-STAGE");
    }
    if (sql.includes("to_regclass('sync_stage.rows')")) return [{ r: "sync_stage.rows", s: "sync_stage.swaps" }];
    if (sql.includes("SELECT c.relname AS t, c.relkind::text AS kind")) {
      return [...sql.matchAll(/'([a-z0-9_]+)'/g)].map((x) => ({ t: x[1], kind: "r" }));
    }
    if (sql.includes("is_generated")) {
      const names = [...sql.matchAll(/'([a-z0-9_]+)'/g)].map((x) => x[1]).filter((t) => !vang.includes(t));
      const loc = names.map((t) => t.replace(/^ref_calib_/, "airdna_"));
      const { rows } = await c.query(
        `SELECT table_name AS t, column_name AS c FROM information_schema.columns WHERE table_schema = 'public' AND table_name = ANY($1)
         ORDER BY table_name, ordinal_position`, [loc]);
      return rows.map((r) => ({ t: RENAME(r.t), c: r.c, gen: false }));
    }
    if (sql.includes("aclexplode")) return [];
    if (sql.includes("FROM pg_roles WHERE rolname = 'anon'")) return [{ n: 1 }];
    if (/to_regclass\('public\./.test(sql)) return [{ r: null }];
    return [];
  };
  return { exec, staged, soCauNap: () => calls.filter((s) => /INSERT INTO sync_stage\.rows/.test(s)).length };
}
async function chayLuot(local, opts, cloud = {}) {
  const cg = cloudGia(cloud);
  const log = [];
  let loi = null;
  try {
    await syncOnce({ local, exec: cg.exec, log: (s) => log.push(String(s)), kieu: "tron", ...opts });
  } catch (e) {
    loi = e;
  }
  return { loi, staged: cg.staged, soCauNap: cg.soCauNap(), log };
}
const quaScan = (r) => r.loi && /DA13-DUNG-O-STAGE/.test(r.loi.message) && r.loi.phase === "stage";
const moLocal = async (schema) => {
  const l = new pg.Client({ connectionString: DB, types: localTypes, ...(schema ? { options: `-c search_path=${schema},public` } : {}) });
  await l.connect();
  return l;
};

/** Danh sách FILL rút từ chữ của một bản sync-cloud, mở cả phần trải `...TÊN`. Không thấy khối → null. */
function rutFill(src) {
  const khoi = src.match(/export const FILL = \[([\s\S]*?)\];/);
  if (!khoi) return null;
  const mang = (chu) => [...chu.replace(/\/\/[^\n]*/g, "").matchAll(/"([a-z0-9_]+)"|\.\.\.([A-Z_]+)/g)].flatMap((m) =>
    m[1] ? [m[1]] : mang(src.match(new RegExp(`export const ${m[2]} = Object\\.freeze\\(\\[([\\s\\S]*?)\\]\\)`))?.[1] ?? ""));
  return mang(khoi[1]);
}
/** Lệch của danh sách nhánh so với danh sách main. Bảng thêm phải khai tệp lệnh cloud, và tệp ấy phải tạo đúng bảng. */
function lechFill(goc, fill, khai, tepTao) {
  if (goc.length <= 25 || !goc.includes("parties")) return [`rút FILL của main thiếu (${goc.length} bảng) — phép so mù`];
  return [
    ...fill.filter((x) => !goc.includes(x) && !(khai.has(x) && tepTao[x]?.includes(khai.get(x)))).map((x) => `${x}: thêm vào FILL mà không khai tệp lệnh tạo bảng trên cloud`),
    ...goc.filter((x) => !fill.includes(x)).map((x) => `${x}: bị bỏ khỏi FILL`),
  ];
}
/** FILL của nhánh chính (để đo phần hàng này thêm). Không đọc được (CI cạn lịch sử) → null, ca dựa vào phép soát trực tiếp. */
function fillCuaMain() {
  try {
    const src = execFileSync("git", ["show", "origin/main:pipeline/sync-cloud.mjs"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
    return rutFill(src);
  } catch {
    return null;
  }
}

// ───── E14: bảng có trong FILL, là bảng tuỳ chọn, không kéo bảng nối hay stg_* ─────
test("DA13-E14/trong-fill", () => {
  assert.ok(FILL.includes(BANG), `FILL thiếu ${BANG}`);
  assert.equal(BANG_TUY_CHON.get(BANG), CATCHUP, `${BANG} phải là bảng tuỳ chọn trỏ ${CATCHUP} (cloud chưa áp DDL thì lượt không dừng)`);
  assert.equal(CHILD_OF_LIVE[BANG], undefined, "hồ sơ dự án không phải con của tin sống");
  assert.equal(CLOUD_ALLOW[BANG], undefined, "hồ sơ dự án không phải bảng người bán");
  for (const t of CAM) assert.ok(!FILL.includes(t), `${t} không được vào FILL (bảng nối thuộc DN4)`);
  assert.deepEqual(FILL.filter((t) => t.startsWith("stg_")), [], "không bảng stg_* nào vào FILL");
});
test("DA13-E14/fill-so-voi-main", (t) => {
  const goc = fillCuaMain();
  if (!goc) return t.skip("không đọc được origin/main — ca trong-fill đã soát trực tiếp");
  const tepTao = tepLenhBang(new URL("..", import.meta.url).pathname);
  assert.deepEqual(rutFill(readFileSync(new URL("./sync-cloud.mjs", import.meta.url), "utf8")), [...FILL], "phép rút chữ phải ra đúng FILL đang chạy");
  assert.deepEqual(lechFill(goc, FILL, BANG_TUY_CHON, tepTao), []);
  // Chiều đỏ của phép so: bảng không khai lệnh, bảng khai tệp không tạo nó, bảng bị bỏ, danh sách rút thiếu.
  const khaiSai = new Map([...BANG_TUY_CHON, ["bang_khai_sai", CATCHUP]]);
  assert.match(lechFill(goc, [...FILL, "bang_la"], BANG_TUY_CHON, tepTao).join(), /^bang_la: thêm vào FILL mà không khai/);
  assert.match(lechFill(goc, [...FILL, "bang_khai_sai"], khaiSai, tepTao).join(), /^bang_khai_sai: thêm vào FILL mà không khai/);
  assert.match(lechFill(goc, FILL.filter((x) => x !== "areas"), BANG_TUY_CHON, tepTao).join(), /^areas: bị bỏ khỏi FILL/);
  assert.match(lechFill(goc.filter((x) => x !== "parties"), FILL, BANG_TUY_CHON, tepTao).join(), /phép so mù/);
});

// ───── Đối chứng dương: lượt sạch chép đủ dòng, đủ cột của view ─────
test("DA13-E14/luot-sach", coDb, async () => {
  const { rows: [{ n }] } = await c.query(`SELECT count(*)::int AS n FROM ${BANG}`);
  assert.ok(n > 0, "tiền đề: view có dòng trên DB lượt");
  const { rows: cot } = await c.query(
    `SELECT column_name AS c FROM information_schema.columns WHERE table_schema = 'public' AND table_name = $1 ORDER BY ordinal_position`, [BANG]);
  const l = await moLocal();
  try {
    const r = await chayLuot(l, { fill: [BANG] });
    assert.ok(quaScan(r), `lượt sạch phải tới câu nạp (pha ${r.loi?.phase}: ${r.loi?.message?.slice(0, 120)})`);
    assert.equal(r.staged.length, n, "số dòng gửi phải bằng số dòng view");
    assert.deepEqual(Object.keys(r.staged[0]).sort(), cot.map((x) => x.c).sort(), "dòng gửi phải đủ cột của view");
    assert.equal(new Set(r.staged.map((x) => String(x.project_node_id))).size, n, "mỗi dự án một dòng");
  } finally {
    await l.end();
  }
});
test("DA13-E14/cloud-thieu-bang", coDb, async () => {
  const l = await moLocal();
  try {
    const r = await chayLuot(l, { fill: ["areas", BANG] }, { vang: [BANG] });
    assert.ok(quaScan(r), `cloud chưa có bảng: lượt không được dừng (pha ${r.loi?.phase}: ${r.loi?.message?.slice(0, 120)})`);
    const dong = r.log.filter((s) => s.includes(`bỏ qua ${BANG} — cloud chưa có bảng`));
    assert.equal(dong.length, 1, "đúng một dòng cảnh báo");
    assert.ok(dong[0].includes(CATCHUP), "dòng cảnh báo phải nêu tệp DDL");
    assert.ok(!r.staged.some((x) => "project_node_id" in x), "bảng vắng trên cloud không được có câu nạp");
  } finally {
    await l.end();
  }
});

// ───── Ô chữ mang tên nguồn: che thì gửi mã, tắt che thì bộ soát rò đỏ đúng tên cột ─────
test("DA13-E14/che-va-soat-ro", coDb, async () => {
  const entries = await docSourceNameEntries(c);
  const e = entries.find((x) => x.realName.trim().length >= 4);
  assert.ok(e, "tiền đề: sổ của lượt có tên nguồn");
  await c.query(`DROP SCHEMA IF EXISTS da13s1 CASCADE; CREATE SCHEMA da13s1`);
  await c.query(`CREATE TABLE da13s1.${BANG} AS SELECT * FROM public.${BANG} ORDER BY project_node_id LIMIT 5`);
  const { rows: [k] } = await c.query(`SELECT project_node_id FROM da13s1.${BANG} ORDER BY 1 LIMIT 1`);
  await c.query(`UPDATE da13s1.${BANG} SET investor = $1 WHERE project_node_id = $2`, [`Công ty ${e.realName}`, k.project_node_id]);
  const l = await moLocal("da13s1");
  try {
    const bat = await chayLuot(l, { fill: [BANG] });
    assert.ok(quaScan(bat), `có che mà lượt không qua soát (pha ${bat.loi?.phase})`);
    assert.equal(bat.staged.length, 5, "lượt đọc đúng bảng phủ");
    const gui = bat.staged.find((r) => String(r.project_node_id) === String(k.project_node_id));
    assert.ok(gui, "dòng cấy phải có trong payload");
    assert.equal(findSourceNames(JSON.stringify(bat.staged), entries).length, 0, "payload đã che còn tên nguồn");
    assert.ok(gui.investor.includes(e.code), "chủ đầu tư gửi đi phải mang mã nguồn thay cho tên thật");
    const tat = await chayLuot(l, { fill: [BANG], che: false });
    assert.equal(tat.loi?.phase, "scan", "tắt che mà lượt không dừng ở bước soát");
    assert.ok(tat.loi.message.includes(`${BANG}.investor`), `thông điệp phải nêu ${BANG}.investor`);
    assert.equal(findSourceNames(tat.loi.message, entries).length, 0, "thông điệp không được chứa tên nguồn");
    assert.equal(tat.soCauNap, 0, "exec cloud giả không được nhận câu nạp");
  } finally {
    await l.end();
    await c.query("DROP SCHEMA IF EXISTS da13s1 CASCADE");
  }
});
