// transform-zalo-loai-tin-doi-chieu.test.mjs — hồ sơ _acceptance/s03-nhan-loai-tin-rong (RM1), lớp đối chiếu: AC-7, AC-9
// trên DB máy thu và AC-10 (lát nhãn phân tầng). Mọi ca DB chạy trong BEGIN … ROLLBACK, chỉ in số — không in chữ bài thật.
// Bài mồi (Yêu cầu, ma trận phân tầng) là câu viết tay theo dạng tin thật, không chép bài thật.
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import pg from "pg";

import { chonMauPhanTang, layMau, LAT_PHAN_TANG } from "../label-sample.mjs";
import { moGiaoDichGiuKhoa, napPhatBieu } from "../lib/nap-045.mjs";
import { loadStgPosts } from "../lib/test-posts.mjs";
import { parsePost, runTransformZalo, tangLoai } from "../transform-zalo.mjs";
import { chuDocS03 } from "../transform-zalo.mjs"; // PL46: bộ đếm SLT-DC-7 đọc cùng chữ NFKC với transform

const PIPE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DB_URL = process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest";
const MIG_044 = readFileSync(path.join(PIPE, "../db/migrations/044_nap_lai_khong_xoa.sql"), "utf8");
const SNAP = "hanoi__zalo-agent__2099-03-03T000000";
const TANGS = LAT_PHAN_TANG["s03-loai-tin"];

/** Bản chép tạm của một tệp pipeline/ (import tương đối trỏ về pipeline/), đổi từng cặp [cũ, mới]. */
async function banDot(tep, thay) {
  let src = readFileSync(path.join(PIPE, tep), "utf8");
  for (const [a, b] of thay) {
    assert.ok(src.includes(a), `chỗ đột biến không còn trong ${tep}: ${a}`);
    src = src.replace(a, b);
  }
  src = src.replace(/from "\.\/([^"]+)"/g, (_m, rel) => `from ${JSON.stringify(pathToFileURL(path.join(PIPE, rel)).href)}`);
  const dir = mkdtempSync(path.join(PIPE, "scripts", ".slt-dc-dot-"));
  const f = path.join(dir, tep);
  writeFileSync(f, src);
  try {
    return await import(pathToFileURL(f).href);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

// ---- AC-10 thuần: 60 bài viết tay, 20/20/20 ba tầng ----
const LO_60 = Array.from({ length: 60 }, (_, i) => ({
  post_id: `slt_dc_${String(i).padStart(2, "0")}`,
  text: `Căn mẫu số ${i} — ${["2PN", "3PN", "Studio"][i % 3]} ${50 + i}m2 tầng ${i % 30}`,
}));
const TANG_60 = new Map(LO_60.map((p, i) => [p.post_id, TANGS[Math.floor(i / 20)]]));

/** Số bài chọn theo tầng thật. */
const demTang = (chon, tang, idCua = (r) => r.ref_id) => {
  const d = Object.fromEntries(TANGS.map((t) => [t, 0]));
  for (const r of chon) d[tang.get(idCua(r))]++;
  return d;
};

/** Năm seed: mẫu không phân tầng có thể trúng 4/4/4 ở một seed do may (≈ 8%), không trúng cả năm. */
const SEEDS_10 = ["slt-ac-10", "a", "b", "c", "d"];
function kiemPhanTang(mod, ten) {
  for (const seed of SEEDS_10) {
    const { chon } = mod.chonMauPhanTang(LO_60, TANG_60, { n: 12, seed, tangs: TANGS });
    const d = demTang(chon, TANG_60);
    assert.deepEqual(d, { "chu-bai": 4, "moi-nhan": 4, "van-bo": 4 }, `${ten}: mẫu không phân tầng (seed ${seed}) — ${JSON.stringify(d)}`);
  }
}

describe("SLT-AC-10 lát nhãn phân tầng (thuần)", () => {
  test("SLT-AC-10 60 bài 20/20/20, n=12 → 4/4/4 ở năm seed; cùng seed cùng kết quả, seed khác khác", () => {
    kiemPhanTang({ chonMauPhanTang }, "SLT-AC-10");
    const a = chonMauPhanTang(LO_60, TANG_60, { n: 12, seed: "slt-ac-10", tangs: TANGS }).chon.map((r) => r.ref_id);
    const b = chonMauPhanTang([...LO_60].reverse(), TANG_60, { n: 12, seed: "slt-ac-10", tangs: TANGS }).chon.map((r) => r.ref_id);
    const c = chonMauPhanTang(LO_60, TANG_60, { n: 12, seed: "seed-khac", tangs: TANGS }).chon.map((r) => r.ref_id);
    assert.deepEqual(a, b, "SLT-AC-10: cùng seed, đổi thứ tự đầu vào mà mẫu đổi");
    assert.notDeepEqual(a, c, "SLT-AC-10: seed khác mà mẫu y hệt");
  });
  test("chiều đỏ SLT-AC-10: bản đột biến bỏ phân tầng (một kho chung) → đỏ ghim «SLT-AC-10 mẫu không phân tầng»", async () => {
    const mod = await banDot("label-sample.mjs", [
      ["    theoTang.get(tang.get(p.post_id))?.push(p);", "    theoTang.get(tangs[0]).push(p);"],
      ["    const can = Math.floor(n / tangs.length) + (i < n % tangs.length ? 1 : 0);", "    const can = i === 0 ? n : 0;"],
    ]);
    assert.throws(() => kiemPhanTang(mod, "SLT-AC-10"), /SLT-AC-10: mẫu không phân tầng/);
  });
});

// ---- AC-9 thuần: sàn giá bán của bài suy loại ----
const SAN_GIA = [
  { text: "Căn 2PN 70m2 giá 5.000.000", mucDich: "sale" },
  { text: "Căn 2PN 70m2 giá 7.000.000 LH", mucDich: "sale" },
  { text: "Căn 2PN 70m2 0,25 tỷ sổ hồng", mucDich: "ca-hai" },
];
function kiemSanGia(mod) {
  const lech = SAN_GIA.map((o) => ({ ...o, r: mod.suyLoai(mod.parsePost(o.text), o.text, o.mucDich) }))
    .filter((o) => o.r.kind !== null).map((o) => `«${o.text}» → ${o.r.kind}/${o.r.nguon}`);
  if (lech.length) assert.fail(`SLT-AC-9 bán dưới 300 triệu: ${lech.join(" · ")}`);
}
describe("SLT-AC-9 sàn giá bán (thuần)", () => {
  test("SLT-AC-9 bài suy ra bán mà giá < 300 triệu giữ rỗng (nhóm bán, tín hiệu chữ)", async () => {
    kiemSanGia(await import("../transform-zalo.mjs"));
  });
  test("chiều đỏ SLT-AC-9: bản đột biến bỏ sàn giá → ô «5.000.000» đỏ ghim «SLT-AC-9 bán dưới 300 triệu»", async () => {
    const mod = await banDot("transform-zalo.mjs", [
      ["    if (pr.priceVnd != null && pr.priceVnd < GIA_BAN_SAN) return { kind: null, nguon: \"bo\" };\n", ""],
      ["    if (mucDich === KIND.sale && pr.priceVnd != null && pr.priceVnd < GIA_BAN_SAN) return { kind: null, nguon: \"bo\" };\n", ""],
    ]);
    assert.throws(() => kiemSanGia(mod), /SLT-AC-9 bán dưới 300 triệu: .*5\.000\.000/);
  });
});

// ---- DB của lượt (db-thu.sh) hay DB máy thu: BEGIN … ROLLBACK ----
// Giao dịch mở bằng moGiaoDichGiuKhoa (lib/nap-045.mjs): hết trần ca thì phiên bị cắt, 33033 nhả ngay; transaction_timeout là
// lưới phía máy chủ (hồ sơ slt-dc-cham-va-giu-khoa-33033). Đo 20/11 trước hồ sơ: ca 10 chờ ca 7/9 đã hết trần 24′.
async function withTx(fn, { signal, tranGiay } = {}) {
  const { c, dong } = await moGiaoDichGiuKhoa(pg, DB_URL, { signal, tranGiay });
  try {
    if (!(await c.query(`SELECT to_regclass('sale_offer_records') IS NOT NULL AS ok`)).rows[0].ok) await c.query(MIG_044);
    await napPhatBieu(c);
    await c.query(
      `INSERT INTO airbnb_snapshots (snapshot_id, city, source, manifest) VALUES ($1, 'hanoi', 'zalo-agent', '{}')
       ON CONFLICT (snapshot_id) DO NOTHING`, [SNAP]);
    return await fn(c);
  } finally {
    await dong();
  }
}

/** Lưới phía máy chủ của giao dịch ĐANG MỞ `c`: transaction_timeout phải bằng trần ca + 30 s (gọi trong chính ca 7/9, ca 10). */
async function kiemLuoi(c, tranGiay, ten) {
  const v = (await c.query("SHOW transaction_timeout")).rows[0].transaction_timeout;
  console.log(`SLT-DC-KHOA lưới máy chủ (${ten}): trần ${tranGiay} s → transaction_timeout ${v}`);
  if (v !== `${tranGiay + 30}s`) throw new Error(`SLT-DC-KHOA lưới máy chủ lệch (${ten}): trần ${tranGiay} s mà transaction_timeout ${v}`);
}

/** Khoá 33033 có rảnh trong `giay` giây không (thử từ một kết nối riêng, mỗi 200 ms). */
async function khoaRanhTrong(giay) {
  const k = new pg.Client({ connectionString: DB_URL });
  await k.connect();
  try {
    const het = Date.now() + giay * 1000;
    do {
      await k.query("BEGIN");
      const { rows } = await k.query("SELECT pg_try_advisory_xact_lock(33033) AS ok");
      await k.query("ROLLBACK");
      if (rows[0].ok) return true;
      await new Promise((r) => setTimeout(r, 200));
    } while (Date.now() < het);
    return false;
  } finally { await k.end(); }
}

/** Mở withTx giữ 33033 rồi ngủ 7 s; huỷ `signal` sau khi khoá đã giữ; báo khoá có rảnh trong 5 s không. */
async function kiemNhaKhoa(truyenSignal) {
  const ac = new AbortController();
  let daGiu;
  const giu = new Promise((r) => { daGiu = r; });
  const chay = withTx(async (c) => { daGiu(); await c.query("SELECT pg_sleep(7)"); },
    { signal: truyenSignal ? ac.signal : undefined, tranGiay: 60 }).catch((e) => e);
  await giu;
  ac.abort();
  const ranh = await khoaRanhTrong(5);
  const loi = await chay; // bản lành: câu ngủ bị cắt (lỗi); bản phá: ngủ hết 7 s rồi ROLLBACK
  if (!ranh) throw new Error("SLT-DC-KHOA 33033 vẫn bị giữ 5 s sau khi ca hết trần");
  return loi;
}

/** Chạy một tệp test tạm có ca trần 2 s ngủ 12 s trong giao dịch giữ 33033 (node:test tự hết trần, không abort tay); trả số
 * giây từ lúc ca hết trần tới khi 33033 rảnh, hoặc null nếu 8 s sau vẫn bị giữ. `truyenSignal=false` là bản trước hồ sơ. */
async function doHetTranThat(truyenSignal) {
  const dir = mkdtempSync(path.join(PIPE, "scripts", ".slt-dc-khoa-"));
  const f = path.join(dir, "khoa.test.mjs");
  const nap = pathToFileURL(path.join(PIPE, "lib/nap-045.mjs")).href;
  writeFileSync(f, `import { test } from "node:test";
import pg from ${JSON.stringify(createRequire(path.join(PIPE, "package.json")).resolve("pg"))};
import { moGiaoDichGiuKhoa } from ${JSON.stringify(nap)};
test("ca trần 2 s", { timeout: 2000 }, async (t) => {
  const { c, dong } = await moGiaoDichGiuKhoa(pg.default ?? pg, process.env.DATABASE_URL, ${truyenSignal ? "{ signal: t.signal, tranGiay: 2 }" : "{}"});
  try { await c.query("SELECT pg_sleep(12)"); } finally { await dong(); }
});
`);
  // Bỏ NODE_TEST_CONTEXT của bộ chạy cha: còn biến này thì `node --test` con chờ giao thức của cha, không chạy ca.
  const { NODE_TEST_CONTEXT: _bo, ...env } = process.env;
  const con = spawn(process.execPath, ["--test", f], { env: { ...env, DATABASE_URL: DB_URL }, stdio: "ignore" });
  try {
    // chờ khoá bị giữ (ca đã vào giao dịch), rồi đo từ mốc hết trần
    const t0 = Date.now();
    while (await khoaRanhTrong(0)) { if (Date.now() - t0 > 15_000) throw new Error("SLT-DC-KHOA tệp tạm không giữ được 33033"); await new Promise((r) => setTimeout(r, 100)); }
    const mocGiu = Date.now();
    await new Promise((r) => setTimeout(r, 2000)); // trần của ca
    return (await khoaRanhTrong(8)) ? (Date.now() - mocGiu - 2000) / 1000 : null;
  } finally {
    con.kill("SIGKILL");
    rmSync(dir, { recursive: true, force: true });
  }
}

describe("SLT-DC-KHOA ca hết trần nhả khoá 33033", () => {
  test(`SLT-DC-KHOA hết trần thật (node:test tự huỷ, ${process.version}) → 33033 rảnh trong 8 s`, { timeout: 60_000 }, async () => {
    const giay = await doHetTranThat(true);
    assert.ok(giay !== null, "SLT-DC-KHOA hết trần thật: 33033 vẫn bị giữ 8 s sau khi ca hết trần");
    console.log(`SLT-DC-KHOA hết trần thật: 33033 rảnh sau ${giay.toFixed(1)} s`);
  });
  test("chiều đỏ SLT-DC-KHOA hết trần thật: không truyền signal → 33033 vẫn bị giữ", { timeout: 60_000 }, async () => {
    assert.equal(await doHetTranThat(false), null, "SLT-DC-KHOA chiều đỏ: bản không signal mà khoá vẫn rảnh — thước không phân biệt");
  });
  test("chiều đỏ SLT-DC-KHOA lưới máy chủ: giao dịch mở không khai trần → kiemLuoi đỏ ghim «SLT-DC-KHOA lưới máy chủ lệch»", { timeout: 60_000 }, async () => {
    const { c, dong } = await moGiaoDichGiuKhoa(pg, DB_URL, {});
    try { await assert.rejects(() => kiemLuoi(c, TRAN_79 / 1000, "bản không khai trần"), /SLT-DC-KHOA lưới máy chủ lệch/); }
    finally { await dong(); }
  });
  test("SLT-DC-KHOA huỷ signal của ca → khoá 33033 rảnh trong 5 s, câu đang chạy bị cắt", { timeout: 60_000 }, async () => {
    const loi = await kiemNhaKhoa(true);
    assert.ok(loi instanceof Error, "SLT-DC-KHOA đối chứng: câu ngủ của ca không bị cắt");
  });
  test("chiều đỏ SLT-DC-KHOA: không truyền signal (như trước hồ sơ) → đỏ ghim «SLT-DC-KHOA 33033 vẫn bị giữ»", { timeout: 60_000 }, async () => {
    await assert.rejects(() => kiemNhaKhoa(false), /SLT-DC-KHOA 33033 vẫn bị giữ/);
  });
});

/** Tập Yêu cầu mẫu viết tay: có giá, PN, có cả tín hiệu bán — vẫn không được thành tin rao. */
const YEU_CAU_MAU = [
  "Khách sale xem liền căn 2PN 70m2 tầm 3,2 tỷ, ai có gửi em",
  "Kháh xem liền 2PN 68m2 TC 2.7tỷ sổ hồng",
  "Khách em đang ở Vin xem liền 2PN 6,5tr",
  "Khách e tìm 1pn 45m2 5,5tr",
  "cần mua 2PN 72m2 3 tỷ thu về",
  "cần thuê studio 30m2 6tr",
  "anh chị có căn gửi em 2PN 65m2 10tr",
  "tìm căn 3PN 95m2 dưới 5 tỷ",
];

async function chenYeuCau(c) {
  const ids = [];
  for (const [i, text] of YEU_CAU_MAU.entries()) {
    const post_id = `t_slt_dc_yc_${process.pid}_${i}`;
    await c.query(
      `INSERT INTO stg_zalo_posts (post_id, snapshot_id, agent_id, group_name, conversation_id, text, posted_at)
       VALUES ($1, $2, 'openclaw-hook', 'Nhóm mồi Yêu cầu SLT', 'slt-dc-nhom-yc', $3, '2026-10-30T08:00:00Z')`,
      [post_id, SNAP, text]);
    ids.push(post_id);
  }
  return ids;
}

/** Mồi đối chứng dương cho bộ đếm «thuê từ 1 tỷ»: bài chữ bài «cho thuê» giá tỷ — parsePost gán rent_lt ở cả hai lượt. */
async function chenThueTy(c) {
  await c.query(
    `INSERT INTO stg_zalo_posts (post_id, snapshot_id, agent_id, group_name, conversation_id, text, posted_at)
     VALUES ($1, $2, 'openclaw-hook', 'Nhóm mồi thuê tỷ SLT', 'slt-dc-nhom-ty', $3, '2026-10-30T08:00:00Z')`,
    [`t_slt_dc_ty_${process.pid}`, SNAP, "Cho thuê căn hộ 2PN 70m2 giá 3 tỷ/tháng"]);
}

/** Chạy transform im lặng (log transform chỉ là số, nhưng dài) — trả kết quả. */
async function chayIm(c, opts) {
  const log = console.log;
  console.log = () => {};
  try { return await runTransformZalo(c, opts); } finally { console.log = log; }
}

const demS03 = async (c) => (await c.query(
  `SELECT count(*) FILTER (WHERE kind = 'sale')::int AS ban,
          count(*) FILTER (WHERE kind = 'sale' AND price_vnd < 3e8)::int AS ban_duoi_300tr
     FROM sale_offers WHERE source = 'S03'`)).rows[0];

/** Số tin S03 mà mọi bài đều thuộc tập `chi` — `bang` là view sống hay bảng bản ghi (gồm tin đã rút). */
const demChiGom = async (c, bang, chi) => (await c.query(
  `SELECT count(*)::int AS n FROM ${bang} WHERE source = 'S03' AND post_ids <@ $1::text[]`, [[...chi]])).rows[0].n;

/**
 * Nhóm gộp ≥ 2 bài có số phòng ngủ hay diện tích không khớp (đọc lại bằng parsePost). `lech`: hai giá trị cùng có mà khác nhau.
 * `chiVang`: chỉ khác ở chỗ có bài không ghi — GT6 (doi-gia-cung-can) đã ký cho gộp khi một bên vắng, GT17 bật trên máy thu 26/12.
 */
function demNhomLech(nhom, chuCua) {
  let lech = 0, chiVang = 0;
  for (const ids of nhom) {
    const pn = new Set(), dt = new Set();
    for (const id of ids) {
      const t = chuCua.get(id);
      if (t === undefined) continue;
      const pr = parsePost(t);
      pn.add(pr.bedrooms ?? null);
      dt.add(pr.areaM2 ?? null);
    }
    const co = (s) => s.size - (s.has(null) ? 1 : 0);
    if (co(pn) > 1 || co(dt) > 1) lech++;
    else if (pn.size > 1 || dt.size > 1) chiVang++;
  }
  return { lech, chiVang };
}

// Trần ca theo thời gian đo (20/11, DB của lượt, sau khi bỏ câu rút bậc hai): máy yên ca 7/9 232 s, ca 10 24 s, cả tệp 278 s;
// máy đang chạy lượt chấm song song ca 7/9 337 s, ca 10 52 s. Trần ≈ 1,4–2 lần số đo khi có tải. Hết trần thì withTx cắt phiên
// của ca: khoá 33033 không bị giữ quá trần (hồ sơ slt-dc-cham-va-giu-khoa-33033).
// 24/11, máy thu mới (chậm hơn máy cũ ~1,5 lần): chạy riêng tệp ca 7/9 426,6 s và 415,4 s, trong pipeline_a dưới tải vượt 480 s
// → nới trần ca 7/9 lên 900 s (GS, sổ quyết định NK1 so-nguon-kho-khai-bao). Ca 10 và các ca trần 2 s/60 s giữ nguyên.
// 10/12, đo trên nhật ký sẵn có: Mac mini ca 7/9 đứng ở 79–98 % trần 900 s từ 30/11 (662–886 s), chạm trần mọi lượt ngày 10/12
// (HT45 hai lượt, LNK, HT63); lượt 13:16Z xong hai lượt transform đầu thì hết trần, ước cần ~1250 s ở 391k bài; M5 336–391 s.
// → nới trần ca 7/9 lên 1800 s (≈ 1,4 lần số đo; transaction_timeout theo cùng: trần + 30 s). GS phán 10/12 trong HT63 (#739),
// đổi phép đo đã ký của hồ sơ khác — chờ Mạnh duyệt ở Cổng Bằng chứng (sổ test-suite-db-thu).
// 21/12, ca 10 trên bản chép DB máy thu (~145k bài S03), chạy riêng ca: Mac mini 126,4 s ở nhánh NG5 và 127,7 s ở main a88121cd3; trong
// lượt pipeline_that 124,0 s — hết trần 120 s dù mọi số đếm khớp. M5 bảy lượt từ 20/12: 68,6–97,7 s, đều xanh.
// → nới trần ca 10 lên 240 s (≈ 1,9 lần số đo có tải; transaction_timeout theo cùng: trần + 30 s). GS phán 21/12 trong NG5, đổi phép
// đo đã ký của slt-dc-cham-va-giu-khoa-33033 — chờ Mạnh duyệt ở Cổng Bằng chứng (sổ danh-ba-nguoi-len-cloud).
// HT72 (pipeline-that-chia-phan AC-7, Mạnh duyệt 22/12): 2.700 s = 1,5 lần số cao nhất đã đo (1.782 s Mac mini; 1.511 s M5 chia ba phần).
const TRAN_79 = 2_700_000;
const TRAN_10 = 240_000;

describe("SLT-DC đối chiếu trên DB máy thu (ROLLBACK)", () => {
  test("SLT-DC-7, SLT-DC-9: tắt rồi bật suy loại, rồi tắt lại — cùng một transaction", { timeout: TRAN_79 }, async (t) => {
    await withTx(async (c) => {
      await kiemLuoi(c, TRAN_79 / 1000, "ca 7/9");
      const ycIds = await chenYeuCau(c);
      await chenThueTy(c);
      const { posts } = await loadStgPosts(c, "zalo");
      const tang = tangLoai(posts);
      const moiNhan = new Set([...tang].filter(([, v]) => v === "moi-nhan").map(([k]) => k));

      const kqTat = await chayIm(c, { suyLoaiTin: false });
      const tat = await demS03(c);
      const kq = await chayIm(c, { suyLoaiTin: true });
      const bat = await demS03(c);
      console.log(`SLT-DC-9 tắt ${JSON.stringify(tat)} · bật ${JSON.stringify(bat)} · nguồn ${JSON.stringify(kq.nguonLoai)}`);

      await t.test("SLT-DC-9 tin bán S03 tăng ≥ 30%, thuê ≥ 1 tỷ và bán < 300 triệu không tăng", () => {
        assert.ok(bat.ban >= Math.ceil(tat.ban * 1.3), `SLT-DC-9 tin bán tăng chưa đủ 30%: ${tat.ban} → ${bat.ban}`);
        // Thuê từ 1 tỷ bị bước giá phi lý gạt trước khi ghi tin — đếm ở bộ đếm của bước ấy (trước lọc), không ở sale_offers.
        const tyTat = kqTat.loaiGiaPhiLy["thue-tu-1-ty"], tyBat = kq.loaiGiaPhiLy["thue-tu-1-ty"];
        console.log(`SLT-DC-9 thuê từ 1 tỷ (trước lọc giá phi lý): tắt ${tyTat} · bật ${tyBat}`);
        assert.ok(tyTat >= 1, "SLT-DC-9 đối chứng dương: mồi «cho thuê … 3 tỷ/tháng» không vào bộ đếm thuê từ 1 tỷ");
        assert.ok(tyBat <= tyTat, `SLT-DC-9 tin thuê ≥ 1 tỷ tăng: ${tyTat} → ${tyBat}`);
        assert.ok(bat.ban_duoi_300tr <= tat.ban_duoi_300tr, `SLT-DC-9 tin bán < 300 triệu tăng: ${tat.ban_duoi_300tr} → ${bat.ban_duoi_300tr}`);
      });

      await t.test("SLT-DC-9 tập Yêu cầu mẫu không bài nào thành tin", async () => {
        const { rows } = await c.query(
          `SELECT count(*)::int AS n FROM sale_offer_records WHERE post_ids && $1::text[]`, [ycIds]);
        assert.equal(rows[0].n, 0, `SLT-DC-9 Yêu cầu lọt thành tin: ${rows[0].n} tin`);
        for (const id of ycIds) assert.equal(tang.get(id), "van-bo", `SLT-DC-9 tầng của Yêu cầu mẫu ${id} = ${tang.get(id)}`);
      });

      await t.test("SLT-DC-7 nhóm gộp không lẫn bài khác PN hay khác DT", async () => {
        const chuCua = new Map(posts.map((p) => [p.post_id, p.text]));
        // PL46: transform gom theo chữ đọc NFKC — bộ đếm đọc lại PN/DT trên cùng chữ ấy, kẻo bài «𝟐𝐏𝐍» chung tin với «2PN» bị đếm lệch.
        for (const [id, t] of chuCua) chuCua.set(id, chuDocS03(t));
        const { rows } = await c.query(
          `SELECT post_ids FROM sale_offers WHERE source = 'S03' AND cardinality(post_ids) >= 2`);
        const { lech, chiVang } = demNhomLech(rows.map((r) => r.post_ids), chuCua);
        console.log(`SLT-DC-7 nhóm ≥ 2 bài ${rows.length} · lệch ${lech} · chỉ lệch do một bên không ghi ${chiVang}`);
        assert.equal(lech, 0, `SLT-DC-7 có ${lech} nhóm gộp lẫn bài khác PN/DT`);
        // Đối chứng dương: nối hai bài khác PN vào cùng nhóm thì bộ đếm phải thấy.
        const a = posts.find((p) => parsePost(p.text).bedrooms === 2);
        const b = posts.find((p) => parsePost(p.text).bedrooms === 3);
        assert.ok(a && b, "SLT-DC-7 đối chứng: lô không có bài 2PN và 3PN");
        assert.ok(demNhomLech([[a.post_id, b.post_id]], chuCua).lech >= 1, "SLT-DC-7 đối chứng dương: bộ đếm không thấy nhóm lẫn PN");
        // Bài không ghi không phải bài khác, và không che hai bài khác nhau đứng cùng nhóm với nó.
        const tay = new Map([["2pn", "Bán căn 2PN 60m2"], ["3pn", "Bán căn 3PN 60m2"], ["70m", "Bán căn 2PN 70m2"], ["vang", "Bán căn hộ"]]);
        const dem = (...ids) => demNhomLech([ids], tay);
        assert.deepEqual(dem("2pn", "vang"), { lech: 0, chiVang: 1 }, "SLT-DC-7 đối chứng: vắng một bên bị đếm là lệch");
        assert.deepEqual(dem("2pn", "vang", "3pn"), { lech: 1, chiVang: 0 }, "SLT-DC-7 đối chứng: bài vắng che mất 2PN nối 3PN");
        assert.deepEqual(dem("2pn", "vang", "70m"), { lech: 1, chiVang: 0 }, "SLT-DC-7 đối chứng: bài vắng che mất 60 m² nối 70 m²");
      });

      await chayIm(c, { suyLoaiTin: false });
      await t.test("SLT-DC-9 chạy lại với suy loại tắt: tin chỉ gồm bài suy loại đều bị rút", async () => {
        const song = await demChiGom(c, "sale_offers", moiNhan);
        const banGhi = await demChiGom(c, "sale_offer_records", moiNhan);
        console.log(`SLT-DC-9 tin chỉ gồm bài suy loại: còn sống ${song} · bản ghi (gồm đã rút) ${banGhi}`);
        assert.equal(song, 0, `SLT-DC-9 còn ${song} tin sống chỉ gồm bài suy loại`);
        // Đối chứng dương (bỏ đối soát = đọc cả tin đã rút): phải thấy các tin lượt bật đã tạo.
        assert.ok(banGhi >= 1, "SLT-DC-9 đối chứng dương: không tin suy loại nào được tạo ở lượt bật");
      });
    }, { signal: t.signal, tranGiay: TRAN_79 / 1000 });
  });

  test("SLT-DC-10 lát s03-loai-tin: lần một thêm n, lần hai cùng seed thêm 0, --thu thêm 0", { timeout: TRAN_10 }, async (t) => {
    await withTx(async (c) => {
      await kiemLuoi(c, TRAN_10 / 1000, "ca 10");
      const co = { lat: "s03-loai-tin", n: 30, seed: "slt-dc-10", nhom: null, trongGiaoDich: true };
      const { rows } = await c.query(`SELECT count(*)::int AS n FROM eval_label_items WHERE lat = $1`, [co.lat]);
      assert.equal(rows[0].n, 0, "SLT-DC-10 lát s03-loai-tin đã có dòng trên DB — đo lần một không sạch");
      const mot = await layMau(c, { ...co, thu: false });
      const hai = await layMau(c, { ...co, thu: false });
      const thu = await layMau(c, { ...co, thu: true });
      console.log(`SLT-DC-10 lần một ${mot.them} · lần hai ${hai.them} · --thu ${thu.them} · tầng ${JSON.stringify(mot.moiTang)}`);
      assert.equal(mot.them, co.n, `SLT-DC-10 lần một thêm ${mot.them}, cần ${co.n}`);
      assert.equal(hai.them, 0, `SLT-DC-10 lần hai cùng seed thêm ${hai.them}`);
      assert.equal(thu.them, 0, `SLT-DC-10 --thu thêm ${thu.them}`);
      for (const t of TANGS) assert.equal(mot.moiTang[t].chon, co.n / 3, `SLT-DC-10 tầng ${t} chọn ${mot.moiTang[t].chon}`);
    }, { signal: t.signal, tranGiay: TRAN_10 / 1000 });
  });
});
