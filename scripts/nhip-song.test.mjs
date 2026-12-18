// nhip-song.test.mjs — hồ sơ _acceptance/nhip-song-tach-slo (VH2): nhịp sống S03. Không DB. Ma trận viết trước, mỗi ô một dòng.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";
import { doNhipS03, docBanThuMoiNhat, xetNhip } from "./lib/nhip-song.mjs";

const LIB = join(import.meta.dirname, "lib/nhip-song.mjs");
const tam = [];
after(() => { for (const d of tam) { try { chmodSync(d, 0o755); } catch { /* đã xoá */ } rmSync(d, { recursive: true, force: true }); } });

/** Mốc giờ VN «YYYY-MM-DDTHH:MM:SS» → ISO UTC. */
const vn = (s) => new Date(`${s}+07:00`).toISOString();
const truGiay = (iso, s) => new Date(Date.parse(iso) - s * 1000).toISOString();

// Ô: [tên, now, moiNhat, kỳ vọng]. Kỳ vọng ghi status và (khi có) frame, thresholdSeconds, held, ageSeconds.
const AC1 = [
  ["ngày 1799 giây", vn("2026-11-20T12:29:59"), vn("2026-11-20T12:00:00"), { status: "song", frame: "day", thresholdSeconds: 1800, ageSeconds: 1799 }],
  ["ngày 1800 giây", vn("2026-11-20T12:30:00"), vn("2026-11-20T12:00:00"), { status: "dut", frame: "day", thresholdSeconds: 1800, ageSeconds: 1800 }],
  ["đêm 10799 giây", vn("2026-11-21T01:59:59"), vn("2026-11-20T23:00:00"), { status: "song", frame: "night", thresholdSeconds: 10800, held: false, ageSeconds: 10799 }],
  ["đêm 10800 giây", vn("2026-11-21T02:00:00"), vn("2026-11-20T23:00:00"), { status: "dut", frame: "night", thresholdSeconds: 10800, held: false, ageSeconds: 10800 }],
  ["06:59:59 là đêm", vn("2026-11-20T06:59:59"), vn("2026-11-20T06:58:59"), { status: "song", frame: "night", thresholdSeconds: 10800, held: false }],
  ["07:00:00 là ngày", vn("2026-11-20T07:00:00"), vn("2026-11-20T06:59:00"), { status: "song", frame: "day", thresholdSeconds: 1800 }],
  ["21:59:59 là ngày", vn("2026-11-20T21:59:59"), vn("2026-11-20T21:58:59"), { status: "song", frame: "day", thresholdSeconds: 1800 }],
  ["22:00:00 là đêm", vn("2026-11-20T22:00:00"), vn("2026-11-20T21:59:00"), { status: "song", frame: "night", thresholdSeconds: 10800, held: false }],
  ["06:59:59 tuổi 1800 vẫn sống", vn("2026-11-20T06:59:59"), truGiay(vn("2026-11-20T06:59:59"), 1800), { status: "song", frame: "night", thresholdSeconds: 10800 }],
  ["07:00:00 tuổi 1800 là đứt", vn("2026-11-20T07:00:00"), truGiay(vn("2026-11-20T07:00:00"), 1800), { status: "dut", frame: "day", thresholdSeconds: 1800 }],
  ["21:59:59 tuổi 1800 là đứt", vn("2026-11-20T21:59:59"), truGiay(vn("2026-11-20T21:59:59"), 1800), { status: "dut", frame: "day", thresholdSeconds: 1800 }],
  ["bản thu ở tương lai", vn("2026-11-20T12:00:00"), vn("2026-11-20T13:00:00"), { status: "song", frame: "day", ageSeconds: 0 }],
];

const H20 = vn("2026-11-20T20:00:00");
const AC2 = [
  ["cuối 20:00, lúc 20:30", vn("2026-11-20T20:30:00"), H20, { status: "dut", held: false, thresholdSeconds: 1800 }],
  ["cuối 20:00, lúc 21:59:59", vn("2026-11-20T21:59:59"), H20, { status: "dut", held: false }],
  ["cuối 20:00, lúc 22:00:00", vn("2026-11-20T22:00:00"), H20, { status: "dut", held: true, thresholdSeconds: 1800 }],
  ["cuối 20:00, lúc 22:30", vn("2026-11-20T22:30:00"), H20, { status: "dut", held: true, thresholdSeconds: 1800 }],
  ["cuối 20:00, lúc 00:10 sau 0 giờ", vn("2026-11-21T00:10:00"), H20, { status: "dut", held: true, thresholdSeconds: 1800 }],
  ["bản thu mới 22:10, lúc 22:11", vn("2026-11-20T22:11:00"), vn("2026-11-20T22:10:00"), { status: "song", held: false, thresholdSeconds: 10800 }],
  ["cuối 21:30:01 (1799 lúc 22:00), lúc 22:00:00", vn("2026-11-20T22:00:00"), vn("2026-11-20T21:30:01"), { status: "song", held: false }],
  ["cuối 21:30:01, lúc 22:00:01", vn("2026-11-20T22:00:01"), vn("2026-11-20T21:30:01"), { status: "song", held: false }],
  ["cuối 21:30:01, lúc 22:30", vn("2026-11-20T22:30:00"), vn("2026-11-20T21:30:01"), { status: "song", held: false }],
  ["cuối 21:30:01, lúc 00:30:00", vn("2026-11-21T00:30:00"), vn("2026-11-20T21:30:01"), { status: "song", held: false }],
  ["cuối 21:30:01, lúc 00:30:01", vn("2026-11-21T00:30:01"), vn("2026-11-20T21:30:01"), { status: "dut", held: false, thresholdSeconds: 10800 }],
  ["cuối 21:30:00 (1800 lúc 22:00), lúc 22:00:00", vn("2026-11-20T22:00:00"), vn("2026-11-20T21:30:00"), { status: "dut", held: true }],
  ["cuối 21:30:00, lúc 22:30", vn("2026-11-20T22:30:00"), vn("2026-11-20T21:30:00"), { status: "dut", held: true }],
  ["cuối 06:20 đêm, lúc 06:59:59", vn("2026-11-20T06:59:59"), vn("2026-11-20T06:20:00"), { status: "song", frame: "night" }],
  ["cuối 06:20 đêm, lúc 07:00:00", vn("2026-11-20T07:00:00"), vn("2026-11-20T06:20:00"), { status: "dut", frame: "day", held: false }],
];

const xet = ([, now, moi]) => xetNhip({ now: new Date(now), moiNhat: new Date(moi) });

function soO(o) {
  const [ten, , moi, kv] = o;
  const r = xet(o);
  for (const [k, v] of Object.entries(kv)) assert.equal(r[k], v, `${ten}: ${k}`);
  assert.equal(r.status, r.ageSeconds >= r.thresholdSeconds ? "dut" : "song", `${ten}: status phải suy được từ tuổi và ngưỡng`);
  assert.equal(r.last, moi, `${ten}: last`);
  return Object.keys(kv).length + 2; // số phép so thật đã qua của ô
}

/** Chạy ma trận trong tiến trình con với múi giờ `tz`; trả kết quả từng ô. */
function chayTz(tz, ma) {
  const r = spawnSync(process.execPath, ["--input-type=module", "-e", `
import { xetNhip } from ${JSON.stringify(LIB)};
const o = JSON.parse(process.argv[1]);
console.log(JSON.stringify(o.map(([, now, moi]) => xetNhip({ now: new Date(now), moiNhat: new Date(moi) }))));`, JSON.stringify(ma)],
  { env: { ...process.env, TZ: tz }, encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
  return JSON.parse(r.stdout);
}

for (const [nhom, ma] of [["VH2-AC-1", AC1], ["VH2-AC-2", AC2]]) {
  test(`${nhom} ma trận ${ma.length} ô`, () => {
    let o_ = 0, phep = 0;
    for (const o of ma) { phep += soO(o); o_++; }
    assert.equal(o_, ma.length, `${nhom}: số ô đã so`);
    console.log(`${nhom}: ${o_}/${ma.length} ô, ${phep} phép so`);
  });
}

test("VH2-AC-1 cùng kết quả khi máy chạy giờ UTC, New York, Hà Nội", () => {
  const goc = [...AC1, ...AC2].map(xet);
  for (const tz of ["UTC", "America/New_York", "Asia/Ho_Chi_Minh"]) assert.deepEqual(chayTz(tz, [...AC1, ...AC2]), goc, tz);
});

// ---------- AC-5: không đo được thì không bao giờ là «sống» ----------
function cay(mo = {}) {
  const g = mkdtempSync(join(tmpdir(), "nhip-song-DANHDAU-"));
  tam.push(g);
  for (const [p, giay] of Object.entries(mo)) {
    mkdirSync(join(g, p), { recursive: true });
    utimesSync(join(g, p), giay, giay);
  }
  return g;
}

test("VH2-AC-5 không có thư mục, không đọc được, rỗng, chỉ nguồn khác: khong-do-duoc kèm lý do, không đường dẫn", () => {
  const ko = join(cay(), "khong-co");
  const khoa = cay({ "2026-11-20/a__zalo-agent__x": 1_763_600_000 });
  chmodSync(khoa, 0o000);
  const ca = [
    ["không có thư mục", ko, "KHONG_CO"],
    ["không đọc được", khoa, "KHONG_DOC"],
    ["rỗng", cay(), "TRONG"],
    ["chỉ nguồn khác", cay({ "2026-11-20/a__chotot__x": 1_763_600_000 }), "TRONG"],
  ];
  for (const [ten, dir, ma] of ca) {
    assert.throws(() => docBanThuMoiNhat(dir), (e) => e.code === ma, ten);
    const r = doNhipS03({ now: new Date(), thuMuc: dir });
    assert.equal(r.status, "khong-do-duoc", ten);
    assert.equal(r.error, ma, ten);
    assert.ok(r.reason && !r.reason.includes(dir) && !r.reason.includes("DANHDAU"), `${ten}: lý do không mang đường dẫn: ${r.reason}`);
  }
});

test("VH2-AC-5 có bản thu: đọc mtime lớn nhất mọi tầng, giây nguyên", () => {
  const g = cay({ "a/x__zalo-agent__1": 1_763_600_000, "b/c/d/y__zalo-agent__2": 1_763_600_500.7, "z__chotot__3": 1_763_700_000 });
  utimesSync(join(g, "b/c/d"), 1_763_800_000, 1_763_800_000);
  assert.equal(docBanThuMoiNhat(g).getTime(), 1_763_600_500_000);
  const r = doNhipS03({ now: new Date(1_763_600_500_000 + 60_000), thuMuc: g });
  assert.equal(r.code, "S03");
  assert.equal(r.ageSeconds, 60);
});

// ---------- AC-3: cùng kết luận với L6(a) của làn thu (scripts/lib/s03-song.sh, scripts/zalo-watchdog.sh) ----------
const GOC = join(import.meta.dirname, "..");
const WATCHDOG = readFileSync(join(GOC, "scripts/zalo-watchdog.sh"), "utf8");
const S03_SONG = join(GOC, "scripts/lib/s03-song.sh");

test("VH2-AC-3 lệnh tìm thư mục thật của watchdog và docBanThuMoiNhat cùng giờ mới nhất", (t) => {
  const dong = WATCHDOG.split("\n").filter((l) => l.startsWith("SONG_MTIME="));
  assert.equal(dong.length, 1, "không rút được đúng một dòng SONG_MTIME= từ scripts/zalo-watchdog.sh");
  if (process.platform !== "darwin") { t.skip("BỎ QUA phần lệnh tìm: stat -f chỉ có trên macOS"); return; }
  const ca = {
    "tầng 1": { "a__zalo-agent__1": 1_763_600_000 },
    "tầng 3": { "a__zalo-agent__1": 1_763_600_000, "x/y/b__zalo-agent__2": 1_763_600_900 },
    "nguồn khác mới hơn bị bỏ": { "a__zalo-agent__1": 1_763_600_000, "b__chotot__2": 1_763_900_000 },
  };
  for (const [ten, mo] of Object.entries(ca)) {
    const root = cay();
    const snap = join(root, "collector/snapshots");
    for (const [p, giay] of Object.entries(mo)) { mkdirSync(join(snap, p), { recursive: true }); utimesSync(join(snap, p), giay, giay); }
    if (ten === "tầng 1") { writeFileSync(join(snap, "c__zalo-agent__tep"), "x"); utimesSync(join(snap, "c__zalo-agent__tep"), 1_763_999_000, 1_763_999_000); }
    const r = spawnSync("bash", ["-c", `ROOT=${JSON.stringify(root)}\n${dong[0]}\necho "$SONG_MTIME"`], { encoding: "utf8" });
    assert.equal(r.status, 0, r.stderr);
    assert.equal(Number(r.stdout.trim()) * 1000, docBanThuMoiNhat(snap).getTime(), ten);
  }
});

test("VH2-AC-3 song_a_snapshot thật và xetNhip cùng kết luận ban ngày trên 153 ô", () => {
  const TUOI = [0, 60, 1799, 1800, 1801, 3600, 7200, -60, -86400];
  const gio = [...Array.from({ length: 15 }, (_, i) => `${String(7 + i).padStart(2, "0")}:00:00`), "07:00:00", "21:59:59"];
  const o = gio.flatMap((g) => TUOI.map((tu) => { const now = Date.parse(`2026-11-20T${g}+07:00`) / 1000; return [now, Number(g.slice(0, 2)), now - tu]; }));
  const ngoai = [["06:59:59", 6], ["22:00:00", 22]].map(([g, h]) => { const now = Date.parse(`2026-11-20T${g}+07:00`) / 1000; return [now, h, now - 7200]; });
  const d = cay();
  const r = spawnSync("bash", ["-c", `. ${JSON.stringify(S03_SONG)}
while read -r now gio mt; do song_a_snapshot "$now" "$gio" "$mt" "$D/state" "$D/alog"; echo $?; done`],
  { input: [...o, ...ngoai].map((x) => x.join(" ")).join("\n") + "\n", encoding: "utf8", env: { ...process.env, D: d, S03_SONG_OSASCRIPT: "true" } });
  assert.equal(r.status, 0, r.stderr);
  const rc = r.stdout.trim().split("\n").map(Number);
  assert.equal(rc.length, o.length + ngoai.length);
  let so = 0;
  o.forEach(([now, , mt], i) => {
    const x = xetNhip({ now: new Date(now * 1000), moiNhat: new Date(mt * 1000) });
    assert.equal(x.frame, "day");
    assert.equal(x.status === "dut", rc[i] === 0, `ô ${new Date(now * 1000).toISOString()} tuổi ${now - mt}`);
    so++;
  });
  assert.equal(so, 153);
  console.log(`VH2-AC-3: ${so}/153 ô`);
  assert.deepEqual(rc.slice(o.length), [1, 1], "06:59:59 và 22:00:00: L6(a) không xét");
  const d2 = cay();
  const r2 = spawnSync("bash", ["-c", `. ${JSON.stringify(S03_SONG)}
while read -r now gio mt; do song_a_snapshot "$now" "$gio" "$mt" "$D/state" "$D/alog"; done; test ! -s "$D/alog"`],
  { input: ngoai.map((x) => x.join(" ")).join("\n") + "\n", encoding: "utf8", env: { ...process.env, D: d2, S03_SONG_OSASCRIPT: "true" } });
  assert.equal(r2.status, 0, "06:59:59 và 22:00:00: L6(a) không được ghi WARN");
});

// Khoảng diff của VH2 (lệ khoangVong() của scripts/dong-bang-khong-ghi.test.mjs, cùng lớp lỗi JSG-AC-6 của ZC29):
// VH2 chưa vào nhánh chính → merge-base..cây làm việc; đã vào → đúng commit đầu tiên trên nhánh chính chạm tệp test này
// (commit đưa VH2 vào, cha thứ nhất..nó). Tệp này chạy trong CI của mọi PR; so merge-base trên mọi PR sau làm PR hợp lệ
// của làn thu đỏ oan (ZC29 sửa scripts/zalo-import-*.test.mjs, 18/12).
const nhanhChinh = (cwd) => ["origin/main", "main"].find((r) => spawnSync("git", ["rev-parse", "--verify", "-q", `${r}^{commit}`], { cwd }).status === 0);
export function khoangVh2(cwd = GOC, main = nhanhChinh(cwd)) {
  const g = (...a) => spawnSync("git", a, { cwd, encoding: "utf8" });
  if (g("cat-file", "-e", `${main}:scripts/nhip-song.test.mjs`).status !== 0) return [g("merge-base", "HEAD", main).stdout.trim()];
  const L = g("log", "--first-parent", "--reverse", "--format=%H", main, "--", "scripts/nhip-song.test.mjs").stdout.trim().split("\n")[0];
  assert.ok(L, `VH2-AC-3 không tìm thấy commit đưa VH2 vào ${main}`);
  return [`${L}^1`, L];
}
function doiLanThu(cwd = GOC, main) {
  const doi = spawnSync("git", ["diff", "--name-only", ...khoangVh2(cwd, main), "--", "scripts/lib/s03-song.sh", "scripts/zalo-*"], { cwd, encoding: "utf8" });
  assert.equal(doi.status, 0, doi.stderr);
  return doi.stdout.trim();
}

test("VH2-AC-3 không sửa tệp của làn thu", () => {
  assert.equal(doiLanThu(), "");
});

test("VH2-AC-3 khoảng diff hai chiều trên kho tạm: nhánh VH2 sửa zalo-* thì đỏ, PR sau chạm zalo-* thì không", () => {
  const env = { ...process.env, GIT_AUTHOR_NAME: "t", GIT_AUTHOR_EMAIL: "t@t", GIT_COMMITTER_NAME: "t", GIT_COMMITTER_EMAIL: "t@t" };
  const kho = (sua) => {
    const d = mkdtempSync(join(tmpdir(), "vh2-ac3-")); tam.push(d);
    const g = (...a) => { const r = spawnSync("git", a, { cwd: d, encoding: "utf8", env }); assert.equal(r.status, 0, r.stderr); };
    mkdirSync(join(d, "scripts"));
    g("init", "-q", "-b", "main");
    writeFileSync(join(d, "scripts/zalo-a.sh"), "a\n"); g("add", "."); g("commit", "-qm", "goc");
    g("checkout", "-qb", "vh2");
    writeFileSync(join(d, "scripts/nhip-song.test.mjs"), "x\n");
    if (sua) writeFileSync(join(d, "scripts/zalo-a.sh"), "a2\n");
    g("add", "."); g("commit", "-qm", "vh2");
    return { d, g };
  };
  // Nhánh VH2 chưa vào: sửa zalo-* thì ra đúng tệp đó (chiều đỏ), không sửa thì rỗng.
  const ban = kho(true);
  assert.equal(doiLanThu(ban.d, "main"), "scripts/zalo-a.sh", "nhánh VH2 sửa zalo-* phải đỏ");
  const sach = kho(false);
  assert.equal(doiLanThu(sach.d, "main"), "");
  // VH2 đã vào main, PR sau sửa zalo-*: khoảng chỉ là commit đưa VH2 vào → rỗng (không đỏ oan).
  for (const k of [sach, ban]) {
    k.g("checkout", "-q", "main"); k.g("merge", "-q", "--no-ff", "-m", "gop vh2", "vh2");
    k.g("checkout", "-qb", "pr-sau");
    writeFileSync(join(k.d, "scripts/zalo-b.sh"), "b\n"); k.g("add", "."); k.g("commit", "-qm", "pr sau");
  }
  assert.equal(doiLanThu(sach.d, "main"), "", "PR sau chạm zalo-* không được đỏ khi VH2 sạch");
  // Commit đưa VH2 vào mà có sửa zalo-* thì vẫn đỏ ở mọi PR sau — ca không mù.
  assert.equal(doiLanThu(ban.d, "main"), "scripts/zalo-a.sh", "commit đưa VH2 vào sửa zalo-* phải đỏ");
});

// ---------- AC-8: phát lại 30 ngày thật ----------
const MOC = JSON.parse(readFileSync(join(GOC, "_acceptance/nhip-song-tach-slo/fixtures/moc-30-ngay.json"), "utf8"));
/** Phát lại từng phút; trả các khoảng đỏ `{ batDau (giây), tuoi (giây) }`. */
function phatLai(moc, xet = xetNhip) {
  const [, cuoi] = MOC.khoa.cua_so;
  const ra = [];
  let j = 0, doTruoc = false;
  for (let t = moc[0]; t < cuoi; t += 60) {
    while (j + 1 < moc.length && moc[j + 1] <= t) j++;
    const x = xet({ now: new Date(t * 1000), moiNhat: new Date(moc[j] * 1000) });
    const dut = x.status === "dut";
    if (dut && !doTruoc) ra.push({ batDau: t, tuoi: x.ageSeconds });
    doTruoc = dut;
  }
  return ra;
}
const tuLech = () => { const m = [MOC.moc_dau]; for (const l of MOC.lech) m.push(m.at(-1) + l); return m; };

test("VH2-AC-8 phát lại 30 ngày: đúng ba sự cố, đỏ khi tuổi không quá 31 phút", () => {
  const moc = tuLech();
  const k = MOC.khoa;
  assert.deepEqual([moc.length, moc[0], moc.at(-1)], [k.so_moc, k.moc_dau, k.moc_cuoi], "khoá của fixture");
  // Đếm lại từ chính dãy mốc theo luật của probes/xuat-moc.mjs (khoảng ngày: mốc cuối khoảng rơi vào 7–22 giờ VN), không so hằng số.
  const gioVn = (s) => new Date((s + 7 * 3600) * 1000).getUTCHours();
  const ngay = moc.slice(1).filter((s) => gioVn(s) >= 7 && gioVn(s) < 22).length;
  assert.deepEqual([k.so_moc, k.so_khoang_ngay, k.so_khoang_dem], [moc.length, ngay, moc.length - 1 - ngay], "khoá đếm của fixture khớp dãy mốc");
  const ra = phatLai(moc);
  const vnPhut = (s) => new Date((s + 7 * 3600) * 1000).toISOString().slice(0, 16);
  assert.equal(ra.length, 3, `khoảng đỏ: ${ra.map((r) => vnPhut(r.batDau)).join(", ")}`);
  ["2026-11-09T10:04", "2026-11-13T08:26", "2026-11-23T18:16"].forEach((kv, i) => {
    assert.ok(Math.abs(ra[i].batDau - Date.parse(`${kv}:00+07:00`) / 1000) <= 60, `sự cố ${i + 1}: ${vnPhut(ra[i].batDau)} so với ${kv}`);
    assert.ok(ra[i].tuoi <= 31 * 60, `sự cố ${i + 1}: tuổi ${ra[i].tuoi} giây`);
  });
  console.log(`VH2-AC-8: ${ra.map((r) => `${vnPhut(r.batDau)} (${Math.round(r.tuoi / 60)}′)`).join(" · ")}`);
});

test("VH2-AC-8 đối chứng: cấy lỗ 35 phút ban ngày ra bốn; ngưỡng 30 phút cho cả đêm ra nhiều hơn ba", () => {
  const moc = tuLech();
  const lo = Date.parse("2026-11-16T10:00:00+07:00") / 1000;
  assert.equal(phatLai(moc.filter((s) => s < lo || s >= lo + 35 * 60)).length, 4);
  const demNhuNgay = (p) => { const x = xetNhip(p); return { ...x, status: x.ageSeconds >= 1800 ? "dut" : "song" }; };
  assert.ok(phatLai(moc, demNhuNgay).length > 3);
});
