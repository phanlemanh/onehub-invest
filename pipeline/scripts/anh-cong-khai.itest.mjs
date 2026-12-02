// anh-cong-khai.itest.mjs — hồ sơ anh-tin-cong-khai (AC1) E1 · AC-1, E2 · AC-2, E5 · AC-5, E7 · AC-7 trên DB của riêng lượt
// (bash db/db-thu.sh oneinvest_suite_act --chay …). Mỗi ca trong BEGIN … ROLLBACK; ảnh dựng giả trong kho thô giả ở thư mục tạm;
// model giả đọc màu ảnh: kênh đỏ < 15 → giấy tờ · 15–24 → lộ nguồn · 25–34 → lỗi mạng · còn lại → công khai. Số bịa, không ảnh thật.
import { strict as assert } from "node:assert";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";

import pg from "pg";
import sharp from "sharp";

import { duongTep, dungAnhCongKhai } from "../anh-cong-khai.mjs";
import { taoDich } from "../lib/day-anh.mjs";
import { doAnh, demChuoiCoHost, tapHost } from "./do-anh-cong-khai.mjs";

const DB_URL = process.env.DATABASE_URL ?? "";
if (!/\/oneinvest_suite_[a-z0-9_]+$/.test(DB_URL)) throw new Error("anh-cong-khai.itest: cần DATABASE_URL trỏ DB của riêng lượt oneinvest_suite_*");
const GOC = join(import.meta.dirname, "..", "..");
const MIG = readFileSync(join(GOC, "db/migrations/157_media_public.sql"), "utf8");
const LUI = readFileSync(join(GOC, "_acceptance/anh-tin-cong-khai/ap-may-thu/157-lui.sql"), "utf8");
const DAU = readFileSync(join(GOC, "db/dau-luoc-do.sql"), "utf8").replace(/^--.*$/gm, "");
const SNAP = "actx__s03__thu";

let c, kho, ngoai;
before(async () => {
  c = new pg.Client({ connectionString: DB_URL }); await c.connect();
  kho = mkdtempSync(join(tmpdir(), "act-kho-"));
  ngoai = mkdtempSync(join(tmpdir(), "act-ngoai-"));
  mkdirSync(join(kho, "actx", SNAP, "media"), { recursive: true });
});
after(async () => { await c?.end(); rmSync(kho, { recursive: true, force: true }); rmSync(ngoai, { recursive: true, force: true }); });
const trongGiaoDich = async (fn) => { await c.query("BEGIN"); try { await fn(); } finally { await c.query("ROLLBACK"); } };
const dau = async () => (await c.query(DAU)).rows[0].md5;

// ---- ảnh và tin mồi
// Bốn mức đỏ cách nhau xa: JPEG rồi WebP làm lệch vài đơn vị (mức 20 từng đọc lại thành 26, nhầm sang nhóm khác).
const MAU = { ok: 220, giay_to: 5, lo_nguon: 75, loi: 145 };
let nAnh = 0;
async function tepAnh(loai, { ten, xanh } = {}) {
  const f = ten ?? `a${++nAnh}.jpg`;
  const buf = await sharp({ create: { width: 800, height: 600, channels: 3, background: { r: MAU[loai], g: xanh ?? (nAnh * 7) % 250, b: 90 } } }).jpeg().toBuffer();
  writeFileSync(join(kho, "actx", SNAP, "media", f), buf);
  return `${SNAP}/media/${f}`;
}
async function tin(id, { nghi = false } = {}) {
  await c.query(`INSERT INTO sale_offer_records (offer_id, kind, property_type, price_vnd, area_m2, source, post_ids, first_seen, last_seen, retired_at)
    VALUES ($1, 'sale', 'apartment', 2e9, 60, 'S03', ARRAY[$1]::text[], now(), now(), $2)`, [id, nghi ? new Date() : null]);
}
async function anh(offerId, thuTu, local, url = null) {
  const key = `act_${offerId}_${thuTu}`;
  await c.query(`INSERT INTO media (media_key, resource_record_key, originating_system_name, originating_system_resource_record_key, media_url, media_order, local_file)
    VALUES ($1, $2, 'S03', $2, $3, $4, $5)`, [key, offerId, url ?? (local ? null : `https://anh-nguon.example/${offerId}/${thuTu}.jpg`), thuTu, local]);
  return key;
}
function modelGia() {
  const goi = [];
  const fn = async (than) => {
    goi.push(than);
    const { data } = await sharp(Buffer.from(than.anh_webp_base64, "base64")).raw().toBuffer({ resolveWithObject: true });
    const r = data[0];
    if (r < 40) return { giay_to: true, lo_nguon: false, quote: "sổ" };
    if (r < 110) return { giay_to: false, lo_nguon: true, quote: "logo" };
    if (r < 180) throw new Error("ECONNRESET");
    return { giay_to: false, lo_nguon: false, quote: "phòng" };
  };
  return { fn, goi };
}
const dichTam = () => { const d = mkdtempSync(join(tmpdir(), "act-dich-")); return { d, dich: taoDich({ loai: "thu-muc", thuMuc: d }) }; };
const pubCua = async (id) => (await c.query(`SELECT * FROM media_public WHERE resource_record_key = $1`, [id])).rows;

// ---- AC-1
test("ACT-AC-1 áp hai lần: media_public bảy cột + created_at, media_anh_kiem, băm định nghĩa bằng nhau", { timeout: 300_000 }, async () => {
  await trongGiaoDich(async () => {
    const truoc = await dau();
    await c.query(MIG);
    const lan1 = await dau();
    assert.notEqual(lan1, truoc, "ACT-AC-1: thước mù — 157 không đổi dấu");
    await c.query(MIG);
    assert.equal(await dau(), lan1, "ACT-AC-1: áp lần hai làm đổi định nghĩa");
    const cot = (await c.query(`SELECT column_name FROM information_schema.columns WHERE table_name = 'media_public' ORDER BY ordinal_position`)).rows.map((r) => r.column_name);
    assert.deepEqual(cot, ["media_key", "originating_system_name", "resource_record_key", "media_order", "object_key", "image_width", "image_height", "created_at"]);
    assert.equal((await c.query(`SELECT to_regclass('media_anh_kiem') IS NOT NULL AS co`)).rows[0].co, true);
  });
});

test("ACT-AC-1 CHECK từ chối object_key có /, :, .., ?, đuôi .jpg và mã nguồn chotot — thông điệp nêu ràng buộc", { timeout: 300_000 }, async () => {
  await trongGiaoDich(async () => {
    await c.query(MIG);
    await tin("act-c1");
    const chen = (nguon, ok) => c.query(`INSERT INTO media_public (media_key, originating_system_name, resource_record_key, media_order, object_key, image_width, image_height)
      VALUES ('AAAAAAAAAAAAAAAAAAAAAA', $1, 'act-c1', 0, $2, 480, 360)`, [nguon, ok]);
    for (const [nguon, ok, rang] of [["S03", "a/b1234567.webp", "media_public_object_key"], ["S03", "ab:c12345.webp", "media_public_object_key"],
      ["S03", "a..b12345.webp", "media_public_object_key"], ["S03", "abc12345?.webp", "media_public_object_key"], ["S03", "abcdefgh.jpg", "media_public_object_key"],
      ["chotot", "abcdefgh.webp", "media_public_ma_nguon"]]) {
      await c.query("SAVEPOINT s");
      await assert.rejects(chen(nguon, ok), (e) => { assert.match(e.message, new RegExp(rang), `ACT-AC-1: «${ok}»/${nguon} không nêu ${rang}`); return true; });
      await c.query("ROLLBACK TO SAVEPOINT s");
    }
    await chen("S03", "abcdefgh_-12.webp");
    const k = await anh("act-c1", 0, null);
    await c.query("SAVEPOINT s");
    await assert.rejects(c.query(`INSERT INTO media_anh_kiem (media_key, ket_qua) VALUES ($1, 'la')`, [k]), /media_anh_kiem_ket_qua/);
    await c.query("ROLLBACK TO SAVEPOINT s");
    for (const kq of ["cong_khai", "giay_to", "lo_nguon", "loi_doc", "loi_model", "qua_nho"]) {
      await c.query(`INSERT INTO media_anh_kiem (media_key, ket_qua) VALUES ($1, $2) ON CONFLICT (media_key) DO UPDATE SET ket_qua = EXCLUDED.ket_qua`, [k, kq]);
    }
  });
});

test("ACT-AC-1 tệp lùi về đúng schema trước 157", { timeout: 300_000 }, async () => {
  await trongGiaoDich(async () => {
    const truoc = await dau();
    await c.query(MIG);
    await c.query(LUI);
    assert.equal(await dau(), truoc, "ACT-AC-1: dấu lược đồ sau lùi khác trước 157");
  });
});

// ---- AC-2
test("ACT-AC-2 chọn ảnh: ma trận viết trước, mỗi ô một assert; đếm theo lý do bỏ", { timeout: 300_000 }, async () => {
  await trongGiaoDich(async () => {
    await c.query(MIG);
    const { fn, goi } = modelGia();
    const { d, dich } = dichTam();
    await tin("act-a"); await anh("act-a", 0, await tepAnh("ok"));
    await tin("act-b"); await anh("act-b", 0, `${SNAP}/media/khong-co.jpg`); await anh("act-b", 1, await tepAnh("ok"));
    await tin("act-c");
    for (const [i, l] of ["giay_to", "lo_nguon", "giay_to", "ok"].entries()) await anh("act-c", i, await tepAnh(l));
    await tin("act-d", { nghi: true }); await anh("act-d", 0, await tepAnh("ok"));
    const chung = await tepAnh("ok", { ten: "chung.jpg", xanh: 77 });
    await tin("act-e1"); await anh("act-e1", 0, chung);
    await tin("act-e2"); await anh("act-e2", 0, chung);
    writeFileSync(join(ngoai, "ngoai.jpg"), readFileSync(join(kho, "actx", chung)));
    symlinkSync(join(ngoai, "ngoai.jpg"), join(kho, "actx", SNAP, "media", "tron.jpg"));
    await tin("act-f"); await anh("act-f", 0, `${SNAP}/media/tron.jpg`);
    const dem = await dungAnhCongKhai(c, { goc: kho, nguon: ["S03"], dich, goiModel: fn, model: "haiku", runId: "act-r1", offerIds: ["act-a", "act-b", "act-c", "act-d", "act-e1", "act-e2", "act-f"] });
    const sai = [];
    const o = (ten, ok) => { if (!ok) sai.push(ten); };
    o("ảnh đầu có tệp → ảnh 0", (await pubCua("act-a")).map((r) => r.media_order).join() === "0");
    o("ảnh đầu không tệp → ảnh 1", (await pubCua("act-b")).map((r) => r.media_order).join() === "1");
    o("bốn ảnh, ba đầu bị loại → không ảnh", (await pubCua("act-c")).length === 0);
    o("ảnh thứ tư không được xét", (await c.query(`SELECT count(*)::int n FROM media_anh_kiem WHERE media_key = 'act_act-c_3'`)).rows[0].n === 0);
    o("tin nghỉ → không xét", (await c.query(`SELECT count(*)::int n FROM media_anh_kiem WHERE media_key LIKE 'act_act-d_%'`)).rows[0].n === 0);
    const e1 = await pubCua("act-e1"), e2 = await pubCua("act-e2");
    o("hai tin chung ảnh → hai dòng", e1.length === 1 && e2.length === 1);
    o("hai dòng trỏ cùng một tệp, khoá riêng", e1[0]?.object_key === e2[0]?.object_key && e1[0]?.media_key !== e2[0]?.media_key);
    o("ảnh trùng nội dung một lần gọi model", goi.length === 1 + 1 + 3 + 1); // a, b, ba ảnh của c, một lần cho e1+e2
    o("đường ra ngoài gốc kho bị từ chối", (await pubCua("act-f")).length === 0 && dem.ngoai_goc === 1);
    o("đếm hết ba lượt", dem.het_ba_luot === 1);
    o("đếm không tệp", dem.khong_tep === 1);
    o("đường ../ bị từ chối ở bộ đọc đường", duongTep(kho, `${SNAP}/../../x.jpg`) === null && duongTep(kho, "/etc/x.jpg") === null);
    o("một tệp mỗi nội dung ở đích", readdirSync(d).length === 3);
    rmSync(d, { recursive: true, force: true });
    assert.deepEqual(sai, [], `ACT-AC-2: ô sai — ${sai.join(" · ")} · đếm ${JSON.stringify(dem)}`);
  });
});

// ---- AC-5
test("ACT-AC-5 năm ảnh, đích lỗi lần ba, xét lại, lượt ba không đổi, khoá công khai không suy được", { timeout: 300_000 }, async () => {
  await trongGiaoDich(async () => {
    await c.query(MIG);
    const { fn } = modelGia();
    const { d, dich: lanh } = dichTam();
    let lan = 0;
    const loiLanBa = { loai: "thu-muc", day: async (k, w) => { if (++lan === 3) throw new Error("đích lỗi"); return lanh.day(k, w); } };
    const ids = ["act-p1", "act-p2", "act-p3", "act-p4", "act-p5", "act-gt", "act-ln", "act-nho", "act-lm"];
    for (const id of ids.slice(0, 5)) { await tin(id); await anh(id, 0, await tepAnh("ok")); }
    await tin("act-gt"); await anh("act-gt", 0, await tepAnh("giay_to"));
    await tin("act-ln"); await anh("act-ln", 0, await tepAnh("lo_nguon"));
    const nho = `${SNAP}/media/nho.jpg`;
    writeFileSync(join(kho, "actx", nho), await sharp({ create: { width: 150, height: 150, channels: 3, background: "#888" } }).jpeg().toBuffer());
    await tin("act-nho"); await anh("act-nho", 0, nho);
    await tin("act-lm"); await anh("act-lm", 0, await tepAnh("loi"));
    const chay = (dich, goiModel = fn) => dungAnhCongKhai(c, { goc: kho, nguon: ["S03"], dich, goiModel, model: "haiku", runId: `act-${lan}`, offerIds: ids });
    const l1 = await chay(loiLanBa);
    const sai = [];
    const o = (ten, ok) => { if (!ok) sai.push(ten); };
    const soDong = async () => (await c.query(`SELECT count(*)::int n FROM media_public WHERE resource_record_key = ANY($1)`, [ids])).rows[0].n;
    o("lượt một: bốn ảnh công khai có dòng, ảnh đẩy lỗi không dòng", (await soDong()) === 4 && l1.day_loi === 1);
    const kiem = async (id) => (await c.query(`SELECT ket_qua, model, run_id, quote FROM media_anh_kiem WHERE media_key = $1`, [`act_${id}_0`])).rows[0];
    o("dòng kiểm có model, run_id, quote", (await kiem("act-gt"))?.model === "haiku" && (await kiem("act-gt"))?.quote === "sổ" && Boolean((await kiem("act-gt"))?.run_id));
    // lượt hai: đích lành, model lành cho ảnh lỗi tạm (đổi model giả: mọi ảnh «lỗi» nay trả công khai)
    const goi2 = [];
    const l2 = await chay(lanh, async (t) => { goi2.push(t); return { giay_to: false, lo_nguon: false, quote: "ok" }; });
    o("đẩy lỗi → đẩy lại lượt hai, đúng một dòng", (await soDong()) === 6 && l2.cong_khai === 2); // p3 đẩy lại + act-lm xét lại
    o("loi_model → xét lại", (await kiem("act-lm"))?.ket_qua === "cong_khai");
    o("giay_to, lo_nguon, qua_nho → không xét lại (lượt hai chỉ gọi model cho act-lm)", goi2.length === 1);
    const truoc3 = readdirSync(d).length, dong3 = await soDong();
    const l3 = await chay(lanh);
    o("lượt ba không đẩy, không thêm dòng", readdirSync(d).length === truoc3 && (await soDong()) === dong3 && l3.cong_khai === 0);
    const { rows } = await c.query(`SELECT p.media_key AS k, m.media_key AS mk, m.media_url, k.noi_dung_sha256 AS sha FROM media_public p
      JOIN media_anh_kiem k ON k.public_media_key = p.media_key JOIN media m ON m.media_key = k.media_key WHERE p.resource_record_key = ANY($1)`, [ids]);
    for (const r of rows) {
      const bam = (x, a) => createHash(a).update(String(x ?? "")).digest("hex");
      o(`khoá ${r.mk} đúng khuôn 22 ký tự`, /^[A-Za-z0-9_-]{22}$/.test(r.k));
      o(`khoá ${r.mk} khác media.media_key`, r.k !== r.mk);
      o(`khoá ${r.mk} khác băm URL`, !bam(r.media_url, "sha256").includes(r.k) && !bam(r.media_url, "md5").includes(r.k));
      o(`khoá ${r.mk} khác noi_dung_sha256`, !String(r.sha).includes(r.k));
    }
    rmSync(d, { recursive: true, force: true });
    assert.deepEqual(sai, [], `ACT-AC-5: ô sai — ${sai.join(" · ")}`);
  });
});

test("ACT-AC-5 đích supabase thiếu biến môi trường: nêu tên biến, không in giá trị", () => {
  assert.throws(() => taoDich({ loai: "supabase", env: { SUPABASE_URL: "https://bi-mat.example" } }), (e) => {
    assert.match(e.message, /SUPABASE_SERVICE_ROLE_KEY/); assert.match(e.message, /SUPABASE_BUCKET_ANH/);
    assert.ok(!e.message.includes("bi-mat"), "ACT-AC-5: thông điệp in giá trị biến");
    return true;
  });
});

// ---- AC-7
test("ACT-AC-7 số đo bằng câu đếm độc lập, host bị CHECK chặn, bộ quét host 3/3, không in host", { timeout: 300_000 }, async () => {
  await trongGiaoDich(async () => {
    await c.query(MIG);
    const { fn } = modelGia();
    const { d, dich } = dichTam();
    for (const id of ["act-m1", "act-m2"]) { await tin(id); await anh(id, 0, await tepAnh("ok"), "https://anh-nguon.example/a.jpg"); }
    await tin("act-m3"); await anh("act-m3", 0, await tepAnh("giay_to"));
    await dungAnhCongKhai(c, { goc: kho, nguon: ["S03"], dich, goiModel: fn, model: "haiku", runId: "act-r7", offerIds: ["act-m1", "act-m2", "act-m3"] });
    const ra = await doAnh(c, { goc: kho, thuMuc: d });
    const s03 = ra.bang.find((r) => r.source === "S03" && r.kind === "sale");
    const dem = async (sql) => (await c.query(sql)).rows[0].n;
    assert.equal(s03.tin, await dem(`SELECT count(*)::int n FROM sale_offers WHERE source = 'S03' AND kind = 'sale'`), "ACT-AC-7: số tin đang chào lệch");
    assert.equal(s03.cong_khai, await dem(`SELECT count(DISTINCT resource_record_key)::int n FROM media_public p JOIN sale_offers o ON o.offer_id = p.resource_record_key WHERE o.source = 'S03' AND o.kind = 'sale'`), "ACT-AC-7: số công khai lệch");
    assert.equal(s03.ly_do.giay_to ?? 0, await dem(`SELECT count(*)::int n FROM media_anh_kiem k JOIN media m USING (media_key) JOIN sale_offers o ON o.offer_id = m.resource_record_key WHERE k.ket_qua = 'giay_to' AND o.source = 'S03' AND o.kind = 'sale'`), "ACT-AC-7: số giấy tờ lệch");
    const host = [...tapHost(["https://anh-nguon.example/a.jpg"])][0];
    await c.query("SAVEPOINT s");
    await assert.rejects(c.query(`UPDATE media_public SET object_key = $1 WHERE resource_record_key = 'act-m1'`, [`${host}.webp`]), /media_public_object_key/, "ACT-AC-7: CHECK không chặn dòng cấy host");
    await c.query("ROLLBACK TO SAVEPOINT s");
    assert.equal(demChuoiCoHost([`x-${host}-y`, host.toUpperCase(), `https://${host}/z`], new Set([host])), 3, "ACT-AC-7: đối chứng dương bộ quét host");
    assert.equal(ra.co_host, 0, "ACT-AC-7: media_public mang host nguồn");
    assert.ok(!JSON.stringify(ra).includes(host), "ACT-AC-7: đầu ra đo chứa host");
    rmSync(d, { recursive: true, force: true });
  });
});
