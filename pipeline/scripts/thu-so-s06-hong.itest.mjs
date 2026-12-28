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
import { existsSync, mkdtempSync, rmSync, readFileSync, writeFileSync } from "node:fs";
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
  constructor(kichBan, khiMo) { this.kichBan = kichBan; this.khiMo = khiMo; this.i = 0; this.dangTai = null; this.daTaiXong = false; this.gotoDaGoi = 0; }
  goto(u) {
    this.gotoDaGoi++; this.idMo = Number(String(u).match(/(\d+)\.htm/)?.[1]);
    this.boCanh = this.kichBan[Math.min(this.i++, this.kichBan.length - 1)];
    // khiMo: việc chen vào lúc trang đang mở (cắt kết nối DB); xong việc ấy trang mới tải xong
    return Promise.resolve(this.khiMo?.()).then(() => new Promise((resolve) => {
      this.dangTai = { resolve: () => { this.daTaiXong = true; resolve({ status: () => this.boCanh.http ?? 200, headers: () => ({}) }); } };
      this.ketThuc();
    }));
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
const cdpGia = (kichBan, khiMo) => {
  const tabs = [];
  const browser = {
    daDong: false,
    contexts: () => [{ pages: () => tabs.slice(), newPage: async () => { const t = new TabGia(kichBan, khiMo); tabs.push(t); return t; } }],
    newBrowserCDPSession: () => ({ send: async () => { const t = new TabGia(kichBan, khiMo); tabs.push(t); }, detach: async () => {} }),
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

/** Cắt đúng một kết nối của lượt từ phía máy chủ, như Postgres khởi động lại, rồi chờ phía bộ thu nhận ra. */
async function catKetNoi(cl) {
  const het = new Promise((r) => cl.once("end", r));
  const q = new pg.Client({ connectionString: DATABASE_URL });
  await q.connect();
  const { rows } = await q.query("SELECT pg_terminate_backend($1) AS da_cat", [cl.processID]);
  await q.end();
  assert.equal(rows[0].da_cat, true, "phải cắt được kết nối của lượt");
  daCat++;
  await Promise.race([het, new Promise((r) => setTimeout(r, 5000))]);
}

/** Chạy MỘT lượt main() tới hết: pg THẬT, trình duyệt giả đếm trang mở. Trả
 *  { thoatMa, soTrangMo, loi, dong, daCat }. Ghi đè DB/trình duyệt qua cổng; DB_URL lấy env.
 *  cat: { luc: "trang" | "nap" | "doi-chieu", thu } — cắt kết nối ở trang thứ mấy, sau số thứ mấy đã nạp, hay ở câu đối chiếu cuối lượt. */
let soLuot = 0;
let daCat = 0;
async function chayLuot(kichBan, cat = {}) {
  daCat = 0;
  // mỗi lượt một bản mô-đun mới, như lịch thật chạy tiến trình mới: danh sách trong bộ nhớ của lượt trước không nạp hộ sổ chờ
  const mod = await import(`${pathToFileURL(join(dirname(fileURLToPath(import.meta.url)), "..", "thu-so-s06.mjs")).href}?luot=${++soLuot}`);
  const { Client } = pg;
  // (f) MỞ LẠI lần 3: ghi lại mọi kết nối pg thật mà main tạo — finally đóng hết,
  // ca đỏ không treo vì kết nối còn sống giữ event loop
  const clientDaTao = [];
  class ClientGhi extends Client {
    async connect() { clientDaTao.push(this); return super.connect(); }
    async query(cau, thamSo) {
      if (cat.luc === "doi-chieu" && this === clientDaTao[1]) await catKetNoi(this);
      const r = await super.query(cau, thamSo);
      if (cat.luc === "nap" && String(cau).includes("UPDATE stg_chotot_ads SET seller") && ++soDaNap === cat.thu) await catKetNoi(this);
      return r;
    }
  }
  let soDaNap = 0;
  let soTrang = 0;
  const cdp = cdpGia(kichBan, () => (++soTrang === cat.thu && cat.luc === "trang" ? catKetNoi(clientDaTao[0]) : null));
  const tp = tienTrinhGia(mod);
  const thoatMa = [];
  const dong = [];
  const logGoc = console.log; const loiGoc = console.error;
  console.log = (...a) => { dong.push(a.join(" ")); }; console.error = (...a) => { loiGoc("[itest]", ...a); };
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
  return { thoatMa, soTrangMo: cdp.tabs.reduce((a, t) => a + t.gotoDaGoi, 0), loi, dong, daCat };
}
const TEP_CHO = join(process.env.S06_SNAP_ROOT, "cho-nap.json");
const docSoCho = () => (existsSync(TEP_CHO) ? JSON.parse(readFileSync(TEP_CHO, "utf8")) : []); // sổ rỗng thì bộ thu gỡ tệp
const demBanThu = async () => {
  const c = new pg.Client({ connectionString: DATABASE_URL });
  await c.connect();
  const r = await c.query("SELECT count(*)::int n FROM airbnb_snapshots WHERE snapshot_id <> 'zc40-goc'"); // trừ dòng gieo
  await c.end();
  return r.rows[0].n;
};
/** DB, state, bản thu về trạng thái đầu, rồi gieo hàng việc — mỗi ca DB đứt tự đứng một mình. */
const lamMoi = async (tin) => {
  await moKhoaNap();
  xoaTrangThaiLuu();
  rmSync(process.env.S06_SNAP_ROOT, { recursive: true, force: true });
  const c = new pg.Client({ connectionString: DATABASE_URL });
  await c.connect();
  await c.query("DELETE FROM stg_chotot_ads; DELETE FROM airbnb_snapshots");
  await gieoHangViec(c, tin);
  await c.end();
};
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
  const soCho = docSoCho();
  const r = await chayLuot([]); // hàng việc rỗng sau nạp bù: 5 tài khoản đã có số
  assert.deepEqual(r.thoatMa, [0], `lượt hai lành — nhận ${JSON.stringify(r.thoatMa)}`);
  assert.equal(r.soTrangMo, 0, "không mở lại trang tin nào");
  assert.equal(await soTrongDb(), 5, "đủ 5 số nạp bù vào DB");
  assert.deepEqual(docSoCho(), [], "nạp xong thì sổ chờ rỗng");
  const banThu = await demBanThu();
  assert.equal(banThu, 1, "một bản thu đã vào DB");
  writeFileSync(TEP_CHO, JSON.stringify(soCho)); // đặt lại tên bản thu vào sổ: sổ rỗng thì lượt sau không nạp gì, ca này không thử được gì
  const r2 = await chayLuot([]);
  assert.deepEqual(r2.thoatMa, [0]);
  assert.deepEqual(docSoCho(), [], "bản ấy đã được nạp lần hai");
  assert.equal(await demBanThu(), banThu, "nạp lại không thêm bản thu");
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

// ═══ MỞ LẠI lần 5 — DB đứt kết nối: máy chủ cắt đúng kết nối của lượt (pg_terminate_backend), client pg thật ═══
const maRa = (r) => r.thoatMa[0] ?? (r.loi ? 1 : 0); // lỗi ném ra ngoài main thì tiến trình thật thoát 1
const luotLanh = async (soCho, ten) => {
  const r = await chayLuot([]);
  assert.deepEqual([r.thoatMa, r.loi], [[0], null], `${ten}: lượt sau DB lành → thoát 0`);
  assert.equal(r.soTrangMo, 0, `${ten}: lượt sau không mở lại trang`);
  assert.equal(await soTrongDb(), soCho, `${ten}: lượt sau đủ ${soCho} số trong DB`);
  assert.deepEqual(docSoCho(), [], `${ten}: sổ chờ rỗng`);
};

test("ZC40 lần 5 · DB đứt giữa lượt, ở trang thứ ba trên năm → mở đủ 5 trang, thoát 4, bản thu vào sổ chờ; lượt sau đủ 5 số", { timeout: 60_000 }, async () => {
  await lamMoi([21, 22, 23, 24, 25]);
  const r = await chayLuot([21, 22, 23, 24, 25].map(tinCoNut), { luc: "trang", thu: 3 });
  assert.equal(r.daCat, 1, "kết nối phải bị cắt đúng một lần");
  assert.deepEqual([r.thoatMa, r.loi], [[4], null], r.dong.join("\n"));
  assert.equal(r.soTrangMo, 5, "vẫn mở đủ 5 trang");
  assert.equal(await soTrongDb(), 0, "chưa số nào vào DB");
  assert.equal(docSoCho().length, 1, "bản thu nằm trong sổ chờ");
  await luotLanh(5, "đứt lúc mở trang");
});

test("ZC40 lần 5 · DB đứt giữa lúc nạp cuối lượt, sau số thứ hai trên năm → thoát 4, bản thu còn trong sổ; lượt sau đủ 5 số, một bản thu", { timeout: 60_000 }, async () => {
  await lamMoi([31, 32, 33, 34, 35]);
  const r = await chayLuot([31, 32, 33, 34, 35].map(tinCoNut), { luc: "nap", thu: 2 });
  assert.equal(r.daCat, 1, "kết nối phải bị cắt đúng một lần");
  assert.deepEqual([r.thoatMa, r.loi], [[4], null], r.dong.join("\n"));
  assert.equal(await soTrongDb(), 2, "hai số đã vào trước khi đứt");
  assert.equal(docSoCho().length, 1, "bản thu còn trong sổ chờ");
  await luotLanh(5, "đứt lúc nạp cuối lượt");
  assert.equal(await demBanThu(), 1, "vẫn một bản thu");
});

test("ZC40 lần 5 · DB đứt giữa lúc nạp bù đầu lượt, sổ có hai bản → lượt hỏng, 0 trang mở, cả hai bản còn trong sổ; lượt sau đủ 11 số", { timeout: 60_000 }, async () => {
  await lamMoi([41, 42, 43, 44, 45, 46, 47, 48]);
  await batKhoaNap();
  assert.deepEqual((await chayLuot([41, 42, 43, 44, 45, 46, 47, 48].map(tinCoNut), {})).thoatMa, [4], "bản thứ nhất nạp hỏng");
  const c = new pg.Client({ connectionString: DATABASE_URL });
  await c.connect();
  await gieoHangViec(c, [51, 52, 53]);
  await c.end();
  await new Promise((x) => setTimeout(x, 1100)); // tên bản thu chính xác tới giây
  assert.deepEqual((await chayLuot([51, 52, 53].map(tinCoNut), {})).thoatMa, [4], "bản thứ hai nạp hỏng");
  assert.equal(docSoCho().length, 2, "sổ có hai bản chờ");
  await moKhoaNap();
  const r = await chayLuot([], { luc: "nap", thu: 2 });
  assert.equal(r.daCat, 1, "kết nối phải bị cắt đúng một lần");
  assert.ok(![0, 2].includes(maRa(r)), `lượt phải hỏng mà không phải bị chặn — nhận ${maRa(r)}`);
  assert.equal(r.soTrangMo, 0, "không mở trang");
  assert.equal(docSoCho().length, 2, "cả hai bản còn trong sổ");
  await luotLanh(11, "đứt lúc nạp bù");
  assert.equal(await demBanThu(), 2, "đúng hai bản thu");
});

test("ZC40 lần 5 · DB đứt đúng câu đối chiếu cuối lượt → lượt vẫn xong mã 0, số đã vào đủ", { timeout: 60_000 }, async () => {
  await lamMoi([61, 62]);
  const r = await chayLuot([61, 62].map(tinCoNut), { luc: "doi-chieu" });
  assert.equal(r.daCat, 1, "kết nối phụ phải bị cắt đúng một lần");
  assert.deepEqual([r.thoatMa, r.loi], [[0], null], r.dong.join("\n"));
  assert.ok(r.dong.some((d) => d.startsWith("[đối chiếu] lỗi:")), "log nói đối chiếu lỗi");
  assert.equal(await soTrongDb(), 2, "đủ 2 số");
  assert.deepEqual(docSoCho(), [], "sổ chờ rỗng");
});
