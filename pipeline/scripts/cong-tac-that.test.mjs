import test from "node:test"; import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { createServer } from "node:http";
import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

/**
 * 2610-13 (TV2b cong-tac-that, T3): mọi đường thu hỏi «có được thu không»
 * DUY NHẤT qua pipeline/lib/vong-doi.mjs TRƯỚC khi gọi nhà cung cấp — từ
 * chối thì 0 lời gọi + thoát 0 + một dòng mã S0x + lý_do; KHÔNG còn
 * FALLBACK_GROUPS/FALLBACK_REGIONS (fail-closed); vùng nạp chotot-daily từ DB.
 *
 * BT12 nấc 1: collect S05/S06 đọc tệp quyền qua NGƯỜI ĐỌC (phatQuyen viết tệp tạm,
 * QUYEN_THU_TEP) — không còn đọc sổ để quyết thu; seed/sổ chỉ còn phục vụ ca vong-doi
 * CLI (đo ở máy kiểm, không chạy ở máy thu — ranh giới không chạm DB máy thu).
 *
 * Nhà cung cấp GIẢ: HTTP server đếm lời gọi theo query; DB TẬP: schema tối
 * giản (source_registry + source_groups) đủ cho docTrangThai — luật nằm ở
 * vong-doi, không cần CHECK của migration 047.
 */

// 2610-13 vòng 3: tự CREATE DATABASE tạm qua pg (không docker exec — CI dùng
// service postgres); lược đồ tối giản đúng hình 047/048 (source_groups = VIEW
// trên collection_units như thật); DROP khi xong.
const TAMP_DB = `zcode_tv2b_test_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
const DB_ROOT = process.env.TEST_DATABASE_URL_ADMIN ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest";
// Cùng máy chủ với DB_ROOT (cụm dùng một lần của db-thu.sh --chay-trong, Postgres của CI), không ghim :5433.
const urlTren = (ten) => { const u = new URL(DB_ROOT); u.pathname = `/${ten}`; return u.toString(); };
const DB = urlTren(TAMP_DB);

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
  // Tạo database tạm + lược đồ TỐI GIẢN đúng hình thật: bộ db/migrations không
  // chạy được từ DB trống (012 cần area_sources do pipeline/sql dựng), nên dựng
  // tay đúng hai thứ các script đọc — source_registry và source_groups là VIEW
  // trên collection_units (048), cột group_key + enabled sinh từ status (047).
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
});

test.after(async () => {
  const admin = (await import("pg")).default;
  const c = new admin.Client({ connectionString: DB_ROOT });
  await c.connect();
  await c.query(`DROP DATABASE IF EXISTS ${TAMP_DB}`);
  await c.end();
});

// source_groups là VIEW trên collection_units (migration 048) — seed qua bảng thật
const seed = (rows) => {
  PSQL("DELETE FROM collection_units");
  PSQL("DELETE FROM source_registry");
  PSQL(`INSERT INTO source_registry(code, status) VALUES ${rows.registry.map((r) => `('${r[0]}','${r[1]}')`).join(",")}`);
  for (const g of rows.groups ?? []) {
    PSQL(`INSERT INTO collection_units(source_code, group_key, status, params) VALUES ('${g.sc}','${g.key}','${g.st}','${JSON.stringify(g.params ?? {})}')`);
  }
};

/** Server giả: đếm lời gọi theo nguồn; trả payload đúng hình mỗi nhà cung cấp. */
function fakeProvider() {
  const hits = [];
  const srv = createServer(async (req, res) => {
    const u = new URL(req.url, "http://x");
    // ghi cả thân POST: startRun gửi startUrls trong body, không trong query
    let body = "";
    for await (const chunk of req) body += chunk;
    hits.push(u.searchParams.toString() + (body ? ` ${body}` : ""));
    if (u.pathname.startsWith("/apify")) {
      // APIFY_API=<fake>/apify — start run / poll / dataset
      if (u.pathname.includes("runs") && !u.pathname.includes("status") && req.method === "POST") {
        res.end(JSON.stringify({ data: { id: "r1" } }));
      } else if (u.pathname.includes("dataset")) {
        res.end(JSON.stringify([]));
      } else {
        res.end(JSON.stringify({ data: { status: "SUCCEEDED", defaultDatasetId: "d1" } }));
      }
      return;
    }
    // CHOTOT: mọi query → ads rỗng (chỉ đếm lời gọi theo region_v2)
    res.end(JSON.stringify({ ads: [] }));
  });
  return {
    hits,
    port: null,
    start: () => new Promise((d) => srv.listen(0, "127.0.0.1", d)),
    addr: () => `http://127.0.0.1:${srv.address().port}`,
    close: () => new Promise((d) => srv.close(d)),
  };
}

function fakeHome() {
  const h = mkdtempSync(join(tmpdir(), "tv2b-home-"));
  mkdirSync(join(h, ".openclaw/credentials"), { recursive: true });
  mkdirSync(join(h, ".oneinvest"), { recursive: true });
  writeFileSync(join(h, ".oneinvest/cloud.env"), "APIFY_TOKEN=fake-token\nAPIFY_ACTOR_ID=fake-actor\n");
  return { home: h, cleanup: () => rmSync(h, { recursive: true, force: true }) };
}

/** BT12 nấc 1 (claudedp-2612-4): viết một tệp quyền tạm cho ca (thay seed sổ —
 *  collect S05/S06 đọc tệp qua NGƯỜI ĐỌC, không còn đọc sổ để quyết thu).
 *  `donVi` = [{key, chay, ly_do, params}]. Trả biến môi trường QUYEN_THU_TEP. */
function phatQuyen(cacNguon) {
  const tep = mkdtempSync(join(tmpdir(), "tv2b-quyen-")) + "/quyen-thu.json";
  const nguon = {};
  for (const [ma, o] of Object.entries(cacNguon)) {
    nguon[ma] = {
      chay: o.chay !== false,
      ly_do: o.ly_do ?? "",
      don_vi: (o.donVi ?? []).map((d) => ({ khoa: d.key, chay: d.chay !== false, ly_do: d.ly_do ?? "", tham_so: d.params ?? {} })),
    };
  }
  writeFileSync(tep, JSON.stringify({ schemaVersion: 1, phat_luc: new Date().toISOString(), nguon }));
  return { QUYEN_THU_TEP: tep };
}

// spawn BẤT ĐỒNG BỘ: spawnSync đóng băng event loop cha → server giả trong
// cùng tiến trình không nhận được kết nối của con (đã ngồi tìm một buổi).
const chay = (file, args, extraEnv, home) =>
  new Promise((resolve) => {
    const c = spawn("node", [file, ...args], {
      env: { ...process.env, ...extraEnv, ...(home ? { HOME: home } : {}) },
      stdio: ["ignore", "pipe", "pipe"], cwd: join(import.meta.dirname, ".."),
    });
    let out = "";
    const gio = setTimeout(() => c.kill("SIGKILL"), 90_000);
    c.stdout.on("data", (d) => (out += d));
    c.stderr.on("data", (d) => (out += d));
    c.on("close", (code) => { clearTimeout(gio); resolve({ code, out: out.trim() }); });
  });

const S05 = join(import.meta.dirname, "../apify-facebook-collector.mjs");
const S06 = join(import.meta.dirname, "../collect-chotot.mjs");

test("TV2b (a): S05 paused → 0 lời gọi, thoát 0, một dòng mã + lý_do", async () => {
  const qEnv = phatQuyen({ S05: { chay: false, ly_do: "nguon-paused", donVi: [{ key: "g1", chay: true }] } });
  const pv = fakeProvider(); await pv.start();
  const fh = fakeHome();
  try {
    const r = await chay(S05, [], { DATABASE_URL: DB, APIFY_API: `${pv.addr()}/apify`, ...qEnv }, fh.home);
    assert.equal(r.code, 0, `exit 0 (out: ${r.out})`);
    assert.match(r.out.split("\n").filter(Boolean).pop(), /^S05 .* — bỏ qua thu/);
    assert.match(r.out, /nguon-paused/);
    assert.equal(pv.hits.length, 0, "0 lời gọi nhà cung cấp");
  } finally { await pv.close(); fh.cleanup(); }
});

test("TV2b (b): S05 active nhưng 0 nhóm active → 0 lượt, KHÔNG fallback, thoát 0", async () => {
  const qEnv = phatQuyen({ S05: { chay: true, donVi: [
    { key: "g1", chay: false, ly_do: "nhom-paused" }, { key: "g2", chay: false, ly_do: "nhom-retired" },
  ] } });
  const pv = fakeProvider(); await pv.start();
  const fh = fakeHome();
  try {
    const r = await chay(S05, [], { DATABASE_URL: DB, APIFY_API: `${pv.addr()}/apify`, ...qEnv }, fh.home);
    assert.equal(r.code, 0);
    assert.match(r.out, /khong-con-nhom-active/);
    assert.equal(pv.hits.length, 0, "không rơi về danh sách cứng — 0 lời gọi");
  } finally { await pv.close(); fh.cleanup(); }
});

/** Chạy THẬT scripts/chotot-daily.sh trên cây tạm: vong-doi + pg thật, mọi bước thu/nạp/transform giả. */
function chotDailyThat(dbUrl, tepQuyen) {
  const T = mkdtempSync(join(tmpdir(), "tv2b-cd-"));
  const repo = join(import.meta.dirname, "../..");
  const napLog = join(T, "nap.log");
  for (const d of ["scripts/lib", "pipeline/lib", "pipeline/logs"]) mkdirSync(join(T, d), { recursive: true });
  for (const f of ["scripts/chotot-daily.sh", "scripts/lib/job-step.sh", "collector/contract/quyen-thu.mjs", "pipeline/lib/vong-doi.mjs"]) {
    mkdirSync(join(T, f, ".."), { recursive: true });
    writeFileSync(join(T, f), readFileSync(join(repo, f)));
  }
  symlinkSync(join(repo, "pipeline/node_modules"), join(T, "pipeline/node_modules"));
  writeFileSync(join(T, "pipeline/collect-chotot.mjs"), "process.exit(0);\n");
  writeFileSync(join(T, "pipeline/import-chotot.mjs"),
    `import { appendFileSync } from "node:fs"; import { basename, dirname } from "node:path";\nappendFileSync(${JSON.stringify(napLog)}, basename(dirname(process.argv[2])) + "\\n");\n`);
  for (const f of ["transform-chotot", "transform-media", "refresh-bait-gap", "resolve-properties", "xep-hang-gia"]) {
    writeFileSync(join(T, `pipeline/${f}.mjs`), "process.exit(0);\n");
  }
  for (const v of ["hanoi", "da-nang", "hcmc", "hp"]) {
    mkdirSync(join(T, `collector/snapshots/${v}/${v}__chotot-ads__20261030T000000`), { recursive: true });
  }
  const r = spawnSync("bash", [join(T, "scripts/chotot-daily.sh")], {
    env: { ...process.env, DATABASE_URL: dbUrl, ...(tepQuyen ? { QUYEN_THU_TEP: tepQuyen } : {}) },
    encoding: "utf8", timeout: 60_000,
  });
  return {
    code: r.status, out: (r.stdout ?? "") + (r.stderr ?? ""),
    napVung: () => (existsSync(napLog) ? readFileSync(napLog, "utf8").trim().split("\n").filter(Boolean) : []),
    cleanup: () => rmSync(T, { recursive: true, force: true }),
  };
}

test("TV2b (c)+(d): S06 — vùng active được thu (kể cả vùng MỚI), vùng paused/retired bị bỏ, nạp theo DB", async () => {
  // BT12 nấc 1 + soát lần 3: seed GIỮ NGUYÊN như bản gốc (chotot-daily còn đọc vùng
  // NẠP từ DB qua vong-doi — bước nạp, AC-9 không cấm); chỉ THÊM bước phát tệp quyền.
  seed({ registry: [["S06", "active"]], groups: [
    { sc: "S06", key: "hanoi", st: "active", params: { region_v2: 12000, cityCode: "vn-hanoi" } },
    { sc: "S06", key: "da-nang", st: "active", params: { region_v2: 4700, cityCode: "vn-da-nang" } }, // vùng MỚI
    { sc: "S06", key: "hcmc", st: "paused", params: { region_v2: 13000, cityCode: "vn-hcmc" } },      // (d) bị bỏ
    { sc: "S06", key: "hp", st: "retired", params: { region_v2: 5500, cityCode: "vn-hp" } },          // (d) bị bỏ
  ] });
  const qEnv6 = phatQuyen({ S06: { chay: true, donVi: [
    { key: "hanoi", chay: true, params: { region_v2: 12000, cityCode: "vn-hanoi" } },
    { key: "da-nang", chay: true, params: { region_v2: 4700, cityCode: "vn-da-nang" } }, // vùng MỚI
    { key: "hcmc", chay: false, ly_do: "nhom-paused", params: { region_v2: 13000, cityCode: "vn-hcmc" } },   // (d) bị bỏ
    { key: "hp", chay: false, ly_do: "nhom-retired", params: { region_v2: 5500, cityCode: "vn-hp" } },       // (d) bị bỏ
  ] } });
  const pv = fakeProvider(); await pv.start();
  const snapRoot = mkdtempSync(join(tmpdir(), "tv2b-snap-"));
  try {
    const r = await chay(S06, [], {
      DATABASE_URL: DB, CHOTOT_API: `${pv.addr()}/ct`, CHOTOT_SNAP_ROOT: snapRoot,
      CHOTOT_MAX_PAGES: "1", CHOTOT_REGIONS: "", CHOTOT_JITTER: "0", ...qEnv6,
    });
    assert.equal(r.code, 0, `exit 0 (out: ${r.out.slice(-400)})`);
    const vungGoi = pv.hits.map((h) => new URLSearchParams(h).get("region_v2"));
    assert.ok(vungGoi.includes("12000") && vungGoi.includes("4700"), "thu cả vùng mới da-nang");
    assert.ok(!vungGoi.includes("13000") && !vungGoi.includes("5500"), "paused/retired KHÔNG được bắn");
    // nạp theo DB: chạy THẬT scripts/chotot-daily.sh trên cây tạm — vong-doi thật + DB tạm,
    // collect/import/transform giả; import giả ghi vùng của snapshot được nạp
    const nap = chotDailyThat(DB, qEnv6.QUYEN_THU_TEP);
    try {
      assert.equal(nap.code, 0, `chotot-daily exit 0 (out: ${nap.out.slice(-400)})`);
      assert.deepEqual(nap.napVung(), ["hanoi", "da-nang"], "chotot-daily nạp vùng mới, bỏ paused/retired");
    } finally { nap.cleanup(); }
  } finally { await pv.close(); rmSync(snapRoot, { recursive: true, force: true }); }
});

// BT12 nấc 1 (AC-9): ca «DB lỗi thì không thu» cũ RỜI BẢNG — cổng quyền giờ đọc
// tệp (không mở DB); hai chiều «tệp vắng» và «tệp hỏng» nằm ở quyen-thu.test.mjs
// (QT-7, QT-8) và E8.

test("TV2b (f): trạng thái lạ → chặn (fail-closed) — nguồn lẫn đơn vị", async () => {
  const qEnv = phatQuyen({ S05: { chay: false, ly_do: "trang-thai-la:nguon", donVi: [{ key: "g1", chay: true }] } });
  const pv = fakeProvider(); await pv.start();
  const fh = fakeHome();
  try {
    const r = await chay(S05, [], { DATABASE_URL: DB, APIFY_API: `${pv.addr()}/apify`, ...qEnv }, fh.home);
    assert.equal(r.code, 0, "nguồn lạ → bỏ qua, thoát 0");
    assert.match(r.out, /trang-thai-la:nguon/);
    assert.equal(pv.hits.length, 0);
    // đơn vị lạ: bị chặn khỏi danh sách được thu → 0 nhóm
    const qEnv2 = phatQuyen({ S05: { chay: true, donVi: [{ key: "g1", chay: false, ly_do: "trang-thai-la:don-vi" }] } });
    const r2 = await chay(S05, [], { DATABASE_URL: DB, APIFY_API: `${pv.addr()}/apify`, ...qEnv2 }, fh.home);
    assert.equal(r2.code, 0);
    assert.match(r2.out, /khong-con-nhom-active/);
    assert.equal(pv.hits.length, 0);
  } finally { await pv.close(); fh.cleanup(); }
});

test("TV2b: cổng script bash S01/S02 — vong-doi CLI exit 3 → bỏ lượt exit 0", () => {
  seed({ registry: [["S01", "paused"], ["S02", "active"]] });
  const vd = join(import.meta.dirname, "../lib/vong-doi.mjs");
  const r1 = spawnSync("node", [vd, "S01"], { env: { ...process.env, DATABASE_URL: DB }, encoding: "utf8" });
  assert.equal(r1.status, 3, "S01 paused → exit 3");
  assert.equal(JSON.parse(r1.stdout).ly_do, "nguon-paused");
  const r2 = spawnSync("node", [vd, "S02"], { env: { ...process.env, DATABASE_URL: DB }, encoding: "utf8" });
  assert.equal(r2.status, 0, "S02 active → exit 0 (chạy)");
});

// 2610-13 vòng 3 (nửa dương AC-1): S05 active + nhóm active → CÓ lời gọi
// tới nhà cung cấp giả, đúng CÁC nhóm active (bỏ paused/retired)
test("TV2b (nửa dương): S05 active + nhóm active → lời gọi tới nhà cung cấp giả đúng nhóm active", async () => {
  const qEnv = phatQuyen({ S05: { chay: true, donVi: [
    { key: "nhom-a", chay: true }, { key: "nhom-b", chay: true }, { key: "nhom-c", chay: false, ly_do: "nhom-paused" },
  ] } });
  const pv = fakeProvider(); await pv.start();
  const fh = fakeHome();
  try {
    const r = await chay(S05, [], { DATABASE_URL: DB, APIFY_API: `${pv.addr()}/apify`, ...qEnv }, fh.home);
    assert.ok(pv.hits.length > 0, `phải có lời gọi nhà cung cấp (được ${pv.hits.length}; out: ${r.out.slice(0, 300)})`);
    // startRun POST chứa input với startUrls từ NHỮNG nhóm active
    const startRun = pv.hits.find((h) => h.includes("startUrls") || h.includes("url="));
    assert.ok(startRun, `có lời gọi startRun (hits: ${pv.hits.slice(0, 3).join(" | ")})`);
    assert.ok(pv.hits.some((h) => h.includes("nhom-a")), "nhóm active A có mặt");
    assert.ok(pv.hits.some((h) => h.includes("nhom-b")), "nhóm active B có mặt");
    assert.ok(!pv.hits.some((h) => h.includes("nhom-c")), "nhóm paused C KHÔNG được bắn");
  } finally { await pv.close(); fh.cleanup(); }
});
