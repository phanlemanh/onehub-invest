// nhip-song.test.mjs — hồ sơ _acceptance/nhip-song-tach-slo (VH2): nhịp sống S03. Không DB. Ma trận viết trước, mỗi ô một dòng.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, mkdirSync, mkdtempSync, rmSync, utimesSync } from "node:fs";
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
    for (const o of ma) soO(o);
    console.log(`${nhom}: ${ma.length}/${ma.length} ô`);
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
