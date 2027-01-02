// nap-lai-raw-s03.itest.mjs — ZC25, hồ sơ nap-lai-raw-s03-chiu-ngat AC-1…AC-5: nạp lại bài S03 từ bản thu thì không bài nào mất ảnh, dù nạp
// theo thứ tự nào hay bị ngắt ở đâu. Chạy bằng _acceptance/nap-lai-raw-s03-chiu-ngat/probes/db.sh <ca> trong cụm PostGIS dùng một lần
// (db/db-thu.sh --chay-trong). XOÁ bảng bản thu giữa các ca nên chỉ chạy trên DB thử; ZC25_GOC trỏ cây lấy từ commit trước vòng
// (zalo-import-daily.sh, bộ nạp, lệnh tải bù cũ) để so và để dựng chiều đỏ. Kết quả đúng viết tay hoặc đếm thẳng từ tệp, không qua luật gộp.
import assert from "node:assert/strict";
import { mkdirSync, readFileSync, renameSync, rmSync } from "node:fs";
import { basename, join } from "node:path";
import { after, before, test } from "node:test";
import { chotDbThu } from "../lib/db-thu-chot.mjs";

const URL_DB = chotDbThu({ ten: "nap-lai-raw-s03" });
const GOC_CU = process.env.ZC25_GOC;
if (!GOC_CU) { console.error("nap-lai-raw-s03: thiếu ZC25_GOC (cây của commit trước vòng) — chạy qua probes/db.sh"); process.exit(2); }

const pg = (await import("pg")).default;
const { BO_NAP, KHO, MOC_0, chay, chepBoNap, demTuTep, docBanThu, dsBanThu, dungFinalize, dungRoot, lamGia, moc, nap, tam, vietBanBu, vietBanThu } = await import("./gian-nap-lai-raw.mjs");
const c = new pg.Client({ connectionString: URL_DB });
const KHOA = 250102; // khoá tư vấn giữ giao dịch của bộ nạp mở
const nha = tam("zc25-nap"); // mọi bản thu và bản chép của tệp này
const nghi = (ms) => new Promise((r) => setTimeout(r, ms));
async function cho(dieuKien, viec, tran = 60_000) {
  const het = Date.now() + tran;
  for (;;) {
    const v = await dieuKien();
    if (v) return v;
    if (Date.now() > het) throw new Error(`chờ quá ${tran / 1000}s: ${viec}`);
    await nghi(50);
  }
}

before(async () => {
  await c.connect();
  // bộ nạp mang tên ứng dụng zc25-cham dừng ngay sau khi ghi bài, giao dịch còn mở, tới khi nơi gọi nhả khoá
  await c.query(`
    CREATE OR REPLACE FUNCTION zc25_cham() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN PERFORM pg_advisory_xact_lock(${KHOA}); RETURN NULL; END $$;
    DROP TRIGGER IF EXISTS zc25_cham ON stg_zalo_posts;
    CREATE TRIGGER zc25_cham AFTER INSERT OR UPDATE ON stg_zalo_posts FOR EACH ROW
      WHEN (current_setting('application_name') = 'zc25-cham') EXECUTE FUNCTION zc25_cham()`);
});
after(async () => {
  await c.query("DROP TRIGGER IF EXISTS zc25_cham ON stg_zalo_posts; DROP FUNCTION IF EXISTS zc25_cham()").catch(() => {});
  await c.end();
  rmSync(nha, { recursive: true, force: true });
});

const xoaDb = () => c.query("DELETE FROM airbnb_snapshots"); // stg_zalo_posts xoá theo (ON DELETE CASCADE)
const docBai = async () => Object.fromEntries((await c.query("SELECT to_jsonb(p) AS b FROM stg_zalo_posts p ORDER BY post_id")).rows.map((r) => [r.b.post_id, r.b]));
const daNap = async () => (await c.query("SELECT snapshot_id FROM airbnb_snapshots ORDER BY 1")).rows.map((r) => r.snapshot_id);
/** Dấu một danh sách ảnh: «link kq @mốc bản thu», giữ thứ tự. Khác kq hay khác tệp là khác dấu. */
const dau = (ds) => (ds === null || ds === undefined ? null : ds.map((e) => `${e.url} ${e.error ?? (e.sha256 ? "ok" : "ok-khong-bam")} @${moc(e.snapshotId)}`));
const coAnh = (bai) => Object.values(bai).filter((b) => (b.media_files ?? []).some((e) => e.file && !e.error)).map((b) => b.post_id).sort();
const duong = (goc, ten) => join(goc, ten.split("__")[0], ten);
const hoanVi = (ds) => (ds.length <= 1 ? [ds] : ds.flatMap((x, i) => hoanVi([...ds.slice(0, i), ...ds.slice(i + 1)]).map((r) => [x, ...r])));

// ═══ AC-1 ═══
const G = "2026-11-21T190000000"; // bản gốc
const B1 = "2026-11-21T143738670"; // bản bù tên ngày đăng, nhỏ hơn bản gốc
const B2 = "2026-11-25T220000000"; // bản bù tên giờ chạy
const P = "2026-11-22T080000000"; // cặp bản thu thường: P rồi Q, đủ mọi ô «trước × sau»
const Q = "2026-11-23T080000000";
const KQ = ["timeout", "http-404", "ok", "ok-khong-bam"];
/** Viết tay cho từng ô [kết quả ở P][kết quả ở Q]: bản được chọn. */
const CHON = {
  timeout: { timeout: Q, "http-404": Q, ok: Q, "ok-khong-bam": Q },
  "http-404": { timeout: P, "http-404": Q, ok: Q, "ok-khong-bam": Q },
  ok: { timeout: P, "http-404": P, ok: Q, "ok-khong-bam": P },
  "ok-khong-bam": { timeout: P, "http-404": P, ok: Q, "ok-khong-bam": Q },
};

let boAc1;
async function dungAc1() {
  if (boAc1) return boAc1;
  const goc = join(nha, "ac1");
  const loi = (...l) => Object.fromEntries(l.map((u) => [u, "timeout"]));
  const g = vietBanThu(goc, G, [
    { id: "goc-loi+bu-tai-duoc", media: ["a1"], anh: loi("a1") },
    { id: "goc-loi+bu-404", media: ["b1"], anh: loi("b1") },
    { id: "goc-loi+bu-van-loi", media: ["c1"], anh: loi("c1") },
    { id: "nhieu-anh", media: ["m1", "m2", "m3", "m4"], anh: { m1: "timeout", m2: "ok", m3: "timeout", m4: "timeout" } },
    { id: "goc-loi+bu-khong-bam", media: ["d1"], anh: loi("d1") },
    { id: "khong-anh", media: null },
    { id: "link-lap", media: ["l1", "l2", "l1"], anh: loi("l1", "l2") },
  ]);
  const b1 = await vietBanBu(goc, B1, ["goc-loi+bu-tai-duoc", "goc-loi+bu-404", "goc-loi+bu-van-loi", "nhieu-anh", "link-lap"],
    { a1: "ok", b1: "http-404", c1: "network", m1: "network", m3: "ok", m4: "http-404", l1: "ok", l2: "ok" }, [g]);
  const b2 = await vietBanBu(goc, B2, ["goc-loi+bu-van-loi", "nhieu-anh", "goc-loi+bu-khong-bam"], { c1: "http-503", m1: "ok", d1: "ok-khong-bam" }, [g, b1]);
  const o = KQ.flatMap((x) => KQ.map((y) => [x, y]));
  const p = vietBanThu(goc, P, o.map(([x, y]) => ({ id: `o ${x} × ${y}`, media: [`${x}/${y}`, "z"], anh: { [`${x}/${y}`]: x, z: "ok" } })));
  const q = vietBanThu(goc, Q, o.map(([x, y]) => ({ id: `o ${x} × ${y}`, media: [`${x}/${y}`, "z"], anh: { [`${x}/${y}`]: y, z: "timeout" } })));
  const mong = {
    "goc-loi+bu-tai-duoc": [`a1 ok @${B1}`],
    "goc-loi+bu-404": [`b1 http-404 @${B1}`],
    "goc-loi+bu-van-loi": [`c1 http-503 @${B2}`],
    // m1 do bản bù sau cứu, m2 sống từ đầu (bản bù sau chép lại, mã lớn nhất), m3 do bản bù trước cứu rồi chép tiếp, m4 chết
    "nhieu-anh": [`m1 ok @${B2}`, `m2 ok @${B2}`, `m3 ok @${B2}`, `m4 http-404 @${B2}`],
    "goc-loi+bu-khong-bam": [`d1 ok-khong-bam @${B2}`],
    "khong-anh": null,
    "link-lap": [`l1 ok @${B1}`, `l2 ok @${B1}`, `l1 ok @${B1}`],
    ...Object.fromEntries(o.map(([x, y]) => {
      const ban = CHON[x][y];
      return [`o ${x} × ${y}`, [`${x}/${y} ${ban === P ? x : y} @${ban}`, `z ok @${P}`]];
    })),
  };
  return (boAc1 = { goc, g, b1, b2, p, q, mong });
}
/** Nạp theo một thứ tự rồi trả danh sách ô sai: «tên ô: có … cần …». */
async function oSai(boNap, thuTu, { goc, mong }) {
  await xoaDb();
  for (const t of thuTu) await nap(duong(goc, t), boNap);
  const bai = await docBai();
  return Object.entries(mong).filter(([id, m]) => JSON.stringify(dau(bai[id]?.media_files)) !== JSON.stringify(m))
    .map(([id, m]) => `${id}: có ${JSON.stringify(dau(bai[id]?.media_files))} cần ${JSON.stringify(m)}`);
}

test("[thu-tu] mọi ô của bảng ca, mọi thứ tự nạp, nạp lại lần hai: danh sách ảnh bằng kết quả viết tay", async () => {
  const bo = await dungAc1();
  // ba bản gốc, bù, bù: mọi hoán vị; cặp P, Q xen vào, đảo chiều ở nửa số lượt
  const luot = hoanVi([bo.g, bo.b1, bo.b2]).map(([x, y, z], i) => (i % 2 ? [x, bo.p, y, bo.q, z] : [x, bo.q, y, bo.p, z]));
  for (const t of luot) {
    assert.deepEqual(await oSai(BO_NAP, t, bo), [], `thứ tự ${t.map(moc).join(" → ")}`);
    for (const x of [...t].reverse()) await nap(duong(bo.goc, x));
    const bai = await docBai();
    for (const [id, m] of Object.entries(bo.mong)) assert.deepEqual(dau(bai[id].media_files), m, `nạp lại lần hai: ${id}`);
  }
  console.log(`[thu-tu] ${Object.keys(bo.mong).length} ô × ${luot.length} thứ tự × 2 lượt nạp`);
});

test("[thu-tu] chiều đỏ: trả lại luật thay trọn danh sách thì ca bù trước gốc đỏ, gọi tên ô", async () => {
  const bo = await dungAc1();
  const cu = chepBoNap(KHO, join(nha, "pha-thay-tron"), { nap: [["media_files = ${SQL_GOP_MEDIA_FILES}", "media_files = COALESCE(EXCLUDED.media_files, stg_zalo_posts.media_files)"]] });
  const sai = await oSai(cu, [bo.b1, bo.g, bo.p, bo.q], { goc: bo.goc, mong: { "goc-loi+bu-tai-duoc": bo.mong["goc-loi+bu-tai-duoc"], "o ok × timeout": bo.mong["o ok × timeout"], "o timeout × ok": bo.mong["o timeout × ok"] } });
  assert.deepEqual(sai.map((s) => s.split(":")[0]), ["goc-loi+bu-tai-duoc", "o ok × timeout", "o timeout × ok"]);
});

test("[thu-tu] chiều đỏ: xếp ảnh giữ lại xuống cuối thì ca thứ tự đỏ", async () => {
  const bo = await dungAc1();
  const pha = chepBoNap(KHO, join(nha, "pha-thu-tu"), { lib: [["jsonb_agg(ra.e ORDER BY ra.ngoai, ra.tt)", "jsonb_agg(ra.e ORDER BY (ra.e->>'snapshotId' IS DISTINCT FROM ${MOI}.snapshot_id), ra.tt)"]] });
  // ô «ok × ok» lấy ảnh đầu ở Q, ảnh sau ở P; nạp Q rồi P thì ảnh đầu là ảnh giữ lại, bản phá đẩy nó xuống sau
  const sai = await oSai(pha, [bo.q, bo.p], { goc: bo.goc, mong: { "o ok × ok": bo.mong["o ok × ok"] } });
  assert.equal(sai.length, 1, "bản phá thứ tự mà ca vẫn xanh");
  assert.match(sai[0], /^o ok × ok: có \["z ok/);
});

test("[thu-tu] hai kết nối nạp cùng bài cùng lúc, giao dịch chồng nhau: như nạp lần lượt, cả hai thứ tự commit", async () => {
  const bo = await dungAc1();
  for (const [truoc, sau] of [[bo.g, bo.b1], [bo.b1, bo.g]]) {
    for (const coSan of [false, true]) {
      await xoaDb();
      if (coSan) await nap(duong(bo.goc, truoc));
      await c.query("SELECT pg_advisory_lock($1)", [KHOA]);
      let a;
      let b;
      try {
        a = chay(process.execPath, [BO_NAP, duong(bo.goc, truoc)], { env: { PGAPPNAME: "zc25-cham" } });
        await cho(async () => (await c.query("SELECT 1 FROM pg_locks WHERE locktype = 'advisory' AND NOT granted")).rowCount, "tiến trình đầu giữ bài với giao dịch mở");
        b = chay(process.execPath, [BO_NAP, duong(bo.goc, sau)], { env: { PGAPPNAME: "zc25-sau" } });
        await cho(async () => (await c.query("SELECT 1 FROM pg_stat_activity WHERE application_name = 'zc25-sau' AND wait_event_type = 'Lock'")).rowCount, "tiến trình sau chờ khoá dòng");
      } finally {
        await c.query("SELECT pg_advisory_unlock($1)", [KHOA]);
      }
      for (const r of [await a.xong, await b.xong]) assert.equal(r.ma, 0, r.chu);
      const bai = await docBai();
      for (const id of ["goc-loi+bu-tai-duoc", "goc-loi+bu-404", "link-lap"]) assert.deepEqual(dau(bai[id].media_files), bo.mong[id], `${moc(truoc)} commit trước, bài có sẵn: ${coSan}, ${id}`);
    }
  }
});

// ═══ AC-2 ═══
const T1 = "2026-11-10T010000000";
const T2 = "2026-11-10T020000000";
test("[luat-cu] bốn ca ghi như cũ: không danh sách ảnh · link mới · thiếu ảnh mà link còn · link đã bỏ", async () => {
  const goc = join(nha, "ac2");
  const t1 = vietBanThu(goc, T1, ["vang", "null", "rong", "them", "thieu", "bo", "chua-co", "null-co-anh"].map((id) => ({ id, media: ["x", "y"], anh: id === "chua-co" ? undefined : { x: "ok", y: "ok" } })));
  const t2 = vietBanThu(goc, T2, [
    { id: "vang" }, { id: "null", media: null }, { id: "rong", media: [] },
    { id: "them", media: ["x", "w", "y"], anh: { x: "ok", w: "ok", y: "ok" } },
    { id: "thieu", media: ["x", "y"], anh: { y: "timeout" } },
    { id: "bo", media: ["y"], anh: { y: "timeout" } },
    { id: "chua-co", media: ["x", "y"], anh: { x: "timeout", y: "ok" } },
    { id: "null-co-anh", media: null, anh: { y: "timeout" } },
  ]);
  await xoaDb();
  for (const t of [t1, t2]) await nap(duong(goc, t));
  const bai = await docBai();
  const cu = [`x ok @${T1}`, `y ok @${T1}`];
  for (const [id, m] of [
    ["vang", cu], ["null", cu], ["rong", cu],
    ["them", [`x ok @${T2}`, `w ok @${T2}`, `y ok @${T2}`]],
    ["thieu", cu],
    ["bo", [`y ok @${T1}`]],
    ["chua-co", [`x timeout @${T2}`, `y ok @${T2}`]],
    // bộ nạp ghi media JSON null, không phải SQL NULL, nên bài không còn link nào: ảnh không có trong bản sau rời đi như trước vòng này,
    // ảnh có trong bản sau vẫn chọn bản tải được
    ["null-co-anh", [`y ok @${T1}`]],
  ]) {
    assert.deepEqual(dau(bai[id].media_files), m, id);
    console.log(`[luat-cu] đạt: ${id}`);
  }
  assert.equal(bai["null-co-anh"].media, null, "cột media theo bản nạp sau");
  const pha = chepBoNap(KHO, join(nha, "pha-giu-cu"), { nap: [["media_files = ${SQL_GOP_MEDIA_FILES}", "media_files = COALESCE(stg_zalo_posts.media_files, EXCLUDED.media_files)"]] });
  await xoaDb();
  for (const t of [t1, t2]) await nap(duong(goc, t), pha);
  assert.notDeepEqual(dau((await docBai()).them.media_files), [`x ok @${T2}`, `w ok @${T2}`, `y ok @${T2}`], "chiều đỏ: luôn giữ danh sách cũ mà ca «link mới» vẫn xanh");
});

test("[luat-cu] snapshot_id là bản thu có giờ thu sớm nhất; trống captured_at thì giữ mã cũ; lượt thường không đổi mã", async () => {
  const bo = await dungAc1();
  const gId = (await (async () => { await xoaDb(); for (const t of [bo.b1, bo.g]) await nap(duong(bo.goc, t)); return docBai(); })())["goc-loi+bu-tai-duoc"];
  assert.equal(gId.snapshot_id, bo.g, "nạp bù trước gốc phải ra mã bản gốc");

  await xoaDb();
  await nap(duong(bo.goc, bo.b1));
  await c.query("UPDATE stg_zalo_posts SET captured_at = NULL");
  await nap(duong(bo.goc, bo.g));
  assert.equal((await docBai())["goc-loi+bu-tai-duoc"].snapshot_id, bo.b1, "trống captured_at thì giữ mã cũ");

  const goc = join(nha, "ac2-thuong");
  const b = (id, chu) => ({ id, chu, media: [`${id}/1`], anh: { [`${id}/1`]: "ok" } });
  const ds = [
    vietBanThu(goc, "2026-11-11T010000000", [b("p1"), b("p2")]),
    vietBanThu(goc, "2026-11-11T011500000", [b("p3"), b("p1", "sửa chữ")]),
    vietBanThu(goc, "2026-11-11T013000000", [b("p2", "gửi lại"), b("p4"), b("p3", "gửi lại")]),
    // cùng giờ thu, tên lớn hơn: giữ mã nhỏ hơn
    vietBanThu(goc, "2026-11-11T013000000-2", [b("p4", "trùng giờ")], { thuLuc: "2026-11-11T01:30:00.000Z" }),
  ];
  await xoaDb();
  const maLucDau = {};
  for (const t of ds) {
    await nap(duong(goc, t));
    for (const [id, x] of Object.entries(await docBai())) assert.equal(x.snapshot_id, (maLucDau[id] ??= x.snapshot_id), `bài ${id} đổi mã sau ${t}`);
  }
  assert.deepEqual(Object.keys(maLucDau), ["p1", "p2", "p3", "p4"]);

  const pha = chepBoNap(KHO, join(nha, "pha-ma-dau"), { nap: [["             snapshot_id = ${SQL_SNAPSHOT_ID_SOM_NHAT},\n", ""]] });
  await xoaDb();
  for (const t of [bo.b1, bo.g]) await nap(duong(bo.goc, t), pha);
  assert.equal((await docBai())["goc-loi+bu-tai-duoc"].snapshot_id, bo.b1, "chiều đỏ: giữ mã của bản nạp đầu thì ca bù trước gốc phải sai");
});

test("[luat-cu] mọi cột khác bằng bộ nạp trước vòng; mã của mọi nguồn khác không đổi chữ nào", async () => {
  const cot = (await c.query("SELECT column_name FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'stg_zalo_posts' ORDER BY 1")).rows.map((r) => r.column_name);
  const khac = cot.filter((x) => !["media_files", "snapshot_id"].includes(x));
  assert.ok(khac.length >= 11, `lược đồ chỉ còn ${khac.length} cột khác`);
  const goc = join(nha, "ac2-cot");
  const ds = [
    vietBanThu(goc, T1, [{ id: "a", chu: "một", nguoi: "Người A", media: ["x"], anh: { x: "ok" } }, { id: "b", chu: "hai", media: null }]),
    vietBanThu(goc, T2, [{ id: "a", chu: "một sửa", media: ["x"], anh: { x: "timeout" } }, { id: "b", chu: "hai sửa", nguoi: "Người B" }]),
    vietBanThu(goc, "2026-11-10T003000000", [{ id: "a", chu: "nạp muộn", media: ["x"] }]),
  ];
  const cu = chepBoNap(GOC_CU, join(nha, "cu-cot"));
  const lan = [];
  for (const bn of [cu, BO_NAP]) {
    await xoaDb();
    for (const t of ds) await nap(duong(goc, t), bn);
    lan.push(Object.values(await docBai()).map((b) => Object.fromEntries(khac.map((k) => [k, b[k]]))));
  }
  assert.deepEqual(lan[1], lan[0]);

  const phanKhac = (g) => {
    const s = readFileSync(join(g, "pipeline", "import-airbnb.mjs"), "utf8");
    const a = s.indexOf('if (it.source === "zalo-mock"');
    const b = s.indexOf('} else if (it.source === "airbnb-listing")');
    assert.ok(a > 0 && b > a, "không thấy khối ghi bài S03");
    return (s.slice(0, a) + s.slice(b)).split("\n").filter((l) => !l.startsWith("//") && !l.includes("./lib/gop-anh-bai.mjs")).join("\n");
  };
  assert.equal(phanKhac(KHO), phanKhac(GOC_CU), "phần ngoài khối ghi bài S03 đã đổi");
});

// ═══ AC-3, AC-4 ═══
const MO_COI = "hanoi__zalo-agent__2026-11-23T050000000"; // thiếu manifest, đã quá 30 phút
const BU_TEN = ["2026-11-21T143738670", "2026-11-22T140520119", "2026-11-25T125516859", "2026-11-26T060000000"];
let boNgat;
async function dungNgat() {
  if (boNgat) return boNgat;
  const goc = join(nha, "ngat");
  const b = (id, kq, chu) => ({ id, chu, media: [`${id}/1`, `${id}/2`], anh: { [`${id}/1`]: kq, [`${id}/2`]: kq } });
  const g = [
    ["2026-11-20T080000000", "hanoi", [b("n20", "ok"), { id: "n20-trong", media: null }]],
    ["2026-11-21T120000000", "hcmc", [b("h21", "ok")]],
    ["2026-11-21T193000000", "hanoi", [b("n21", "timeout"), b("n21b", "timeout")]], // bản bù cùng ngày mang tên SỚM hơn bản này
    ["2026-11-22T200000000", "hanoi", [b("n22", "timeout")]],
    ["2026-11-25T090000000", "hanoi", [b("n25", "timeout"), b("n25-khac", "ok")]],
    ["2026-11-25T233000000", "hanoi", [b("n25c", "timeout")]],
    ["2026-11-27T080000000", "hanoi", [b("n27", "ok"), b("n27-loi", "network")]],
  ].map(([ts, city, bai]) => vietBanThu(goc, ts, bai, { city }));
  const ok = (...ids) => Object.fromEntries(ids.flatMap((id) => [[`${id}/1`, "ok"], [`${id}/2`, "ok"]]));
  const bu = [
    await vietBanBu(goc, BU_TEN[0], ["n21", "n21b"], { ...ok("n21"), "n21b/1": "http-404", "n21b/2": "ok" }, g),
    await vietBanBu(goc, BU_TEN[1], ["n22"], ok("n22"), g),
    await vietBanBu(goc, BU_TEN[2], ["n25"], ok("n25"), g),
    await vietBanBu(goc, BU_TEN[3], ["n25c"], ok("n25c"), g),
  ];
  // một bản đang ghi dở và một bản mồ côi: không tính là bản thu, không được chặn
  mkdirSync(join(goc, "hanoi", ".hanoi__zalo-agent__2026-11-22T050000000.partial"), { recursive: true });
  assert.equal(vietBanThu(goc, moc(MO_COI), [b("mo-coi", "ok")], { manifest: false }), MO_COI);
  await lamGia(duong(goc, MO_COI));
  const ten = dsBanThu(goc).map((d) => basename(d));
  assert.equal(ten.length, g.length + bu.length);
  return (boNgat = { goc, g, bu, ten, dem: demTuTep(goc) });
}

/** Năm chỗ ngắt: [tên, bản bị ngắt, cách ngắt]. Trả về mã thoát và kiểm đã ngắt thật. */
const NGAT = [
  ["giữa nhóm gốc, chạm trần nạp", "hcmc__zalo-agent__2026-11-21T120000000", "tran"],
  ["ngay trước bản bù đầu, chạm trần nạp", "hanoi__zalo-agent__2026-11-22T140520119", "tran-truoc"],
  ["ngay sau một bản bù, bản kế chưa có manifest", "hanoi__zalo-agent__2026-11-25T125516859", "manifest"],
  ["giết bộ nạp lúc giao dịch còn mở", "hanoi__zalo-agent__2026-11-21T143738670", "giet-nap"],
  ["giết tệp bọc sau khi nạp xong, trước khi ghi con trỏ", "hanoi__zalo-agent__2026-11-22T140520119", "giet-boc"],
];
async function chayNgat(r, { ten }, [, ban, cach]) {
  const i = ten.indexOf(ban);
  assert.ok(i >= 0, `không có bản thu ${ban}`);
  let kq;
  if (cach === "tran" || cach === "tran-truoc") {
    kq = await r.boc({ ZALO_IMPORT_TRAN_NAP: "8", NAP_CHAM: cach === "tran" ? ban : ten[i - 1], NAP_CHAM_GIAY: "9" }).xong;
    assert.equal(kq.ma, 124, `phải dừng vì chạm trần\n${kq.chu}`);
  } else if (cach === "manifest") {
    const m = join(duong(r.banThu, ten[i + 1]), "manifest.json");
    renameSync(m, `${m}.giu`);
    try { kq = await r.boc().xong; } finally { renameSync(`${m}.giu`, m); }
    assert.equal(kq.ma, 1, kq.chu);
    assert.match(kq.chu, /thiếu manifest, <30′/);
  } else if (cach === "giet-nap") {
    await c.query("SELECT pg_advisory_lock($1)", [KHOA]);
    try {
      const p = r.boc({ NAP_GIU: ban });
      await cho(async () => (await c.query("SELECT 1 FROM pg_locks WHERE locktype = 'advisory' AND NOT granted")).rowCount, "bộ nạp đang giữ giao dịch mở");
      process.kill(r.pidNap(), "SIGKILL");
      kq = await p.xong;
    } finally {
      await c.query("SELECT pg_advisory_unlock($1)", [KHOA]);
    }
    assert.equal(kq.ma, 1, kq.chu);
    await cho(async () => !(await c.query("SELECT 1 FROM pg_stat_activity WHERE application_name = 'zc25-cham'")).rowCount, "phiên bị giết đóng hẳn");
    assert.ok(!(await daNap()).includes(ban), "giao dịch bị giết mà bản thu vẫn vào DB");
  } else {
    kq = await r.boc({ NAP_GIET_BOC: ban }).xong;
    assert.equal(kq.tinHieu, "SIGKILL", `tệp bọc phải bị giết\n${kq.chu}`);
    assert.ok((await daNap()).includes(ban), "bản thu phải đã COMMIT");
  }
  assert.ok(r.conTro() > MOC_0 && r.conTro() < moc(ten.at(-1)), `con trỏ phải ở giữa, đang ${r.conTro()}`);
  assert.ok(r.dsNap().length > 0 && r.dsNap().length < ten.length);
  return kq;
}
/** Chạy tới hết rồi trả trạng thái cuối; phần nạp phải xong, con trỏ đứng ở mốc lớn nhất. */
async function chayHet(r, ten) {
  const k = await r.boc().xong;
  assert.match(k.chu, /bước truoc-lan-claude mã 0 /, k.chu);
  assert.equal(r.conTro(), moc(ten.at(-1)));
  return { bai: await docBai(), nap: await daNap() };
}
async function luotSach(goc, snapshots, viec) {
  const r = dungRoot(goc, { snapshots });
  try {
    await xoaDb();
    r.datConTro(MOC_0);
    return await viec(r);
  } finally {
    r.don();
  }
}
/** Chiều đỏ chung: tệp bọc, bộ nạp và lệnh tải bù của commit trước vòng, bị ngắt khi con trỏ đã qua 25/11 mà chưa tới bản bù. */
async function ngatKieuCu(bo) {
  return luotSach(GOC_CU, bo.goc, async (r) => {
    const cuoiGoc = bo.g.at(-1);
    const k = await r.boc({ ZALO_IMPORT_TRAN_NAP: "8", NAP_CHAM: cuoiGoc, NAP_CHAM_GIAY: "9" }).xong;
    assert.equal(k.ma, 124, k.chu);
    assert.match(k.chu, /replay từ state 0/, "tệp bọc cũ phải đi nhánh xếp bản bù xuống cuối, không hỏng vì thiếu hàm");
    assert.ok(r.dsNap().length > 0 && r.conTro() > "2026-11-25T", `đã nạp ${r.dsNap().length}, con trỏ ${r.conTro()}`);
    return chayHet(r, bo.ten);
  });
}

test("[ngat] ngắt ở năm chỗ rồi chạy tiếp: mọi cột của mọi bài bằng lượt không ngắt và bằng cách nạp cũ không ngắt", async () => {
  const bo = await dungNgat();
  const tron = await luotSach(KHO, bo.goc, (r) => chayHet(r, bo.ten));
  const cu = await luotSach(GOC_CU, bo.goc, (r) => chayHet(r, bo.ten));
  assert.deepEqual(tron.bai, cu.bai, "khác cách nạp cũ khi không ngắt");
  assert.equal(Object.keys(tron.bai).length, bo.dem.bai);
  assert.deepEqual(coAnh(tron.bai), bo.dem.dsCoAnh, "số bài có ảnh phải bằng số đếm từ tệp");
  for (const n of NGAT) {
    const sau = await luotSach(KHO, bo.goc, async (r) => { await chayNgat(r, bo, n); return chayHet(r, bo.ten); });
    assert.deepEqual(sau.bai, tron.bai, n[0]);
    console.log(`[ngat] đạt: ${n[0]}`);
  }
  console.log(`[ngat] ${bo.dem.bai} bài, ${bo.dem.coAnh} bài có ảnh, ${bo.ten.length} bản thu`);
});

test("[ngat] chiều đỏ: cách nạp cũ bị ngắt sau 25/11 thì mất ảnh", async () => {
  const bo = await dungNgat();
  const sau = await ngatKieuCu(bo);
  const mat = bo.dem.dsCoAnh.filter((id) => !coAnh(sau.bai).includes(id));
  assert.deepEqual(mat, ["n21", "n21b", "n22", "n25", "n25c"], "bài mất ảnh phải đúng là các bài được bù");
});

test("[khong-bo] sau mỗi lần ngắt, mọi bản thu có manifest đều vào DB, không bản nào bị con trỏ bỏ qua", async () => {
  const bo = await dungNgat();
  const can = [...bo.ten].sort();
  for (const n of NGAT) {
    const sau = await luotSach(KHO, bo.goc, async (r) => { await chayNgat(r, bo, n); return chayHet(r, bo.ten); });
    assert.deepEqual([...sau.nap].sort(), can, n[0]);
    console.log(`[khong-bo] đạt: ${n[0]}, ${sau.nap.length}/${can.length} bản thu; bản đang ghi dở và bản mồ côi không tính`);
  }
});

test("[khong-bo] chiều đỏ: cách nạp cũ bị ngắt thì bỏ đúng các bản bù có tên cũ hơn con trỏ", async () => {
  const bo = await dungNgat();
  const sau = await ngatKieuCu(bo);
  assert.deepEqual(bo.ten.filter((t) => !sau.nap.includes(t)).sort(), [...bo.bu].sort());
});

// ═══ AC-5 ═══
async function haiLuotFinalize(goc, bo) {
  const r = dungFinalize(goc, bo.goc);
  rmSync(duong(r.banThu, MO_COI), { recursive: true }); // bản mồ côi làm lệnh dừng (thiếu manifest, set -e), như trước vòng này
  try {
    await xoaDb();
    const giua = bo.hanoi[Math.floor(bo.hanoi.length / 2) - 1];
    const k1 = await r.finalize({ NAP_GIET_BOC: giua });
    assert.equal(k1.tinHieu, "SIGKILL", k1.chu);
    const nua = r.dsNap().length;
    assert.ok(nua > 0 && nua < bo.hanoi.length, `ngắt ở ${nua}/${bo.hanoi.length}`);
    const k2 = await r.finalize();
    assert.equal(k2.ma, 0, k2.chu);
    const sau = { bai: await docBai(), nap: await daNap() };
    r.xoaSo();
    const k3 = await r.finalize();
    assert.equal(k3.ma, 0, k3.chu);
    return { ...sau, lan3: r.dsNap(), bai3: await docBai() };
  } finally {
    r.don();
  }
}
async function dungFin() {
  const bo = await dungNgat();
  const hanoi = bo.ten.filter((t) => t.startsWith("hanoi__")); // lệnh nạp Hà Nội chỉ đọc thư mục hanoi
  const dsCoAnh = bo.dem.dsCoAnh.filter((id) => hanoi.some((t) => docBanThu(duong(bo.goc, t)).some((x) => x.sourceId === id)));
  return { ...bo, hanoi, dsCoAnh };
}

test("[khong-bo] câu tìm mốc mà tệp bọc in ra chạy được, trả mốc lớn nhất của đúng nguồn, bỏ dòng thử đuôi TEST", async () => {
  const cau = async (nguon) => {
    const r = await chay("/bin/bash", ["-c", `eval "$(sed -n '/<<<CON-TRO-NAP/,/CON-TRO-NAP>>>/p' "$1")"; cau_tim_moc "$2"`, "_", join(KHO, "scripts", "zalo-import-daily.sh"), nguon]).xong;
    assert.equal(r.ma, 0, r.chu);
    const { rows } = await c.query(`WITH airbnb_snapshots (snapshot_id, source) AS (VALUES
      ('hanoi__zalo-agent__2026-11-01T010000', 'zalo-agent'), ('hcmc__zalo-agent__2026-11-03T010000123-2', 'zalo-agent'),
      ('hanoi__zalo-agent__TEST', 'zalo-agent'), ('hanoi__s03-ho-so__2026-12-01T010000000', 's03-ho-so')) ${r.chu}`);
    return Object.values(rows[0])[0];
  };
  assert.equal(await cau("zalo-agent"), "2026-11-03T010000123-2");
  assert.equal(await cau("s03-ho-so"), "2026-12-01T010000000");
});

test("[finalize] lệnh nạp Hà Nội bị ngắt giữa chừng rồi chạy lại: đủ bản thu, không bài nào mất ảnh, lượt ba không đổi gì", async () => {
  const bo = await dungFin();
  const kq = await haiLuotFinalize(KHO, bo);
  assert.deepEqual([...kq.nap].sort(), [...bo.hanoi].sort());
  assert.deepEqual(coAnh(kq.bai), bo.dsCoAnh);
  assert.deepEqual(kq.lan3, [], "lượt ba phải nạp 0 bản");
  assert.deepEqual(kq.bai3, kq.bai);
  console.log(`[finalize] ${kq.nap.length} bản thu, ${coAnh(kq.bai).length} bài có ảnh`);
});

test("[finalize] chiều đỏ: bộ nạp cũ thì mất ảnh, gọi tên bài", async () => {
  const bo = await dungFin();
  const kq = await haiLuotFinalize(GOC_CU, bo);
  const mat = bo.dsCoAnh.filter((id) => !coAnh(kq.bai).includes(id));
  assert.deepEqual(mat, ["n21", "n21b", "n22"], "chỉ các bài có bản bù mang tên sớm hơn bản gốc mất ảnh");
});
