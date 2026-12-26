import test from "node:test"; import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { createServer } from "node:http";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

/**
 * 2112-15 mở lại lần 3 (claudedp-2112-15): bộ thu S05 chỉ thoát MÃ 42 lúc
 * tạm dừng khi lời gọi đặt S05_MA_TAM_DUNG=1 (script lịch hỏi ý định tạm
 * dừng để thoát sớm trước khoá nạp chung); mọi nơi gọi khác (test
 * cong-tac-that đã ký TV2b, gọi tay) thoát 0 như cũ. Lỗi đọc trạng thái →
 * 1 ở CẢ HAI chế độ (fail-closed không đổi). 0 lời gọi nhà cung cấp trong
 * mọi ca tạm dừng. Chạy trên DB lượt (db-thu.sh --chay-trong cấp
 * TEST_DATABASE_URL_ADMIN) — không chạm :5433 chung, không gọi nguồn.
 */

// Khuôn cong-tac-that: tự CREATE DATABASE tạm trên cùng máy chủ DB_ROOT.
const TAMP_DB = `zcode_s05_matd_test_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
const DB_ROOT = process.env.TEST_DATABASE_URL_ADMIN ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest";
const urlTren = (ten, cong) => { const u = new URL(DB_ROOT); u.pathname = `/${ten}`; if (cong) u.port = cong; return u.toString(); };
const DB = urlTren(TAMP_DB);
const DB_CONG_DONG = urlTren("khong_co", "1"); // cổng đóng — connect fail ngay

const PSQL = (sql) => {
  const r = spawnSync("node", ["--input-type=module", "-e", `
    const pg = (await import("pg")).default;
    const c = new pg.Client({ connectionString: "${DB}" });
    try { await c.connect(); const r = await c.query(${JSON.stringify(sql)}); await c.end(); }
    catch (e) { console.error(e.message); process.exit(1); }
  `], { encoding: "utf8", timeout: 30_000, cwd: join(import.meta.dirname, "..") });
  return r;
};

test.before(async () => {
  const admin = (await import("pg")).default;
  const c = new admin.Client({ connectionString: DB_ROOT });
  await c.connect();
  await c.query(`DROP DATABASE IF EXISTS ${TAMP_DB}`);
  await c.query(`CREATE DATABASE ${TAMP_DB}`);
  await c.end();
  const client = new admin.Client({ connectionString: DB });
  await client.connect();
  await client.query(`
    CREATE TABLE source_registry (code text PRIMARY KEY, status text NOT NULL DEFAULT 'active', reason text, resume_when timestamptz);
    CREATE TABLE collection_units (
      id serial PRIMARY KEY, source_code text NOT NULL, group_key text NOT NULL, name text,
      status text NOT NULL DEFAULT 'active', enabled boolean GENERATED ALWAYS AS (status = 'active') STORED,
      params jsonb NOT NULL DEFAULT '{}', note text, reason text, resume_when timestamptz,
      created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now());
    CREATE VIEW source_groups AS
      SELECT id, source_code, group_key, name, enabled, params, note, created_at, updated_at, status, reason, resume_when
        FROM collection_units;
  `);
  await client.end();
  // nguồn PAUSED — mọi ca của tệp này chạy đường tạm dừng (không gọi nguồn)
  PSQL("INSERT INTO source_registry(code, status) VALUES ('S05','paused')");
});

test.after(async () => {
  const admin = (await import("pg")).default;
  const c = new admin.Client({ connectionString: DB_ROOT });
  await c.connect();
  await c.query(`DROP DATABASE IF EXISTS ${TAMP_DB}`);
  await c.end();
});

function fakeProvider() {
  const hits = [];
  const srv = createServer(async (req, res) => {
    const u = new URL(req.url, "http://x");
    let body = "";
    for await (const chunk of req) body += chunk;
    hits.push(u.searchParams.toString() + (body ? ` ${body}` : ""));
    res.end(JSON.stringify({ data: { status: "SUCCEEDED", defaultDatasetId: "d1" } }));
  });
  return {
    hits,
    start: () => new Promise((d) => srv.listen(0, "127.0.0.1", d)),
    addr: () => `http://127.0.0.1:${srv.address().port}`,
    close: () => new Promise((d) => srv.close(d)),
  };
}

function fakeHome() {
  const h = mkdtempSync(join(tmpdir(), "s05matd-home-"));
  mkdirSync(join(h, ".openclaw/credentials"), { recursive: true });
  mkdirSync(join(h, ".oneinvest"), { recursive: true });
  writeFileSync(join(h, ".oneinvest/cloud.env"), "APIFY_TOKEN=fake-token\nAPIFY_ACTOR_ID=fake-actor\n");
  return { home: h, cleanup: () => rmSync(h, { recursive: true, force: true }) };
}

// spawn BẤT ĐỒNG BỘ (spawnSync đóng băng event loop — server giả trong cùng
// tiến trình không nhận được kết nối của con, cong-tac-that đã đo)
const chay = (extraEnv, home) =>
  new Promise((resolve) => {
    const c = spawn("node", [join(import.meta.dirname, "../apify-facebook-collector.mjs")], {
      env: { ...process.env, ...extraEnv, HOME: home },
      stdio: ["ignore", "pipe", "pipe"], cwd: join(import.meta.dirname, ".."),
    });
    let out = "";
    const gio = setTimeout(() => c.kill("SIGKILL"), 90_000);
    c.stdout.on("data", (d) => (out += d));
    c.stderr.on("data", (d) => (out += d));
    c.on("close", (code) => { clearTimeout(gio); resolve({ code, out: out.trim() }); });
  });

const dongNhac = (pv, fh) => {
  pv.close().catch(() => {});
  fh.cleanup();
};

test("TV2b-42 (a): tạm dừng CÓ S05_MA_TAM_DUNG=1 → thoát 42, một dòng bỏ qua thu, 0 lời gọi nhà cung cấp", async () => {
  const pv = fakeProvider(); await pv.start();
  const fh = fakeHome();
  try {
    const r = await chay({ DATABASE_URL: DB, APIFY_API: `${pv.addr()}/apify`, S05_MA_TAM_DUNG: "1" }, fh.home);
    assert.equal(r.code, 42, `exit 42 khi có biến (out: ${r.out})`);
    assert.match(r.out.split("\n").filter(Boolean).pop(), /^S05 .* — bỏ qua thu/);
    assert.match(r.out, /nguon-paused/);
    assert.equal((r.out.match(/bỏ qua thu/g) ?? []).length, 1, "đúng MỘT dòng bỏ qua thu");
    assert.equal(pv.hits.length, 0, "0 lời gọi nhà cung cấp");
  } finally { dongNhac(pv, fh); }
});

test("TV2b-42 (b): tạm dừng KHÔNG có biến → thoát 0 như cũ, một dòng bỏ qua thu, 0 lời gọi nhà cung cấp", async () => {
  const pv = fakeProvider(); await pv.start();
  const fh = fakeHome();
  try {
    const r = await chay({ DATABASE_URL: DB, APIFY_API: `${pv.addr()}/apify` }, fh.home);
    assert.equal(r.code, 0, `exit 0 khi không có biến (out: ${r.out})`);
    assert.match(r.out.split("\n").filter(Boolean).pop(), /^S05 .* — bỏ qua thu/);
    assert.equal((r.out.match(/bỏ qua thu/g) ?? []).length, 1, "đúng MỘT dòng bỏ qua thu");
    assert.equal(pv.hits.length, 0, "0 lời gọi nhà cung cấp");
  } finally { dongNhac(pv, fh); }
});

test("TV2b-42 (c): lỗi đọc trạng thái → thoát 1 ở CẢ HAI (có và không có biến)", async () => {
  const fh = fakeHome();
  try {
    const c1 = await chay({ DATABASE_URL: DB_CONG_DONG, S05_MA_TAM_DUNG: "1" }, fh.home);
    assert.equal(c1.code, 1, `lỗi đọc trạng thái có biến → 1 (được ${c1.code})`);
    const c2 = await chay({ DATABASE_URL: DB_CONG_DONG }, fh.home);
    assert.equal(c2.code, 1, `lỗi đọc trạng thái không biến → 1 (được ${c2.code})`);
  } finally { fh.cleanup(); }
});
