// node --test scripts/so-thu-cu.test.mjs — BT34 dựng lại số thu của ngày trước C2 (hồ sơ bieu-do-chuan-dau-ra-theo-ngay, E5). Thế giới thử dùng chung với BT21 và C2.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, mkdirSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import path from "node:path";

import { docNhip, lietKe } from "./chuan-dau-ra/ban-thu.mjs";
import { ngayVn } from "./chuan-dau-ra/xet.mjs";
import { TEN_KIEM as KIEM_C2, chuoiNgay, docDong } from "./chuan-dau-ra/dong-ngay.mjs";
import { DB_URL, KHO_DIR, NOW, REPO, SO, TAM, TEN, db, ghiBan, iso, test, theGioi } from "./chuan-dau-ra/fixtures/the-gioi-thu.mjs";
import { SO_NGAY, TEN_KIEM, gopNgay } from "./so-thu-cu.mjs";

const NGAY = 864e5, H = 3600e3;
const LENH = path.join(REPO, "scripts/so-thu-cu.mjs");
const MA = SO.map((r) => r.code);
/** 12:00 giờ VN của ngày cách hôm nay k ngày. */
const trua = (k) => Date.parse(`${ngayVn(NOW - k * NGAY)}T12:00:00+07:00`);

/** Kho 70 ngày: mỗi nguồn mỗi ngày trọn một lượt, riêng S06 hai lượt; số mục riêng cho từng ngày. Trả { w, dap }: đáp án viết trước. */
async function kho70() {
  const w = await theGioi();
  await db.query(`CREATE TABLE "${w.s}".dq_check_results (LIKE public.dq_check_results INCLUDING ALL)`);
  rmSync(path.join(w.goc, KHO_DIR.chinh), { recursive: true }); // kho của thế giới gốc nằm trong hôm nay, dựng lại cho sạch
  mkdirSync(path.join(w.goc, KHO_DIR.chinh), { recursive: true });
  const dap = {};
  MA.forEach((code, j) => {
    dap[code] = {};
    for (let k = 70; k >= 1; k--) {
      const n = j + (k % 5) + 1, day = ngayVn(NOW - k * NGAY);
      ghiBan(w.goc, code, trua(k), { n });
      dap[code][day] = { day, runs: 1, items: n, snapshots: 1, unreadable: 0 };
      if (code === "S06") { ghiBan(w.goc, code, trua(k) + 5 * H, { n: 2 }); Object.assign(dap[code][day], { runs: 2, items: n + 2, snapshots: 2 }); }
    }
  });
  return { w, dap };
}
const chay = (w, args = [], { lenh = LENH, env = {} } = {}) => {
  const r = spawnSync(process.execPath, [lenh, "--goc", w.goc, "--now", iso(NOW), ...args], { encoding: "utf8", timeout: 60e3, env: { ...process.env, DATABASE_URL: DB_URL, PGOPTIONS: `-c search_path=${w.s}`, ...env } });
  return { ma: r.status, out: r.stdout, err: r.stderr };
};
const doc = async (w) => (await db.query(`SELECT * FROM "${w.s}".dq_check_results WHERE check_name = $1 ORDER BY entity, id`, [TEN_KIEM])).rows.map((r) => ({ ...r, d: JSON.parse(r.detail) }));
const bamKhac = async (w) => (await db.query(`SELECT md5(coalesce(string_agg(t::text, '|' ORDER BY id), '')) AS b, count(*)::int AS n FROM "${w.s}".dq_check_results t WHERE check_name <> $1`, [TEN_KIEM])).rows[0];
const banCua = (w, code) => lietKe(path.join(w.goc, KHO_DIR.chinh), { now: NOW }).filter((b) => b.source === TEN[code]);

test("BT34-AC-5/dung-so mỗi nguồn đang thu một dòng 60 ngày, số bằng đáp án viết trước và bằng hàm gộp của BT21 trên bảy ngày cuối", async () => {
  const { w, dap } = await kho70();
  const r = chay(w);
  assert.equal(r.ma, 0, r.err);
  const dong = await doc(w);
  assert.deepEqual(dong.map((d) => d.entity), MA);
  for (const d of dong) {
    assert.equal(d.status, "pass");
    assert.equal(d.d.days.length, SO_NGAY);
    assert.deepEqual(d.d.days, Object.values(dap[d.entity]).slice(-SO_NGAY), d.entity);
    const bt21 = docNhip(banCua(w, d.entity), { now: NOW }).days.slice(0, 6);
    assert.deepEqual(d.d.days.slice(-6).map(({ unreadable, ...x }) => x), bt21, `${d.entity}: lệch với hàm của BT21`);
  }
  for (const c of MA) assert.ok(!r.out.includes(TEN[c]), "đầu ra không mang tên nguồn");
});

test("BT34-AC-5/ban-hong một bản hỏng trong hai mươi thì giữ tổng phần đọc được; mọi bản hỏng thì items null; nguồn mới không có ngày trước bản đầu", async () => {
  const w = { goc: mkdtempSync(path.join(TAM, "hong-")) };
  mkdirSync(path.join(w.goc, KHO_DIR.chinh), { recursive: true });
  for (let i = 0; i < 20; i++) { const dir = ghiBan(w.goc, "S06", trua(2) + i * 10 * 60e3, { n: 3 }); if (i === 7) writeFileSync(path.join(dir, "manifest.json"), "{hỏng"); }
  for (const i of [0, 1]) writeFileSync(path.join(ghiBan(w.goc, "S06", trua(1) + i * H * 2, { n: 3 }), "manifest.json"), "{hỏng");
  const days = gopNgay(banCua(w, "S06"), { now: NOW });
  assert.deepEqual(days, [
    { day: ngayVn(NOW - 2 * NGAY), runs: 1, items: 57, snapshots: 20, unreadable: 1 },
    { day: ngayVn(NOW - NGAY), runs: 2, items: null, snapshots: 2, unreadable: 2 },
  ]);
  assert.deepEqual(gopNgay([], { now: NOW }), []);
});

test("BT34-AC-5/chay-lai chạy hai lần vẫn một dòng mỗi nguồn, dòng của kiểm khác và chuỗi ngày của C2 không đổi; --thu không ghi; nguồn tạm dừng không có dòng", async () => {
  const { w } = await kho70();
  for (const [ten, e] of [[KIEM_C2, "S03"], ["kho-luot-thu", "S08"]]) await db.query(`INSERT INTO "${w.s}".dq_check_results (checked_at, check_name, entity, status, detail) VALUES ($1,$2,$3,'pass',$4)`,
    [iso(NOW - NGAY), ten, e, JSON.stringify({ version: 1, day: ngayVn(NOW - NGAY), measured_at: iso(NOW - NGAY), cells: Object.fromEntries(["shape", "freshness", "completeness", "pacing"].map((o) => [o, { verdict: "dat" }])) })]);
  await db.query(`UPDATE "${w.s}".source_registry SET status = 'paused', reason = 'x' WHERE code = 'S10'`);
  const cu = await bamKhac(w);
  const chuoi = async () => { await db.query(`SET search_path TO "${w.s}"`); try { return chuoiNgay(await docDong(db), "S03", ngayVn(NOW)); } finally { await db.query("RESET search_path"); } };
  const chuoiCu = await chuoi();
  assert.equal(chuoiCu.ngay, 1);
  const thu = chay(w, ["--thu"]);
  assert.equal(thu.ma, 0, thu.err);
  assert.match(thu.out, /^S01 {2}60 ngày từ .*\n[\s\S]*chạy thử, không ghi gì\n$/);
  assert.equal((await doc(w)).length, 0, "--thu không ghi");
  for (const lan of [1, 2]) {
    assert.equal(chay(w).ma, 0);
    assert.deepEqual((await doc(w)).map((d) => d.entity), MA.filter((m) => m !== "S10"), `lần ${lan}`);
  }
  assert.deepEqual(await bamKhac(w), cu);
  assert.deepEqual(await chuoi(), chuoiCu);
});

test("BT34-AC-5/dut-giua chết giữa lúc ghi thì dòng cũ còn nguyên; --now để ghi bị từ chối trên DB không phải DB thử", async () => {
  const { w } = await kho70();
  assert.equal(chay(w).ma, 0);
  const cu = await doc(w);
  await db.query(`ALTER TABLE "${w.s}".dq_check_results ADD CONSTRAINT bt34_chan CHECK (NOT (check_name = '${TEN_KIEM}' AND entity = 'S08' AND id > ${cu.at(-1).id}))`);
  const r = chay(w);
  assert.equal(r.ma, 1);
  assert.match(r.err, /^so-thu-cu: không ghi được dòng \(23514\)\n$/);
  assert.deepEqual(await doc(w), cu);
  // chiều đỏ: bản sao bỏ giao dịch thì mất dòng cũ
  const t = mkdtempSync(path.join(TAM, "pha-"));
  mkdirSync(path.join(t, "scripts"));
  for (const x of readdirSync(path.join(REPO, "scripts"))) if (x !== "so-thu-cu.mjs") symlinkSync(path.join(REPO, "scripts", x), path.join(t, "scripts", x));
  for (const d of ["pipeline", "app", "collector"]) symlinkSync(path.join(REPO, d), path.join(t, d));
  cpSync(LENH, path.join(t, "scripts/so-thu-cu.mjs"));
  const { readFileSync } = await import("node:fs");
  const src = readFileSync(LENH, "utf8");
  assert.equal(src.split('c.query("BEGIN")').length, 2);
  writeFileSync(path.join(t, "scripts/so-thu-cu.mjs"), src.replace('c.query("BEGIN")', 'c.query("SELECT 1")'));
  assert.equal(chay(w, [], { lenh: path.join(t, "scripts/so-thu-cu.mjs") }).ma, 1);
  assert.notDeepEqual((await doc(w)).map((d) => d.id), cu.map((d) => d.id), "bản sao bỏ giao dịch phải làm mất dòng cũ để ca trên đỏ");

  const tuChoi = chay(w, [], { env: { DATABASE_URL: ["postgres:/", ["x:x", "127.0.0.1:1"].join("@"), "oneinvest"].join("/") } });
  assert.deepEqual([tuChoi.ma, tuChoi.err], [2, "so-thu-cu: không ghi số của giờ khác: --now chỉ dùng với --thu\n"]);
});
