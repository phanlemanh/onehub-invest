// thu-so-s06-hong.test.mjs — ZC40 (s06-thu-so-hong-phai-bao): lượt thu số S06
// hỏng phải báo. KHÔNG dùng DB thật, KHÔNG mở trang thật: main() chạy tới hết
// với cổng giả (pg/chromium/tiến trình/sleep/thoát — khuôn 0512-2 của
// thu-so-s06.test.mjs), trang là máy chủ giả trả 404/410/5xx/thân rỗng/mất nút.
// Tệp test cũ KHÔNG đụng (E4 chạy nguyên bản cũ trên mã mới).
import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

// ─── thư mục tạm cho state + snapshot: env đặt TRƯỚC khi nạp module bộ thu ───
const GOC_TEST = mkdtempSync(join(tmpdir(), "s06-hong-test-"));
process.env.S06_WEB_BASE = "https://gia-thu-so.invalid"; // tầng A — test đặt giả như test cũ
process.env.S06_STATE_DIR = join(GOC_TEST, "state");
process.env.S06_SNAP_ROOT = join(GOC_TEST, "snap");
mkdirSync(process.env.S06_STATE_DIR, { recursive: true });
mkdirSync(process.env.S06_SNAP_ROOT, { recursive: true });

const BO_THU_DUONG = join(dirname(fileURLToPath(import.meta.url)), "..", "thu-so-s06.mjs");

const sdt = (n) => `090${String(n).padStart(7, "0")}`;

/** Trang giả: `http` = mã HTTP của goto; `noiDung` = thân trang; `coNut` = có nút hiện số;
 *  `tuDong` = tự tải xong ngay (mặc định true). Khuôn TrangGia của test 0512-2. */
class TrangGia {
  constructor(kichBan) { this.kichBan = kichBan; this.i = 0; this.dangTai = null; this.daTaiXong = false; this.gotoDaGoi = 0; }
  moTiep() { this.boCanh = this.kichBan[Math.min(this.i++, this.kichBan.length - 1)]; }
  goto() {
    this.gotoDaGoi++;
    this.moTiep();
    return new Promise((resolve) => {
      this.dangTai = { resolve: () => { this.daTaiXong = true; resolve({ status: () => this.boCanh.http ?? 200, headers: () => ({}) }); } };
      if (this.boCanh.tuDong !== false) this.ketThuc();
    });
  }
  ketThuc() { this.dangTai.resolve(); }
  url() { return `https://goc-vi-du.invalid/cho-thue-nha-dat-a-b/${this.boCanh?.list_id ?? 1}.htm`; }
  async waitForTimeout() {}
  async content() { return this.boCanh?.noiDung ?? ""; }
  async waitForSelector() { return this.boCanh?.coNut ? { scrollIntoViewIfNeeded: async () => {}, click: async () => {} } : null; }
  async evaluate() { return { tel: [], nutGoi: this.boCanh?.coNut ? [sdt(1)] : [], body: [] }; }
  async close() {}
}

/** Kịch bản một loại lỗi cho `so` tin. Mỗi tin một phần tử (tab chung lấy lần lượt). */
const loaiKichBan = (so, k) => Array.from({ length: so }, () => ({ ...k, tuDong: true }));

const DA_THOAT = new Error("đã gọi lệnh thoát (bản giả)");
DA_THOAT.daThoat = true;

function cdpGia(kichBan) {
  const tabs = [];
  const browser = {
    daDong: false,
    contexts: () => [{ pages: () => tabs.slice(), newPage: async () => { const t = new TrangGia(kichBan); tabs.push(t); return t; } }],
    newBrowserCDPSession: () => ({ send: async () => { const t = new TrangGia(kichBan); tabs.push(t); }, detach: async () => {} }),
    close: async () => { browser.daDong = true; },
  };
  return { tabs, browser, chromium: { connectOverCDP: async () => browser } };
}

function dbGia(viec, { napLoi = false } = {}) {
  const db = { viec, soDaNap: new Set(), lenh: [], napLoiLan: 0 };
  class Client {
    async connect() {}
    async end() {}
    async query(text, values = []) {
      const t = String(text);
      db.lenh.push(t.trim().split("\n")[0]);
      if (t.includes("AS aid FROM stg_chotot_ads")) return { rows: [] };
      if (t.includes("GROUP BY")) return { rows: db.viec };
      if (t.includes("SELECT count(*) n FROM stg_chotot_ads")) return { rows: [{ n: String(db.soDaNap.size) }] };
      if (t.includes("INSERT INTO airbnb_snapshots")) return { rowCount: 1 };
      if (t.includes("UPDATE stg_chotot_ads SET seller")) {
        if (napLoi) { db.napLoiLan++; throw new Error("DB hỏng (bản giả: bảng khoá quyền ghi)"); }
        if (JSON.parse(values[1]).phone) db.soDaNap.add(String(values[0]));
        return { rowCount: 1 };
      }
      throw new Error(`DB giả không biết câu lệnh: ${t.slice(0, 70)}`);
    }
  }
  return { db, Client };
}

function tienTrinhGia(boThu) {
  const goi = [];
  const duongProfile = boThu.duongProfile(process.env.S06_STATE_DIR);
  const duongNghe = boThu.chonBinary({});
  const execFile = (cmd, args, opts, cb) => {
    const goiLai = typeof opts === "function" ? opts : cb;
    const a = Array.isArray(args) ? args : [];
    goi.push(`execFile ${cmd} ${a.join(" ")}`);
    if (cmd === "lsof") return goiLai(null, "4242\n");
    if (cmd === "ps" && a.includes("command=")) return goiLai(null, `/gia/Google Chrome --user-data-dir=${duongProfile} --remote-debugging-port=9230`);
    if (cmd === "ps" && a.includes("comm=")) return goiLai(null, duongNghe);
    return goiLai(null, "Google Chrome giả 1.2.3");
  };
  return { goi, execFile, spawn: (cmd, args) => { goi.push(`spawn ${cmd} ${args?.[0] ?? ""}`); return { pid: 4242, unref() {} }; } };
}

const tinGia = (list_id) => ({ account_id: 80000 + (list_id % 1000), so_tin: 1, list_id1: list_id, list_id2: null, area: "Cầu Giấy", region: "hanoi", st: "u" });

/** Chạy main() TỚI HẾT với cổng giả (khuôn 0512-2). `kichBan`: mảng kịch bản trang,
 *  phần tử theo tin (tab chung lấy lần lượt). Trả { dong, thoatMa, loi, db }. */
async function chayMain(kichBan, { napLoi = false, mod = null } = {}) {
  rmSync(process.env.S06_STATE_DIR, { recursive: true, force: true });
  rmSync(process.env.S06_SNAP_ROOT, { recursive: true, force: true });
  mkdirSync(process.env.S06_STATE_DIR, { recursive: true });
  mkdirSync(process.env.S06_SNAP_ROOT, { recursive: true });
  const boThu = mod ?? (await import(pathToFileURL(BO_THU_DUONG).href));
  const { db, Client } = dbGia(kichBan.map((k, i) => tinGia(i + 1)), { napLoi });
  // mỗi phần tử kịch bản gắn list_id theo tin — tab chung đọc url đúng tin đang mở
  const kichBanCoId = kichBan.map((k, i) => ({ ...k, list_id: i + 1 }));
  const cdp = cdpGia(kichBanCoId);
  const tp = tienTrinhGia(boThu);
  const thoatMa = [];
  const dong = [];
  const logGoc = console.log; const loiGoc = console.error;
  console.log = (...a) => { dong.push(a.map(String).join(" ")); };
  console.error = (...a) => { dong.push(a.map(String).join(" ")); };
  const dauGoc = process.env.S06_TU_WRAPPER;
  process.env.S06_TU_WRAPPER = "1";
  let loi = null;
  try {
    await boThu.main({
      pg: { Client }, chromium: () => cdp.chromium, spawn: tp.spawn, execFile: tp.execFile,
      sleep: async () => {},
      kill: () => {},
      thoat: (ma) => { thoatMa.push(ma); throw DA_THOAT; },
    }).catch((e) => { if (e !== DA_THOAT) loi = e; });
  } finally {
    console.log = logGoc; console.error = loiGoc;
    if (dauGoc === undefined) delete process.env.S06_TU_WRAPPER; else process.env.S06_TU_WRAPPER = dauGoc;
  }
  return { dong, thoatMa, loi, db };
}

const nacCua = (dong) => JSON.parse(dong.find((d) => d.startsWith("[nấc] ")).slice("[nấc] ".length));

/** Bản mã nguồn đột biến: đọc mã nguồn bộ thu, thay chuỗi, ghi tệp tạm, trả module nạp động. */
async function boThuDoi(thay) {
  const { readFileSync } = await import("node:fs");
  let ma = readFileSync(BO_THU_DUONG, "utf8");
  for (const [cu, moi] of thay) {
    assert.ok(ma.includes(cu), `bản đột biến: không thấy chuỗi để thay: ${cu.slice(0, 60)}`);
    ma = ma.replace(cu, moi);
  }
  const tep = join(dirname(BO_THU_DUONG), `.bo-thu-doi-${Date.now()}-${Math.random().toString(36).slice(2, 6)}.mjs`);
  writeFileSync(tep, ma);
  try {
    return await import(pathToFileURL(tep).href);
  } finally {
    rmSync(tep, { force: true });
  }
}

// ═══ Phần A — sáu ca đỏ: 25/25 tin cùng một loại, lượt phải báo hỏng (mã ≠ 0, ≠ 2) ═══
// Ca đỏ phải thấy TRƯỚC khi sửa mã: trên bản cũ cả sáu ca thoát 0 (lượt hỏng vẫn báo xong).
const CA_DO = [
  ["404", { http: 404 }],
  ["410", { http: 410 }],
  ["500", { http: 500 }],
  ["503", { http: 503 }],
  ["thân rỗng", { http: 200, noiDung: "   " }],
  ["trang mất nút", { http: 200, noiDung: "<html>trang tin</html>" }],
];

for (const [ten, k] of CA_DO) {
  test(`ZC40 ca đỏ ${ten}: 25/25 tin cùng loại → lượt hỏng, mã khác 0 và khác 2, vẫn nạp, dòng tổng kết đếm đúng loại`, { timeout: 30_000 }, async () => {
    const r = await chayMain(loaiKichBan(25, k));
    assert.deepEqual(r.thoatMa, [3], `mã thoát hỏng = 3 (≠ 0, ≠ 2) — nhận ${JSON.stringify(r.thoatMa)}; màn hình:\n${r.dong.join("\n")}`);
    assert.equal(r.loi, null);
    const nac = nacCua(r.dong);
    assert.equal(nac.tin_thu, 25, "lượt vẫn chạy đủ 25 tin");
    const hong = nac.hong ?? {};
    assert.equal(Object.values(hong).reduce((a, b) => a + b, 0), 25, "dòng tổng kết đếm đủ 25 tin hỏng");
  });
}

// ═══ Phần B — bảng ca E2 cho luật hỏng (hàm thuần luatHong + laLoaiHong) ═══
const { luatHong, laLoaiHong } = await import(pathToFileURL(BO_THU_DUONG).href);
const HM = "trang-mat-404", MC = "loi-may-chu-500", RONG = "trang-rong", KN = "khong-nut";
const CS = "co-so", HH = "het-han";
const xenKe = (so, tong) => Array.from({ length: tong }, (_, i) => (i % 2 === 0 && so > 0 ? (so--, KN) : CS));

test("E2 bảng ca: 0, 1, 2 tin rời nhau trên 25 → 0", () => {
  assert.equal(luatHong([], 25), false, "0 tin");
  assert.equal(luatHong([CS, HM, CS, CS], 25).valueOf(), false, "1 tin rời nhau");
  assert.equal(luatHong([CS, KN, CS, HM, CS], 25).valueOf(), false, "2 tin rời nhau");
});
test("E2: 2 liền trên 25 → 0; 3 liền trên 25 → hỏng; 3 liền gồm ba loại khác nhau → hỏng", () => {
  assert.equal(luatHong([CS, KN, KN, CS, CS, CS], 25).valueOf(), false, "2 liền không hỏng");
  assert.equal(luatHong([CS, KN, KN, KN, CS], 25).valueOf(), true, "3 liền hỏng");
  assert.equal(luatHong([HM, MC, RONG, CS, CS], 25).valueOf(), true, "3 liền ba loại khác nhau vẫn hỏng");
});
test("E2: 12 xen kẽ trên 25 → 0; 13 xen kẽ trên 25 → hỏng (vế quá nửa)", () => {
  assert.equal(luatHong(xenKe(12, 25), 25).valueOf(), false, "12/25 xen kẽ chưa quá nửa");
  assert.equal(luatHong(xenKe(13, 25), 25).valueOf(), true, "13/25 xen kẽ quá nửa");
});
test("E2: lượt ngắn — 1 trên 1, 2 trên 2, 2 trên 4 → 0; 3 trên 3 → hỏng", () => {
  assert.equal(luatHong([KN], 1).valueOf(), false);
  assert.equal(luatHong([KN, KN], 2).valueOf(), false);
  assert.equal(luatHong([KN, CS, KN, KN], 4).valueOf(), false, "2/4 chưa quá nửa và không đủ 3 liền");
  assert.equal(luatHong([KN, KN, KN], 3).valueOf(), true, "3 liền trên lượt 3 tin hỏng");
});
test("E2: 2 rời nhau trên 5 → 0; 3 rời nhau trên 5 → hỏng", () => {
  assert.equal(luatHong([KN, CS, KN, CS, CS], 5).valueOf(), false);
  assert.equal(luatHong([KN, CS, KN, CS, KN], 5).valueOf(), true, "3/5 quá nửa dù rời nhau");
});
test("E2: ba liền là tin đã rời danh sách (200 và 404) → 0", () => {
  assert.equal(luatHong([HH, HH, HH, CS, CS], 25).valueOf(), false, "het-han không cộng");
  assert.equal(luatHong([CS, HH, HH, HH, CS], 25).valueOf(), false);
});
test("E2 laLoaiHong: đúng bốn nhóm, không nhầm het-han/co-so/khong-mo/chan", () => {
  for (const st of [HM, "trang-mat-410", MC, "loi-may-chu-503", RONG, KN]) assert.equal(laLoaiHong(st), true, st);
  for (const st of [CS, HH, "khong-mo", "chan-403", "chan-captcha", "so-khong-hop-le", "trang-khac"]) assert.equal(laLoaiHong(st), false, st);
});

// ═══ Phần C — ca main() bổ sung ═══
test("ZC40 main(): 3 liền trên 5 tin (2 có số + 3 lỗi 404) → hỏng mã 3, vẫn nạp đủ 2 số đã lấy, tổng kết đếm đúng", { timeout: 30_000 }, async () => {
  const kb = loaiKichBan(5, { coNut: true, tuDong: true });
  kb[2] = { http: 404 }; kb[3] = { http: 404 }; kb[4] = { http: 404 };
  const r = await chayMain(kb);
  assert.deepEqual(r.thoatMa, [3], `mã hỏng 3 — nhận ${JSON.stringify(r.thoatMa)}\n${r.dong.join("\n")}`);
  const nac = nacCua(r.dong);
  assert.equal(nac.tin_thu, 5, "chạy đủ 5 tin");
  assert.equal(nac.co_so_luot, 2, "2 tin có số");
  assert.equal(nac.hong["trang-mat"], 3, "tổng kết đếm trang mất đúng 3");
  assert.equal(r.db.soDaNap.size, 2, "2 số đã lấy vẫn nạp vào DB");
});
test("ZC40 main(): ba liền là tin đã rời danh sách (404 nhưng trang nói rõ) → lượt lành mã 0", { timeout: 30_000 }, async () => {
  const kb = loaiKichBan(5, { coNut: false, noiDung: "tin này đã bán", tuDong: true });
  kb[2] = { http: 404, noiDung: "tin này không còn tồn tại" };
  kb[3] = { http: 404, noiDung: "tin này đã bán" };
  const r = await chayMain(kb);
  assert.deepEqual(r.thoatMa, [0], `tin rời danh sách không cộng — nhận ${JSON.stringify(r.thoatMa)}\n${r.dong.join("\n")}`);
});
test("ZC40 main(): lượt lành có 2 tin không có nút trong 25 → mã 0 (dưới mọi ngưỡng)", { timeout: 30_000 }, async () => {
  const kb = loaiKichBan(25, { coNut: true, tuDong: true });
  kb[7] = { http: 200, noiDung: "trang thường" };
  kb[18] = { http: 200, noiDung: "trang thường" };
  const r = await chayMain(kb);
  assert.deepEqual(r.thoatMa, [0], `2/25 rời nhau không hỏng — nhận ${JSON.stringify(r.thoatMa)}\n${r.dong.join("\n")}`);
});

// ═══ Chiều đỏ E2 — bản phá: ngưỡng 4 thay 3 / bỏ vế quá nửa → đúng ca phá phải đỏ ═══
test("E2 chiều đỏ · ngưỡng 4 thay 3: ca 3 liền trên 25 trở thành KHÔNG hỏng (bản phá)", { timeout: 30_000 }, async () => {
  const mod = await boThuDoi([["(soLien >= 3)", "(soLien >= 4)"]]);
  assert.equal(mod.luatHong([CS, KN, KN, KN, CS], 25).valueOf(), false, "ngưỡng 4: 3 liền không còn hỏng");
  assert.equal(mod.luatHong([CS, KN, KN, KN, KN, CS], 25).valueOf(), true, "4 liền vẫn hỏng");
});
test("E2 chiều đỏ · bỏ vế quá nửa: ca 13 xen kẽ trên 25 trở thành KHÔNG hỏng (bản phá)", { timeout: 30_000 }, async () => {
  const mod = await boThuDoi([["(tongTin >= 5 && soHong * 2 > tongTin)", "false"]]);
  assert.equal(mod.luatHong(xenKe(13, 25), 25).valueOf(), false, "bỏ vế quá nửa: 13/25 xen kẽ không hỏng");
});
