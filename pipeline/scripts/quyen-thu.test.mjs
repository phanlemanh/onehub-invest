// quyen-thu.test.mjs — BT12 `quyen-thu-qua-hop-dong-doc`, phía đường ống: bước phát (lib/quyen-thu/phat.mjs) và chỗ gọi nó ở ops-apply.mjs.
// Tên ca mở đầu bằng mã «QT1» (AC-1), «QT2» (AC-2), «QT3» (AC-3); chay.sh của hồ sơ chọn ca theo mã ấy. Mỗi ca dựng lược đồ tạm
// `qt_<pid>_<ca>` trên DB của lượt, không ca nào ghi tệp quyền thật của máy (đích luôn là thư mục tạm).
// Chiều đỏ: bản sao bị phá của chính tệp thật, đặt cạnh nó để import tương đối còn đúng, xoá khi xong.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, utimesSync, writeFileSync } from "node:fs";
import http from "node:http";
import net from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import pg from "pg";

import { phat } from "../lib/quyen-thu/phat.mjs";
import { isRunnable, TRANG_THAI } from "../lib/vong-doi.mjs";
import { localDbUrl } from "./capture-ops-facts.mjs";
import { schemaUrl } from "./ops-facts-fixture.mjs";
import { chay091, dungMayThu } from "./so-lenh-fixture.mjs";
import { chay047, xoaLuocDo } from "./vong-doi-fixture.mjs";

const DIR = path.dirname(fileURLToPath(import.meta.url));
const PHAT = path.join(DIR, "..", "lib", "quyen-thu", "phat.mjs");
const OPS_APPLY = path.join(DIR, "..", "ops-apply.mjs");
const PID = process.pid;
const admin = new pg.Client({ connectionString: localDbUrl() });
const mo = [];
const rac = [];

before(() => admin.connect());
after(async () => {
  for (const [c, S] of mo) {
    await c.end().catch(() => {});
    await xoaLuocDo(admin, S).catch(() => {});
  }
  for (const t of rac) rmSync(t, { recursive: true, force: true });
  await admin.end().catch(() => {});
});

const thuMucTam = () => { const d = mkdtempSync(path.join(tmpdir(), "quyen-thu-")); rac.push(d); return d; };
const bam = (tep) => createHash("sha256").update(readFileSync(tep)).digest("hex");
const docTep = (tep) => JSON.parse(readFileSync(tep, "utf8"));

/** Lược đồ máy thu; `boCheck` gỡ ràng buộc để cấy trạng thái lạ và lý do rỗng. */
async function mayThu(ca, { boCheck = true } = {}) {
  const S = `qt_${PID}_${ca}`;
  await dungMayThu(admin, S);
  const c = new pg.Client({ connectionString: schemaUrl(S) });
  c.on("error", () => {});
  await c.connect();
  mo.push([c, S]);
  await chay047(c);
  await chay091(c);
  if (boCheck) {
    const rb = (await admin.query(
      `SELECT conrelid::regclass::text AS bang, conname FROM pg_constraint WHERE contype = 'c' AND connamespace = $1::regnamespace
         AND conrelid IN ('${S}.source_registry'::regclass, '${S}.source_groups'::regclass)`, [S])).rows;
    for (const r of rb) await admin.query(`ALTER TABLE ${r.bang} DROP CONSTRAINT "${r.conname}"`);
  }
  return { S, c, url: schemaUrl(S) };
}
const nguon = (c, code, status, reason = null) =>
  c.query(`INSERT INTO source_registry (code, real_name, label_vi, status, reason) VALUES ($1, $2, 'thu', $3, $4)`, [code, `ten-that-${code}`, status, reason]);
const donVi = (c, code, khoa, status, params = {}) =>
  c.query(`INSERT INTO source_groups (source_code, group_key, name, status, enabled, params) VALUES ($1, $2, $2, $3, $4, $5)`,
    [code, khoa, status, status === "active", params === null ? null : JSON.stringify(params)]);

/** Bản sao bị phá của `tep`: thay đúng một chỗ `cu` bằng `moi`; không thấy đúng một chỗ thì thước hỏng, ca đỏ. */
let demDot = 0;
function banPha(tep, ...cap) {
  let s = readFileSync(tep, "utf8");
  for (const [cu, moi] of cap) {
    assert.equal(s.split(cu).length, 2, `không thấy đúng một chỗ để phá: ${cu}`);
    s = s.replace(cu, () => moi);
  }
  const dich = path.join(path.dirname(tep), `.${path.basename(tep, ".mjs")}-dot-${PID}-${++demDot}.mjs`);
  writeFileSync(dich, s);
  rac.push(dich);
  return dich;
}
const nap = (tep) => import(pathToFileURL(tep).href);

const chay = (tep, env, args = []) => new Promise((xong) => {
  const p = spawn(process.execPath, [...args, tep], { env: { ...process.env, ...env } });
  let out = "";
  let err = "";
  p.stdout.on("data", (d) => (out += d));
  p.stderr.on("data", (d) => (err += d));
  p.on("close", (code, tin) => xong({ code, tin, out, err }));
});

// ---- AC-1: nội dung tệp ----
const TT = [...TRANG_THAI, "la-hoac", null]; // null = không có trong sổ

/** So 49 ô của một bản phát với isRunnable; trả danh sách ô lệch. */
async function soat49(phatFn, S, c, url, duong) {
  const lech = [];
  let o = 0;
  for (const tn of TT) {
    await c.query("DELETE FROM source_groups");
    await c.query("DELETE FROM source_registry");
    await nguon(c, "S01", "active"); // sổ không bao giờ trống
    if (tn !== null) {
      await nguon(c, "S05", tn);
      for (const td of TT.filter((t) => t !== null)) await donVi(c, "S05", `nhom-${td}`, td);
    }
    const kq = await phatFn({ databaseUrl: url, duong });
    assert.equal(kq.ok, true, `phát hỏng ở nguồn ${tn}: ${kq.ly_do}`);
    const t = docTep(duong);
    for (const td of TT) {
      o++;
      const nguonTep = t.nguon.S05;
      const dvTep = nguonTep?.don_vi.find((d) => d.khoa === `nhom-${td}`);
      const mong = isRunnable(tn === null ? null : { code: "S05", status: tn }, td === null ? null : { status: td });
      const co = !nguonTep ? { run: false, ly_do: "nguon-khong-co" }
        : dvTep ? { run: dvTep.chay, ly_do: dvTep.ly_do }
        : { run: false, ly_do: nguonTep.chay ? "don-vi-khong-co" : nguonTep.ly_do };
      if (co.run !== mong.run || co.ly_do !== mong.ly_do) lech.push(`${tn ?? "vắng"}×${td ?? "vắng"}`);
    }
    const mongN = isRunnable(tn === null ? null : { code: "S05", status: tn });
    if (tn !== null && (t.nguon.S05.chay !== mongN.run || t.nguon.S05.ly_do !== mongN.ly_do)) lech.push(`nguồn ${tn}`);
  }
  return { o, lech };
}

test("QT1-49 mỗi ô trạng thái nguồn × trạng thái đơn vị trùng isRunnable", async () => {
  const { S, c, url } = await mayThu("o49");
  const duong = path.join(thuMucTam(), "quyen-thu.json");
  const kq = await soat49(phat, S, c, url, duong);
  console.log(`${kq.o} ô, lệch ${kq.lech.length}`);
  assert.deepEqual([kq.o, kq.lech], [49, []]);
  // Chiều đỏ: bên phát tự đoán, coi trạng thái lạ của đơn vị là được thu.
  const pha = await nap(banPha(PHAT, ["const q = isRunnable(n, { status: d.status });", 'const q = d.status === "la-hoac" ? { run: true, ly_do: "chay" } : isRunnable(n, { status: d.status });']));
  const do_ = await soat49(pha.phat, S, c, url, duong);
  assert.ok(do_.lech.includes("active×la-hoac"), `bản phá phải lệch và gọi tên ô active×la-hoac, có: ${do_.lech.join(", ")}`);
});

/** Lỗi khuôn của tệp quyền: trường ngoài bảng của design doc, hoặc giá trị cấy lọt ra. */
function loiKhuon(tep, cay) {
  const t = docTep(tep);
  const loi = [];
  const la = (o, cho, dau) => { for (const k of Object.keys(o)) if (!cho.includes(k)) loi.push(`${dau}.${k}`); };
  la(t, ["schemaVersion", "phat_luc", "nguon"], "tep");
  for (const [code, n] of Object.entries(t.nguon)) {
    la(n, code === "S05" || code === "S06" ? ["chay", "ly_do", "don_vi"] : ["chay", "ly_do"], code);
    for (const d of n.don_vi ?? []) {
      la(d, ["khoa", "chay", "ly_do", "tham_so"], `${code}.don_vi`);
      la(d.tham_so, ["cityCode", "region", "region_v2"], `${code}.tham_so`);
    }
  }
  const chu = readFileSync(tep, "utf8");
  for (const v of cay) if (chu.includes(v)) loi.push(`lộ ${v}`);
  return loi;
}

test("QT1-truong tập khoá đúng bảng trường, quyền 0600, không giá trị cấm nào lọt ra", async () => {
  const { S, c, url } = await mayThu("truong");
  await admin.query(`ALTER TABLE "${S}".source_registry ADD COLUMN IF NOT EXISTS registered_by text`);
  await nguon(c, "S01", "active");
  await nguon(c, "S06", "paused", "cay-ly-do-dung");
  await c.query(`UPDATE source_registry SET source_ids = ARRAY['cay-source-id'], note = 'cay-ghi-chu', registered_by = 'cay-nguoi-dang-ky'`);
  await donVi(c, "S06", "hanoi", "active", { cityCode: "vn-hanoi", region_v2: 12000, bi_mat: "cay-khoa-la" });
  await donVi(c, "S06", "rong", "active", {});
  await c.query(`UPDATE source_groups SET note = 'cay-ghi-chu-nhom', reason = 'cay-ly-do-nhom'`);
  await nguon(c, "S02", "active");
  await donVi(c, "S02", "cay-don-vi-s02", "active");
  const cay = ["ten-that-", "cay-"];
  const duong = path.join(thuMucTam(), "moi", "quyen-thu.json"); // thư mục chưa có
  assert.equal((await phat({ databaseUrl: url, duong, now: () => new Date("2026-12-26T01:02:03Z") })).ok, true);
  assert.deepEqual(loiKhuon(duong, cay), []);
  assert.equal(statSync(duong).mode & 0o777, 0o600);
  const t = docTep(duong);
  assert.deepEqual([t.schemaVersion, t.phat_luc, Object.keys(t.nguon)], [1, "2026-12-26T01:02:03.000Z", ["S01", "S02", "S06"]]);
  assert.deepEqual(t.nguon.S06.don_vi.map((d) => [d.khoa, d.tham_so]), [["hanoi", { cityCode: "vn-hanoi", region_v2: 12000 }], ["rong", {}]]);
  const pha = await nap(banPha(PHAT, ["const muc = { chay: kq.run, ly_do: kq.ly_do };", "const muc = { chay: kq.run, ly_do: kq.ly_do, reason: n.reason };"],
    ['"SELECT code, status FROM source_registry ORDER BY code"', '"SELECT code, status, reason FROM source_registry ORDER BY code"']));
  assert.equal((await pha.phat({ databaseUrl: url, duong })).ok, true);
  assert.deepEqual(loiKhuon(duong, cay).slice(-2), ["S06.reason", "lộ cay-"], "bản phá phát thêm reason phải bị gọi tên");
});

test("QT1-params đơn vị có params null vẫn phát được", async () => {
  const { S, c, url } = await mayThu("params");
  await admin.query(`ALTER TABLE "${S}".source_groups ALTER COLUMN params DROP NOT NULL`);
  await nguon(c, "S06", "active");
  await donVi(c, "S06", "hanoi", "active", null);
  const duong = path.join(thuMucTam(), "quyen-thu.json");
  assert.equal((await phat({ databaseUrl: url, duong })).ok, true);
  assert.deepEqual(docTep(duong).nguon.S06.don_vi, [{ khoa: "hanoi", chay: true, ly_do: "chay", tham_so: {} }]);
});

// ---- AC-2: tệp cũ không bao giờ hỏng ----
test("QT2-giu DB cổng chết, sổ trống: tệp cũ không đổi, có lý do; DB sống thì phat_luc đổi", async () => {
  const { c, url } = await mayThu("giu");
  await nguon(c, "S01", "active");
  const duong = path.join(thuMucTam(), "quyen-thu.json");
  const env = { DATABASE_URL: url, QUYEN_THU_TEP: duong };
  assert.equal((await chay(PHAT, env)).code, 0);
  const goc = bam(duong);
  const luc = docTep(duong).phat_luc;
  const chet = await chay(PHAT, { ...env, DATABASE_URL: "postgres://x:x@127.0.0.1:1/oneinvest" });
  assert.deepEqual([chet.code, bam(duong)], [1, goc]);
  assert.equal(chet.err.trim(), "quyen-thu: không phát được (db-khong-toi-duoc) — giữ tệp cũ");
  await c.query("DELETE FROM source_registry");
  const trong = await chay(PHAT, env);
  assert.deepEqual([trong.code, bam(duong)], [1, goc]);
  assert.equal(trong.err.trim(), "quyen-thu: không phát được (so-trong) — giữ tệp cũ");
  await nguon(c, "S01", "active");
  assert.equal((await chay(PHAT, env)).code, 0);
  assert.notEqual(docTep(duong).phat_luc, luc, "DB sống mà phat_luc không đổi");
});

const GHI = "writeFileSync(fd, noiDung);";
const MO_TAM = 'const fd = openSync(tam, "wx", 0o600);';

test("QT2-giet bị giết giữa lúc ghi: tệp cũ không đổi; bản ghi thẳng vào đích thì hỏng", async () => {
  const { c, url } = await mayThu("giet");
  await nguon(c, "S01", "active");
  const duong = path.join(thuMucTam(), "quyen-thu.json");
  const env = { DATABASE_URL: url, QUYEN_THU_TEP: duong };
  assert.equal((await chay(PHAT, env)).code, 0);
  const goc = bam(duong);
  const nuaRoiChet = [GHI, 'writeFileSync(fd, noiDung.slice(0, noiDung.length / 2)); process.kill(process.pid, "SIGKILL");'];
  const r = await chay(banPha(PHAT, nuaRoiChet), env);
  assert.equal(r.tin, "SIGKILL", "tiến trình phải bị giết giữa lúc ghi");
  assert.equal(bam(duong), goc, "tệp cũ bị đổi");
  const r2 = await chay(banPha(PHAT, nuaRoiChet, [MO_TAM, 'const fd = openSync(duong, "w", 0o600);']), env);
  assert.equal(r2.tin, "SIGKILL");
  assert.notEqual(bam(duong), goc, "bản ghi thẳng vào đích phải làm hỏng tệp cũ");
  assert.throws(() => docTep(duong), SyntaxError);
});

/** Tiến trình con phát `lan` lần, tiến trình này đọc liên tục; trả số lần đọc và số lần gặp JSON dở. */
async function docTrongLucGhi(tepPhat, url, duong, lan, docItNhat) {
  const ma = `const { phat } = await import(${JSON.stringify(pathToFileURL(tepPhat).href)});
    for (let i = 0; i < ${lan}; i++) { const k = await phat({ databaseUrl: process.env.DATABASE_URL, duong: process.env.DUONG }); if (!k.ok) { console.error(k.ly_do); process.exit(1); } }`;
  const con = spawn(process.execPath, ["--input-type=module", "-e", ma], { env: { ...process.env, DATABASE_URL: url, DUONG: duong }, stdio: ["ignore", "ignore", "inherit"] });
  let xong = false;
  const ma0 = new Promise((r) => con.on("close", (code) => { xong = true; r(code); }));
  let doc = 0;
  let dang = 0;
  while (!xong || doc < docItNhat) {
    for (let i = 0; i < 20; i++) {
      doc++;
      try { docTep(duong); } catch (e) { if (e instanceof SyntaxError) dang++; else throw e; }
    }
    await new Promise((r) => setImmediate(r));
  }
  assert.equal(await ma0, 0, "tiến trình phát hỏng");
  return { doc, dang };
}

test("QT2-song-song 200 lần phát, từ 1.000 lần đọc: 0 lần JSON dở", async () => {
  const { c, url } = await mayThu("song");
  for (let i = 1; i <= 17; i++) await nguon(c, `S${String(i).padStart(2, "0")}`, "active");
  for (let i = 0; i < 60; i++) await donVi(c, "S06", `vung-${i}`, "active", { cityCode: `vn-${i}`, region: i });
  const duong = path.join(thuMucTam(), "quyen-thu.json");
  assert.equal((await phat({ databaseUrl: url, duong })).ok, true);
  const kq = await docTrongLucGhi(PHAT, url, duong, 200, 1000);
  console.log(`200 lần phát, ${kq.doc} lần đọc, ${kq.dang} lần JSON dở`);
  assert.ok(kq.doc >= 1000);
  assert.equal(kq.dang, 0);
  const thang = banPha(PHAT, [MO_TAM, 'const fd = openSync(duong, "w", 0o600);'], ["renameSync(tam, duong);", ""],
    [GHI, "writeFileSync(fd, noiDung.slice(0, 500)); fsyncSync(fd); writeFileSync(fd, noiDung.slice(500));"]);
  const do_ = await docTrongLucGhi(thang, url, duong, 200, 1000);
  assert.ok(do_.dang > 0, "bản ghi thẳng vào đích phải bị bắt gặp JSON dở");
});

test("QT2-treo DB nhận kết nối rồi im, hoặc sổ bị khoá: trả về trong 10 giây", async () => {
  const { S, c, url } = await mayThu("treo");
  await nguon(c, "S01", "active");
  const im = net.createServer(() => {});
  await new Promise((r) => im.listen(0, "127.0.0.1", r));
  const khoa = new pg.Client({ connectionString: url });
  await khoa.connect();
  await khoa.query("BEGIN");
  await khoa.query(`LOCK TABLE "${S}".source_registry IN ACCESS EXCLUSIVE MODE`);
  const duong = path.join(thuMucTam(), "quyen-thu.json");
  const t0 = Date.now();
  try {
    const kq = await Promise.all([
      phat({ databaseUrl: `postgres://x:x@127.0.0.1:${im.address().port}/oneinvest_thu`, duong }),
      phat({ databaseUrl: url, duong }),
    ]);
    assert.deepEqual(kq.map((k) => k.ly_do), ["db-khong-toi-duoc", "db-khong-toi-duoc"]);
    assert.ok(Date.now() - t0 < 10_000, `mất ${Date.now() - t0} ms`);
    assert.equal(existsSync(duong), false);
    // Câu bị khoá không được nằm lại trên máy chủ: mỗi phút một lượt thì chúng chồng lên nhau.
    const con = (await admin.query("SELECT count(*)::int AS n FROM pg_stat_activity WHERE query LIKE '%FROM source_registry ORDER BY code%' AND wait_event_type = 'Lock'")).rows[0].n;
    assert.equal(con, 0, "câu đọc sổ còn treo trên máy chủ");
  } finally {
    await khoa.query("ROLLBACK").catch(() => {});
    await khoa.end();
    im.close();
  }
});

test("QT2-tam tệp tạm quá 10 phút được dọn, tệp tạm mới và tệp khác giữ nguyên", async () => {
  const { c, url } = await mayThu("tam");
  await nguon(c, "S01", "active");
  const d = thuMucTam();
  const [cu, moi, khac] = [".quyen-thu.11.aaaaaaaaaaaa.tmp", ".quyen-thu.12.bbbbbbbbbbbb.tmp", "cloud.env.tmp"];
  for (const t of [cu, moi, khac]) writeFileSync(path.join(d, t), "x");
  const luc = new Date(Date.now() - 11 * 60_000);
  for (const t of [cu, khac]) utimesSync(path.join(d, t), luc, luc);
  assert.equal((await phat({ databaseUrl: url, duong: path.join(d, "quyen-thu.json") })).ok, true);
  assert.deepEqual(readdirSync(d).sort(), [moi, khac, "quyen-thu.json"].sort());
});

test("QT2-dich tệp quyền thật của máy thu không nhận sổ của DB khác", async () => {
  const nha = thuMucTam();
  const env = { HOME: nha, DATABASE_URL: "postgres://x:x@127.0.0.1:1/oneinvest_suite_khac" };
  const moiTruong = { ...env };
  delete process.env.QUYEN_THU_TEP;
  const r = await chay(PHAT, moiTruong);
  assert.equal(r.code, 1);
  assert.match(r.err, /dich-may-thu-db-la/);
  assert.equal(existsSync(path.join(nha, ".oneinvest", "quyen-thu.json")), false);
  // Đối chứng: cùng HOME, tên DB của máy thu thì vượt chốt và dừng ở kết nối.
  const r2 = await chay(PHAT, { HOME: nha, DATABASE_URL: "postgres://x:x@127.0.0.1:1/oneinvest" });
  assert.match(r2.err, /db-khong-toi-duoc/);
});

// ---- AC-3: ops-apply phát trước phanh và sau khi áp ----
const TOKEN = `om_${"cd".repeat(32)}`;
async function cloudGia({ lenh = [], ma = 200 } = {}) {
  const st = { yeuCau: 0, banTin: [] };
  const server = http.createServer((req, res) => {
    st.yeuCau++;
    let body = "";
    req.on("data", (d) => (body += d));
    req.on("end", () => {
      if (ma !== 200) return void res.writeHead(ma).end("loi");
      res.setHeader("content-type", "application/json");
      if (req.url === "/api/v1/ops/change-requests/pull") return void res.end(JSON.stringify({ commands: lenh }));
      const b = JSON.parse(body);
      st.banTin.push(b);
      res.end(JSON.stringify({ ok: true, cap_nhat: b.results.length, bo_qua: 0 }));
    });
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  return { st, url: `http://127.0.0.1:${server.address().port}`, dong: () => new Promise((r) => server.close(r)) };
}
function cauHinh({ token = true, phanh = false } = {}) {
  const d = thuMucTam();
  if (token) writeFileSync(path.join(d, "cloud.env"), `OPS_MACHINE_TOKEN=${TOKEN}\n`);
  if (phanh) writeFileSync(path.join(d, "ops-apply.dung"), "");
  return d;
}
const chayApply = (url, gia, ch, { tep = OPS_APPLY, env = {} } = {}) => {
  delete process.env.OPS_MACHINE_TOKEN;
  delete process.env.QUYEN_THU_TEP;
  return chay(tep, { DATABASE_URL: url, OPS_APPLY_CLOUD: gia.url, INGEST_URL: `${gia.url}/api/v1/ops/ingest`, OPS_APPLY_CONFIG_DIR: ch, ...env });
};
let demKhoa = 0;
const dungS06 = () => ({
  id: crypto.randomUUID(), type: "source.pause", target: "S06", payload: { reason: "thu dung" }, idempotency_key: `qt-${PID}-${++demKhoa}`,
  requested_by: "user:a", approved_by: "user:b",
});
const quyenO = (ch) => docTep(path.join(ch, "quyen-thu.json"));
const soApRong = async (c) => (await c.query("SELECT count(*)::int AS n FROM change_request_applies")).rows[0].n;

test("QT3-phanh phanh bật: tệp quyền vẫn mới, 0 lời gọi cloud, 0 lệnh áp", async () => {
  const { c, url } = await mayThu("phanh", { boCheck: false });
  await nguon(c, "S06", "active");
  const gia = await cloudGia({ lenh: [dungS06()] });
  const ch = cauHinh({ phanh: true });
  try {
    const r = await chayApply(url, gia, ch);
    assert.equal(r.code, 0, r.err);
    assert.match(r.out, /phanh đang bật/);
    assert.deepEqual([gia.st.yeuCau, await soApRong(c)], [0, 0]);
    assert.ok(Date.now() - Date.parse(quyenO(ch).phat_luc) < 60_000, "tệp quyền không mới");
    assert.equal(quyenO(ch).nguon.S06.chay, true);
    // Chiều đỏ: bước phát đứng sau phanh thì phanh bật là không có tệp.
    const ch2 = cauHinh({ phanh: true });
    const sau = banPha(OPS_APPLY, ["async function main() {\n  await phatQuyen();", "async function main() {"]);
    assert.equal((await chayApply(url, gia, ch2, { tep: sau })).code, 0);
    assert.equal(existsSync(path.join(ch2, "quyen-thu.json")), false, "bản phá phải không phát khi phanh bật");
  } finally { await gia.dong(); }
});

test("QT3-ap-ngay lệnh tạm dừng vừa áp có mặt trong tệp ngay lượt ấy", async () => {
  const { c, url } = await mayThu("apngay", { boCheck: false });
  await nguon(c, "S06", "active");
  const chayMot = async (tep) => {
    await c.query("UPDATE source_registry SET status = 'active', reason = NULL WHERE code = 'S06'");
    const gia = await cloudGia({ lenh: [dungS06()] });
    const ch = cauHinh();
    try {
      const r = await chayApply(url, gia, ch, { tep });
      assert.equal(r.code, 0, r.err);
      assert.equal(gia.st.banTin[0].results[0].outcome, "applied");
      return quyenO(ch).nguon.S06;
    } finally { await gia.dong(); }
  };
  const lanh = await chayMot(OPS_APPLY);
  assert.deepEqual([lanh.chay, lanh.ly_do], [false, "nguon-paused"]);
  const do_ = await chayMot(banPha(OPS_APPLY, ["  await phatQuyen();\n  const tam =", "  const tam ="]));
  assert.equal(do_.chay, true, "bản bỏ lần phát sau khi áp phải còn ghi S06 được thu");
});

test("QT3-hong bước phát hỏng: mã thoát và số lệnh áp như lượt lành, có cảnh báo", async () => {
  const { c, url } = await mayThu("hong", { boCheck: false });
  await nguon(c, "S06", "active");
  const cam = thuMucTam();
  mkdirSync(path.join(cam, "k"));
  chmodSync(path.join(cam, "k"), 0o500);
  const kq = [];
  for (const env of [{}, { QUYEN_THU_TEP: path.join(cam, "k", "quyen-thu.json") }]) {
    await c.query("UPDATE source_registry SET status = 'active', reason = NULL WHERE code = 'S06'");
    const gia = await cloudGia({ lenh: [dungS06()] });
    try {
      const r = await chayApply(url, gia, cauHinh(), { env });
      kq.push({ code: r.code, ap: gia.st.banTin.map((b) => b.results.map((x) => x.outcome)), canhBao: (r.err.match(/phát quyền thu hỏng \(khong-ghi-duoc\)/g) ?? []).length });
    } finally { await gia.dong(); }
  }
  chmodSync(path.join(cam, "k"), 0o700);
  assert.deepEqual(kq[0], { code: 0, ap: [["applied"]], canhBao: 0 });
  assert.deepEqual({ ...kq[1], canhBao: 0 }, kq[0], "bước phát hỏng làm đổi việc áp");
  assert.equal(kq[1].canhBao, 2, "mỗi lần phát hỏng một dòng cảnh báo");
});

test("QT3-cloud-loi cloud 503, thiếu token: thoát 2 như cũ, tệp quyền vẫn mới", async () => {
  const { c, url } = await mayThu("cloud", { boCheck: false });
  await nguon(c, "S06", "active");
  for (const [gia, ch] of [[await cloudGia({ ma: 503 }), cauHinh()], [await cloudGia(), cauHinh({ token: false })]]) {
    try {
      assert.equal((await chayApply(url, gia, ch)).code, 2);
      assert.equal(quyenO(ch).nguon.S06.chay, true);
    } finally { await gia.dong(); }
  }
});
