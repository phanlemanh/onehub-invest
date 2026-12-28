// thu-so-s06-hong.itest.mjs — ZC40 AC-3 (MỞ LẠI điểm 5): itest ĐI QUA main() với
// pg THẬT + trình duyệt giả đếm số trang mở, đủ bốn lượt của E3 (5 số hỏng → mở
// quyền lượt hai hàng việc rỗng nạp bù đủ 5 số 0 trang mở → chạy lại không thêm
// → ca dồn 5 rồi 3 cùng hỏng → lượt ba DB vẫn hỏng thoát khác 0 → lượt bốn đủ 8 số).
//
// CHẠY: bash db/db-thu.sh oneinvest_suite_zc40 --chay-trong node --test pipeline/scripts/thu-so-s06-hong.itest.mjs
// (từ gốc kho) — DATABASE_URL do db-thu.sh cấp, DB TRỐNG từ migration, KHÔNG tự
// CREATE DATABASE/TABLE. CHƯA chạy trên Mac mini (luật GS 05/12 — test CÓ DB qua
// --chay-trong khi giữ khoá s4, hoặc LL chấm trên M5). Thiếu DATABASE_URL → ĐỎ
// (chotDbThu thoát 2, không bỏ qua).
import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, readdirSync, readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chotDbThu } from "../lib/db-thu-chot.mjs";

const DATABASE_URL = chotDbThu({ ten: "zc40-itest" }); // thiếu/tên sai → thoát 2 (tệp ĐỎ)

const GOC_TEST = mkdtempSync(join(tmpdir(), "s06-hong-itest-"));
process.env.S06_SNAP_ROOT = join(GOC_TEST, "snap");
process.env.S06_STATE_DIR = join(GOC_TEST, "state");
process.env.S06_WEB_BASE = "https://gia-thu-so.invalid";

const boThu = await import(pathToFileURL(join(dirname(fileURLToPath(import.meta.url)), "..", "thu-so-s06.mjs")).href);
const pg = (await import("pg")).default;
const sdt = (n) => `090${String(n).padStart(7, "0")}`;

// ─── dữ liệu nguồn: hàng việc của docViec đọc từ stg_chotot_ads (lược đồ migration) ───
async function gieoHangViec(c, tin) {
  await c.query(`INSERT INTO airbnb_snapshots (snapshot_id, city, source, collected_at, manifest)
    VALUES ('zc40-goc', 'vn', 'thu', now(), '{}') ON CONFLICT (snapshot_id) DO NOTHING`);
  for (const n of tin) {
    await c.query(
      `INSERT INTO stg_chotot_ads (list_id, payload, list_time, area_name, ad_type, region_v2, city_code, category, snapshot_id)
       VALUES ($1, $2::jsonb, now(), $3, $4, 12000, 'vn-hanoi', 1010, 'zc40-goc') ON CONFLICT (list_id) DO NOTHING`,
      [String(n), JSON.stringify({ account_id: String(90000 + n), phone_hidden: "false" }), "Cầu Giấy", "u"],
    );
  }
}
const soTrongDb = async () => {
  const c = new pg.Client({ connectionString: DATABASE_URL });
  await c.connect();
  const r = await c.query("SELECT count(*)::int n FROM stg_chotot_ads WHERE seller->>'phone' LIKE '+84%'");
  await c.end();
  return r.rows[0].n;
};
const batKhoaNap = async () => {
  const c = new pg.Client({ connectionString: DATABASE_URL });
  await c.connect();
  await c.query(`
    CREATE OR REPLACE FUNCTION zc40_chan_nap() RETURNS trigger AS $$ BEGIN
      RAISE EXCEPTION 'DB hỏng (giả: bảng khoá quyền ghi)'; END $$ LANGUAGE plpgsql;
    DROP TRIGGER IF EXISTS zc40_chan_nap_truoc ON stg_chotot_ads;
    CREATE TRIGGER zc40_chan_nap_truoc BEFORE UPDATE ON stg_chotot_ads
      FOR EACH ROW EXECUTE FUNCTION zc40_chan_nap();`);
  await c.end();
};
const moKhoaNap = async () => {
  const c = new pg.Client({ connectionString: DATABASE_URL });
  await c.connect();
  await c.query(`DROP TRIGGER IF EXISTS zc40_chan_nap_truoc ON stg_chotot_ads; DROP FUNCTION IF EXISTS zc40_chan_nap();`);
  await c.end();
};

// ─── trình duyệt giả qua CDP: kịch bản theo tin (một luồng), đếm số trang mở ───
class TabGia {
  constructor(kichBan) { this.kichBan = kichBan; this.i = 0; this.dangTai = null; this.daTaiXong = false; this.gotoDaGoi = 0; }
  goto(u) {
    this.gotoDaGoi++; this.idMo = Number(String(u).match(/(\d+)\.htm/)?.[1]);
    this.boCanh = this.kichBan[Math.min(this.i++, this.kichBan.length - 1)];
    return new Promise((resolve) => {
      this.dangTai = { resolve: () => { this.daTaiXong = true; resolve({ status: () => this.boCanh.http ?? 200, headers: () => ({}) }); } };
      this.ketThuc();
    });
  }
  ketThuc() { this.dangTai?.resolve(); }
  url() { return `https://goc-vi-du.invalid/cho-thue-nha-dat-a-b/${this.idMo}.htm`; }
  async waitForTimeout() {}
  async content() { return this.boCanh?.noiDung ?? ""; }
  async waitForSelector() { return this.boCanh?.coNut ? { scrollIntoViewIfNeeded: async () => {}, click: async () => {} } : null; }
  async evaluate(fn) {
    const chu = String(fn);
    if (chu.includes("children")) return Boolean(this.boCanh?.rong);
    return { tel: [], nutGoi: this.boCanh?.coNut ? [sdt(this.idMo)] : [], body: [] };
  }
  async close() {}
}
const cdpGia = (kichBan) => {
  const tabs = [];
  const browser = {
    daDong: false,
    contexts: () => [{ pages: () => tabs.slice(), newPage: async () => { const t = new TabGia(kichBan); tabs.push(t); return t; } }],
    newBrowserCDPSession: () => ({ send: async () => { const t = new TabGia(kichBan); tabs.push(t); }, detach: async () => {} }),
    close: async () => { browser.daDong = true; },
  };
  return { tabs, browser, chromium: { connectOverCDP: async () => browser } };
};
const tienTrinhGia = (boThu) => {
  const goi = [];
  const duongProfile = boThu.duongProfile(process.env.S06_STATE_DIR);
  const duongNghe = boThu.chonBinary({});
  const execFile = (cmd, args, opts, cb) => {
    const goiLai = typeof opts === "function" ? opts : cb;
    const a = Array.isArray(args) ? args : [];
    goi.push(`execFile ${cmd}`);
    if (cmd === "lsof") return goiLai(null, "4242\n");
    if (cmd === "ps" && a.includes("command=")) return goiLai(null, `/gia/Google Chrome --user-data-dir=${duongProfile} --remote-debugging-port=9230`);
    if (cmd === "ps" && a.includes("comm=")) return goiLai(null, duongNghe);
    return goiLai(null, "Google Chrome giả 1.2.3");
  };
  return { goi, execFile, spawn: (cmd, args) => { goi.push(`spawn ${cmd}`); return { pid: 4242, unref() {} }; } };
};
const tinCoNut = (n) => ({ list_id: n, coNut: true });

const DA_THOAT = new Error("đã gọi lệnh thoát (bản giả)");
DA_THOAT.daThoat = true;

/** Chạy MỘT lượt main() tới hết: pg THẬT, trình duyệt giả đếm trang mở. Trả
 *  { thoatMa, soTrangMo, loi }. Ghi đè DB/trình duyệt qua cổng; DB_URL lấy env. */
let soLuot = 0;
async function chayLuot(kichBan) {
  // mỗi lượt một bản mô-đun mới, như lịch thật chạy tiến trình mới: danh sách trong bộ nhớ của lượt trước không nạp hộ sổ chờ
  const mod = await import(`${pathToFileURL(join(dirname(fileURLToPath(import.meta.url)), "..", "thu-so-s06.mjs")).href}?luot=${++soLuot}`);
  const { Client } = pg;
  // (f) MỞ LẠI lần 3: ghi lại mọi kết nối pg thật mà main tạo — finally đóng hết,
  // ca đỏ không treo vì kết nối còn sống giữ event loop
  const clientDaTao = [];
  class ClientGhi extends Client {
    async connect() { clientDaTao.push(this); return super.connect(); }
  }
  const cdp = cdpGia(kichBan);
  const tp = tienTrinhGia(mod);
  const thoatMa = [];
  const logGoc = console.log; const loiGoc = console.error;
  console.log = () => {}; console.error = (...a) => { loiGoc("[itest]", ...a); };
  const dauGoc = process.env.S06_TU_WRAPPER;
  process.env.S06_TU_WRAPPER = "1";
  let loi = null;
  try {
    await mod.main({
      pg: { Client: ClientGhi }, chromium: () => cdp.chromium, spawn: tp.spawn, execFile: tp.execFile,
      sleep: async () => {}, kill: () => {},
      thoat: (ma) => { thoatMa.push(ma); throw DA_THOAT; },
    }).catch((e) => { if (e !== DA_THOAT) loi = e; });
  } finally {
    console.log = logGoc; console.error = loiGoc;
    if (dauGoc === undefined) delete process.env.S06_TU_WRAPPER; else process.env.S06_TU_WRAPPER = dauGoc;
    for (const cl of clientDaTao) await cl.end().catch(() => {});
  }
  return { thoatMa, soTrangMo: cdp.tabs.reduce((a, t) => a + t.gotoDaGoi, 0), loi };
}
const xoaTrangThaiLuu = () => rmSync(process.env.S06_STATE_DIR, { recursive: true, force: true });

test("ZC40 AC-3 E3 · lượt một: 5 số thu được, nạp hỏng → thoát khác 0, 0 số trong DB, bản thu còn nguyên trong sổ chờ", { timeout: 60_000 }, async () => {
  xoaTrangThaiLuu();
  const c = new pg.Client({ connectionString: DATABASE_URL });
  await c.connect();
  await gieoHangViec(c, [1, 2, 3, 4, 5]);
  await c.end();
  await batKhoaNap();
  const r = await chayLuot([1, 2, 3, 4, 5].map(tinCoNut));
  assert.deepEqual(r.thoatMa, [4], `lượt một nạp hỏng → thoát 4 — nhận ${JSON.stringify(r.thoatMa)}`);
  assert.equal(r.loi, null, `lượt một không lỗi ngoài lệnh thoát: ${r.loi}`);
  assert.equal(r.soTrangMo, 5, "đúng 5 trang mở");
  assert.equal(await soTrongDb(), 0, "0 số vào DB khi nạp hỏng");
  const tepCho = join(process.env.S06_SNAP_ROOT, "cho-nap.json");
  const cho = JSON.parse((await import("node:fs")).readFileSync(tepCho, "utf8"));
  assert.equal(cho.length, 1, "một bản thu nằm chờ trong sổ");
  await moKhoaNap();
});

test("ZC40 AC-3 E3 · lượt hai: hàng việc rỗng, nạp bù đủ 5 số, 0 trang mở, thoát 0; chạy lại không thêm", { timeout: 60_000 }, async () => {
  const r = await chayLuot([]); // hàng việc rỗng sau nạp bù: 5 tài khoản đã có số
  assert.deepEqual(r.thoatMa, [0], `lượt hai lành — nhận ${JSON.stringify(r.thoatMa)}`);
  assert.equal(r.soTrangMo, 0, "không mở lại trang tin nào");
  assert.equal(await soTrongDb(), 5, "đủ 5 số nạp bù vào DB");
  const r2 = await chayLuot([]);
  assert.deepEqual(r2.thoatMa, [0]);
  assert.equal(r2.soTrangMo, 0, "chạy lại vẫn không mở trang");
  assert.equal(await soTrongDb(), 5, "chạy lại không thêm dòng");
});

test("ZC40 AC-3 E3 · ca dồn: 5 rồi 3 cùng nạp hỏng → lượt ba DB vẫn hỏng thoát khác 0 → lượt bốn đủ 8 số, 0 trang mở", { timeout: 90_000 }, async () => {
  xoaTrangThaiLuu();
  rmSync(process.env.S06_SNAP_ROOT, { recursive: true, force: true });
  let c = new pg.Client({ connectionString: DATABASE_URL });
  await c.connect();
  await c.query("DELETE FROM stg_chotot_ads WHERE seller->>'phone' LIKE '+84%'"); // DB về trạng thái chưa có số (dồn độc lập)
  await c.end();
  // lượt một (dồn): 5 tin, nạp hỏng
  c = new pg.Client({ connectionString: DATABASE_URL }); await c.connect();
  await gieoHangViec(c, [11, 12, 13, 14, 15]); await c.end();
  await batKhoaNap();
  const r1 = await chayLuot([11, 12, 13, 14, 15].map(tinCoNut));
  assert.deepEqual(r1.thoatMa, [4], `lượt một dồn nạp hỏng → thoát 4 — nhận ${JSON.stringify(r1.thoatMa)}`);
  assert.equal(r1.loi, null, `lượt một dồn không lỗi ngoài lệnh thoát: ${r1.loi}`);
  // lượt hai (dồn): 3 tin mới, vẫn hỏng
  c = new pg.Client({ connectionString: DATABASE_URL }); await c.connect();
  await gieoHangViec(c, [16, 17, 18]); await c.end();
  await new Promise((x) => setTimeout(x, 1100)); // tên bản thu chính xác tới giây
  const r2 = await chayLuot([16, 17, 18].map(tinCoNut));
  assert.deepEqual(r2.thoatMa, [4], `lượt hai dồn nạp hỏng → thoát 4 — nhận ${JSON.stringify(r2.thoatMa)}`);
  assert.equal(r2.loi, null, `lượt hai dồn không lỗi ngoài lệnh thoát: ${r2.loi}`);
  const tepCho = join(process.env.S06_SNAP_ROOT, "cho-nap.json");
  assert.equal(JSON.parse((await import("node:fs")).readFileSync(tepCho, "utf8")).length, 2, "hai bản chờ trong sổ");
  // lượt ba: hàng việc RỖNG (8 tài khoản đã xử — state het-han) mà DB VẪN hỏng —
  // nạp bù hỏng, không tin mới thu được → thoát 4 với 0 trang mở (E3)
  const r3 = await chayLuot([]);
  assert.deepEqual(r3.thoatMa, [4], `lượt ba hàng rỗng + DB hỏng → thoát 4 — nhận ${JSON.stringify(r3.thoatMa)}`);
  assert.equal(r3.soTrangMo, 0, "lượt ba không mở trang");
  // lượt bốn: DB lành → nạp bù đủ 8 số, không mở trang
  await moKhoaNap();
  const r4 = await chayLuot([]);
  assert.deepEqual(r4.thoatMa, [0], `lượt bốn lành — ${JSON.stringify(r4.thoatMa)}`);
  assert.equal(r4.soTrangMo, 0, "lượt bốn không mở trang");
  assert.equal(await soTrongDb(), 8, "đủ 8 số dồn vào DB");
});

// ═══ BỔ SUNG 2812-7 — HAI ca DB đứt bằng pg_terminate_backend (client pg thật) ═══
// Cắt ĐÚNG kết nối của lượt: ClientCat đếm UPDATE seller thành công; đạt ngưỡng thì
// pg_terminate_backend chính pid của kết nối ấy qua kết nối phụ — câu query đang
// chạy ném, importDir ném, bộ thu sống sót theo đúng hợp đồng AC-3.
const soTrongDbThuc = async () => {
  const c = new pg.Client({ connectionString: DATABASE_URL });
  await c.connect();
  const r = await c.query("SELECT count(*)::int n FROM stg_chotot_ads WHERE seller->>'phone' LIKE '+84%'");
  await c.end();
  return r.rows[0].n;
};
const demSnapshots = async () => {
  const c = new pg.Client({ connectionString: DATABASE_URL });
  await c.connect();
  const r = await c.query("SELECT count(*)::int n FROM airbnb_snapshots");
  await c.end();
  return r.rows[0].n;
};
async function chayLuotCat(kichBan, catSauUpdateThu) {
  const mod = await import(`${pathToFileURL(join(dirname(fileURLToPath(import.meta.url)), "..", "thu-so-s06.mjs")).href}?luot=cat-${catSauUpdateThu}-${++soLuot}`);
  const { Client } = pg;
  const clientDaTao = [];
  let daUpdate = 0;
  let daCat = false;
  class ClientCat extends Client {
    async connect() { clientDaTao.push(this); return super.connect(); }
    async query(text, values = []) {
      const r = await super.query(text, values);
      if (!daCat && String(text).includes("UPDATE stg_chotot_ads SET seller")) {
        daUpdate += 1;
        if (daUpdate >= catSauUpdateThu) {
          daCat = true;
          const me = await super.query("SELECT pg_backend_pid() AS pid");
          const c2 = new pg.Client({ connectionString: DATABASE_URL });
          await c2.connect();
          await c2.query("SELECT pg_terminate_backend($1)", [me.rows[0].pid]);
          await c2.end();
        }
      }
      return r;
    }
  }
  const cdp = cdpGia(kichBan);
  const tp = tienTrinhGia(mod);
  const thoatMa = [];
  const logGoc = console.log; const loiGoc = console.error;
  console.log = () => {}; console.error = (...a) => { loiGoc("[itest]", ...a); };
  const dauGoc = process.env.S06_TU_WRAPPER;
  process.env.S06_TU_WRAPPER = "1";
  try {
    await mod.main({
      pg: { Client: ClientCat }, chromium: () => cdp.chromium, spawn: tp.spawn, execFile: tp.execFile,
      sleep: async () => {}, kill: () => {}, thoat: (ma) => { thoatMa.push(ma); throw DA_THOAT; },
    }).catch((e) => { if (e !== DA_THOAT) loi = e; });
  } finally {
    console.log = logGoc; console.error = loiGoc;
    if (dauGoc === undefined) delete process.env.S06_TU_WRAPPER; else process.env.S06_TU_WRAPPER = dauGoc;
    for (const cl of clientDaTao) await cl.end().catch(() => {});
    for (const t of cdp.tabs) t.dangTai?.resolve();
  }
  return { thoatMa, soTrangMo: cdp.tabs.reduce((a, t) => a + t.gotoDaGoi, 0), loi };
}
const tepChoIt = () => join(process.env.S06_SNAP_ROOT, "cho-nap.json");
const docSoChoIt = () => JSON.parse(readFileSync(tepChoIt(), "utf8"));

test("ZC40 bổ sung · DB đứt giữa lúc nạp cuối lượt (sau 2/5 số) → thoát 4, bản thu còn trong sổ chờ; lượt sau lành: đủ 5 số, 0 trang mở, thoát 0, airbnb_snapshots vẫn một dòng", { timeout: 120_000 }, async () => {
  rmSync(process.env.S06_STATE_DIR, { recursive: true, force: true });
  rmSync(process.env.S06_SNAP_ROOT, { recursive: true, force: true });
  mkdirSync(process.env.S06_STATE_DIR, { recursive: true });
  mkdirSync(process.env.S06_SNAP_ROOT, { recursive: true });
  const c0 = new pg.Client({ connectionString: DATABASE_URL });
  await c0.connect();
  await c0.query("DELETE FROM stg_chotot_ads; DELETE FROM airbnb_snapshots;");
  await gieoHangViec(c0, [1, 2, 3, 4, 5]);
  await c0.end();
  await batKhoaNap();
  const r1 = await chayLuotCat([1, 2, 3, 4, 5].map(tinCoNut), 2);
  assert.deepEqual(r1.thoatMa, [4], `nạp hỏng giữa chừng → thoát 4 — nhận ${JSON.stringify(r1.thoatMa)}`);
  await moKhoaNap();
  assert.equal(await soTrongDbThuc(), 2, "đúng 2 số đã nạp trước khi cắt");
  assert.equal(docSoChoIt().length, 1, "bản thu còn trong sổ chờ");
  const r2 = await chayLuot([]); // hàng việc rỗng sau nạp bù — chỉ nạp bù, không mở trang
  assert.deepEqual(r2.thoatMa, [0], `lượt hai nạp bù lành — ${JSON.stringify(r2.thoatMa)}`);
  assert.equal(r2.soTrangMo, 0, "0 trang mở");
  assert.equal(await soTrongDbThuc(), 5, "đủ 5 số sau nạp bù");
  assert.equal(await demSnapshots(), 1, "airbnb_snapshots vẫn một dòng cho bản ấy");
});

test("ZC40 bổ sung · DB đứt giữa lúc nạp bù đầu lượt, sổ có hai bản → thoát khác 0 khác 2, cả hai bản còn trong sổ; lượt sau lành: đủ số của cả hai bản", { timeout: 150_000 }, async () => {
  rmSync(process.env.S06_STATE_DIR, { recursive: true, force: true });
  rmSync(process.env.S06_SNAP_ROOT, { recursive: true, force: true });
  mkdirSync(process.env.S06_STATE_DIR, { recursive: true });
  mkdirSync(process.env.S06_SNAP_ROOT, { recursive: true });
  const c0 = new pg.Client({ connectionString: DATABASE_URL });
  await c0.connect();
  await c0.query("DELETE FROM stg_chotot_ads; DELETE FROM airbnb_snapshots;");
  await gieoHangViec(c0, [1, 2, 3, 4, 5, 6, 7, 8]);
  await c0.end();
  await batKhoaNap();
  const rA = await chayLuot([1, 2, 3, 4, 5].map(tinCoNut));
  assert.deepEqual(rA.thoatMa, [4], `lượt A nạp hỏng — ${JSON.stringify(rA.thoatMa)}`);
  const rB = await chayLuot([6, 7, 8].map(tinCoNut));
  assert.deepEqual(rB.thoatMa, [4], `lượt B nạp hỏng — ${JSON.stringify(rB.thoatMa)}`);
  assert.equal(docSoChoIt().length, 2, "sổ có đúng hai bản chờ");
  // lượt C: hàng việc rỗng (state het-han cho 8 tk) + DB VẪN hỏng — nạp bù đầu lượt
  // bị cắt giữa (pg_terminate_backend sau 1/2 bản) → thoát 4, 0 trang mở, cả hai bản còn sổ
  const fsIt = await import("node:fs");
  fsIt.mkdirSync(process.env.S06_STATE_DIR, { recursive: true });
  const daThu = {};
  for (const n of [1, 2, 3, 4, 5, 6, 7, 8]) daThu[String(n)] = { phone: null, status: "het-han", at: new Date().toISOString() };
  fsIt.writeFileSync(join(process.env.S06_STATE_DIR, "state.json"), JSON.stringify({ da_thu: daThu }));
  const rC = await chayLuotCat([], 1);
  assert.deepEqual(rC.thoatMa, [4], `lượt C nạp bù cắt giữa → thoát 4 — nhận ${JSON.stringify(rC.thoatMa)}`);
  assert.equal(rC.soTrangMo, 0, "0 trang mở");
  assert.equal(docSoChoIt().length, 2, "cả hai bản còn trong sổ");
  // lượt D: DB lành → đủ số của cả hai bản, 0 trang mở
  await moKhoaNap();
  const rD = await chayLuot([]);
  assert.deepEqual(rD.thoatMa, [0], `lượt D lành — ${JSON.stringify(rD.thoatMa)}`);
  assert.equal(rD.soTrangMo, 0, "0 trang mở");
  assert.equal(await soTrongDbThuc(), 8, "đủ số của cả hai bản");
});
