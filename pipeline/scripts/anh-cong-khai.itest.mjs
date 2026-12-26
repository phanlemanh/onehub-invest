// anh-cong-khai.itest.mjs — hồ sơ anh-tin-cong-khai (AC1) E1 · AC-1, E2 · AC-2, E5 · AC-5, E7 · AC-7 trên DB của riêng lượt
// (bash db/db-thu.sh oneinvest_suite_act --chay …). Mỗi ca trong BEGIN … ROLLBACK; ảnh dựng giả trong kho thô giả ở thư mục tạm;
// model giả đọc màu ảnh: kênh đỏ < 15 → giấy tờ · 15–24 → lộ nguồn · 25–34 → lỗi mạng · còn lại → công khai. Số bịa, không ảnh thật.
import { strict as assert } from "node:assert";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";

import pg from "pg";
import sharp from "sharp";

import { duongTep, dungAnhCongKhai } from "../anh-cong-khai.mjs";
import { LoiDungLuot, soatKhoaCongKhai } from "../lib/anh-cong-khai.mjs";
import { taoDich } from "../lib/day-anh.mjs";
import { doAnh, demChuoiCoHost, nhanHost, tapHost } from "./do-anh-cong-khai.mjs";
import { findSourceNames } from "../lib/mask-source-names.mjs";
import { docSourceNameEntries } from "../lib/source-name-entries.mjs";
import { tokensFromEntries } from "../lib/tier-a-guard.mjs";
import { assertNoSourceNames, cheDuLieu, localReadSql, locTinAnh, selectList } from "../sync-cloud.mjs";
import { banSaoMoDun } from "../tests/fixtures/ban-sao-mo-dun.mjs";

const DB_URL = process.env.DATABASE_URL ?? "";
if (!/\/oneinvest_suite_[a-z0-9_]+$/.test(DB_URL)) throw new Error("anh-cong-khai.itest: cần DATABASE_URL trỏ DB của riêng lượt oneinvest_suite_*");
const GOC = join(import.meta.dirname, "..", "..");
const MIG = readFileSync(join(GOC, "db/migrations/157_media_public.sql"), "utf8");
const LUI = readFileSync(join(GOC, "_acceptance/anh-tin-cong-khai/ap-may-thu/157-lui.sql"), "utf8");
const MIG163 = readFileSync(join(GOC, "db/migrations/163_media_anh_kiem_bo_khoa_ngoai.sql"), "utf8");
const LUI163 = readFileSync(join(GOC, "_acceptance/anh-tin-cong-khai/ap-may-thu/163-lui.sql"), "utf8");
const DAU = readFileSync(join(GOC, "db/dau-luoc-do.sql"), "utf8").replace(/^--.*$/gm, "");
const SNAP = "actx__s03__thu";

let c, kho, ngoai;
before(async () => {
  c = new pg.Client({ connectionString: DB_URL }); await c.connect();
  kho = mkdtempSync(join(tmpdir(), "act-kho-"));
  ngoai = mkdtempSync(join(tmpdir(), "act-ngoai-"));
  mkdirSync(join(kho, "actx", SNAP, "media"), { recursive: true });
});
after(async () => { await c?.end(); for (const t of [kho, ngoai, `${kho}-ngoai`]) rmSync(t, { recursive: true, force: true }); });
const trongGiaoDich = async (fn) => { await c.query("BEGIN"); try { await fn(); } finally { await c.query("ROLLBACK"); } };
const dau = async () => (await c.query(DAU)).rows[0].md5;
// DB nguồn của lượt (M5: bản chép máy thu) có thể đã áp 157/163 thật (AC1 áp 11/12). Ca đo «áp rồi lùi» cần trạng thái TRƯỚC 157:
// lùi trong giao dịch của ca (ROLLBACK cuối ca trả lại nguyên trạng). DB chưa áp thì không làm gì.
const veTruoc157 = async () => { if ((await c.query(`SELECT to_regclass('media_public') AS r`)).rows[0].r) await c.query(LUI); };
// Khẳng định TUYỆT ĐỐI «không còn gì của 157»: mốc «trước 157» của ca nay do chính 157-lui dựng, nên so với mốc không bắt được tệp lùi
// hỏng cùng kiểu. Liệt từng đối tượng 157 tạo — hai bảng, chỉ mục, khoá chính, ràng buộc, cột, kiểu dòng, dòng ref — còn sót; rỗng = sạch.
const QUAN_HE_157 = ["media_public", "media_anh_kiem", "media_anh_kiem_sha_idx", "media_public_pkey", "media_anh_kiem_pkey", "media_public_mot_anh"];
async function conLai157() {
  const { rows: [r] } = await c.query(`SELECT
      ARRAY(SELECT x FROM unnest($1::text[]) x WHERE to_regclass(x) IS NOT NULL) AS quan_he,
      ARRAY(SELECT conname::text FROM pg_constraint WHERE connamespace = 'public'::regnamespace
        AND (conname LIKE 'media\\_public\\_%' OR conname LIKE 'media\\_anh\\_kiem\\_%') ORDER BY 1) AS rang_buoc,
      ARRAY(SELECT DISTINCT table_name::text FROM information_schema.columns WHERE table_schema = 'public'
        AND table_name IN ('media_public', 'media_anh_kiem') ORDER BY 1) AS cot,
      ARRAY(SELECT typname::text FROM pg_type WHERE typnamespace = 'public'::regnamespace AND typname IN ('media_public', 'media_anh_kiem') ORDER BY 1) AS kieu,
      (SELECT count(*) FROM ref_lookup WHERE lookup_name = 'media_check_result')::int AS l,
      (SELECT count(*) FROM ref_field_lookup WHERE table_name = 'media_anh_kiem')::int AS f`, [QUAN_HE_157]);
  return [...r.quan_he.map((x) => `quan hệ ${x}`), ...r.rang_buoc.map((x) => `ràng buộc ${x}`), ...r.cot.map((x) => `cột của ${x}`),
    ...r.kieu.map((x) => `kiểu dòng ${x}`), ...(r.l ? [`${r.l} dòng ref_lookup media_check_result`] : []), ...(r.f ? [`${r.f} dòng ref_field_lookup media_anh_kiem`] : [])];
}

// ---- ảnh và tin mồi
// Bốn mức đỏ cách nhau xa: JPEG rồi WebP làm lệch vài đơn vị (mức 20 từng đọc lại thành 26, nhầm sang nhóm khác).
const MAU = { ok: 220, giay_to: 5, lo_nguon: 75, loi: 145 };
let nAnh = 0;
async function tepAnh(loai, { ten, xanh } = {}) {
  const f = ten ?? `a${++nAnh}.jpg`;
  const buf = await sharp({ create: { width: 800, height: 600, channels: 3, background: { r: MAU[loai], g: xanh ?? (nAnh * 7) % 250, b: 90 } } })
    .withExif({ IFD0: { Copyright: "act-exif-goc" } }).withIccProfile("srgb").jpeg().toBuffer();
  writeFileSync(join(kho, "actx", SNAP, "media", f), buf);
  return `${SNAP}/media/${f}`;
}
// Chữ bài cấy sẵn trên mọi tin mồi — thân gửi model không được chứa (AC-4).
const CHU_BAI = "CHU-BAI-CAY-act-ban-can-ho";
async function tin(id, { nghi = false, nguon = "S03", kind = "sale" } = {}) {
  await c.query(`INSERT INTO sale_offer_records (offer_id, kind, property_type, price_vnd, area_m2, source, post_ids, first_seen, last_seen, retired_at, phuong_raw)
    VALUES ($1, $4, 'apartment', $5, 60, $6, ARRAY[$1]::text[], now(), now(), $2, $3)`,
    [id, nghi ? new Date() : null, `${CHU_BAI} ${id}`, kind, kind === "sale" ? 2e9 : 15e6, nguon]);
}
async function anh(offerId, thuTu, local, url = null, key = `act_${offerId}_${thuTu}`) {
  await c.query(`INSERT INTO media (media_key, resource_record_key, originating_system_name, originating_system_resource_record_key, media_url, media_order, local_file)
    VALUES ($1, $2, 'S03', $2, $3, $4, $5)`, [key, offerId, url ?? `https://anh-nguon.example/${offerId}/${thuTu}.jpg`, thuTu, local]);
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
/** Ảnh có phải WebP thu nhỏ sạch (cạnh dài 480, không EXIF/XMP/ICC)? Trả mô tả chỗ sai, rỗng = sạch. */
async function anhThuNhoSach(buf) {
  const m = await sharp(buf).metadata();
  const sai = [];
  if (m.format !== "webp") sai.push(`định dạng ${m.format}`);
  if (Math.max(m.width ?? 0, m.height ?? 0) !== 480) sai.push(`cạnh dài ${Math.max(m.width ?? 0, m.height ?? 0)}`);
  for (const k of ["exif", "xmp", "icc"]) if (m[k]) sai.push(`còn ${k}`);
  return sai;
}
/** Thân gửi model (bỏ ảnh) không chứa giá trị cấy: khoá tin, URL ảnh, chữ bài; ảnh gửi đi là WebP thu nhỏ sạch. Trả danh sách lọt. */
async function lotVaoThan(goi, ids) {
  const urls = (await c.query(`SELECT media_url FROM media WHERE resource_record_key = ANY($1) AND media_url IS NOT NULL`, [ids])).rows.map((r) => r.media_url);
  const lot = [];
  for (const t of goi) {
    if (Object.keys(t).sort().join() !== "anh_webp_base64,cau_hoi,model") lot.push(`khoá lạ ${Object.keys(t).join()}`);
    const chu = JSON.stringify({ ...t, anh_webp_base64: "" });
    for (const x of [...ids, ...urls, CHU_BAI]) if (chu.includes(x)) lot.push(x);
    const anhSai = await anhThuNhoSach(Buffer.from(t.anh_webp_base64 ?? "", "base64")).catch((e) => [String(e.message)]);
    if (anhSai.length) lot.push(`ảnh gửi model không phải WebP thu nhỏ sạch (${anhSai.join(", ")})`);
  }
  return lot;
}
const dichTam = () => { const d = mkdtempSync(join(tmpdir(), "act-dich-")); return { d, dich: taoDich({ loai: "thu-muc", thuMuc: d }) }; };
const pubCua = async (id) => (await c.query(`SELECT * FROM media_public WHERE resource_record_key = $1`, [id])).rows;

// ---- AC-1
test("ACT-AC-1 áp hai lần: media_public bảy cột + created_at, media_anh_kiem, băm định nghĩa bằng nhau", { timeout: 300_000 }, async () => {
  await trongGiaoDich(async () => {
    await veTruoc157();
    assert.deepEqual(await conLai157(), [], "ACT-AC-1: trước khi áp 157, DB còn đối tượng của 157 (bước lùi đầu ca để sót)");
    const truoc = await dau();
    await c.query(MIG);
    const lan1 = await dau();
    assert.notEqual(lan1, truoc, "ACT-AC-1: thước mù — 157 không đổi dấu");
    const refDong = async () => JSON.stringify((await c.query(`SELECT lookup_value, standard_lookup_value, label_vi, is_local, sort_order FROM ref_lookup
      WHERE lookup_name = 'media_check_result' ORDER BY 1`)).rows.concat((await c.query(`SELECT table_name, column_name, lookup_name FROM ref_field_lookup
      WHERE table_name = 'media_anh_kiem' ORDER BY 2`)).rows));
    const ref1 = await refDong();
    await c.query(MIG);
    assert.equal(await dau(), lan1, "ACT-AC-1: áp lần hai làm đổi định nghĩa");
    assert.equal(await refDong(), ref1, "ACT-AC-1: áp lần hai làm đổi dòng ref_lookup/ref_field_lookup");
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
      // Đuôi sau «.webp» (đuôi .jpg thật, chuỗi truy vấn) và mã nguồn dài hơn S0x: đo hai neo «$» của CHECK.
      ["S03", "abcdefgh.webp.jpg", "media_public_object_key"], ["S03", "abcdefgh.webp?x", "media_public_object_key"],
      ["chotot", "abcdefgh.webp", "media_public_ma_nguon"], ["S03x", "abcdefgh.webp", "media_public_ma_nguon"]]) {
      await c.query("SAVEPOINT s");
      await assert.rejects(chen(nguon, ok), (e) => { assert.match(e.message, new RegExp(rang), `ACT-AC-1: «${ok}»/${nguon} không nêu ${rang}`); return true; });
      await c.query("ROLLBACK TO SAVEPOINT s");
    }
    await chen("S03", "abcdefgh_-12.webp");
    await c.query("SAVEPOINT s");
    await assert.rejects(c.query(`INSERT INTO media_public (media_key, originating_system_name, resource_record_key, media_order, object_key, image_width, image_height)
      VALUES ('CCCCCCCCCCCCCCCCCCCCCC', 'S03', 'act-c1', 0, 'khac12345678.webp', 480, 360)`), /media_public_mot_anh/,
      "ACT-AC-1: UNIQUE (nguồn, tin, thứ tự) không chặn ảnh thứ hai cùng thứ tự");
    await c.query("ROLLBACK TO SAVEPOINT s");
    const k = await anh("act-c1", 0, null);
    await c.query("SAVEPOINT s");
    await assert.rejects(c.query(`INSERT INTO media_anh_kiem (media_key, ket_qua) VALUES ($1, 'la')`, [k]), /media_anh_kiem_ket_qua/);
    await c.query("ROLLBACK TO SAVEPOINT s");
    for (const kq of ["cong_khai", "giay_to", "lo_nguon", "loi_doc", "loi_model", "qua_nho"]) {
      await c.query(`INSERT INTO media_anh_kiem (media_key, ket_qua) VALUES ($1, $2) ON CONFLICT (media_key) DO UPDATE SET ket_qua = EXCLUDED.ket_qua`, [k, kq]);
    }
  });
});

test("ACT-AC-1 dòng media đã có dòng kiểm vẫn xoá được (transform-media dọn ảnh của tin nghỉ, đổi khoá ảnh)", { timeout: 300_000 }, async () => {
  await trongGiaoDich(async () => {
    await c.query(MIG);
    await c.query(MIG163);
    const { fn } = modelGia();
    const { d, dich } = dichTam();
    await tin("act-tm"); const k = await anh("act-tm", 0, await tepAnh("ok"));
    await dungAnhCongKhai(c, { goc: kho, nguon: ["S03"], dich, goiModel: fn, model: "haiku", runId: "act-tm", offerIds: ["act-tm"] });
    // Câu xoá cùng khuôn transform-media.mjs (DELETE FROM media … NOT EXISTS media_moi): tin nghỉ thì ảnh của nó rời bảng media.
    await c.query("UPDATE sale_offer_records SET retired_at = now() WHERE offer_id = 'act-tm'");
    await c.query("SAVEPOINT s");
    const loi = await c.query("DELETE FROM media x WHERE x.media_key = $1", [k]).then(() => null, (e) => e.message);
    await c.query("ROLLBACK TO SAVEPOINT s");
    rmSync(d, { recursive: true, force: true });
    assert.equal(loi, null, `ACT-AC-1: xoá dòng media đã có dòng kiểm bị chặn — ${loi}`);
  });
});

test("ACT-AC-1 163: bỏ khoá ngoại sổ kiểm → media, áp hai lần không đổi gì, tệp lùi về đúng 157", { timeout: 300_000 }, async () => {
  await trongGiaoDich(async () => {
    await veTruoc157();
    assert.deepEqual(await conLai157(), [], "ACT-AC-1: trước khi áp 157, DB còn đối tượng của 157 (bước lùi đầu ca để sót)");
    const khoa = async () => (await c.query(`SELECT conname FROM pg_constraint WHERE conrelid = 'media_anh_kiem'::regclass AND contype = 'f'
      ORDER BY conname`)).rows.map((r) => r.conname);
    await c.query(MIG);
    const sau157 = await dau();
    assert.deepEqual(await khoa(), ["media_anh_kiem_media_fk", "media_anh_kiem_public_fk"], "ACT-AC-1: 157 thiếu khoá ngoại để 163 bỏ");
    await c.query(MIG163);
    assert.deepEqual(await khoa(), ["media_anh_kiem_public_fk"], "ACT-AC-1: 163 không bỏ khoá ngoại media_anh_kiem_media_fk (hay bỏ nhầm khoá khác)");
    const sau163 = await dau();
    assert.notEqual(sau163, sau157, "ACT-AC-1: thước mù — 163 không đổi dấu");
    await c.query(MIG163);
    assert.equal(await dau(), sau163, "ACT-AC-1: áp 163 lần hai làm đổi lược đồ");
    await c.query(LUI163);
    assert.equal(await dau(), sau157, "ACT-AC-1: dấu lược đồ sau lùi 163 khác sau 157");
    // Lùi trọn từ trạng thái có 163: 157-lui vẫn đúng.
    await c.query(MIG163);
    await c.query(LUI);
    assert.deepEqual((await c.query(`SELECT to_regclass('media_anh_kiem') AS r`)).rows[0].r, null, "ACT-AC-1: 157-lui sau 163 không xoá sổ kiểm");
    assert.deepEqual(await conLai157(), [], "ACT-AC-1: 157-lui sau 163 để sót đối tượng của 157");
  });
});

test("ACT-AC-1 tệp lùi về đúng schema trước 157", { timeout: 300_000 }, async () => {
  await trongGiaoDich(async () => {
    await veTruoc157();
    assert.deepEqual(await conLai157(), [], "ACT-AC-1: trước khi áp 157, DB còn đối tượng của 157 (bước lùi đầu ca để sót)");
    const ref = async () => (await c.query(`SELECT (SELECT count(*) FROM ref_lookup WHERE lookup_name = 'media_check_result')::int AS l,
      (SELECT count(*) FROM ref_field_lookup WHERE table_name = 'media_anh_kiem')::int AS f`)).rows[0];
    const truoc = await dau(), refTruoc = await ref();
    await c.query(MIG);
    const refSau = await ref();
    assert.ok(refSau.l === refTruoc.l + 6 && refSau.f === refTruoc.f + 1, `ACT-AC-1: áp 157 không thêm sáu dòng ref_lookup, một dòng ref_field_lookup — ${JSON.stringify(refSau)}`);
    assert.deepEqual(refSau, { l: 6, f: 1 }, "ACT-AC-1: sau 157 phải có đúng sáu dòng ref_lookup, một dòng ref_field_lookup");
    await c.query(LUI);
    assert.deepEqual(await conLai157(), [], "ACT-AC-1: tệp lùi để sót đối tượng của 157");
    assert.equal(await dau(), truoc, "ACT-AC-1: dấu lược đồ sau lùi khác trước 157");
    assert.deepEqual(await ref(), refTruoc, "ACT-AC-1: dòng ref_lookup/ref_field_lookup của 157 còn sau lùi");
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
    await tin("act-d", { nghi: true }); await anh("act-d", 0, await tepAnh("ok")); await anh("act-d", 1, await tepAnh("ok"));
    const chung = await tepAnh("ok", { ten: "chung.jpg", xanh: 77 });
    await tin("act-e1"); await anh("act-e1", 0, chung);
    await tin("act-e2"); await anh("act-e2", 0, chung);
    writeFileSync(join(ngoai, "ngoai.jpg"), readFileSync(join(kho, "actx", chung)));
    symlinkSync(join(ngoai, "ngoai.jpg"), join(kho, "actx", SNAP, "media", "tron.jpg"));
    await tin("act-f"); await anh("act-f", 0, `${SNAP}/media/tron.jpg`);
    // Thư mục anh em cùng tiền tố với gốc kho (`<gốc>-ngoai`): vẫn là ngoài gốc.
    mkdirSync(`${kho}-ngoai`, { recursive: true });
    writeFileSync(join(`${kho}-ngoai`, "x.jpg"), readFileSync(join(kho, "actx", await tepAnh("ok", { ten: "anh-em.jpg", xanh: 61 }))));
    symlinkSync(join(`${kho}-ngoai`, "x.jpg"), join(kho, "actx", SNAP, "media", "tron-anh-em.jpg"));
    await tin("act-f2"); await anh("act-f2", 0, `${SNAP}/media/tron-anh-em.jpg`);
    // Cùng byte với «chung» mà khác tệp, khác đường: khử trùng theo nội dung, không theo đường.
    const ban2 = `${SNAP}/media/chung-ban-hai.jpg`;
    writeFileSync(join(kho, "actx", ban2), readFileSync(join(kho, "actx", chung)));
    await tin("act-e3"); await anh("act-e3", 0, ban2);
    await tin("act-g"); await anh("act-g", 0, `${SNAP}/media/khong-co-1.jpg`); await anh("act-g", 1, null);
    const ids = ["act-a", "act-b", "act-c", "act-d", "act-e1", "act-e2", "act-e3", "act-f", "act-f2", "act-g"];
    const dem = await dungAnhCongKhai(c, { goc: kho, nguon: ["S03"], dich, goiModel: fn, model: "haiku", runId: "act-r1", offerIds: ids });
    const sai = [];
    const o = (ten, ok) => { if (!ok) sai.push(ten); };
    o("ảnh đầu có tệp → ảnh 0", (await pubCua("act-a")).map((r) => r.media_order).join() === "0");
    o("ảnh đầu không tệp → ảnh 1", (await pubCua("act-b")).map((r) => r.media_order).join() === "1");
    o("bốn ảnh, ba đầu bị loại → không ảnh", (await pubCua("act-c")).length === 0);
    o("ảnh thứ tư không được xét", (await c.query(`SELECT count(*)::int n FROM media_anh_kiem WHERE media_key = 'act_act-c_3'`)).rows[0].n === 0);
    o("tin nghỉ → không xét", (await c.query(`SELECT count(*)::int n FROM media_anh_kiem WHERE media_key LIKE 'act_act-d_%'`)).rows[0].n === 0);
    o("tin nghỉ → đếm theo lý do tin_nghi = 1", dem.tin_nghi === 1);
    const e1 = await pubCua("act-e1"), e2 = await pubCua("act-e2");
    o("hai tin chung ảnh → hai dòng", e1.length === 1 && e2.length === 1);
    o("hai dòng trỏ cùng một tệp, khoá riêng", e1[0]?.object_key === e2[0]?.object_key && e1[0]?.media_key !== e2[0]?.media_key);
    o("ảnh trùng nội dung một lần gọi model (cả bản khác tệp)", goi.length === 1 + 1 + 3 + 1); // a, b, ba ảnh của c, một lần cho e1+e2+e3
    const e3 = await pubCua("act-e3");
    o("tệp khác đường cùng byte trỏ cùng tệp ở đích", e3.length === 1 && e3[0].object_key === e1[0]?.object_key);
    const shaDb = (await c.query(`SELECT noi_dung_sha256 FROM media_anh_kiem WHERE media_key = 'act_act-e3_0'`)).rows[0]?.noi_dung_sha256;
    o("noi_dung_sha256 = sha256 byte tệp", shaDb === createHash("sha256").update(readFileSync(join(kho, "actx", ban2))).digest("hex"));
    o("đường ra ngoài gốc kho bị từ chối (kể cả thư mục anh em cùng tiền tố)", (await pubCua("act-f")).length === 0 && (await pubCua("act-f2")).length === 0 && dem.ngoai_goc === 2);
    o("đếm hết ba lượt", dem.het_ba_luot === 1);
    o("tin chỉ có ảnh không tệp → không ảnh, đếm theo tin khong_tep = 1 (act-b có ảnh hai nên không đếm)", (await pubCua("act-g")).length === 0 && dem.khong_tep === 1);
    o("ảnh lẻ không tệp đếm riêng anh_khong_tep = 3", dem.anh_khong_tep === 3);
    o("đếm tin = số tin sống được xét", dem.tin === 9);
    o("đường ../ bị từ chối ở bộ đọc đường", duongTep(kho, `${SNAP}/../../x.jpg`) === null && duongTep(kho, "/etc/x.jpg") === null);
    o("một tệp mỗi nội dung ở đích", readdirSync(d).length === 3);
    const lot = await lotVaoThan(goi, ids);
    o(`ACT-AC-4 thân gửi model trong lượt dựng không chứa khoá tin, URL, chữ bài (${goi.length} lời gọi)`, goi.length > 0 && lot.length === 0);
    rmSync(d, { recursive: true, force: true });
    assert.deepEqual(sai, [], `ACT-AC-2: ô sai — ${sai.join(" · ")} · lọt ${lot.join(", ")} · đếm ${JSON.stringify(dem)}`);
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
    // Mốc run_id của ba kết luận sau lượt một: lượt hai không đọc lại ảnh (kể cả qua_nho — không gọi model) thì run_id đứng yên.
    const runMot = Object.fromEntries(await Promise.all(["act-gt", "act-ln", "act-nho"].map(async (id) => [id, (await kiem(id))?.run_id])));
    // Dòng loi_model (model ném) cũng có model, run_id và quote căn cứ.
    const lm = await kiem("act-lm");
    o(`dòng loi_model có model, run_id, quote — ${JSON.stringify(lm)}`, lm?.ket_qua === "loi_model" && lm.model === "haiku" && Boolean(lm.run_id) && Boolean(lm.quote));
    // lượt hai: đích lành, model lành cho ảnh lỗi tạm (đổi model giả: mọi ảnh «lỗi» nay trả công khai)
    const goi2 = [];
    const l2 = await chay(lanh, async (t) => { goi2.push(t); return { giay_to: false, lo_nguon: false, quote: "ok" }; });
    o("đẩy lỗi → đẩy lại lượt hai, đúng một dòng", (await soDong()) === 6 && l2.cong_khai === 2); // p3 đẩy lại + act-lm xét lại
    o("loi_model → xét lại", (await kiem("act-lm"))?.ket_qua === "cong_khai");
    // Không xét lại = không gọi model VÀ không đi đường dùng lại theo nội dung: lượt hai chỉ act-p3 (đẩy lỗi lượt một) dùng lại.
    o("giay_to, lo_nguon, qua_nho → không xét lại (lượt hai chỉ gọi model cho act-lm, chỉ dùng lại cho act-p3)", goi2.length === 1 && l2.dung_lai === 1);
    for (const id of ["act-gt", "act-ln", "act-nho"]) {
      const k = await kiem(id);
      o(`${id} (${k?.ket_qua}) → dòng kiểm giữ run_id lượt một, không đọc lại`, Boolean(runMot[id]) && k?.run_id === runMot[id]);
    }
    // Mọi dòng kiểm có kết luận model (gọi mới hay dùng lại theo nội dung, act-p3 lượt hai) đều có model, run_id, quote.
    const thieuQuote = (await c.query(`SELECT k.media_key FROM media_anh_kiem k JOIN media m USING (media_key) WHERE m.resource_record_key = ANY($1)
      AND k.ket_qua IN ('cong_khai', 'giay_to', 'lo_nguon') AND (k.model IS NULL OR k.run_id IS NULL OR k.quote IS NULL)`, [ids])).rows.map((r) => r.media_key);
    o(`dòng kiểm kết luận model (kể cả dùng lại) có model, run_id, quote — thiếu ở ${thieuQuote.join(",")}`, thieuQuote.length === 0);
    // AC-3 trên tệp lệnh dựng thật sự đẩy (ảnh mồi mang EXIF, ICC): WebP, cạnh dài 480, không EXIF/XMP/ICC.
    for (const f of readdirSync(d)) {
      const s = await anhThuNhoSach(readFileSync(join(d, f)));
      o(`tệp ở đích ${f} là WebP thu nhỏ sạch — ${s.join(", ")}`, s.length === 0);
    }
    const truoc3 = readdirSync(d).length, dong3 = await soDong();
    const l3 = await chay(lanh);
    o("lượt ba không đẩy, không thêm dòng", readdirSync(d).length === truoc3 && (await soDong()) === dong3 && l3.cong_khai === 0);
    const { rows } = await c.query(`SELECT p.media_key AS k, p.object_key AS tep, p.resource_record_key AS tin, m.media_key AS mk, m.media_url, k.noi_dung_sha256 AS sha FROM media_public p
      JOIN media_anh_kiem k ON k.public_media_key = p.media_key JOIN media m ON m.media_key = k.media_key WHERE p.resource_record_key = ANY($1)`, [ids]);
    o("ma trận khoá có đủ sáu dòng để soát", rows.length === 6);
    for (const r of rows) {
      const v = soatKhoaCongKhai(r.k, { media_key: r.mk, media_url: r.media_url, noi_dung_sha256: r.sha });
      o(`khoá ${r.mk}: khuôn 22 ký tự, khác media.media_key, không suy từ sha256/sha1/md5 media_url (hex, base64, base64url, cả bản cắt), không suy từ noi_dung_sha256 — ${v.join("; ")}`, v.length === 0);
      // AC-3 trên tên tệp lệnh dựng thật sự ghi: 22 ký tự + .webp, không chứa khoá tin, không suy từ media_key, URL, sha nội dung.
      const vt = soatKhoaCongKhai(String(r.tep ?? "").replace(/\.webp$/, ""), { media_key: r.mk, media_url: r.media_url, noi_dung_sha256: r.sha });
      o(`tên tệp ${r.mk}: 22 ký tự + .webp, không chứa khoá tin, không suy từ media_key, URL, sha nội dung — ${r.tep} ${vt.join("; ")}`,
        /^[A-Za-z0-9_-]{22}\.webp$/.test(r.tep ?? "") && !String(r.tep).includes(r.tin) && vt.length === 0);
    }
    rmSync(d, { recursive: true, force: true });
    assert.deepEqual(sai, [], `ACT-AC-5: ô sai — ${sai.join(" · ")}`);
  });
});

test("ACT-AC-5 tin hai ảnh, ảnh đầu đẩy lỗi: lượt một dừng tin, không xét ảnh hai; lượt hai đẩy lại đúng ảnh đầu", { timeout: 300_000 }, async () => {
  await trongGiaoDich(async () => {
    await c.query(MIG);
    const { fn, goi } = modelGia();
    const { d, dich: lanh } = dichTam();
    const loiDau = { loai: "thu-muc", day: async () => { throw new Error("đích lỗi"); } };
    await tin("act-h"); await anh("act-h", 0, await tepAnh("ok")); await anh("act-h", 1, await tepAnh("ok"));
    const chay = (dich) => dungAnhCongKhai(c, { goc: kho, nguon: ["S03"], dich, goiModel: fn, model: "haiku", runId: "act-h", offerIds: ["act-h"] });
    const l1 = await chay(loiDau);
    const sai = [];
    const o = (ten, ok) => { if (!ok) sai.push(ten); };
    o("lượt một: không dòng media_public", (await pubCua("act-h")).length === 0);
    o("lượt một: ảnh hai không được xét", (await c.query(`SELECT count(*)::int n FROM media_anh_kiem WHERE media_key = 'act_act-h_1'`)).rows[0].n === 0);
    o("lượt một: đếm đẩy lỗi, không đếm hết ba lượt, một lần gọi model", l1.day_loi === 1 && l1.het_ba_luot === 0 && goi.length === 1);
    const l2 = await chay(lanh);
    o("lượt hai: đúng một dòng, là ảnh đầu (media_order 0)", (await pubCua("act-h")).map((r) => r.media_order).join() === "0" && l2.cong_khai === 1);
    o("lượt hai: dùng lại kết quả cổng, không gọi model lại", goi.length === 1 && l2.dung_lai === 1);
    o("lượt hai: đúng một tệp ở đích", readdirSync(d).length === 1);
    rmSync(d, { recursive: true, force: true });
    assert.deepEqual(sai, [], `ACT-AC-5: ô sai — ${sai.join(" · ")} · lượt một ${JSON.stringify(l1)} · lượt hai ${JSON.stringify(l2)}`);
  });
});

test("ACT-AC-5 tin hai ảnh, ảnh đầu lỗi model: lượt một không công khai ảnh hai; lượt hai xét lại ảnh đầu", { timeout: 300_000 }, async () => {
  await trongGiaoDich(async () => {
    await c.query(MIG);
    const { d, dich } = dichTam();
    await tin("act-k"); await anh("act-k", 0, await tepAnh("loi")); await anh("act-k", 1, await tepAnh("ok"));
    const { fn } = modelGia();
    const chay = (goiModel, runId) => dungAnhCongKhai(c, { goc: kho, nguon: ["S03"], dich, goiModel, model: "haiku", runId, offerIds: ["act-k"] });
    const l1 = await chay(fn, "act-k1");
    const sai = [];
    const o = (ten, ok) => { if (!ok) sai.push(ten); };
    o("lượt một: không dòng media_public (ảnh hai không thay chỗ ảnh đầu chưa có kết luận)", (await pubCua("act-k")).length === 0);
    o("lượt một: ảnh hai không được xét", (await c.query(`SELECT count(*)::int n FROM media_anh_kiem WHERE media_key = 'act_act-k_1'`)).rows[0].n === 0);
    o("lượt một: đếm loi_model 1, không đếm hết ba lượt", l1.loi_model === 1 && l1.het_ba_luot === 0);
    const l2 = await chay(async () => ({ giay_to: false, lo_nguon: false, quote: "phòng" }), "act-k2");
    o("lượt hai: ảnh đầu xét lại và công khai (media_order 0)", (await pubCua("act-k")).map((r) => r.media_order).join() === "0" && l2.cong_khai === 1);
    rmSync(d, { recursive: true, force: true });
    assert.deepEqual(sai, [], `ACT-AC-5: ô sai — ${sai.join(" · ")} · lượt một ${JSON.stringify(l1)}`);
  });
});

test("HT87 trần tiền chung từ chối giữa lượt: lượt dừng, ảnh đã xét giữ kết quả, ảnh bị từ chối không có dòng nào", { timeout: 300_000 }, async () => {
  await trongGiaoDich(async () => {
    await c.query(MIG);
    const { d, dich } = dichTam();
    for (const t of ["act-t1", "act-t2", "act-t3"]) { await tin(t); await anh(t, 0, await tepAnh("ok")); }
    let n = 0;
    const goiModel = async () => { if (n++ === 1) throw new LoiDungLuot("het-tran-chung", "đã chi 20"); return { giay_to: false, lo_nguon: false, quote: "phòng" }; };
    const o = { goc: kho, nguon: ["S03"], dich, goiModel, model: "haiku", offerIds: ["act-t1", "act-t2", "act-t3"] };
    await c.query("SAVEPOINT ht87_nem");
    await assert.rejects(dungAnhCongKhai(c, { ...o, runId: "act-t0" }), (e) => e instanceof LoiDungLuot && e.ma === 4, "bên gọi không khai nhanDung phải nhận lỗi, không nhận kết quả dở");
    await c.query("ROLLBACK TO SAVEPOINT ht87_nem");
    n = 0;
    const l = await dungAnhCongKhai(c, { ...o, runId: "act-t", nhanDung: true });
    const { rows: [k] } = await c.query(`SELECT count(*)::int AS n FROM media_anh_kiem WHERE run_id = 'act-t'`);
    rmSync(d, { recursive: true, force: true });
    assert.deepEqual([n, l.cong_khai, l.loi_model, l.ma_dung, l.dung, k.n], [2, 1, 0, 4, "het-tran-chung: đã chi 20", 1]);
  });
});

test("ACT-AC-5 lượt sau trên tin nhiều ảnh: kết luận cũ vẫn tính vào ba lượt, ảnh sau kết luận cũ được đẩy lại", { timeout: 300_000 }, async () => {
  await trongGiaoDich(async () => {
    await c.query(MIG);
    const { d, dich: lanh } = dichTam();
    let lan = 0;
    const loiLanDau = { loai: "thu-muc", day: async (k, w) => { if (++lan === 1) throw new Error("đích lỗi"); return lanh.day(k, w); } };
    // act-v: bốn ảnh, ba đầu bị loại → hết ba lượt mọi lượt. act-w: ảnh 0 giay_to, ảnh 1 đẩy lỗi lượt một. act-x: công khai ở ảnh thứ ba.
    await tin("act-v"); for (const [i, l] of ["giay_to", "lo_nguon", "giay_to", "ok"].entries()) await anh("act-v", i, await tepAnh(l));
    await tin("act-w"); await anh("act-w", 0, await tepAnh("giay_to")); await anh("act-w", 1, await tepAnh("ok"));
    await tin("act-x"); for (const [i, l] of ["giay_to", "lo_nguon", "ok"].entries()) await anh("act-x", i, await tepAnh(l));
    const { fn } = modelGia();
    const ids = ["act-v", "act-w", "act-x"];
    const chay = (dich, runId) => dungAnhCongKhai(c, { goc: kho, nguon: ["S03"], dich, goiModel: fn, model: "haiku", runId, offerIds: ids });
    const sai = [];
    const o = (ten, ok) => { if (!ok) sai.push(ten); };
    const l1 = await chay(loiLanDau, "act-v1");
    o("lượt một: act-w ảnh 1 đẩy lỗi → không dòng; act-x công khai ảnh thứ ba", (await pubCua("act-w")).length === 0 && (await pubCua("act-x")).map((r) => r.media_order).join() === "2");
    o("lượt một: hết ba lượt chỉ đếm act-v (act-x công khai ở ảnh thứ ba không đếm)", l1.het_ba_luot === 1);
    const l2 = await chay(lanh, "act-v2");
    o("lượt hai: act-v vẫn không ảnh, ảnh thứ tư không được xét", (await pubCua("act-v")).length === 0
      && (await c.query(`SELECT count(*)::int n FROM media_anh_kiem WHERE media_key = 'act_act-v_3'`)).rows[0].n === 0 && l2.het_ba_luot === 1);
    o("lượt hai: act-w đi qua ảnh 0 giay_to đã kết luận, đẩy lại đúng ảnh 1", (await pubCua("act-w")).map((r) => r.media_order).join() === "1");
    rmSync(d, { recursive: true, force: true });
    assert.deepEqual(sai, [], `ACT-AC-5: ô sai — ${sai.join(" · ")} · lượt một ${JSON.stringify(l1)} · lượt hai ${JSON.stringify(l2)}`);
  });
});

test("ACT-AC-2 lệnh dựng chỉ xét nguồn được gọi: tin nguồn khác (sống hay nghỉ) không xét, không đếm", { timeout: 300_000 }, async () => {
  await trongGiaoDich(async () => {
    await c.query(MIG);
    const { fn, goi } = modelGia();
    const { dich } = dichTam();
    await tin("act-n3"); await anh("act-n3", 0, await tepAnh("ok"));
    await tin("act-n5", { nguon: "S05" }); await anh("act-n5", 0, await tepAnh("ok", { ten: "n5.jpg", xanh: 31 }));
    await tin("act-n6", { nguon: "S06" }); await anh("act-n6", 0, await tepAnh("ok", { ten: "n6.jpg", xanh: 32 }));
    await tin("act-n3n", { nghi: true }); await anh("act-n3n", 0, await tepAnh("ok", { ten: "n3n.jpg", xanh: 33 }));
    await tin("act-n6n", { nguon: "S06", nghi: true }); await anh("act-n6n", 0, await tepAnh("ok", { ten: "n6n.jpg", xanh: 34 }));
    const ids = ["act-n3", "act-n5", "act-n6", "act-n3n", "act-n6n"];
    const dem = await dungAnhCongKhai(c, { goc: kho, nguon: ["S03"], dich, goiModel: fn, model: "haiku", runId: "act-rn", offerIds: ids });
    const cham = (await c.query(`SELECT DISTINCT m.resource_record_key AS id FROM media_anh_kiem k JOIN media m USING (media_key) WHERE m.resource_record_key = ANY($1)
      UNION SELECT resource_record_key FROM media_public WHERE resource_record_key = ANY($1) ORDER BY 1`, [ids])).rows.map((r) => r.id);
    const sai = [];
    if (cham.join(",") !== "act-n3") sai.push(`tin được xét hay công khai: ${cham.join(",")}, cần act-n3`);
    if (dem.tin !== 1 || goi.length !== 1) sai.push(`đếm tin ${dem.tin}, gọi model ${goi.length}, cần 1 và 1`);
    if (dem.tin_nghi !== 1) sai.push(`tin nghỉ đếm ${dem.tin_nghi}, cần 1 (chỉ tin nghỉ S03)`);
    assert.deepEqual(sai, [], `ACT-AC-2 lọc nguồn: ${sai.join(" · ")}`);
  });
});

test("ACT-AC-2 thứ tự ảnh theo media_order, không theo khoá ảnh (khoá ngược thứ tự chữ)", { timeout: 300_000 }, async () => {
  await trongGiaoDich(async () => {
    await c.query(MIG);
    const { d, dich } = dichTam();
    // Khoá ảnh ngoài đời là băm: ảnh 0 mang khoá xếp sau ảnh 1 theo chữ — chọn theo khoá thì ra ảnh 1.
    await tin("act-o"); await anh("act-o", 0, await tepAnh("ok"), null, "act_zz_o"); await anh("act-o", 1, await tepAnh("ok"), null, "act_aa_o");
    const { fn } = modelGia();
    await dungAnhCongKhai(c, { goc: kho, nguon: ["S03"], dich, goiModel: fn, model: "haiku", runId: "act-o1", offerIds: ["act-o"] });
    const thuTu = (await pubCua("act-o")).map((r) => r.media_order).join();
    rmSync(d, { recursive: true, force: true });
    assert.equal(thuTu, "0", `ACT-AC-2: ảnh công khai không phải media_order nhỏ nhất (ra «${thuTu}»)`);
  });
});

test("ACT-AC-2 ảnh đầu bị loại trước cổng (hỏng, quá nhỏ, ngoài gốc) thì xét ảnh kế; ảnh trùng bị loại chỉ một lần gọi model", { timeout: 300_000 }, async () => {
  await trongGiaoDich(async () => {
    await c.query(MIG);
    const { d, dich } = dichTam();
    const hong = `${SNAP}/media/hong-noi-dung.jpg`;
    writeFileSync(join(kho, "actx", hong), Buffer.from("khong phai anh"));
    const be = `${SNAP}/media/be-150.jpg`;
    writeFileSync(join(kho, "actx", be), await sharp({ create: { width: 150, height: 150, channels: 3, background: "#777" } }).jpeg().toBuffer());
    await tin("act-h1"); await anh("act-h1", 0, hong); await anh("act-h1", 1, await tepAnh("ok"));
    await tin("act-h2"); await anh("act-h2", 0, be); await anh("act-h2", 1, await tepAnh("ok"));
    // Ngoài gốc: symlink trong kho trỏ ra thư mục ngoài (đường «..» bị CHECK media_local_file_shape chặn từ lúc chèn).
    writeFileSync(join(ngoai, "ngoai-h3.jpg"), readFileSync(join(kho, "actx", be)));
    symlinkSync(join(ngoai, "ngoai-h3.jpg"), join(kho, "actx", SNAP, "media", "tron-h3.jpg"));
    await tin("act-h3"); await anh("act-h3", 0, `${SNAP}/media/tron-h3.jpg`); await anh("act-h3", 1, await tepAnh("ok"));
    // Hai tin chung một ảnh giấy tờ: một lần gọi model, tin hai dùng lại kết luận theo nội dung.
    const gt = await tepAnh("giay_to", { ten: "chung-gt.jpg" });
    await tin("act-g1"); await anh("act-g1", 0, gt);
    await tin("act-g2"); await anh("act-g2", 0, gt);
    const { fn, goi } = modelGia();
    const ids = ["act-h1", "act-h2", "act-h3", "act-g1", "act-g2"];
    const dem = await dungAnhCongKhai(c, { goc: kho, nguon: ["S03"], dich, goiModel: fn, model: "haiku", runId: "act-h", offerIds: ids });
    const sai = [];
    const o = (ten, ok) => { if (!ok) sai.push(ten); };
    for (const id of ["act-h1", "act-h2", "act-h3"]) o(`${id}: ảnh đầu bị loại trước cổng → công khai ảnh 1`, (await pubCua(id)).map((r) => r.media_order).join() === "1");
    o("ảnh giấy tờ chung hai tin: một lần gọi model cho ảnh ấy, tin hai dùng lại", goi.length === 4 && dem.dung_lai === 1);
    o("ảnh giấy tờ chung: cả hai tin có dòng kiểm giay_to, không ảnh công khai",
      (await c.query(`SELECT count(*)::int n FROM media_anh_kiem WHERE media_key IN ('act_act-g1_0', 'act_act-g2_0') AND ket_qua = 'giay_to'`)).rows[0].n === 2
      && (await pubCua("act-g1")).length === 0 && (await pubCua("act-g2")).length === 0);
    rmSync(d, { recursive: true, force: true });
    assert.deepEqual(sai, [], `ACT-AC-2: ô sai — ${sai.join(" · ")} · đếm ${JSON.stringify(dem)} · gọi ${goi.length}`);
  });
});

test("ACT-AC-2 tệp có mà không đọc được (thư mục): ảnh loi_doc, lượt chạy tiếp tới ảnh kế", { timeout: 300_000 }, async () => {
  await trongGiaoDich(async () => {
    await c.query(MIG);
    const { fn } = modelGia();
    const { d, dich } = dichTam();
    mkdirSync(join(kho, "actx", SNAP, "media", "thu-muc.jpg"), { recursive: true });
    await tin("act-u"); await anh("act-u", 0, `${SNAP}/media/thu-muc.jpg`); await anh("act-u", 1, await tepAnh("ok"));
    let dem, loi = null;
    try { dem = await dungAnhCongKhai(c, { goc: kho, nguon: ["S03"], dich, goiModel: fn, model: "haiku", runId: "act-u", offerIds: ["act-u"] }); } catch (e) { loi = e.message; }
    rmSync(d, { recursive: true, force: true });
    assert.equal(loi, null, `ACT-AC-2: tệp không đọc được làm hỏng cả lượt — ${loi}`);
    const k0 = (await c.query(`SELECT ket_qua FROM media_anh_kiem WHERE media_key = 'act_act-u_0'`)).rows[0]?.ket_qua;
    assert.equal(k0, "loi_doc", "ACT-AC-2: ảnh không đọc được không ra loi_doc");
    assert.equal((await pubCua("act-u")).map((r) => r.media_order).join(), "1", "ACT-AC-2: ảnh kế không được công khai sau ảnh loi_doc");
    assert.equal(dem.loi_doc, 1, "ACT-AC-2: đếm loi_doc");
  });
});

test("ACT-AC-5 hai tin chung ảnh, tin đầu đẩy lỗi: lượt hai trỏ tệp đã có, không đẩy tệp thứ hai", { timeout: 300_000 }, async () => {
  await trongGiaoDich(async () => {
    await c.query(MIG);
    const { fn } = modelGia();
    const { d, dich: lanh } = dichTam();
    let lan = 0;
    const loiLanMot = { loai: "thu-muc", day: async (k, w) => { if (++lan === 1) throw new Error("đích lỗi"); return lanh.day(k, w); } };
    const chung = await tepAnh("ok", { ten: "chung-q.jpg", xanh: 33 });
    await tin("act-q1"); await anh("act-q1", 0, chung);
    await tin("act-q2"); await anh("act-q2", 0, chung);
    const chay = (dich) => dungAnhCongKhai(c, { goc: kho, nguon: ["S03"], dich, goiModel: fn, model: "haiku", runId: "act-q", offerIds: ["act-q1", "act-q2"] });
    await chay(loiLanMot);
    const l2 = await chay(lanh);
    const q1 = await pubCua("act-q1"), q2 = await pubCua("act-q2");
    const sai = [];
    const o = (ten, ok) => { if (!ok) sai.push(ten); };
    o("hai tin đều có một dòng", q1.length === 1 && q2.length === 1);
    o("hai dòng trỏ cùng một tệp", q1[0]?.object_key === q2[0]?.object_key);
    o("đích chỉ có một tệp, lượt hai không đẩy", readdirSync(d).length === 1 && lan === 2 && l2.cong_khai === 1);
    rmSync(d, { recursive: true, force: true });
    assert.deepEqual(sai, [], `ACT-AC-5: ô sai — ${sai.join(" · ")}`);
  });
});

test("ACT-AC-5 chiều đỏ: khoá công khai gán từ media.media_key, băm media_url, noi_dung_sha256 thì lệnh dựng ném, nêu tên cột", { timeout: 300_000 }, async () => {
  await trongGiaoDich(async () => {
    await c.query(MIG);
    const { fn } = modelGia();
    const { d, dich } = dichTam();
    // media.media_key đúng khuôn 22 ký tự base64url — để CHECK của media_public không chặn trước, chỉ bộ soát khoá bắt được.
    await tin("act-r"); await anh("act-r", 0, await tepAnh("ok"), "https://anh-nguon.example/r/0.jpg", "Rk9PQkFSYWN0LXItMDAwMA");
    const bamCat = (x, a, cach) => createHash(a).update(String(x)).digest(cach).slice(0, 22);
    const CA = [
      ["media.media_key", (a) => a.media_key],
      ["media.media_url", (a) => bamCat(a.media_url, "sha256", "base64url")],
      ["media.media_url", (a) => bamCat(a.media_url, "md5", "hex")],
      ["media_anh_kiem.noi_dung_sha256", (_a, sha) => Buffer.from(sha, "hex").toString("base64url").slice(0, 22)],
      ["media_anh_kiem.noi_dung_sha256", (_a, sha) => sha.slice(10, 32)],
    ];
    for (const [cot, khoaCongKhai] of CA) {
      await c.query("SAVEPOINT s");
      await assert.rejects(dungAnhCongKhai(c, { goc: kho, nguon: ["S03"], dich, goiModel: fn, model: "haiku", runId: "act-do", offerIds: ["act-r"], khoaCongKhai }),
        (e) => { assert.ok(e.message.includes(cot), `ACT-AC-5 chiều đỏ: khoá suy từ ${cot} mà thông điệp không nêu cột — «${e.message}»`); return true; },
        `ACT-AC-5 chiều đỏ: khoá suy từ ${cot} vẫn được ghi`);
      await c.query("ROLLBACK TO SAVEPOINT s");
      assert.equal((await pubCua("act-r")).length, 0, `ACT-AC-5 chiều đỏ: khoá suy từ ${cot} vẫn có dòng media_public`);
    }
    rmSync(d, { recursive: true, force: true });
  });
});

test("ACT-AC-5 lệnh dựng đích supabase thiếu biến: thoát khác 0, stderr nêu tên biến, không in giá trị", () => {
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("SUPABASE_")));
  const r = spawnSync(process.execPath, [join(GOC, "pipeline/anh-cong-khai.mjs"), "--dich", "supabase"],
    { env: { ...env, SUPABASE_URL: "https://bi-mat-gia.example", DATABASE_URL: "postgres://127.0.0.1:1/khong" }, encoding: "utf8", timeout: 60_000 });
  assert.notEqual(r.status, 0, `ACT-AC-5: thiếu biến mà thoát 0 — ${r.stderr}`);
  assert.match(r.stderr, /SUPABASE_SERVICE_ROLE_KEY/, "ACT-AC-5: stderr không nêu SUPABASE_SERVICE_ROLE_KEY");
  assert.match(r.stderr, /SUPABASE_BUCKET_ANH/, "ACT-AC-5: stderr không nêu SUPABASE_BUCKET_ANH");
  assert.ok(!`${r.stdout}${r.stderr}`.includes("bi-mat-gia"), "ACT-AC-5: đầu ra in giá trị biến");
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
    await tin("act-m4"); await anh("act-m4", 0, `${SNAP}/media/khong-co-m4.jpg`);
    const ids = ["act-m1", "act-m2", "act-m3", "act-m4"];
    // Ô khác nguồn, khác loại tin: lý do loại khác nhau từng ô để cộng lẫn hai ô là lệch (chiều nguồn × kind của lệnh đo).
    await tin("act-s6", { nguon: "S06" }); await anh("act-s6", 0, await tepAnh("lo_nguon"));
    // Tin S06 có ảnh qua cổng: dòng công khai của nó phải mang mã nguồn S06, không phải mã cố định.
    await tin("act-s7", { nguon: "S06" }); await anh("act-s7", 0, await tepAnh("ok"));
    await tin("act-t1", { kind: "rent_lt" }); await anh("act-t1", 0, await tepAnh("giay_to"));
    await tin("act-t2", { kind: "rent_lt" }); await anh("act-t2", 0, await tepAnh("ok"));
    const khac = ["act-s6", "act-s7", "act-t1", "act-t2"];
    await dungAnhCongKhai(c, { goc: kho, nguon: ["S03", "S06"], dich, goiModel: fn, model: "haiku", runId: "act-r7", offerIds: [...ids, ...khac] });
    const dem = async (sql, p = []) => (await c.query(sql, p)).rows[0].n;
    // Toàn bảng: số tin đang chào khớp câu đếm độc lập.
    const toan = (await doAnh(c, {})).bang.find((r) => r.source === "S03" && r.kind === "sale");
    assert.equal(toan.tin, await dem(`SELECT count(*)::int n FROM sale_offers WHERE source = 'S03' AND kind = 'sale'`), "ACT-AC-7: số tin đang chào (toàn bảng) lệch");
    // Trên tập tin của ca (đường --ban-chep): MỌI số in so câu đếm độc lập (SQL hay đọc thư mục), lệch 0.
    const ra = await doAnh(c, { goc: kho, thuMuc: d, offerIds: [...ids, ...khac] });
    const s03 = ra.bang.find((r) => r.source === "S03" && r.kind === "sale");
    const sai = [];
    const so = (ten, may, doc) => { if (may !== doc) sai.push(`${ten}: lệnh ${may} ≠ đếm ${doc}`); };
    const tinCa = await dem(`SELECT count(*)::int n FROM sale_offers WHERE source = 'S03' AND kind = 'sale' AND offer_id = ANY($1)`, [ids]);
    so("tin", s03.tin, tinCa);
    const medias = (await c.query(`SELECT resource_record_key AS id, local_file FROM media WHERE resource_record_key = ANY($1) AND local_file IS NOT NULL`, [ids])).rows;
    so("co_tep", s03.co_tep, new Set(medias.filter((m) => existsSync(join(kho, m.local_file.split("__")[0], m.local_file))).map((m) => m.id)).size);
    so("da_xet", s03.da_xet, await dem(`SELECT count(DISTINCT m.resource_record_key)::int n FROM media_anh_kiem k JOIN media m USING (media_key) WHERE m.resource_record_key = ANY($1)`, [ids]));
    const congKhai = await dem(`SELECT count(DISTINCT resource_record_key)::int n FROM media_public WHERE resource_record_key = ANY($1)`, [ids]);
    so("cong_khai", s03.cong_khai, congKhai);
    so("ti_le", s03.ti_le, congKhai / tinCa);
    const lyDo = Object.fromEntries((await c.query(`SELECT k.ket_qua, count(*)::int n FROM media_anh_kiem k JOIN media m USING (media_key) WHERE m.resource_record_key = ANY($1) GROUP BY 1`, [ids])).rows.map((r) => [r.ket_qua, r.n]));
    so("ly_do", JSON.stringify(Object.entries(s03.ly_do).sort()), JSON.stringify(Object.entries(lyDo).sort()));
    so("dong_public", ra.dong_public, await dem(`SELECT count(*)::int n FROM media_public`));
    so("dung_khuon", ra.dung_khuon, await dem(`SELECT count(*)::int n FROM media_public WHERE object_key ~ '^[A-Za-z0-9_-]{8,128}\\.webp$'`));
    const tep = readdirSync(d);
    so("co_trung_binh_kb", ra.co_trung_binh_kb, tep.reduce((t, f) => t + statSync(join(d, f)).size, 0) / tep.length / 1024);
    so("ô có số", [tinCa, congKhai, s03.da_xet, ra.dong_public, tep.length].every((x) => x > 0) && s03.co_tep === 3, true);
    // Mã nguồn của dòng công khai = nguồn của tin (S03 và S06 đều có dòng).
    const nguonLech = (await c.query(`SELECT p.resource_record_key AS id, p.originating_system_name AS ma, o.source FROM media_public p JOIN sale_offers o ON o.offer_id = p.resource_record_key WHERE p.originating_system_name IS DISTINCT FROM o.source`)).rows;
    so("dòng công khai mang mã nguồn khác nguồn tin", nguonLech.map((r) => `${r.id} ${r.ma}≠${r.source}`).join(","), "");
    so("có dòng công khai S06", await dem(`SELECT count(*)::int n FROM media_public WHERE originating_system_name = 'S06'`), 1);
    // Mỗi ô nguồn × kind: tin, đã xét, công khai, lý do so câu đếm độc lập theo đúng ô; ô phải có mặt và có số.
    for (const [nguon, kind] of [["S03", "sale"], ["S06", "sale"], ["S03", "rent_lt"]]) {
      const r = ra.bang.find((x) => x.source === nguon && x.kind === kind), o_ = `${nguon}|${kind}`;
      if (!r) { sai.push(`ô ${o_} vắng`); continue; }
      const p = [[...ids, ...khac], nguon, kind];
      const tu = `FROM media_anh_kiem k JOIN media m USING (media_key) JOIN sale_offers o ON o.offer_id = m.resource_record_key WHERE o.offer_id = ANY($1) AND o.source = $2 AND o.kind = $3`;
      so(`${o_} tin`, r.tin, await dem(`SELECT count(*)::int n FROM sale_offers WHERE offer_id = ANY($1) AND source = $2 AND kind = $3`, p));
      so(`${o_} da_xet`, r.da_xet, await dem(`SELECT count(DISTINCT o.offer_id)::int n ${tu}`, p));
      so(`${o_} cong_khai`, r.cong_khai, await dem(`SELECT count(DISTINCT p.resource_record_key)::int n FROM media_public p JOIN sale_offers o ON o.offer_id = p.resource_record_key WHERE o.offer_id = ANY($1) AND o.source = $2 AND o.kind = $3`, p));
      const ld = Object.fromEntries((await c.query(`SELECT k.ket_qua, count(*)::int n ${tu} GROUP BY 1`, p)).rows.map((x) => [x.ket_qua, x.n]));
      so(`${o_} ly_do`, JSON.stringify(Object.entries(r.ly_do).sort()), JSON.stringify(Object.entries(ld).sort()));
      so(`${o_} có số`, r.tin > 0 && r.da_xet > 0, true);
    }
    // Host: rút lúc chạy; cấy host đầy đủ thì CHECK chặn; cấy NHÃN host (không dấu chấm) qua được CHECK thì bộ quét phải bắt.
    const host = [...tapHost(["https://anh-nguon.example/a.jpg"])][0];
    const nhan = [...nhanHost([host])][0];
    so("nhãn host rút được", typeof nhan === "string" && nhan.length >= 5, true);
    await c.query("SAVEPOINT s");
    await assert.rejects(c.query(`UPDATE media_public SET object_key = $1 WHERE resource_record_key = 'act-m1'`, [`${host}.webp`]), /media_public_object_key/, "ACT-AC-7: CHECK không chặn dòng cấy host");
    await c.query("ROLLBACK TO SAVEPOINT s");
    so("đối chứng dương bộ quét host 3/3", demChuoiCoHost([`x-${host}-y`, host.toUpperCase(), `https://${host}/z`], new Set([host])), 3);
    so("đối chứng dương bộ quét nhãn host 2/2, chuỗi sạch 0", demChuoiCoHost([`${nhan}_abc12345.webp`, `x${nhan}y`, "AbCdEfGhIjKlMnOpQrStUv"], new Set([host])), 2);
    so("media_public mang host nguồn", ra.co_host, 0);
    // Mọi host rút từ media.media_url của DB (không riêng host của ca) — đầu ra không mang host nào; nhãn chỉ soát nhãn host thử
    // (nhãn ngắn của host thật có thể trùng tên trường như «public»).
    const moiHost = tapHost((await c.query(`SELECT DISTINCT media_url FROM media WHERE media_url IS NOT NULL`)).rows.map((r) => r.media_url));
    const chuRa = JSON.stringify(ra);
    so("đầu ra đo không chứa host", [...moiHost].some((h) => chuRa.includes(h)) || chuRa.includes(nhan), false);
    await c.query("SAVEPOINT s");
    await c.query(`UPDATE media_public SET object_key = $1 WHERE resource_record_key = 'act-m1'`, [`${nhan}_cay12345.webp`]);
    await tin(`act-${nhan}`);
    await c.query(`INSERT INTO media_public (media_key, originating_system_name, resource_record_key, media_order, object_key, image_width, image_height)
      VALUES ($2, 'S03', $1, 0, 'cayresource12345.webp', 480, 360)`, [`act-${nhan}`, `${nhan}${"B".repeat(22)}`.slice(0, 22)]);
    so("cấy nhãn host vào object_key, media_key và resource_record_key → bộ quét đếm 3", (await doAnh(c, {})).co_host, 3);
    await c.query("ROLLBACK TO SAVEPOINT s");
    rmSync(d, { recursive: true, force: true });
    assert.deepEqual(sai, [], `ACT-AC-7: ${sai.join(" · ")}`);
  });
});

// ---- AC2 che-nguon-chua-khoa-anh (E3 · AC-3): lệnh dựng sinh lại khoá và tên tệp theo từ điển đọc từ DB của riêng lượt. Tên nguồn
// BỊA chèn vào source_registry trong giao dịch; bộ sinh tiêm trả chuỗi cố định để ca tất định.
const URL_LENH = new URL("../anh-cong-khai.mjs", import.meta.url);
const TEN_BIA = "Hrtmyqv";
const BAN_TRUNG = ["B".repeat(7) + "hrtmyqv" + "B".repeat(8), "HRTMYQV" + "D".repeat(15)];
const BAN_SACH = ["C".repeat(22), "E".repeat(22)];
/** Bộ sinh cho một tin một ảnh: tên tệp sinh trước (trúng rồi sạch), khoá sau (trúng rồi sạch). `ds` thay chuỗi trả. */
function sinhAC3(ds = [BAN_TRUNG[0], BAN_SACH[0], BAN_TRUNG[1], BAN_SACH[1]]) {
  const g = () => ds[Math.min(g.n++, ds.length - 1)];
  g.n = 0;
  return g;
}
const chenTenBia = (ten, code) => c.query(`INSERT INTO source_registry (code, real_name, label_vi) VALUES ($1, $2, 'BIA')`, [code, ten]);
/** Soát dòng media_public của tin bằng từ điển đọc lại từ DB; trả danh sách chỗ sai (rỗng = sạch). Không in giá trị. */
async function soatDongAC3(id) {
  const tu = await docSourceNameEntries(c);
  const dong = await pubCua(id);
  if (dong.length !== 1) return [`tin ${id} có ${dong.length} dòng media_public, cần 1`];
  return ["media_key", "object_key"].filter((k) => findSourceNames(dong[0][k], tu).length).map((k) => `media_public.${k} trùng tên nguồn`);
}

test("AC2-AC-3 lệnh dựng sinh lại theo từ điển của DB: chuỗi trúng tên nguồn bị bỏ, dòng ghi khoá và tên tệp sạch", { timeout: 300_000 }, async () => {
  await trongGiaoDich(async () => {
    await c.query(MIG);
    await chenTenBia(TEN_BIA, "S97");
    const { fn } = modelGia();
    const { d, dich } = dichTam();
    await tin("ac2-s1"); await anh("ac2-s1", 0, await tepAnh("ok"));
    const g = sinhAC3();
    const dem = await dungAnhCongKhai(c, { goc: kho, nguon: ["S03"], dich, goiModel: fn, model: "haiku", runId: "ac2-r1", offerIds: ["ac2-s1"], ngauNhien: g });
    assert.equal(dem.cong_khai, 1, "AC2-AC-3: ảnh phải công khai");
    assert.deepEqual(await soatDongAC3("ac2-s1"), [], "AC2-AC-3: dòng ghi phải sạch theo từ điển của DB");
    const [p] = await pubCua("ac2-s1");
    assert.equal(p.object_key, `${BAN_SACH[0]}.webp`, "AC2-AC-3: tên tệp phải là chuỗi sạch sinh lại");
    assert.equal(p.media_key, BAN_SACH[1], "AC2-AC-3: khoá phải là chuỗi sạch sinh lại");
    assert.equal(g.n, 4, "AC2-AC-3: bộ sinh gọi đúng 4 lần (mỗi chuỗi trúng sinh lại một lần)");
    assert.ok(readdirSync(d).includes(`${BAN_SACH[0]}.webp`), "AC2-AC-3: tệp đẩy lên đích mang tên sạch");
    rmSync(d, { recursive: true, force: true });
  });
});

test("AC2-AC-3 chiều đỏ: bản sao lệnh dựng không truyền từ điển thì dòng ghi trùng tên nguồn, soát nêu cột", { timeout: 300_000 }, async () => {
  const hong = await banSaoMoDun(URL_LENH,
    `  const tuDien = await docSourceNameEntries(client);\n  if (!tuDien.length) throw new Error("lệnh dựng: từ điển tên nguồn rỗng — không sinh khoá");\n`,
    "  const tuDien = undefined;\n");
  await trongGiaoDich(async () => {
    await c.query(MIG);
    await chenTenBia(TEN_BIA, "S97");
    const { fn } = modelGia();
    const { d, dich } = dichTam();
    await tin("ac2-s2"); await anh("ac2-s2", 0, await tepAnh("ok"));
    await hong.dungAnhCongKhai(c, { goc: kho, nguon: ["S03"], dich, goiModel: fn, model: "haiku", runId: "ac2-r2", offerIds: ["ac2-s2"], ngauNhien: sinhAC3([BAN_TRUNG[0], BAN_TRUNG[1]]) });
    const sai = await soatDongAC3("ac2-s2");
    assert.ok(sai.includes("media_public.media_key trùng tên nguồn") && sai.includes("media_public.object_key trùng tên nguồn"),
      `AC2-AC-3 chiều đỏ: bản sao bỏ từ điển phải để lọt chuỗi trùng ở cả hai cột — có ${JSON.stringify(sai)}`);
    rmSync(d, { recursive: true, force: true });
  });
});

const URL_SYNC = new URL("../sync-cloud.mjs", import.meta.url);
/** Đi trọn vòng trên dòng của tin `id`: đọc bằng câu đọc thật của đồng bộ (localReadSql + selectList), rồi che và chặn bằng mô-đun
 *  `sc` (bản thật hay bản phá). Trả chỗ sai, mỗi chỗ nêu ô; rỗng = hai ô giữ từng byte `giu`, bộ chặn không ném. */
async function tronVongAC3(sc, id, tu, giu) {
  const tok = tokensFromEntries(tu);
  const { rows: lc } = await c.query(`SELECT column_name AS c FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'media_public' ORDER BY ordinal_position`);
  const sel = selectList("media_public", lc.map((r) => r.c));
  const list = selectList("media_public", sel.cols, [], tok, { cheJs: true }).sql;
  const { rows } = await c.query(localReadSql("media_public", list, await locTinAnh(c)));
  const data = new Map([["media_public", rows.map((r) => r.j).filter((j) => JSON.parse(j).resource_record_key === id)]]);
  if (data.get("media_public").length !== 1) return [`câu đọc trả ${data.get("media_public").length} dòng của tin ${id}, cần 1`];
  const sai = [];
  sc.cheDuLieu(data, tu, { columns: { media_public: sel.cols } });
  const ra = JSON.parse(data.get("media_public")[0]);
  for (const k of ["media_key", "object_key"]) if (ra[k] !== giu[k]) sai.push(`bước che đổi ô media_public.${k}`);
  try { sc.assertNoSourceNames(data, tok, { columns: { media_public: sel.cols } }); } catch (e) { sai.push(`bộ chặn ném: ${e.message}`); }
  return sai;
}

test("AC2-AC-3 đi trọn vòng: từ điển lớn dần sau khi sinh — câu đọc của đồng bộ, bước che và bộ chặn giữ hai ô từng byte", { timeout: 300_000 }, async () => {
  // Hai bản phá của sync-cloud: bỏ chừa ở bước che, bỏ chừa ở bộ chặn (cùng chỗ cắt với chiều đỏ AC-4, AC-5 của test thuần).
  const boCheChua = await banSaoMoDun(URL_SYNC,
    "    if (c0 === 34 && chua[ct] && dungKhuonChua(chua, ct, k, JSON.parse(raw))) continue; // AC2: ô khoá ảnh đúng khuôn — không che\n", "");
  const boChanChua = await banSaoMoDun(URL_SYNC, "const { j, dai } = chuaDong(ct, j0, entries, chua);", "const { j, dai } = { j: j0, dai: null };");
  await trongGiaoDich(async () => {
    await c.query(MIG);
    const { fn } = modelGia();
    const { d, dich } = dichTam();
    await tin("ac2-s3"); await anh("ac2-s3", 0, await tepAnh("ok"));
    const khoa = "Ab3dEfGhIjKlMnOpQrStUv";
    const tep = "Zy9xWvUtSrQpOnMlKjIhGf";
    const ds = [tep, khoa];
    let n = 0;
    await dungAnhCongKhai(c, { goc: kho, nguon: ["S03"], dich, goiModel: fn, model: "haiku", runId: "ac2-r3", offerIds: ["ac2-s3"], ngauNhien: () => ds[n++] });
    const [p] = await pubCua("ac2-s3");
    assert.deepEqual([p?.media_key, p?.object_key], [khoa, `${tep}.webp`], "AC2-AC-3 đi trọn vòng: dòng ghi phải mang đúng hai chuỗi bộ sinh trả");
    // Từ điển lớn dần: hai tên BỊA 5 ký tự trùng một đoạn của khoá và của tên tệp đã ghi.
    await chenTenBia("Fghij", "S97");
    await chenTenBia("Srqpo", "S96");
    const tu = await docSourceNameEntries(c);
    // Đối chứng dương: từ điển đọc lại từ DB trúng cả hai ô — không trúng thì phép đo dưới rỗng.
    assert.ok(findSourceNames(khoa, tu).length > 0, "AC2-AC-3 đi trọn vòng: đối chứng dương — từ điển đọc lại không trúng media_key");
    assert.ok(findSourceNames(`${tep}.webp`, tu).length > 0, "AC2-AC-3 đi trọn vòng: đối chứng dương — từ điển đọc lại không trúng object_key");
    const giu = { media_key: khoa, object_key: `${tep}.webp` };
    assert.deepEqual(await tronVongAC3({ cheDuLieu, assertNoSourceNames }, "ac2-s3", tu, giu), [], "AC2-AC-3 đi trọn vòng: bản thật phải giữ hai ô, bộ chặn không ném");
    // Chiều đỏ: bản sao bỏ chừa → ca đỏ nêu ô.
    const saiChe = await tronVongAC3(boCheChua, "ac2-s3", tu, giu);
    assert.deepEqual(saiChe, ["bước che đổi ô media_public.media_key", "bước che đổi ô media_public.object_key"],
      `AC2-AC-3 đi trọn vòng chiều đỏ: bản sao bỏ chừa ở bước che phải đổi đúng hai ô — có ${JSON.stringify(saiChe)}`);
    const saiChan = await tronVongAC3(boChanChua, "ac2-s3", tu, giu);
    assert.ok(saiChan.length === 1 && /^bộ chặn ném: .*media_public\.(media_key|object_key)/.test(saiChan[0]),
      `AC2-AC-3 đi trọn vòng chiều đỏ: bản sao bỏ chừa ở bộ chặn phải ném nêu ô — có ${JSON.stringify(saiChan)}`);
    rmSync(d, { recursive: true, force: true });
  });
});
