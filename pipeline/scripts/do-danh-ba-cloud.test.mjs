// DN4 danh bạ lên cloud, E12 (AC-10): lệnh đo do-danh-ba-cloud.mjs chạy được trên một bản data-api thật dựng trong test.
//   bash db/db-thu.sh oneinvest_suite_dn4o --chay node --test --test-concurrency=1 pipeline/scripts/do-danh-ba-cloud.test.mjs
// DB lượt (bản chép DB máy thu hay DB dựng từ migration) được áp 173 ngay trong test, cấy một dự án, một toà, một căn có mã nguồn;
// data-api chạy bằng src/index.ts thật trên một cổng riêng. Chiều đỏ: bản data-api không có khoá danh bạ trả 503 → lệnh in
// DIRECTORY_UNAVAILABLE và thoát 1. Thông điệp ghim «DN4-AC-10 …».
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { after, before, test } from "node:test";

import pg from "pg";

import { lamTuoiSoDuAn } from "../lam-tuoi-so-du-an.mjs";
import { apDanhBaCloud, lamTuoiTheoToa } from "../lib/ap-danh-ba-cloud.mjs";
import { doDanhBa } from "./do-danh-ba-cloud.mjs";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const url0 = process.env.DATABASE_URL ?? "";
const LUOT = /\/oneinvest_suite_[a-z0-9_]+(\?|$)/.test(url0);
const KHOA = randomBytes(24).toString("hex");
const KHOA_API_GIA = `vnre_test_${randomBytes(8).toString("hex")}`;
const HAT = String(process.pid).replace(/[^0-9]/g, "").padStart(5, "0").slice(-5);
const khoa = (loai, n) => `${loai}_01DN5${HAT}${String(n).padStart(16, "0")}`;
const T1 = khoa("bld", 1), C1 = khoa("unt", 1);
const PHUONG = `vn-dn4o-phuong-${HAT}`;
const DU_AN = `DN4O Dự Án Đo ${HAT}`;
const TEN_TOA = `Tháp Đo ${HAT}`;
const SO_CAN = `DN5C-${HAT}-0912`;
const MA_CAN = `DN5${HAT}/${SO_CAN}`;

function urlCoKhoa(url) {
  const u = new URL(url);
  u.searchParams.set("options", `${u.searchParams.get("options") ? `${u.searchParams.get("options")} ` : ""}-c onehub.danh_ba_khoa=${KHOA}`);
  return u.toString();
}

const ban = [];
const tam = mkdtempSync(join(tmpdir(), "pb41-do-"));
const tepMa = (ten, ds) => { const t = join(tam, ten); writeFileSync(t, JSON.stringify(ds)); return t; };
let duAnId;
/** Chạy data-api thật (src/index.ts) trên một cổng; trả base URL khi /health trả 200. */
async function chayDataApi(cong, coKhoa) {
  const env = { ...process.env, PORT: String(cong), NODE_ENV: "test", DATA_API_AUTH: "off", DATABASE_URL: urlCoKhoa(url0) };
  delete env.DATA_API_KEYS;
  if (coKhoa) env.DANH_BA_HMAC_KEY = KHOA;
  else delete env.DANH_BA_HMAC_KEY;
  const p = spawn(process.execPath, ["--import", "tsx", "src/index.ts"], { cwd: `${ROOT}data-api`, env, stdio: ["ignore", "pipe", "pipe"] });
  let loi = "";
  p.stderr.on("data", (d) => { loi += d; });
  ban.push(p);
  const base = `http://127.0.0.1:${cong}`;
  for (let i = 0; i < 150; i++) {
    try {
      if ((await fetch(`${base}/health`)).status === 200) return base;
    } catch { /* chưa nghe cổng */ }
    if (p.exitCode !== null) throw new Error(`data-api thoát sớm (${p.exitCode}): ${loi.slice(-400)}`);
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`data-api không nghe cổng ${cong}: ${loi.slice(-400)}`);
}

function chayDo(base, them = []) {
  const r = spawnSync(process.execPath, ["pipeline/scripts/do-danh-ba-cloud.mjs", "--base", base, ...them], {
    cwd: ROOT, encoding: "utf8", timeout: 60_000, env: { ...process.env, VNRE_KHOA_DO: KHOA_API_GIA },
  });
  return { ma: r.status, ra: `${r.stdout ?? ""}`, loi: `${r.stderr ?? ""}` };
}

const c = LUOT ? new pg.Client({ connectionString: urlCoKhoa(url0) }) : null;

before(async () => {
  if (!LUOT) return;
  await apDanhBaCloud(url0);
  await c.connect();
  await c.query(`INSERT INTO areas (id, parent_id, region_type, name, country_code) VALUES ($1, NULL, 'submarket', $2, 'vn')`, [PHUONG, `DN4O Phường ${HAT}`]);
  duAnId = Number((await c.query(
    `INSERT INTO asset_nodes (node_type, name, slug, catalog_tier, area_ids) VALUES ('project', $1, $2, 'xac_minh', ARRAY[$3]) RETURNING id`,
    [DU_AN, `dn4o-du-an-${HAT}`, PHUONG])).rows[0].id);
  await c.query(`INSERT INTO buildings (building_key, region_node_id, upi, iso_region, catalog_tier) VALUES ($1, $2, $3, 'VN-HN', 'xac_minh')`,
    [T1, duAnId, `urn:vnre:upi:1:VN:VN-HN:${T1}`]);
  await c.query(`INSERT INTO registry_aliases (object_key, kind, value, source, first_seen) VALUES ($1, 'ten', $2, 'S09', now())`, [T1, TEN_TOA]);
  await c.query(`INSERT INTO units (unit_key, building_key, floor, sub_id, catalog_tier) VALUES ($1, $2, '9', $1, 'xac_minh')`, [C1, T1]);
  await c.query(`INSERT INTO registry_aliases (object_key, kind, value, source, first_seen) VALUES ($1, 'ma_nguon', $2, 'S16', now())`, [C1, MA_CAN]);
  // DN8: sau 175 bản chiếu là bảng tĩnh — làm tươi dòng của toà, nút vừa cấy (lượt trọn ~10 phút trên bản chép máy thu).
  await lamTuoiTheoToa(c, [T1], [`node:${duAnId}`]);
  // PB41: /v1/projects đọc sổ dự án — áp 180 khi DB lượt chưa có rồi làm tươi sổ.
  if (!(await c.query("SELECT to_regclass('public.registry_projects') AS v")).rows[0].v) {
    await c.query(readFileSync(`${ROOT}db/migrations/180_so_du_an_cong_khai.sql`, "utf8"));
  }
  assert.equal((await lamTuoiSoDuAn({ client: c, neuCuGiay: 0 })).ket, "da-lam-tuoi", "PB41 tiền đề: sổ dự án phải làm tươi được");
});

after(async () => {
  for (const p of ban) p.kill("SIGTERM");
  rmSync(tam, { recursive: true, force: true });
  if (c) await c.end().catch(() => {});
});

test("DN4-AC-10/do: bốn đường 200, in số dự án, toà, căn; không in khoá API", { skip: !LUOT && "cần DB lượt oneinvest_suite_*" }, async () => {
  const base = await chayDataApi(41000 + (Number(HAT) % 2000), true);
  const r = chayDo(base, ["--mau-du-an", DU_AN, "--mau-can", `${DU_AN}|${TEN_TOA}|${SO_CAN}`, "--dem-db"]);
  assert.equal(r.ma, 0, `DN4-AC-10 lệnh đo thoát ${r.ma}:\n${r.ra}${r.loi}`);
  for (const [ten, tong] of [["tim-du-an", "1"], ["toa-theo-du-an", "1"], ["mot-toa", "-"], ["tra-can", "1"]]) {
    assert.ok(r.ra.split("\n").includes(`${ten} 200 ${tong}`), `DN4-AC-10 thiếu dòng «${ten} 200 ${tong}»:\n${r.ra}`);
  }
  assert.match(r.ra, /^du-an-tong 200 [1-9][0-9]*$/m, "DN4-AC-10 thiếu số dự án");
  assert.match(r.ra, /^so du_an=[1-9][0-9]* toa=[1-9][0-9]* can=[1-9][0-9]*$/m, "DN4-AC-10 thiếu dòng số dự án, toà, căn");
  for (const cam of [KHOA_API_GIA, KHOA, MA_CAN]) assert.ok(!`${r.ra}${r.loi}`.includes(cam), "DN4-AC-10 lệnh đo in khoá hay mã nguồn");
  // Căn mẫu không có → thoát 1.
  const sai = chayDo(base, ["--mau-du-an", DU_AN, "--mau-can", `${DU_AN}|${TEN_TOA}|KHONG-CO-${HAT}`]);
  assert.equal(sai.ma, 1, `DN4-AC-10 căn mẫu tra rỗng phải thoát 1:\n${sai.ra}`);
});

test("DN4-AC-10/do-503: data-api không có danh bạ → in DIRECTORY_UNAVAILABLE, thoát 1", { skip: !LUOT && "cần DB lượt oneinvest_suite_*" }, async () => {
  const base = await chayDataApi(43000 + (Number(HAT) % 2000), false);
  const r = chayDo(base, ["--mau-du-an", DU_AN]);
  assert.equal(r.ma, 1, `DN4-AC-10 503 phải thoát 1:\n${r.ra}`);
  assert.match(r.ra, /DIRECTORY_UNAVAILABLE/, `DN4-AC-10 thiếu mã DIRECTORY_UNAVAILABLE:\n${r.ra}`);
});

// Không cần DB: lời gọi hỏng mà không phải 503 cũng làm lệnh thoát 1 (finding vòng 1). fetch giả trả theo đường.
test("DN4-AC-10/do-ma-thoat: 401, 404, 500, lỗi mạng, không dự án có toà, thiếu DATABASE_URL → thoát 1; đủ 200 → thoát 0", async () => {
  const du = { data: [{ projectId: 7, buildingCount: 1, universalPropertyId: "u1" }], meta: { total: 1 } };
  const fetchTheo = (ma, { boToa = false } = {}) => async (url) => {
    if (ma === "mang") throw Object.assign(new TypeError("fetch failed"), { cause: { code: "ECONNREFUSED" } });
    const than = boToa && url.includes("/v1/projects") ? { data: [{ projectId: 7, buildingCount: 0 }], meta: { total: 1 } } : du;
    return { status: ma, json: async () => (ma === 200 ? than : { error: { code: `E${ma}` } }) };
  };
  const chay = (f, them = {}) => doDanhBa({ base: "http://gia", fetchFn: f, ...them });
  assert.equal((await chay(fetchTheo(200))).ma, 0, "DN4-AC-10 đủ 200 phải thoát 0");
  for (const m of [401, 404, 500, "mang"]) assert.equal((await chay(fetchTheo(m))).ma, 1, `DN4-AC-10 ${m} phải thoát 1`);
  assert.equal((await chay(fetchTheo(200, { boToa: true }))).ma, 1, "DN4-AC-10 không dự án có toà phải thoát 1");
  assert.equal((await chay(fetchTheo(200), { demDb: true, dbUrl: undefined })).ma, 1, "DN4-AC-10 --dem-db thiếu DATABASE_URL phải thoát 1");
});

// ── PB41 AC-10 (E15): số dự án của API cạnh sổ, và mã đã giao ra ──
const dongSo = async (dk = "true") => Number((await c.query(`SELECT count(*) AS n FROM registry_projects WHERE ${dk}`)).rows[0].n);

test("PB41-kiem-sau/dat: in số active, số phần đổi cạnh sổ, 0 mã mất, thoát 0", { skip: !LUOT && "cần DB lượt oneinvest_suite_*" }, async () => {
  const base = await chayDataApi(45000 + (Number(HAT) % 2000), true);
  const r = chayDo(base, ["--mau-du-an", DU_AN, "--so-du-an", "--ma-da-giao", tepMa("a.json", [duAnId]), tepMa("b.json", [duAnId])]);
  const a = await dongSo("status = 'active'"), t = await dongSo();
  assert.equal(r.ma, 0, `PB41 lệnh kiểm thoát ${r.ma}:\n${r.ra}${r.loi}`);
  for (const d of [`du-an active ${a} · sổ ${a}`, `phan-doi ${t} · sổ ${t}`, "ma-mat 0"]) assert.ok(r.ra.split("\n").includes(d), `PB41 thiếu dòng «${d}»:\n${r.ra}`);

  // Sổ thêm một dòng mà API (đang giữ bản đọc trước) chưa có → thoát 1, in cả hai số.
  const la = 2_000_900_000 + Number(HAT);
  await c.query(`INSERT INTO danh_ba_so_du_an (project_node_id, name, slug, building_count, unit_count, status, modified_at) VALUES ($1, $2, $3, 0, 0, 'active', now())`,
    [la, `PB41 Dự án thêm ${HAT}`, `pb41-them-${HAT}`]);
  try {
    const l = chayDo(base, ["--mau-du-an", DU_AN, "--so-du-an"]);
    assert.equal(l.ma, 1, `PB41 sổ lệch API phải thoát 1:\n${l.ra}`);
    assert.ok(l.ra.includes(`du-an active ${a} · sổ ${a + 1}`) && l.ra.includes(`phan-doi ${t} · sổ ${t + 1}`), `PB41 phải in hai số lệch:\n${l.ra}`);
  } finally {
    await c.query("DELETE FROM danh_ba_so_du_an WHERE project_node_id = $1", [la]);
  }

  const m = chayDo(base, ["--mau-du-an", DU_AN, "--ma-da-giao", tepMa("c.json", [duAnId, la])]);
  assert.equal(m.ma, 1, `PB41 mã mất phải thoát 1:\n${m.ra}`);
  assert.ok(m.ra.split("\n").includes("ma-mat 1"), `PB41 thiếu dòng «ma-mat 1»:\n${m.ra}`);
});

test("PB41-kiem-sau/503: danh bạ đóng → DIRECTORY_UNAVAILABLE, thoát 1", { skip: !LUOT && "cần DB lượt oneinvest_suite_*" }, async () => {
  const base = await chayDataApi(47000 + (Number(HAT) % 2000), false);
  const r = chayDo(base, ["--so-du-an", "--ma-da-giao", tepMa("d.json", [duAnId])]);
  assert.equal(r.ma, 1);
  assert.match(r.ra, /^phan-doi 503 - DIRECTORY_UNAVAILABLE$/m, r.ra);
  assert.doesNotMatch(r.ra, /^ma-mat 0$/m, "PB41 API đóng thì không được báo 0 mã mất");
});

// Không cần DB: fetch giả. Mã có trong phần đổi (kể cả đã gộp, đã ngừng) là còn; vắng thì tra riêng, chỉ NOT_FOUND mới là mất.
test("PB41-kiem-sau/ma-da-giao: đọc hết trang, tra riêng mã vắng, MERGED không tính là mất", async () => {
  const cac = Array.from({ length: 150 }, (_, i) => ({ projectId: i + 1, buildingCount: 1, universalPropertyId: "u" }));
  const goi = [];
  const fetchFn = async (url) => {
    const u = new URL(url);
    goi.push(u.pathname + u.search);
    const mot = /^\/v1\/projects\/(\d+)$/.exec(u.pathname);
    if (mot) return { status: 404, json: async () => ({ error: { code: mot[1] === "900" ? "MERGED" : "NOT_FOUND" } }) };
    const o = Number(u.searchParams.get("offset") ?? 0);
    return { status: 200, json: async () => ({ data: cac.slice(o, o + Number(u.searchParams.get("limit") ?? 50)), meta: { total: 150 } }) };
  };
  const chay = (maDaGiao) => doDanhBa({ base: "http://gia", fetchFn, maDaGiao });
  const du = await chay([1, 150, 900]);
  assert.deepEqual([du.ma, du.dong.includes("ma-mat 0")], [0, true], du.dong.join("\n"));
  assert.equal(goi.filter((g) => /projects\/\d/.test(g)).length, 1, "PB41 chỉ tra riêng mã vắng khỏi danh sách");
  const mat = await chay([1, 901, 902]);
  assert.deepEqual([mat.ma, mat.dong.includes("ma-mat 2")], [1, true], mat.dong.join("\n"));
  assert.equal((await chay([])).ma, 1, "PB41 tệp mã rỗng không được coi là đạt");
});

// Không cần DB: chạy kiem-sau.sh thật với data-api giả và lệnh docker giả. Bỏ qua phép thử khoá danh bạ thì không được báo đạt.
test("PB41-kiem-sau/ma-nguon-thu: không đọc được mã nguồn thử → thoát 2, không gọi API, không in XONG", async () => {
  let goi = 0, chan = true;
  const may = createServer((q, r) => {
    goi += 1;
    const u = new URL(q.url, "http://gia");
    const tra = (ma, than) => { r.writeHead(ma, { "content-type": "application/json" }); r.end(JSON.stringify(than)); };
    if (chan && u.searchParams.get("q") === "MA-THU-CUA-NGUON") return tra(400, { error: { code: "SOURCE_CODE_NOT_ACCEPTED" } });
    const o = Number(u.searchParams.get("offset") ?? 0), l = Number(u.searchParams.get("limit") ?? 50);
    const data = Array.from({ length: Math.max(0, Math.min(l, 706 - o)) }, (_, i) => ({ projectId: o + i + 1, buildingCount: 1, universalPropertyId: "u" }));
    tra(200, { data, meta: { total: 706 } });
  });
  await new Promise((r) => may.listen(0, "127.0.0.1", r));
  const chay = (docker) => new Promise((xong) => {
    const thu = mkdtempSync(join(tam, "kiem-sau-"));
    writeFileSync(join(thu, "docker"), `#!/bin/sh\n${docker}\n`, { mode: 0o755 });
    const p = spawn("bash", [`${ROOT}_acceptance/data-api-du-an-cho-inventory/chang-a/kiem-sau.sh`, `http://127.0.0.1:${may.address().port}`],
      { env: { ...process.env, HOME: thu, PATH: `${thu}:${process.env.PATH}` } });
    let ra = "";
    p.stdout.on("data", (d) => { ra += d; });
    p.stderr.on("data", (d) => { ra += d; });
    p.on("close", (ma) => xong({ ma, ra }));
    p.stdin.on("error", () => {}); // lệnh dừng trước khi hỏi khoá thì ống đóng sớm
    p.stdin.end("vnre_live_gia\n");
  });
  try {
    for (const [ten, docker] of [["docker hỏng", "exit 1"], ["truy vấn ra rỗng", "exit 0"]]) {
      goi = 0;
      const r = await chay(docker);
      assert.equal(r.ma, 2, `PB41 ${ten} phải thoát 2:\n${r.ra}`);
      assert.doesNotMatch(r.ra, /XONG/, `PB41 ${ten} mà vẫn báo đạt:\n${r.ra}`);
      assert.match(r.ra, /mã nguồn thử/, `PB41 ${ten} phải nói thiếu gì:\n${r.ra}`);
      assert.equal(goi, 0, `PB41 ${ten} thì chưa được gọi API`);
    }
    const du = await chay("echo MA-THU-CUA-NGUON");
    assert.equal(du.ma, 0, `PB41 đủ hai phép kiểm phải thoát 0:\n${du.ra}`);
    assert.match(du.ra, /ĐẠT khoá danh bạ khớp máy thu[\s\S]*XONG/);
    assert.ok(!du.ra.includes("MA-THU-CUA-NGUON"), "PB41 không in mã nguồn thử");
    chan = false;
    const lech = await chay("echo MA-THU-CUA-NGUON");
    assert.equal(lech.ma, 1, `PB41 khoá danh bạ lệch phải thoát 1:\n${lech.ra}`);
  } finally {
    may.close();
  }
});

test("PB41-kiem-sau/thu-tu: tệp tạo bảng trên cloud nói đúng — chưa có bảng thì /v1/projects trả 503, nên bảng và dữ liệu đi trước mã", () => {
  const chu = readFileSync(`${ROOT}docs/ops/cloud-schema-catchup-2026-12-21-so-du-an.sql`, "utf8").split("\n").filter((d) => d.startsWith("--")).join(" ");
  assert.doesNotMatch(chu, /câu cũ/);
  assert.match(chu, /503 DIRECTORY_UNAVAILABLE/);
  assert.match(chu, /trước khi đẩy data-api 0\.3\.0/);
});
