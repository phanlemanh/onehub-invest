// Itest HT32 chep-nguyen-db-sang-m5: E2 (AC-2), E3 (AC-3), E4 (AC-4), E5 (AC-5). Chạy trên cụm PostGIS DÙNG MỘT LẦN của lượt
// (không chạm cụm thật one-invest-db, không chạm DB chung :5433):
//   bash db/db-thu.sh oneinvest_suite_cdm --chay-trong node --test --test-concurrency=1 scripts/chep-db-sang-m5.itest.mjs
// sale_offers là view trên bảng sale_offer_records: phép đếm, ghi chen và ANALYZE đo trên bảng gốc.
// Bước nhận chạy tại máy với vai may-thu (hai-may.env thật của máy thu), đích oneinvest_suite_cdm_*, container của lượt.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { dayBanChep, docCauHinh, dumpAnhChup, NHAN_SH, sha256Tep, taoGuiCucBo } from "./chep-db-sang-m5.mjs";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { Client } = createRequire(path.join(REPO, "app", "package.json"))("pg");
const URL_NGUON = process.env.DATABASE_URL ?? "";
const CT = process.env.DB_THU_CONTAINER ?? "";
const DX = ["docker", "exec", "-i", "-e", "PGPASSWORD=oneinvest", CT];
const urlDb = (db) => { const u = new URL(URL_NGUON); u.pathname = `/${db}`; return u.toString(); };
const DICH = "oneinvest_suite_cdm_dich";
const tam = (t) => mkdtempSync(path.join(os.tmpdir(), `cdm-${t}-`));
const DEN = tam("den");

async function q(db, sql, args = []) {
  const c = new Client({ connectionString: urlDb(db) });
  await c.connect();
  try { return (await c.query(sql, args)).rows; } finally { await c.end(); }
}
const coDb = async (d) => (await q("postgres", "SELECT 1 FROM pg_database WHERE datname = $1", [d])).length === 1;
const oid = async (d) => (await q("postgres", "SELECT oid::text FROM pg_database WHERE datname = $1", [d]))[0]?.oid ?? null;
const dsDb = async () => (await q("postgres", "SELECT datname FROM pg_database ORDER BY 1")).map((r) => r.datname);
async function vanTay(d) {
  if (!(await coDb(d))) return null;
  const bang = await q(d, "SELECT relname FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'public' AND relkind = 'r' ORDER BY 1");
  const dem = {};
  for (const { relname } of bang) dem[relname] = Number((await q(d, `SELECT count(*) AS n FROM public."${relname}"`))[0].n);
  return { oid: await oid(d), dem };
}
const sha = (b) => createHash("sha256").update(b).digest("hex");

/** Chạy bước nhận tại máy như sshd gọi qua command=; stdin = tar của các tệp trong thuMuc (hay Buffer). */
function nhan(lenhCon, { thuMuc, tep, stdin, env = {} } = {}) {
  return new Promise((resolve) => {
    const demLenh = path.join(tam("lenh"), "lenh.txt");
    const p = spawn("bash", [NHAN_SH], {
      env: { ...process.env, CDM_DICH: DICH, CDM_DEN: DEN, CDM_CONTAINER: CT, CDM_DEM_LENH: demLenh, ...env, SSH_ORIGINAL_COMMAND: lenhCon },
      stdio: ["pipe", "pipe", "pipe"],
    });
    let out = ""; let err = "";
    p.stdout.on("data", (b) => { out += b; });
    p.stderr.on("data", (b) => { err += b; });
    p.stdin.on("error", () => {});
    let tar;
    p.on("close", (ma) => {
      tar?.kill();
      const lenh = existsSync(demLenh) ? readFileSync(demLenh, "utf8").split("\n").filter(Boolean) : [];
      resolve({ ma, out, err, lenh });
    });
    if (stdin) { p.stdin.end(stdin); return; }
    if (!thuMuc) { p.stdin.end(); return; }
    tar = spawn("tar", ["-C", thuMuc, "-cf", "-", ...(tep ?? ["oneinvest.dump", "ke.json"])], { env: { ...process.env, COPYFILE_DISABLE: "1" } });
    tar.stdout.on("error", () => {});
    tar.stdout.pipe(p.stdin);
  });
}
const nhanLenh = async (thuMuc, ke, opts = {}) => nhan(`nhan ${ke.sha256}`, { thuMuc, ...opts });

async function banChep(opts = {}) {
  const thuMuc = tam("chep");
  const ke = await dumpAnhChup({ url: URL_NGUON, thuMuc, dx: DX, ...opts });
  return { thuMuc, ke };
}
const themDong = async (n = 1) => { for (let i = 0; i < n; i++) await q("oneinvest_suite_cdm", "INSERT INTO sale_offer_records (offer_id, kind, first_seen, last_seen) VALUES ('cdm-' || gen_random_uuid(), 'sale', now(), now())"); };
const demSale = async (d) => Number((await q(d, "SELECT count(*) AS n FROM sale_offer_records"))[0].n);
const analyzeCua = async (d) => (await q(d, "SELECT last_analyze FROM pg_stat_user_tables WHERE relname = 'sale_offer_records'"))[0]?.last_analyze ?? null;
/** Câu đỏ của phép kiểm ANALYZE: có last_analyze thì null, không thì «chưa ANALYZE». */
const kiemAnalyze = async (d) => ((await analyzeCua(d)) ? null : `«${d}» chưa ANALYZE: last_analyze của sale_offer_records là NULL`);
async function napTay(db, tep) {
  spawnSync(DX[0], [...DX.slice(1), "createdb", "-U", "oneinvest", "-h", "localhost", db]);
  const r = spawnSync(DX[0], [...DX.slice(1), "pg_restore", "-U", "oneinvest", "-h", "localhost", "--no-owner", "--no-acl", "-d", db], { input: readFileSync(tep) });
  assert.equal(r.status, 0, String(r.stderr));
}
const xoaDb = async (d) => q("postgres", `DROP DATABASE IF EXISTS "${d}" WITH (FORCE)`);

before(async () => {
  assert.ok(CT && /^one-invest-db-thu-/.test(CT), "chạy qua db-thu.sh --chay-trong (cần DB_THU_CONTAINER của cụm dùng một lần)");
  assert.match(new URL(URL_NGUON).pathname, /^\/oneinvest_suite_cdm$/);
  assert.equal(docCauHinh().VAI, "may-thu", "bước nhận chạy với vai may-thu của máy này (hai-may.env)");
  // DB «oneinvest» canh: bước nhận không bao giờ được chạm nó.
  if (!(await coDb("oneinvest"))) await q("postgres", "CREATE DATABASE oneinvest");
  await themDong(3);
});

test("CDM-AC-2: đếm và dump cùng ảnh chụp — dòng ghi chen không vào cả hai; không --snapshot thì lệch đúng 1", async () => {
  const truoc = await demSale("oneinvest_suite_cdm");
  const chen = async () => themDong(1);
  const a = await banChep({ sauDem: chen });
  assert.equal(a.ke.dem.sale_offer_records, truoc);
  await xoaDb("oneinvest_suite_cdm_kt");
  await napTay("oneinvest_suite_cdm_kt", path.join(a.thuMuc, "oneinvest.dump"));
  assert.equal(await demSale("oneinvest_suite_cdm_kt"), a.ke.dem.sale_offer_records, "đếm trong ke.json = số dòng trong dump đã khôi phục");
  // Đối chứng: không --snapshot, cùng ghi chen → dump thấy dòng chen, đếm thì không.
  const b = await banChep({ sauDem: chen, dungSnapshot: false });
  await xoaDb("oneinvest_suite_cdm_kt2");
  await napTay("oneinvest_suite_cdm_kt2", path.join(b.thuMuc, "oneinvest.dump"));
  assert.equal((await demSale("oneinvest_suite_cdm_kt2")) - b.ke.dem.sale_offer_records, 1);
  // ke.json đủ khuôn.
  assert.equal(a.ke.sha256, await sha256Tep(path.join(a.thuMuc, "oneinvest.dump")));
  assert.ok(!Number.isNaN(Date.parse(a.ke.chep_luc)));
  assert.equal(a.ke.nguon, "oneinvest_suite_cdm");
  const bang = (await q("oneinvest_suite_cdm", "SELECT relname FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'public' AND relkind = 'r' ORDER BY 1")).map((r) => r.relname);
  assert.deepEqual(Object.keys(a.ke.dem).sort(), bang.sort());
  await xoaDb("oneinvest_suite_cdm_kt"); await xoaDb("oneinvest_suite_cdm_kt2");
});

test("CDM-AC-2: sửa một byte dump sau ghim → thoát khác 0 nêu «sha256», không gửi", async () => {
  let gui = 0; const loi = [];
  const ma = await dayBanChep({
    cfg: { VAI: "may-thu", M5_DIA_CHI: "192.0.2.2", M5_NGUOI_DUNG: "nguoithu", KHOA_DAY: "/khoa/gia", CAU_GIAO_DIEN: "bridge9" },
    giaoDien: () => "bridge9", url: URL_NGUON, goc: tam("goc"), so: null,
    dump: (o) => dumpAnhChup({ ...o, dx: DX }),
    sauDump: (thuMuc) => { const f = path.join(thuMuc, "oneinvest.dump"); const b = readFileSync(f); b[b.length - 1] ^= 0xff; writeFileSync(f, b); },
    gui: async () => { gui++; return { ma: 0 }; }, out: () => {}, err: (s) => loi.push(s),
  });
  assert.notEqual(ma, 0);
  assert.match(loi.join("\n"), /sha256/);
  assert.equal(gui, 0);
});

test("CDM-AC-3: nhận bản chép đúng — đếm, ANALYZE, giờ chép, đúng một bản cũ; năm đầu vào lạ và ba tên đích bị từ chối", async () => {
  const vtOneinvest = { oid: await oid("oneinvest"), ds: await dsDb() };
  await xoaDb(DICH); await xoaDb(`${DICH}_cu`);
  const a = await banChep();
  const r1 = await nhanLenh(a.thuMuc, a.ke);
  assert.equal(r1.ma, 0, r1.err);
  assert.deepEqual((await vanTay(DICH)).dem, a.ke.dem);
  assert.equal(await kiemAnalyze(DICH), null);
  const ghi = JSON.parse((await q("postgres", "SELECT shobj_description(oid, 'pg_database') AS g FROM pg_database WHERE datname = $1", [DICH]))[0].g);
  assert.equal(ghi.sha256, a.ke.sha256);
  assert.equal(ghi.chep_luc, a.ke.chep_luc);
  // Chiều đỏ của phép kiểm ANALYZE.
  const kAn = "oneinvest_suite_cdm_khongan";
  await xoaDb(kAn); await xoaDb(`${kAn}_cu`);
  assert.equal((await nhanLenh(a.thuMuc, a.ke, { env: { CDM_DICH: kAn, CDM_BO_ANALYZE: "1" } })).ma, 0);
  assert.match(await kiemAnalyze(kAn), /chưa ANALYZE/);
  await xoaDb(kAn);
  // Lượt thứ hai: đúng một bản cũ.
  await themDong(1);
  const b = await banChep();
  assert.equal((await nhanLenh(b.thuMuc, b.ke)).ma, 0);
  await nhanLenh(b.thuMuc, b.ke);
  const ds = await dsDb();
  assert.deepEqual(ds.filter((d) => d.startsWith(`${DICH}_`)), [`${DICH}_cu`]);

  // Năm đầu vào lạ.
  const vtDich = await vanTay(DICH);
  const lam = (f) => { const d = tam("la"); for (const t of ["oneinvest.dump", "ke.json"]) writeFileSync(path.join(d, t), readFileSync(path.join(b.thuMuc, t))); f?.(d); return d; };
  const keSua = (d, s) => { const k = JSON.parse(readFileSync(path.join(d, "ke.json"), "utf8")); s(k); writeFileSync(path.join(d, "ke.json"), JSON.stringify(k)); };
  const ca = [
    ["tar có tệp thứ ba", () => { const d = lam((x) => writeFileSync(path.join(x, "thu-ba.txt"), "x")); return nhan(`nhan ${b.ke.sha256}`, { thuMuc: d, tep: ["oneinvest.dump", "ke.json", "thu-ba.txt"] }); }],
    ["tên tệp khác oneinvest.dump", () => { const d = lam((x) => renameSync(path.join(x, "oneinvest.dump"), path.join(x, "khac.dump"))); return nhan(`nhan ${b.ke.sha256}`, { thuMuc: d, tep: ["khac.dump", "ke.json"] }); }],
    ["ke.json không phải JSON", () => { const d = lam((x) => writeFileSync(path.join(x, "ke.json"), "không phải json")); return nhan(`nhan ${b.ke.sha256}`, { thuMuc: d }); }],
    ["sha256 đối số ≠ sha256 trong ke.json", () => { const d = lam((x) => keSua(x, (k) => { k.sha256 = "b".repeat(64); })); return nhan(`nhan ${b.ke.sha256}`, { thuMuc: d }); }],
    ["sha256 tệp ≠ cả hai", () => { const d = lam((x) => keSua(x, (k) => { k.sha256 = "c".repeat(64); })); return nhan(`nhan ${"c".repeat(64)}`, { thuMuc: d }); }],
    ["lệnh con kèm tên DB", () => nhan(`nhan ${b.ke.sha256} oneinvest`, { thuMuc: b.thuMuc })],
    ["lệnh con có ;", () => nhan("trang-thai; id")],
  ];
  for (const [ten, chay] of ca) {
    const r = await chay();
    assert.notEqual(r.ma, 0, ten);
    assert.match(r.err, /đầu vào/, ten);
    assert.ok(!r.lenh.some((l) => /pg_restore/.test(l)), `${ten}: không pg_restore`);
    assert.doesNotMatch(r.out + r.err, /uid=/, ten);
  }
  assert.deepEqual(await vanTay(DICH), vtDich, "đích còn nguyên sau năm đầu vào lạ");
  // Đối chứng dương: bản chép do lệnh đẩy tạo được nhận (đã ở lượt hai). Ba tên đích bị từ chối trên vai may-thu.
  for (const ten of ["oneinvest", "oneinvest_may_thu", "postgres"]) {
    const r = await nhanLenh(b.thuMuc, b.ke, { env: { CDM_DICH: ten } });
    assert.notEqual(r.ma, 0, ten);
    assert.match(r.err, /chỉ oneinvest_suite_/, ten);
    assert.deepEqual(r.lenh, [], `${ten}: 0 lệnh docker exec`);
  }
  assert.deepEqual({ oid: await oid("oneinvest"), ds: (await dsDb()).filter((d) => !d.startsWith("oneinvest_suite_cdm")) },
    { oid: vtOneinvest.oid, ds: vtOneinvest.ds.filter((d) => !d.startsWith("oneinvest_suite_cdm")) }, "DB oneinvest giữ oid, tập DB khác không đổi");
});

test("CDM-AC-4: sáu chặng lỗi — đích còn nguyên, _moi không còn, thông điệp nêu chặng; lui đổi qua lại", async () => {
  await themDong(1);
  const c = await banChep();
  // Đích = c, bản cũ = b của ca trước: hai bản khác dữ liệu để lui thấy được.
  assert.equal((await nhanLenh(c.thuMuc, c.ke)).ma, 0);
  const ma_tran = [
    ["sha", "sha"], ["nap", "nap"], ["dem", "dem"], ["doi-ten-giua", "doi-ten"], ["doi-ten-ket-noi", "doi-ten"], ["luong-cat", "dau-vao"],
  ];
  for (const [loi, chang] of ma_tran) {
    const truoc = await vanTay(DICH);
    const cuTruoc = await vanTay(`${DICH}_cu`);
    let giu;
    if (loi === "doi-ten-ket-noi") { giu = new Client({ connectionString: urlDb(DICH) }); await giu.connect(); }
    const r = await nhanLenh(c.thuMuc, c.ke, loi === "doi-ten-ket-noi" ? {} : { env: { CDM_LOI_CHANG: loi } });
    if (giu) await giu.end();
    assert.notEqual(r.ma, 0, loi);
    assert.match(r.err, new RegExp(`ĐỎ chặng ${chang}`), `${loi}: ${r.err}`);
    if (loi === "doi-ten-ket-noi") assert.match(r.err, /còn kết nối/);
    assert.deepEqual(await vanTay(DICH), truoc, `${loi}: đích còn nguyên`);
    assert.deepEqual(await vanTay(`${DICH}_cu`), cuTruoc, `${loi}: bản cũ còn nguyên`);
    assert.equal(await coDb(`${DICH}_moi`), false, `${loi}: _moi không còn`);
    assert.equal(await coDb(`${DICH}_bo`), false, `${loi}: _bo không còn`);
  }
  const dich = await vanTay(DICH);
  const cu = await vanTay(`${DICH}_cu`);
  assert.notDeepEqual(dich.dem, cu.dem, "đích và bản cũ khác dữ liệu (để lui thấy được)");
  assert.equal((await nhan("lui")).ma, 0);
  assert.deepEqual((await vanTay(DICH)).dem, cu.dem);
  assert.equal((await nhan("lui")).ma, 0);
  assert.deepEqual((await vanTay(DICH)).dem, dich.dem);
  const tt = await nhan("trang-thai");
  assert.equal(tt.ma, 0);
  assert.match(tt.out, /chep_luc/);
});

test("CDM-AC-5: dọn thư mục tạm hai đầu sau lượt xanh và lượt đỏ; vật cấy cùng cha còn nguyên", async () => {
  const goc = tam("goc5");
  const cay = () => {
    for (const d of [goc, DEN]) { writeFileSync(path.join(d, "cay-1.txt"), "1"); writeFileSync(path.join(d, "cay-2.bin"), "22"); mkdirSync(path.join(d, "cay-thu-muc"), { recursive: true }); }
  };
  const bam = () => [goc, DEN].map((d) => readdirSync(d).filter((x) => x.startsWith("cay-")).sort()
    .map((x) => `${x}:${existsSync(path.join(d, x)) && !x.endsWith("muc") ? sha(readFileSync(path.join(d, x))) : "dir"}`).join(","));
  const conSot = () => [...readdirSync(goc).filter((x) => x.startsWith("cdm-")), ...readdirSync(DEN).filter((x) => x.startsWith("nhan-"))];
  cay();
  const bamTruoc = bam();
  const cfg = { VAI: "may-thu", M5_DIA_CHI: "192.0.2.2", M5_NGUOI_DUNG: "nguoithu", KHOA_DAY: "/khoa/gia", CAU_GIAO_DIEN: "bridge9" };
  const luot = (env) => dayBanChep({ cfg, giaoDien: () => "bridge9", url: URL_NGUON, goc, so: null, dump: (o) => dumpAnhChup({ ...o, dx: DX }),
    gui: taoGuiCucBo({ CDM_DICH: DICH, CDM_DEN: DEN, CDM_CONTAINER: CT, ...env }), out: () => {}, err: () => {} });
  assert.equal(await luot({}), 0, "lượt xanh");
  assert.deepEqual(conSot(), []);
  assert.equal(await luot({ CDM_LOI_CHANG: "dem" }), 1, "lượt đỏ ở chặng dem");
  assert.deepEqual(conSot(), []);
  assert.deepEqual(bam(), bamTruoc, "vật cấy còn nguyên");
  // Chiều đỏ: bỏ bước dọn thì phép kiểm nêu tên thư mục còn sót.
  process.env.CDM_BO_DON = "1";
  try { await luot({ CDM_BO_DON: "1" }); } finally { delete process.env.CDM_BO_DON; }
  const sot = conSot();
  assert.equal(sot.length, 2, `phép kiểm nêu thư mục còn sót: ${sot.join(", ")}`);
  assert.ok(sot.some((x) => x.startsWith("cdm-")) && sot.some((x) => x.startsWith("nhan-")));
});
