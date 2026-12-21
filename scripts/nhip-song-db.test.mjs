// nhip-song-db.test.mjs — hồ sơ _acceptance/nhip-song-tach-slo (VH2), phần chạm DB: AC-4 (check-freshness), AC-5 (khối facts không đo được),
// AC-7 (tầng A). Chỉ chạy trên DB thử của riêng lượt (probes/db.sh → db/db-thu.sh --chay); thiếu DATABASE_URL thì bỏ qua cả tệp.
// Không ghi DB. Thư mục bản thu, WEBHOOK, bên nhận facts đều là đồ tạm ở máy này.
import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { chmodSync, mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, utimesSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { chotDbThu } from "../pipeline/lib/db-thu-chot.mjs";
import { captureOpsFacts, mutantPush } from "../pipeline/scripts/capture-ops-facts.mjs";
import { docSourceNameEntries } from "../pipeline/lib/source-name-entries.mjs";
import { findSourceNames } from "../pipeline/lib/mask-source-names.mjs";

const DB_URL = chotDbThu({ ten: "nhip-song-db.test", khiThieu: "bo-qua" });
const GOC = path.join(import.meta.dirname, "..");
const CLI = path.join(GOC, "scripts/check-freshness.mjs");
// Bản đối chứng sống trong thư mục tạm NGOÀI kho (HT68): ghi vào scripts/ của cây làm ca BT1-AC-1 của ranh-gioi.test.mjs đỏ khi
// hai tệp chạy song song. Dựng ở `before`, dọn cùng `tam`.
let DOI_CHUNG;
const tam = [];
const lam = (tien) => { const d = mkdtempSync(path.join(tmpdir(), tien)); tam.push(d); return d; };
const pg = createRequire(new URL("../app/package.json", import.meta.url))("pg");
let client;
let moc; // { tuoi34, quaHan }: hai mốc --now đặt theo giờ thu S03 mới nhất của DB lượt

before(async () => {
  if (!DB_URL) return;
  // Đối chứng neo sha CỐ ĐỊNH: cha thứ nhất của commit đưa VH2 vào nhánh chính (#685 = 20ef485855f6…). Bản trước lấy merge-base
  // HEAD..origin/main: sau khi VH2 vào main, bản «trước» cũng in dòng nhịp nên ô song chữ lệch (giám sát chốt 18/12).
  const base = "2de2ce5e8d985d1e69a6a0188f6cbf00c74eecac";
  // <tmp>/scripts/.nhip-doi-chung.mjs là tệp thật; <tmp>/scripts/lib và <tmp>/app là symlink về kho. Node ESM giải module theo
  // đường thật, nên ./lib/*.mjs và ../app/package.json (pg) của bản cũ trỏ đúng tệp trong kho như khi tệp còn nằm ở scripts/, và
  // import.meta.url bên trong lib (GOC_KHO của sao-luu-ngoai-may.mjs) vẫn là gốc kho. rmSync(recursive) gỡ liên kết, không đi theo.
  const g = realpathSync(lam("nhip-doi-chung-"));
  mkdirSync(path.join(g, "scripts"));
  symlinkSync(path.join(GOC, "scripts/lib"), path.join(g, "scripts/lib"));
  symlinkSync(path.join(GOC, "app"), path.join(g, "app"));
  DOI_CHUNG = path.join(g, "scripts/.nhip-doi-chung.mjs");
  writeFileSync(DOI_CHUNG, execFileSync("git", ["show", `${base}:scripts/check-freshness.mjs`], { cwd: GOC, encoding: "utf8" }));
  client = new pg.Client({ connectionString: DB_URL });
  await client.connect();
  const r = await chay(DOI_CHUNG, ["--json"], { now: new Date() });
  assert.ok(r.stdout.trim(), `bản đối chứng (trước VH2, ${base.slice(0, 9)}) không in gì ra stdout, thoát ${r.code}: ${r.stderr.trim()}`);
  const s03 = JSON.parse(r.stdout).filter((x) => x.code === "S03" && x.last).map((x) => Date.parse(x.last));
  assert.ok(s03.length > 0, "DB lượt không có hàng S03 có giờ thu — không dựng được ca 34 giờ");
  const last = Math.max(...s03);
  moc = { tuoi34: new Date(last + 34 * 3600_000), quaHan: new Date(last + 80 * 3600_000) };
});
after(async () => {
  await client?.end();
  for (const d of tam) { try { chmodSync(d, 0o755); } catch { /* bỏ */ } rmSync(d, { recursive: true, force: true }); }
});

/** Thư mục bản thu cho một trạng thái lúc `now`: song (bản thu 60 giây trước), dut (34 giờ trước), khong-do-duoc (không có thư mục). */
function thuMuc(trangThai, now) {
  const g = lam("nhip-db-DANHDAU-");
  if (trangThai === "khong-do-duoc") return path.join(g, "khong-co");
  const p = path.join(g, "hanoi/x__zalo-agent__1");
  mkdirSync(p, { recursive: true });
  const giay = now.getTime() / 1000 - (trangThai === "song" ? 60 : 34 * 3600);
  utimesSync(p, giay, giay);
  return g;
}

function chay(cli, args, { now, thu = null, hook = "" }) {
  return new Promise((resolve) => {
    const env = { ...process.env, DATABASE_URL: DB_URL, WEBHOOK_URL: hook, SAO_LUU_THU_MUC: lam("nhip-sl-"),
      CLOUD_SYNC_LOG: path.join(lam("nhip-cs-"), "khong-co.log") }; // HT27: không đọc nhật ký cloud-sync thật của máy
    if (thu) env.NHIP_SONG_THU_MUC = thu;
    const c = spawn(process.execPath, [cli, "--now", now.toISOString(), ...args], { env });
    let stdout = "", stderr = "";
    c.stdout.on("data", (d) => { stdout += d; });
    c.stderr.on("data", (d) => { stderr += d; });
    c.on("close", (code) => resolve({ code, stdout, stderr }));
  });
}
const laNhip = (l) => /Nhịp sống S03:/.test(l);
// HT27 thêm một dòng «Đồng bộ cloud» vào mọi lượt chạy đầy đủ, bản trước VH2 không có. Nhật ký ở đây luôn vắng nên dòng ấy luôn là
// «không đo được» và không đổi mã thoát; dòng «hỏng» hay «ổn» không được bỏ qua, có thì phép so «như bản trước» đỏ.
const laCloudVang = (l) => /^Đồng bộ cloud: không đo được — /.test(l);
const ngoaiDongThem = (l) => !laNhip(l) && !laCloudVang(l);
const dong = (s) => s.split("\n").filter(Boolean);

/** Máy chủ giả nhận WEBHOOK; trả { url, bodies, dong() }. */
async function mayNhan() {
  const bodies = [];
  const s = createServer((req, res) => { let b = ""; req.setEncoding("utf8"); req.on("data", (d) => { b += d; }); req.on("end", () => { bodies.push(b); res.end("{}"); }); });
  await new Promise((r) => s.listen(0, "127.0.0.1", r));
  return { url: `http://127.0.0.1:${s.address().port}/`, bodies, dong: () => new Promise((r) => s.close(r)) };
}

test("VH2-AC-4 check-freshness: sáu ô {song, dut, khong-do-duoc} × {chữ, --json}, hàng SLO như bản trước, mỗi ô đúng một dòng nhịp", { skip: !DB_URL && "thiếu DATABASE_URL" }, async () => {
  let so = 0;
  for (const json of [false, true]) {
    const args = json ? ["--json"] : [];
    const dc = await chay(DOI_CHUNG, args, { now: moc.tuoi34 });
    for (const tt of ["song", "dut", "khong-do-duoc"]) {
      const ten = `${tt} ${json ? "--json" : "chữ"}`;
      const nhan = await mayNhan();
      const r = await chay(CLI, args, { now: moc.tuoi34, thu: thuMuc(tt, moc.tuoi34), hook: nhan.url });
      await nhan.dong();
      const raDut = tt === "dut" || json;
      const [noiCo, noiKhong] = raDut ? [r.stderr, r.stdout] : [r.stdout, r.stderr];
      assert.equal(dong(noiCo).filter(laNhip).length, 1, `${ten}: đúng một dòng nhịp ở ${raDut ? "stderr" : "stdout"}`);
      assert.equal(dong(noiKhong).filter(laNhip).length, 0, `${ten}: không dòng nhịp ở luồng kia`);
      const chu = { song: /Nhịp sống S03: sống — /, dut: /Nhịp sống S03: đứt — /, "khong-do-duoc": /Nhịp sống S03: không đo được — / }[tt];
      assert.match(dong(noiCo).find(laNhip), chu, `${ten}: chữ của dòng nhịp đúng trạng thái`);
      if (json) {
        assert.equal(r.stdout, dc.stdout, `${ten}: stdout giống từng byte bản trước`);
        assert.deepEqual(JSON.parse(r.stdout), JSON.parse(dc.stdout));
      } else assert.deepEqual(dong(r.stdout).filter(ngoaiDongThem), dong(dc.stdout), `${ten}: stdout ngoài dòng nhịp như bản trước`);
      assert.deepEqual(dong(r.stderr).filter(ngoaiDongThem), dong(dc.stderr), `${ten}: stderr ngoài dòng nhịp như bản trước`);
      assert.equal(r.code, tt === "dut" ? 1 : dc.code, `${ten}: mã thoát`);
      if (tt === "dut") assert.ok(nhan.bodies.some((b) => JSON.parse(b).text.split("\n").some(laNhip)), `${ten}: WEBHOOK có dòng nhịp`);
      so++;
    }
    if (!json) {
      const s03 = JSON.parse((await chay(DOI_CHUNG, ["--json"], { now: moc.tuoi34 })).stdout).filter((x) => x.code === "S03");
      assert.ok(s03.every((x) => x.status === "fresh"), "S03 tuổi 34 giờ vẫn trong SLO 72 giờ");
    }
  }
  assert.equal(so, 6);
  console.log("VH2-AC-4: 6/6 ô");
});

test("VH2-AC-4 mã thoát chỉ do nhịp sống khi không hàng SLO nào xấu: đứt 1, sống 0, không đo được 0", async () => {
  // Trên DB lượt, bản đối chứng có thể đã thoát 1 vì hàng SLO quá hạn, che mất mã thoát của dòng nhịp. Ở đây sổ nguồn rỗng (client giả):
  // mã thoát chỉ còn do nhịp sống.
  const { runCheck } = await import("./check-freshness.mjs");
  const rong = { query: async () => ({ rows: [] }) };
  const now = new Date("2026-12-03T05:00:00Z");
  const nhip = (tt) => tt === "khong-do-duoc" ? { code: "S03", status: tt, reason: "không có thư mục bản thu", error: "KHONG_CO" }
    : { code: "S03", status: tt, ageSeconds: tt === "dut" ? 3600 : 60, thresholdSeconds: 1800, held: false, frame: "day", last: now.toISOString() };
  for (const json of [false, true]) {
    assert.equal((await runCheck(rong, { now, json })).exitCode, 0, "không nhịp, không hàng xấu: thoát 0");
    for (const [tt, ma] of [["dut", 1], ["song", 0], ["khong-do-duoc", 0]]) {
      assert.equal((await runCheck(rong, { now, json, nhip: nhip(tt) })).exitCode, ma, `${tt} ${json ? "--json" : "chữ"}: mã thoát`);
    }
  }
});

test("VH2-AC-4 không đo được giữ mã thoát bản trước cả khi có hàng quá hạn", { skip: !DB_URL && "thiếu DATABASE_URL" }, async () => {
  for (const now of [moc.tuoi34, moc.quaHan]) {
    const dc = await chay(DOI_CHUNG, [], { now });
    const r = await chay(CLI, [], { now, thu: thuMuc("khong-do-duoc", now) });
    assert.equal(r.code, dc.code, `mốc ${now.toISOString()}`);
  }
  assert.equal((await chay(DOI_CHUNG, [], { now: moc.quaHan })).code, 1, "mốc 80 giờ phải có hàng S03 quá hạn ở bản trước");
});

test("VH2-AC-4 chiều xanh trên dữ liệu thật: sổ nguồn chỉ còn S03, mốc 34 giờ — sống 0, không đo được 0, đứt 1; mốc 80 giờ cả ba 1", { skip: !DB_URL && "thiếu DATABASE_URL" }, async () => {
  // Bản trước ở mốc 34 giờ có thể đã thoát 1 vì nguồn KHÁC quá hạn trên bản chép, nên so «như bản trước» không ghim được chiều xanh. Ở
  // đây client thật bị lọc sổ nguồn về đúng S03 (dòng sổ mang khoá code; dòng của phép dò không mang): mã thoát chỉ còn do S03 và nhịp.
  const { runCheck } = await import("./check-freshness.mjs");
  const chiS03 = { query: async (...a) => { const r = await client.query(...a); return { ...r, rows: r.rows.filter((x) => !("code" in x) || x.code === "S03") }; } };
  const nhip = (tt, now) => tt === "khong-do-duoc" ? { code: "S03", status: tt, reason: "không có thư mục bản thu", error: "KHONG_CO" }
    : { code: "S03", status: tt, ageSeconds: tt === "dut" ? 3600 : 60, thresholdSeconds: 1800, held: false, frame: "day", last: now.toISOString() };
  for (const [now, nen] of [[moc.tuoi34, 0], [moc.quaHan, 1]]) {
    const goc = await runCheck(chiS03, { now });
    assert.ok(goc.bad.every((x) => x.code === "S03"), "sổ nguồn đã lọc chỉ còn hàng S03");
    assert.equal(goc.exitCode, nen, `mốc ${now.toISOString()}: không nhịp, mã thoát theo hàng S03`);
    for (const [tt, ma] of [["song", nen], ["khong-do-duoc", nen], ["dut", 1]]) {
      assert.equal((await runCheck(chiS03, { now, nhip: nhip(tt, now) })).exitCode, ma, `mốc ${now.toISOString()} ${tt}: mã thoát`);
    }
  }
});

// ---------- AC-5 + AC-7: khối liveness trong bản tin thật ----------
const NOW = () => moc.tuoi34.toISOString();
const facts = (banThu, o = {}) => captureOpsFacts({ banThu, env: { DATABASE_URL: DB_URL, OPS_FACTS_NOW: NOW() }, ...o });
const boGio = (b) => JSON.parse(JSON.stringify(b, (k, v) => (k === "measured_at" ? undefined : v)));
const banThuSong = (snap) => { const p = path.join(snap, "hanoi/x__zalo-agent__DANHDAU"); mkdirSync(p, { recursive: true }); const s = Date.parse(NOW()) / 1000 - 60; utimesSync(p, s, s); };

test("VH2-AC-5 bốn ca không đo được: khối liveness có error và measured_at, khối khác như đối chứng", { skip: !DB_URL && "thiếu DATABASE_URL" }, async () => {
  const dc = await facts(banThuSong);
  assert.equal(dc.payload.blocks.liveness.error, undefined, "đối chứng phải đo được");
  const ca = {
    "không có thư mục": false,
    // Thư mục khoá nằm ngoài gốc tạm của captureOpsFacts (bên ấy xoá gốc khi xong); trỏ tới bằng liên kết.
    "không đọc được": (snap) => { const k = lam("nhip-khoa-"); chmodSync(k, 0o000); mkdirSync(path.dirname(snap), { recursive: true }); symlinkSync(k, snap); },
    "rỗng": (snap) => mkdirSync(snap, { recursive: true }),
    "chỉ nguồn khác": (snap) => mkdirSync(path.join(snap, "hanoi/x__chotot__1"), { recursive: true }),
  };
  for (const [ten, b] of Object.entries(ca)) {
    const r = await facts(b);
    const l = r.payload.blocks.liveness;
    assert.match(l.error ?? "", /^không đo được/, ten);
    assert.ok(Number.isFinite(Date.parse(l.measured_at)), `${ten}: measured_at`);
    assert.equal(l.items, undefined, `${ten}: khối lỗi không mang số`);
    assert.ok(!l.error.includes("DANHDAU") && !l.error.includes("/"), `${ten}: lỗi không mang đường dẫn`);
    const { liveness: _a, ...khac } = r.payload.blocks;
    const { liveness: _b, ...khacDc } = dc.payload.blocks;
    assert.deepEqual(boGio(khac), boGio(khacDc), `${ten}: khối khác như đối chứng`);
  }
});

test("VH2-AC-7 khối liveness: 0 chỗ chặn, khoá đóng, không tên thư mục; cấy tên nguồn thì lượt dừng trước khi gửi", { skip: !DB_URL && "thiếu DATABASE_URL" }, async () => {
  const r = await facts(banThuSong);
  assert.equal(r.code, 0, r.stderr.slice(0, 300));
  assert.equal(r.posts, 1);
  const l = r.payload.blocks.liveness;
  assert.deepEqual(Object.keys(l).sort(), ["items", "measured_at"]);
  assert.equal(l.items.length, 1);
  assert.deepEqual(Object.keys(l.items[0]).sort(), ["ageSeconds", "code", "frame", "held", "last", "status", "thresholdSeconds"]);
  const it = l.items[0];
  assert.equal(it.code, "S03");
  assert.match(it.status, /^(song|dut)$/);
  assert.match(it.frame, /^(day|night)$/);
  assert.ok(Number.isFinite(Date.parse(it.last)) && /^\d{4}-\d\d-\d\dT/.test(it.last));
  assert.ok(!JSON.stringify(r.payload).includes("DANHDAU"), "tên thư mục bản thu không vào bản tin");
  const c = new pg.Client({ connectionString: DB_URL });
  await c.connect();
  const ten = (await docSourceNameEntries(c)).find((e) => e.realName?.length >= 4) ?? null;
  await c.end();
  assert.ok(ten, "sổ nguồn của DB lượt không có tên nào để cấy");
  assert.deepEqual(findSourceNames(JSON.stringify(l), [ten]), [], "khối sạch trước khi cấy");
  const cay = mutantPush("nhip-cay-ten.mjs", (s) => {
    const a = "return { items: [n] };";
    assert.ok(s.includes(a), "khuôn cấy không khớp push-ops-facts.mjs");
    return s.replace(a, `return { items: [{ ...n, frame: ${JSON.stringify(ten.realName)} }] };`);
  });
  const rc = await captureOpsFacts({ script: cay, banThu: banThuSong, env: { DATABASE_URL: DB_URL, OPS_FACTS_NOW: NOW() } });
  assert.equal(rc.code, 1, "cấy tên thì lượt phải thoát 1");
  assert.equal(rc.posts, 0, "cấy tên thì không gửi");
  assert.match(rc.stderr, /blocks\.liveness/, "dòng chặn nêu khối liveness");
});
