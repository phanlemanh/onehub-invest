// thu-so-s06-hong.test.mjs — ZC40 (s06-thu-so-hong-phai-bao): lượt thu số S06
// hỏng phải báo. KHÔNG dùng DB thật, KHÔNG mở trang thật: main() chạy tới hết
// với cổng giả (pg/chromium/tiến trình/sleep/thoát — khuôn 0512-2 của
// thu-so-s06.test.mjs), trang là máy chủ giả trả 404/410/5xx/thân rỗng/mất nút.
// Tệp test cũ KHÔNG đụng (E4 chạy nguyên bản cũ trên mã mới).
import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync, readFileSync } from "node:fs";
import { EventEmitter } from "node:events";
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
 *  `rong` = body rỗng đúng như trình duyệt thật trả (phần tử + chữ đều không có gì);
 *  `chuMuon` = thân trang CHỈ hiện sau lần chờ đầu (waitForTimeout) — chữ hiện muộn như
 *  trang thật, bản đọc thân ngay sau tải sẽ bỏ lỡ (MỞ LẠI lần 2 điểm 1);
 *  `tuDong` = tự tải xong ngay (mặc định true; false thì test bấm ketThuc() theo thứ tự
 *  muốn). Khuôn TrangGia của test 0512-2. */
class TrangGia {
  constructor(kichBan) { this.kichBan = kichBan; this.i = 0; this.dangTai = null; this.daTaiXong = false; this.gotoDaGoi = 0; this.chuDaHien = false; }
  moTiep() { this.boCanh = this.kichBan[Math.min(this.i++, this.kichBan.length - 1)]; this.chuDaHien = false; }
  goto() {
    this.gotoDaGoi++;
    this.moTiep();
    return new Promise((resolve) => {
      this.dangTai = { resolve: () => { this.daTaiXong = true; resolve({ status: () => this.boCanh.http ?? 200, headers: () => ({}) }); } };
      if (this.boCanh.tuDong !== false) this.ketThuc();
    });
  }
  ketThuc() { this.dangTai?.resolve(); }
  url() { return `https://goc-vi-du.invalid/cho-thue-nha-dat-a-b/${this.boCanh?.list_id ?? 1}.htm`; }
  async waitForTimeout() { if (this.boCanh?.chuMuon) this.chuDaHien = true; }
  async content() { if (this.boCanh?.chuMuon && !this.chuDaHien) return ""; return this.boCanh?.noiDung ?? ""; }
  async waitForSelector() { return this.boCanh?.coNut ? { scrollIntoViewIfNeeded: async () => {}, click: async () => {} } : null; }
  async evaluate(fn) {
    // hai khuôn evaluate trong bộ thu: hàm gom số (querySelectorAll — có nút) và
    // hàm đoán body rỗng (duyệt children — ZC40 điểm 2). NHẶT theo 'children':
    // hàm gom số CŨNG chứa 'innerText' nên nhặt theo đó sẽ nhầm khuôn.
    const chu = String(fn);
    if (chu.includes("children")) return Boolean(this.boCanh?.rong);
    return { tel: [], nutGoi: this.boCanh?.coNut ? [sdt(this.boCanh.list_id)] : [], body: [] };
  }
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

/** Tab ca HAI LUỒNG: url chứa MỌI list_id có thể — pathOk đúng cho tin nào luồng
 *  cũng nhận (kịch bản theo tab có list_id cứng không khớp tin luồng nhận). */
class TabDam extends TrangGia {
  constructor(kichBan, ids) { super(kichBan); this.ids = ids; }
  url() { return `https://goc-vi-du.invalid/cho-thue-nha-dat-a-b/${this.ids.map((n) => `${n}.htm`).join("/")}`; }
}

/** cdp hai tab: tab thứ N nhận mảng kịch bản thứ N; tab là TabDam (url đa list_id). */
function cdpHaiLuong(kichBanTheoTab, ids) {
  const tabs = [];
  const taoTab = async () => { const t = new TabDam(kichBanTheoTab[tabs.length] ?? kichBanTheoTab[0], ids); tabs.push(t); return t; };
  const browser = {
    daDong: false,
    contexts: () => [{ pages: () => tabs.slice(), newPage: taoTab }],
    newBrowserCDPSession: () => ({ send: async () => { await taoTab(); }, detach: async () => {} }),
    close: async () => { browser.daDong = true; },
  };
  return { tabs, browser, chromium: { connectOverCDP: async () => browser } };
}

function dbGia(viec, { napLoi = false } = {}) {

  const db = { viec, soDaNap: new Set(), lenh: [], napLoiLan: 0, hong: false, client: null };
  class Client extends EventEmitter {
    async connect() { db.client = this; }
    async end() {}
    async query(text, values = []) {
      const t = String(text);
      db.lenh.push(t.trim().split("\n")[0]);
      // ZC40 MỞ LẠI lần 5 việc 1: DB đứt giữa lượt — mọi câu sau đó ném như pg thật
      if (db.hong) throw new Error("Connection terminated (giả: DB đứt)");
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
  return { dong, thoatMa, loi, db, cdp };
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
  // MỞ LẠI lần 5 việc 2: ghi bản đổi vào THƯ MỤC TẠM (như banChep0319 của tệp
  // test cũ), không ghi vào pipeline/; nối lại import tương đối bằng URL tuyệt đối
  const tam = mkdtempSync(join(tmpdir(), "s06-ban-"));
  const tep = join(tam, "thu-so-s06.ban.mjs");
  writeFileSync(
    tep,
    ma
      .replace('"./import-chotot.mjs"', JSON.stringify(pathToFileURL(join(dirname(BO_THU_DUONG), "import-chotot.mjs")).href))
      .replace('from "pg"', `from ${JSON.stringify(import.meta.resolve("pg"))}`),
  );
  try {
    return await import(pathToFileURL(tep).href);
  } finally {
    rmSync(tam, { recursive: true, force: true });
  }
}

// ═══ Phần A — sáu ca đỏ: 25/25 tin cùng một loại, lượt phải báo hỏng (mã 7 — MỞ LẠI điểm 7:
// 3 trùng mã «nghi treo» của tệp bọc; 4 dành cho nạp hỏng). Kiểm ĐÚNG LOẠI bằng 25, ba nhóm kia 0.
// Thân rỗng dùng đúng chuỗi trình duyệt thật trả cho body rỗng (MỞ LẠI điểm 2).
const HTML_RONG = "<html><head></head><body></body></html>";
const CA_DO = [
  ["404", { http: 404 }, "trang-mat"],
  ["410", { http: 410 }, "trang-mat"],
  ["500", { http: 500 }, "loi-may-chu"],
  ["503", { http: 503 }, "loi-may-chu"],
  ["thân rỗng", { http: 200, noiDung: HTML_RONG, rong: true }, "trang-rong"],
  ["trang mất nút", { http: 200, noiDung: "<html>trang tin</html>" }, "khong-nut"],
];

for (const [ten, k, nhom] of CA_DO) {
  test(`ZC40 ca đỏ ${ten}: 25/25 tin cùng loại → lượt hỏng mã 7, dòng tổng kết đúng loại bằng 25 và ba nhóm kia bằng 0`, { timeout: 30_000 }, async () => {
    const r = await chayMain(loaiKichBan(25, k));
    assert.deepEqual(r.thoatMa, [7], `mã thoát hỏng = 7 (≠ 0, ≠ 2, không trùng mã tệp bọc) — nhận ${JSON.stringify(r.thoatMa)}; màn hình:\n${r.dong.join("\n")}`);
    assert.equal(r.loi, null);
    const nac = nacCua(r.dong);
    assert.equal(nac.tin_thu, 25, "lượt vẫn chạy đủ 25 tin");
    const hong = nac.hong ?? {};
    assert.equal(hong[nhom], 25, `nhóm ${nhom} đúng 25`);
    for (const n of ["trang-mat", "loi-may-chu", "trang-rong", "khong-nut"]) {
      if (n !== nhom) assert.equal(hong[n], 0, `nhóm ${n} phải bằng 0`);
    }
    assert.equal(nac.luat_hong, true);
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
  assert.equal(luatHong([KN, CS, KN, CS], 4).valueOf(), false, "đúng 2/4 hỏng rời nhau (MỞ LẠI điểm 6: ca cũ vô ý 3 hỏng)");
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
test("ZC40 main(): 3 liền trên 5 tin (2 có số + 3 lỗi 404) → hỏng mã 7, vẫn nạp đủ 2 số đã lấy, tổng kết đếm đúng", { timeout: 30_000 }, async () => {
  const kb = loaiKichBan(5, { coNut: true, tuDong: true });
  kb[2] = { http: 404 }; kb[3] = { http: 404 }; kb[4] = { http: 404 };
  const r = await chayMain(kb);
  assert.deepEqual(r.thoatMa, [7], `mã hỏng 7 (MỞ LẠI điểm 7) — nhận ${JSON.stringify(r.thoatMa)}\n${r.dong.join("\n")}`);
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
// ═══ MỞ LẠI lần 5 việc 1 — DB ĐỨT GIỮA LƯỢT (ca đỏ): client giả phát sự kiện
// «error» đúng lúc mở tin thứ ba trên năm. Bản hiện nay KHÔNG nghe sự kiện —
// EventEmitter văng ngay trong ca (đỏ). Bản đã sửa: main nghe, sống sót, mở đủ
// 5 tin, ghi bản thu vào sổ chờ, thoát 4 (không phải 2 — không phải bị chặn).
test("ZC40 lần 5 việc 1 · DB đứt giữa lượt lúc mở tin 3/5 → sống sót, mở đủ 5 tin, bản thu vào sổ chờ, thoát 4", { timeout: 40_000 }, async () => {
  const { EventEmitter } = await import("node:events");
  // module RIÊNG qua boThuDoi([]) — daFlush/biến module-level của lượt trước
  // (các ca chạy chung một tiến trình test) không dính vào lượt này; trong thực
  // tế mỗi lượt là một tiến trình mới nên đây là mô phỏng đúng
  const argvGoc = process.argv;
  process.argv = [...argvGoc];
  const mod = await boThuDoi([]);
  process.argv = argvGoc;
  rmSync(process.env.S06_STATE_DIR, { recursive: true, force: true });
  rmSync(process.env.S06_SNAP_ROOT, { recursive: true, force: true });
  mkdirSync(process.env.S06_STATE_DIR, { recursive: true });
  mkdirSync(process.env.S06_SNAP_ROOT, { recursive: true });
  const { db, Client } = dbGia([1, 2, 3, 4, 5].map((n) => tinGia(n)));
  const cdp = cdpGia([1, 2, 3, 4, 5].map((n) => ({ coNut: true, list_id: n })));
  const tp = tienTrinhGia(mod);
  const thoatMa = []; const dong = [];
  const logGoc = console.log; const loiGoc = console.error;
  console.log = (...a) => { dong.push(a.map(String).join(" ")); };
  console.error = (...a) => { dong.push(a.map(String).join(" ")); };
  const dauGoc = process.env.S06_TU_WRAPPER;
  process.env.S06_TU_WRAPPER = "1";
  const p = mod.main({
    pg: { Client }, chromium: () => cdp.chromium, spawn: tp.spawn, execFile: tp.execFile,
    sleep: async () => {}, kill: () => {},
    thoat: (ma) => { thoatMa.push(ma); throw DA_THOAT; },
  }).catch((e) => { if (e !== DA_THOAT && !String(e?.message ?? "").startsWith("Connection terminated")) dong.push("[loi] " + (e?.stack ?? e)); });
  const cho = async (dk, ten) => { for (let k = 0; k < 20000 && !dk(); k++) await new Promise((r) => setTimeout(r, 2)); assert.ok(dk(), `hết chờ: ${ten}`); };
  try {
    await cho(() => cdp.tabs[0]?.gotoDaGoi >= 3, "tin 3 đang mở");
    db.hong = true; // mọi câu SQL từ đây ném như pg thật
    db.client.emit("error", new Error("Connection terminated (giả: DB đứt)"));
    await p; // đợi main chạy hết (mọi log — kể cả [nấc] — vào dong) trước khi khôi phục console
  } finally {
    console.log = logGoc; console.error = loiGoc;
    if (dauGoc === undefined) delete process.env.S06_TU_WRAPPER; else process.env.S06_TU_WRAPPER = dauGoc;
    for (const t of cdp.tabs) t.dangTai?.resolve();
  }
  assert.deepEqual(thoatMa, [4], `thoát 4 (nạp hỏng giữa lượt) — nhận ${JSON.stringify(thoatMa)}\n${dong.join("\n")}`);
  const nac = nacCua(dong);
  assert.equal(nac.tin_thu, 5, "vẫn mở đủ 5 tin");
  const tepCho = join(process.env.S06_SNAP_ROOT, "cho-nap.json");
  const sổChờ = JSON.parse(readFileSync(tepCho, "utf8"));
  assert.equal(sổChờ.length, 1, "một bản thu nằm trong sổ chờ");
});

test("ZC40 main(): lượt lành có 2 tin không có nút trong 25 → mã 0 (dưới mọi ngưỡng)", { timeout: 30_000 }, async () => {
  const kb = loaiKichBan(25, { coNut: true, tuDong: true });
  kb[7] = { http: 200, noiDung: "trang thường" };
  kb[18] = { http: 200, noiDung: "trang thường" };
  const r = await chayMain(kb);
  assert.deepEqual(r.thoatMa, [0], `2/25 rời nhau không hỏng — nhận ${JSON.stringify(r.thoatMa)}\n${r.dong.join("\n")}`);
});

// ═══ MỞ LẠI điểm 1 — rào captcha KHÔNG nới: mọi mã 404/410/5xx kèm chữ captcha → chan-captcha
// (thứ tự xét: captcha → tin rời danh sách → mới gắn loại theo mã; 500 nói hết hạn vẫn het-han)
const boThuChinh = await import(pathToFileURL(BO_THU_DUONG).href);
for (const [ma, ten] of [[404, "404"], [410, "410"], [500, "500"], [503, "503"]]) {
  test(`ZC40 điểm 1 · trang ${ten} kèm chữ captcha → chan-captcha (rào không nới)`, async () => {
    const v = { list_id: 9, area: "a", region: "b", st: "t" };
    const kq = await boThuChinh.laySoTrang(
      new TrangGia([{ http: ma, noiDung: "vui lòng nhập CAPTCHA để tiếp tục", list_id: 9 }]),
      v,
    );
    assert.equal(kq.status, "chan-captcha", `mã ${ten} kèm captcha phải là chan-captcha — nhận ${kq.status}`);
  });
  test(`ZC40 điểm 1 · trang ${ten} nói tin hết hạn → het-han (rời danh sách, không cộng hỏng)`, async () => {
    const v = { list_id: 9, area: "a", region: "b", st: "t" };
    const kq = await boThuChinh.laySoTrang(
      new TrangGia([{ http: ma, noiDung: "tin này đã bán", list_id: 9 }]),
      v,
    );
    assert.equal(kq.status, "het-han", `mã ${ten} nói hết hạn phải là het-han — nhận ${kq.status}`);
  });
}

// ═══ MỞ LẠI lần 2 điểm 1 — chữ hiện MUỘN: thân trang chỉ hiện sau lần chờ đầu.
// Bản đọc thân ngay sau tải bỏ lỡ chữ → gắn nhầm loại (nới rào); bản giữ đường chờ
// của bản cũ bắt được: captcha → chan-captcha, đã bán → het-han, cả khi trả 404/5xx.
for (const [ma, ten] of [[404, "404"], [410, "410"], [500, "500"], [503, "503"]]) {
  test(`ZC40 lần 2 điểm 1 · trang ${ten} chữ captcha hiện MUỘN → chan-captcha`, async () => {
    const v = { list_id: 9, area: "a", region: "b", st: "t" };
    const kq = await boThuChinh.laySoTrang(
      new TrangGia([{ http: ma, noiDung: "vui lòng nhập CAPTCHA để tiếp tục", chuMuon: true, list_id: 9 }]),
      v,
    );
    assert.equal(kq.status, "chan-captcha", `chữ muộn phải bị bắt — nhận ${kq.status}`);
  });
  test(`ZC40 lần 2 điểm 1 · trang ${ten} chữ «đã bán» hiện MUỘN → het-han (không cộng hỏng)`, async () => {
    const v = { list_id: 9, area: "a", region: "b", st: "t" };
    const kq = await boThuChinh.laySoTrang(
      new TrangGia([{ http: ma, noiDung: "tin này đã bán", chuMuon: true, list_id: 9 }]),
      v,
    );
    assert.equal(kq.status, "het-han", `chữ muộn «đã bán» phải là het-han — nhận ${kq.status}`);
  });
}

// ═══ MỞ LẠI lần 3 điểm 1 — trang chuyển hướng (pathOk sai) trả 200 kèm chữ «đã bán»:
// mã 200 KHÔNG thuộc nhóm lỗi trang → giữ trang-khac như bản cũ (lượt sau thử lại);
// mã 404 kèm chữ rời danh sách → het-han (không cộng hỏng).
test("ZC40 lần 3 điểm 1 · pathOk sai mã 200 kèm chữ «đã bán» → trang-khac (như bản cũ, lượt sau thử lại)", async () => {
  const v = { list_id: 9, area: "a", region: "b", st: "t" };
  const kq = await boThuChinh.laySoTrang(
    new TrangGia([{ http: 200, noiDung: "tin này đã bán", list_id: 77 }]),
    v,
  );
  assert.equal(kq.status, "trang-khac", `mã 200 pathOk sai phải là trang-khac — nhận ${kq.status}`);
});
test("ZC40 lần 3 điểm 1 · pathOk sai mã 404 kèm chữ «đã bán» → het-han", async () => {
  const v = { list_id: 9, area: "a", region: "b", st: "t" };
  const kq = await boThuChinh.laySoTrang(
    new TrangGia([{ http: 404, noiDung: "tin này đã bán", list_id: 77 }]),
    v,
  );
  assert.equal(kq.status, "het-han", `mã 404 pathOk sai kèm rời danh sách phải là het-han — nhận ${kq.status}`);
});
// ═══ MỞ LẠI lần 4 — trang chuyển hướng (pathOk sai) kèm chữ captcha: vẫn chan-captcha với mọi mã, kể cả chữ hiện muộn. Thiếu ca này thì
// nới rào ở nhánh pathOk sai mà cả bộ test vẫn xanh.
for (const ma of [200, 404, 410, 500, 503]) {
  for (const chuMuon of [false, true]) {
    test(`ZC40 lần 4 · pathOk sai mã ${ma} kèm chữ captcha${chuMuon ? " hiện MUỘN" : ""} → chan-captcha`, async () => {
      const v = { list_id: 9, area: "a", region: "b", st: "t" };
      const kq = await boThuChinh.laySoTrang(
        new TrangGia([{ http: ma, noiDung: "vui lòng nhập CAPTCHA để tiếp tục", chuMuon, list_id: 77 }]),
        v,
      );
      assert.equal(kq.status, "chan-captcha", `mã ${ma} pathOk sai kèm captcha phải là chan-captcha — nhận ${kq.status}`);
    });
  }
}

// ═══ MỞ LẠI lần 5 việc 2 — trang chuyển hướng (pathOk sai), không chữ gì đặc biệt: gắn theo mã. Xoá hai dòng nhãn ở nhánh ấy thì bốn ca này đỏ.
for (const [ma, nhan] of [[404, "trang-mat-404"], [410, "trang-mat-410"], [500, "loi-may-chu-500"], [503, "loi-may-chu-503"]]) {
  test(`ZC40 lần 5 · pathOk sai mã ${ma}, trang thường → ${nhan}`, async () => {
    const kq = await boThuChinh.laySoTrang(new TrangGia([{ http: ma, noiDung: "trang chủ", list_id: 77 }]), { list_id: 9, area: "a", region: "b", st: "t" });
    assert.equal(kq.status, nhan);
  });
}

// ═══ MỞ LẠI lần 3 điểm 2 — 404/5xx thân rỗng gắn THEO MÃ TRƯỚC khi xét rỗng
// (máy chủ lỗi hay trả thân rỗng — xếp vào «trang rỗng» là sai loại).
test("ZC40 lần 3 điểm 2 · 404 thân rỗng → trang-mat-404 (không phải trang-rong)", async () => {
  const v = { list_id: 9, area: "a", region: "b", st: "t" };
  const kq = await boThuChinh.laySoTrang(
    new TrangGia([{ http: 404, noiDung: "<html><head></head><body></body></html>", rong: true, list_id: 9 }]),
    v,
  );
  assert.equal(kq.status, "trang-mat-404", `404 rỗng phải là trang-mat — nhận ${kq.status}`);
});
test("ZC40 lần 3 điểm 2 · 503 thân rỗng → loi-may-chu-503 (không phải trang-rong)", async () => {
  const v = { list_id: 9, area: "a", region: "b", st: "t" };
  const kq = await boThuChinh.laySoTrang(
    new TrangGia([{ http: 503, noiDung: "<html><head></head><body></body></html>", rong: true, list_id: 9 }]),
    v,
  );
  assert.equal(kq.status, "loi-may-chu-503", `503 rỗng phải là loi-may-chu — nhận ${kq.status}`);
});

test("ZC40 lần 2 điểm 1 · main(): 25 tin 503 captcha hiện muộn → dừng ở ngưỡng captcha (2), thoát 2", { timeout: 30_000 }, async () => {
  const r = await chayMain(loaiKichBan(25, { http: 503, noiDung: "vui lòng nhập CAPTCHA", chuMuon: true }));
  assert.deepEqual(r.thoatMa, [2], `bị chặn captcha → 2 — nhận ${JSON.stringify(r.thoatMa)}\n${r.dong.join("\n")}`);
  const nac = nacCua(r.dong);
  assert.equal(nac.tin_thu, 2, "dừng đúng tin đạt ngưỡng captcha mặc định (2)");
  assert.equal(r.cdp.tabs.reduce((a, t) => a + t.gotoDaGoi, 0), 2, "đúng hai trang mở");
});

test("ZC40 điểm 1 · main(): 25 tin 503 kèm captcha → dừng ở ngưỡng captcha (mặc định 2), thoát 2, số trang mở bằng bản cũ", { timeout: 30_000 }, async () => {
  const r = await chayMain(loaiKichBan(25, { http: 503, noiDung: "vui lòng nhập CAPTCHA" }));
  assert.deepEqual(r.thoatMa, [2], `bị chặn captcha → 2 — nhận ${JSON.stringify(r.thoatMa)}\n${r.dong.join("\n")}`);
  const nac = nacCua(r.dong);
  assert.equal(nac.tin_thu, 2, "dừng đúng tin đạt ngưỡng captcha mặc định (2)");
  assert.equal(r.cdp.tabs.reduce((a, t) => a + t.gotoDaGoi, 0), 2, "đúng hai trang mở");
  // lenh chỉ giữ DÒNG ĐẦU của mỗi câu — truy vấn hàng việc multi-line nhận diện bằng đoạn đầu
  assert.equal(r.db.lenh.some((t) => t.includes("payload->>'account_id'")), true);
});

// ═══ MỞ LẠI điểm 3 — «quá nửa» chia số tin ĐÃ MỞ (cotHong.length), không chia số tin dự định:
// 25 việc, hết giờ sau 10 tin, 6 tin hỏng rời nhau → phải báo hỏng (6/10 quá nửa).
test("ZC40 điểm 3 · hết giờ sau 10 tin với 6 hỏng rời nhau → hỏng mã 7 (quá nửa số tin ĐÃ MỞ)", { timeout: 30_000 }, async () => {
  // đột biến chỉ đổi cửa sổ lượt: dừng sau 10 tin — chứng minh phép chia đổi,
  // mọi chỗ khác là mã của vòng
  const mod = await boThuDoi([["duocChay: () => Date.now() < deadline,", "duocChay: () => thu < 10,"]]);
  const kb = [
    ...Array.from({ length: 10 }, (_, i) => (i % 2 === 0 || i === 9 ? { http: 404, tuDong: true, list_id: i + 1 } : { coNut: true, tuDong: true, list_id: i + 1 })),
    ...Array.from({ length: 15 }, (_, i) => ({ coNut: true, tuDong: true, list_id: i + 11 })),
  ];
  const r = await chayMain(kb, { mod });
  assert.deepEqual(r.thoatMa, [7], `6/10 đã mở quá nửa → hỏng — nhận ${JSON.stringify(r.thoatMa)}\n${r.dong.join("\n")}`);
  const nac = nacCua(r.dong);
  assert.equal(nac.tin_thu, 10, "đúng 10 tin đã mở");
  assert.equal(nac.hong["trang-mat"], 6, "6 trang mất trong 10 tin đã mở");
  assert.equal(nac.hong["khong-nut"], 0, "không có nhóm khác");
});

// ═══ MỞ LẠI điểm 6 — hai luồng xen kẽ đếm THEO THỨ TỰ XONG, chạy qua main():
// tab A: có số, hỏng, hỏng · tab B: có số, hỏng, hỏng — bấm tải xong theo thứ tự
// A1, B1, A2, A3, B2, B3 → dãy xong [CS, CS, KN, KN, KN, KN]? bấm bốn tin hỏng liền
// theo thứ tự xong dù rải hai luồng → ba liền đạt, hỏng mã 7.
// ═══ MỞ LẠI điểm 7 — HAI ca 8 tin ĐÚNG 3 hỏng chứng «đếm THEO THỨ TỰ XONG» qua main():
// 3 hỏng NẰM RỜI trong hàng việc (t3, t4, t5); chỉ khác THỨ TỰ BẤM tải xong:
//  · xong LIỀN nhau (t3, t4, t5 kề nhau) → 3 liền đạt → mã 7;
//  · xong RỜI nhau (CS chen giữa) → không 3 liền, 3/8 không quá nửa → mã 0.
// Bấm tay theo cờ tuDong:false — mỗi lần bấm tab.ketThuc() resolves tin ĐANG mở của tab ấy;
// chờ tab.i tăng = tin trước đã ghi xong và tin kế đã mở.
const KICH_BAN_HAI_LUONG = [
  [{ coNut: true, tuDong: false, list_id: 1 }, { http: 404, tuDong: false, list_id: 3 }, { http: 404, tuDong: false, list_id: 5 }, { coNut: true, tuDong: false, list_id: 7 }],
  [{ coNut: true, tuDong: false, list_id: 2 }, { http: 404, tuDong: false, list_id: 4 }, { coNut: true, tuDong: false, list_id: 6 }, { coNut: true, tuDong: false, list_id: 8 }],
];
async function chayHaiLuongBam(thuTu, moTa) {
  const argvGoc = process.argv;
  process.argv = [...argvGoc, "--threads", "2"];
  const mod = await boThuDoi([]);
  process.argv = argvGoc;
  rmSync(process.env.S06_STATE_DIR, { recursive: true, force: true });
  rmSync(process.env.S06_SNAP_ROOT, { recursive: true, force: true });
  mkdirSync(process.env.S06_STATE_DIR, { recursive: true });
  mkdirSync(process.env.S06_SNAP_ROOT, { recursive: true });
  const { db, Client } = dbGia([1, 2, 3, 4, 5, 6, 7, 8].map((n) => tinGia(n)));
  const cdp = cdpHaiLuong(KICH_BAN_HAI_LUONG, [1, 2, 3, 4, 5, 6, 7, 8]);
  const tp = tienTrinhGia(mod);
  const thoatMa = []; const dong = [];
  const logGoc = console.log; const loiGoc = console.error;
  console.log = (...a) => { dong.push(a.map(String).join(" ")); };
  console.error = (...a) => { dong.push(a.map(String).join(" ")); };
  const dauGoc = process.env.S06_TU_WRAPPER;
  process.env.S06_TU_WRAPPER = "1";
  const p = mod.main({
    pg: { Client }, chromium: () => cdp.chromium, spawn: tp.spawn, execFile: tp.execFile,
    sleep: async () => {}, kill: () => {},
    thoat: (ma) => { thoatMa.push(ma); throw DA_THOAT; },
  }).catch(() => {});
  const choI = async (tab, n, ten) => {
    for (let k = 0; k < 20000 && !(tab.i >= n && tab.gotoDaGoi >= n); k++) await new Promise((r) => setTimeout(r, 2));
    assert.ok(tab.i >= n && tab.gotoDaGoi >= n, `hết chờ (bấm ${moTa} bước ${ten})`);
  };
  try {
    for (let k = 0; k < 10000 && cdp.tabs.length < 2; k++) await new Promise((r) => setTimeout(r, 2));
    assert.ok(cdp.tabs.length >= 2, "hai tab");
    const [tabA, tabB] = cdp.tabs;
    for (let k = 0; k < 10000 && !(tabA.gotoDaGoi >= 1 && tabB.gotoDaGoi >= 1); k++) await new Promise((r) => setTimeout(r, 2));
    const demBen = { A: 0, B: 0 };
    let iToan = 0;
    for (const ben of thuTu) {
      demBen[ben]++;
      const tab = ben === "A" ? tabA : tabB;
      const lan = demBen[ben]; // lần bấm thứ N của BÊN ấy = tin thứ N của tab ấy
      iToan++;
      const laCuoi = iToan === thuTu.length; // chỉ lần bấm CUỐI TOÀN CỤC (tin 8) đợi lượt kết thúc
      tab.ketThuc();
      if (laCuoi) {
        for (let k = 0; k < 10000 && thoatMa.length === 0; k++) await new Promise((r) => setTimeout(r, 2));
        assert.ok(thoatMa.length > 0, `lượt kết thúc sau ${ben}${lan}`);
      } else if (lan < 4) {
        await choI(tab, lan + 1, `${ben}${lan}→tin kế`);
      }
    }
  } finally {
    console.log = logGoc; console.error = loiGoc;
    if (dauGoc === undefined) delete process.env.S06_TU_WRAPPER; else process.env.S06_TU_WRAPPER = dauGoc;
    for (const t of cdp.tabs) t.dangTai?.resolve();
  }
  await p;
  return { thoatMa, dong };
}
test("ZC40 hai luồng · 3 hỏng XONG LIỀN (nằm rời trong hàng việc) → mã 7", { timeout: 40_000 }, async () => {
  const r = await chayHaiLuongBam(["A", "B", "A", "B", "A", "B", "A", "B"], "xong-liền");
  assert.deepEqual(r.thoatMa, [7], `dãy xong t1..t8: KN t3,t4,t5 liền → 7 — nhận ${JSON.stringify(r.thoatMa)}\n${r.dong.join("\n")}`);
  const nac = nacCua(r.dong);
  assert.equal(nac.luat_hong, true);
  assert.equal(nac.hong["trang-mat"], 3, "đúng 3 tin hỏng");
});
test("ZC40 hai luồng · 3 hỏng NẰM LIỀN trong hàng việc nhưng XONG RỜI nhau → mã 0", { timeout: 40_000 }, async () => {
  const r = await chayHaiLuongBam(["A", "B", "A", "B", "B", "A", "A", "B"], "xong-rời");
  assert.deepEqual(r.thoatMa, [0], `dãy xong t1,t2,t3,t4,t6,t5,t7,t8: KN không 3 liền + 3/8 không quá nửa → 0 — nhận ${JSON.stringify(r.thoatMa)}\n${r.dong.join("\n")}`);
  const nac = nacCua(r.dong);
  assert.equal(nac.luat_hong, false);
  assert.equal(nac.hong["trang-mat"], 3, "đúng 3 tin hỏng");
});

test("ZC40 điểm 6 · hai luồng xen kẽ đếm theo thứ tự xong, chạy qua main(): 4 trên 6 tin hỏng rải hai tab → quá nửa số tin ĐÃ MỞ → hỏng mã 7", { timeout: 40_000 }, async () => {
  const kichBanTab = [
    [{ coNut: true, tuDong: true, list_id: 1 }, { http: 404, tuDong: true, list_id: 2 }, { http: 404, tuDong: true, list_id: 3 }],
    [{ coNut: true, tuDong: true, list_id: 4 }, { http: 404, tuDong: true, list_id: 5 }, { http: 404, tuDong: true, list_id: 6 }],
  ];
  // hai luồng: bộ thu đọc --threads lúc import — nạp module từ tệp tạm MỚI (URL
  // khác → đọc lại argv) sau khi thêm --threads 2 vào argv, rồi khôi phục argv
  const argvGoc = process.argv;
  process.argv = [...argvGoc, "--threads", "2"];
  const boThu2Luong = await boThuDoi([]);
  process.argv = argvGoc;
  // state/snapshot sạch như chayMain làm — ca trước để lại state 10 tin thì hàng
  // việc bị lọc hết (đã có state: 10 → chỉ còn 3 việc) và lượt không hỏng như kỳ vọng
  rmSync(process.env.S06_STATE_DIR, { recursive: true, force: true });
  rmSync(process.env.S06_SNAP_ROOT, { recursive: true, force: true });
  mkdirSync(process.env.S06_STATE_DIR, { recursive: true });
  mkdirSync(process.env.S06_SNAP_ROOT, { recursive: true });
  const { db, Client } = dbGia([1, 2, 3, 4, 5, 6].map((n) => tinGia(n)));
  const cdp = cdpHaiLuong(kichBanTab, [1, 2, 3, 4, 5, 6]);
  const tp = tienTrinhGia(boThu2Luong);
  const thoatMa = []; const dong = [];
  const logGoc = console.log; const loiGoc = console.error;
  console.log = (...a) => { dong.push(a.map(String).join(" ")); };
  console.error = (...a) => { dong.push(a.map(String).join(" ")); };
  const dauGoc = process.env.S06_TU_WRAPPER;
  process.env.S06_TU_WRAPPER = "1";
  let loi = null;
  const viecChinh = boThu2Luong.main({
    pg: { Client }, chromium: () => cdp.chromium, spawn: tp.spawn, execFile: tp.execFile,
    sleep: async () => {}, kill: () => {},
    thoat: (ma) => { thoatMa.push(ma); throw DA_THOAT; },
  }).catch((e) => { if (e !== DA_THOAT) loi = e; });
  await viecChinh;
  console.log = logGoc; console.error = loiGoc;
  if (dauGoc === undefined) delete process.env.S06_TU_WRAPPER; else process.env.S06_TU_WRAPPER = dauGoc;
  // dãy xong là hoán vị xen kẽ hai luồng của [CS,KN,KN] + [CS,KN,KN] — 4 hỏng/6 đã
  // mở QUÁ NỬA theo MỌI thứ tự xong (luatHong đếm trên cotHong theo thứ tự hoàn thành)
  assert.deepEqual(thoatMa, [7], `quá nửa số tin đã mở hỏng → 7 — nhận ${JSON.stringify(thoatMa)}\n${dong.join("\n")}`);
  const nac = nacCua(dong);
  assert.equal(nac.tin_thu, 6, "đủ 6 tin hai luồng");
  assert.equal(nac.luat_hong, true);
  assert.equal(nac.hong["trang-mat"], 4, "bốn tin 404 trong sáu tin");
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
