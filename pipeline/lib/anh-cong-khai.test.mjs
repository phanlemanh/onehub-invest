// anh-cong-khai.test.mjs — hồ sơ anh-tin-cong-khai (AC1) E3 · AC-3 và E4 · AC-4: ảnh thu nhỏ trên ảnh dựng giả (không ảnh thật, không
// DB) và cổng ảnh với model giả. Chiều đỏ: bản sao mô-đun giữ siêu dữ liệu thì ca nêu «GPS còn».
import { strict as assert } from "node:assert";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";

import sharp from "sharp";

import * as goc from "./anh-cong-khai.mjs";

const mau = (w, h, { alpha = false, nen = { r: 120, g: 160, b: 200 } } = {}) =>
  sharp({ create: { width: w, height: h, channels: alpha ? 4 : 3, background: alpha ? { ...nen, alpha: 0.3 } : nen } });
async function anhGia() {
  return {
    "jpeg 1600x1200 có GPS": await mau(1600, 1200).withExif({ IFD0: { Make: "MayAnhThu" }, IFD3: { GPSLatitudeRef: "N", GPSLatitude: "21/1 1/1 30/1" } })
      .withIccProfile("srgb").withXmp(XMP_THU).jpeg().toBuffer(),
    "dọc 900x1600": await mau(900, 1600).jpeg().toBuffer(),
    "png trong suốt": await mau(1200, 800, { alpha: true }).png().toBuffer(),
    "150x150": await mau(150, 150).jpeg().toBuffer(),
    "tệp hỏng": Buffer.from("không phải ảnh"),
  };
}
const XMP_THU = '<?xml version="1.0"?><x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description xmlns:dc="http://purl.org/dc/elements/1.1/" dc:creator="act"/></rdf:RDF></x:xmpmeta>';
const KY = {
  "jpeg 1600x1200 có GPS": { w: 480, h: 360 },
  "dọc 900x1600": { w: 270, h: 480 },
  "png trong suốt": { w: 480, h: 320 },
  "150x150": { loi: "qua_nho" },
  "tệp hỏng": { loi: "loi_doc" },
};

async function maTranThuNho(thuNho) {
  const sai = [];
  const anh = await anhGia();
  const vao = await sharp(anh["jpeg 1600x1200 có GPS"]).metadata();
  assert.ok(vao.exif && vao.icc && vao.xmp, "đối chứng: ảnh vào phải có EXIF, XMP và ICC — thước không thấy siêu dữ liệu");
  for (const [ten, ky] of Object.entries(KY)) {
    const kq = await thuNho(anh[ten]);
    if (ky.loi) { if (kq.loi !== ky.loi) sai.push(`${ten}: ${JSON.stringify(kq.loi ?? "có ảnh")}, cần ${ky.loi}`); continue; }
    if (!kq.webp) { sai.push(`${ten}: không ra ảnh (${kq.loi})`); continue; }
    const m = await sharp(kq.webp).metadata();
    if (m.format !== "webp") sai.push(`${ten}: không phải WebP`);
    if (Math.abs(m.width - ky.w) > 1 || Math.abs(m.height - ky.h) > 1) sai.push(`${ten}: ${m.width}x${m.height}, cần ${ky.w}x${ky.h}`);
    if (m.exif) sai.push(`${ten}: GPS còn (khối EXIF còn)`);
    if (m.xmp) sai.push(`${ten}: XMP còn`);
    if (m.icc) sai.push(`${ten}: ICC còn`);
  }
  return sai;
}

test("ACT-AC-3 ảnh thu nhỏ: năm ảnh dựng giả, 480 px cạnh dài ±1, WebP, không EXIF/XMP/ICC, qua_nho, loi_doc", async () => {
  const sai = await maTranThuNho(goc.thuNho);
  assert.deepEqual(sai, [], `ACT-AC-3: ${sai.join(" · ")}`);
});

test("ACT-AC-3 tên tệp 1.000 lần không trùng, không chứa khoá tin/sha/URL", () => {
  const KHOA_TIN = "offer_abc123", SHA = goc.sha256(Buffer.from("x")), URL_MANH = "anh.thu";
  const ten = Array.from({ length: 1000 }, () => goc.tenTep());
  assert.equal(new Set(ten).size, 1000, "ACT-AC-3: tên tệp trùng");
  for (const t of ten) {
    assert.match(t, /^[A-Za-z0-9_-]{22}\.webp$/, `ACT-AC-3: tên sai khuôn «${t}»`);
    for (const x of [KHOA_TIN, SHA.slice(0, 8), URL_MANH]) assert.ok(!t.includes(x), `ACT-AC-3: tên chứa «${x}»`);
  }
  const khoa = Array.from({ length: 1000 }, () => goc.khoaCongKhai());
  assert.equal(new Set(khoa).size, 1000, "ACT-AC-3: khoá công khai trùng");
  for (const k of khoa) assert.match(k, /^[A-Za-z0-9_-]{22}$/);
});

test("ACT-AC-3 chiều đỏ: bỏ xoá siêu dữ liệu thì nêu GPS còn", async () => {
  const tam = mkdtempSync(join(dirname(new URL(import.meta.url).pathname), ".act-pha-"));
  try {
    const nguon = readFileSync(new URL("./anh-cong-khai.mjs", import.meta.url), "utf8");
    const pha = nguon.replace(".webp({ quality: 75 })", ".keepMetadata().webp({ quality: 75 })");
    assert.notEqual(pha, nguon, "chiều đỏ: không tìm thấy bước dựng WebP để phá");
    const f = join(tam, "anh-cong-khai.mjs");
    writeFileSync(f, pha);
    // bản phá import hằng sinh cùng thư mục — chép kèm để chỉ bước WebP khác bản gốc
    writeFileSync(join(tam, "vocab.generated.mjs"), readFileSync(new URL("./vocab.generated.mjs", import.meta.url), "utf8"));
    const { thuNho } = await import(pathToFileURL(f).href);
    const sai = await maTranThuNho(thuNho);
    assert.ok(sai.some((s) => s.includes("GPS còn")), `ACT-AC-3 chiều đỏ: không nêu GPS còn — ${sai.join(" · ")}`);
  } finally {
    rmSync(tam, { recursive: true, force: true });
  }
});

// ---- AC-4: cổng ảnh với model giả.
const ANH = () => mau(480, 360).webp().toBuffer();
const MA_TRAN_CONG = [
  ["giấy tờ", async () => ({ giay_to: true, lo_nguon: false, quote: "sổ hồng" }), "giay_to"],
  ["lộ nguồn", async () => ({ giay_to: false, lo_nguon: true, quote: "logo" }), "lo_nguon"],
  ["cả hai", async () => ({ giay_to: true, lo_nguon: true, quote: "hợp đồng có logo" }), "giay_to"],
  ["không cái nào", async () => ({ giay_to: false, lo_nguon: false, quote: "phòng khách" }), "cong_khai"],
  // Sai khuôn tách từng khuyết tật một ô — bỏ một phép kiểm của bộ đọc khuôn thì đúng ô ấy đỏ.
  ["sai khuôn: rỗng", async () => ({}), "loi_model"],
  ["sai khuôn: thiếu lo_nguon", async () => ({ giay_to: false, quote: "phòng" }), "loi_model"],
  ["sai khuôn: cờ là chuỗi", async () => ({ giay_to: "false", lo_nguon: false, quote: "phòng" }), "loi_model"],
  ["sai khuôn: khoá lạ", async () => ({ giay_to: false, lo_nguon: false, quote: "phòng", them: 1 }), "loi_model"],
  ["sai khuôn: thiếu quote", async () => ({ giay_to: false, lo_nguon: false }), "loi_model"],
  // AC5 khuon-tra-loi-cong-anh: ảnh sạch quote rỗng nay là đúng khuôn (tệp anh-cong-khai-khuon.test.mjs); ô giữ phép bắt việc gỡ
  // kiểm quote rỗng ở ca có cờ true.
  ["sai khuôn: quote rỗng khi có cờ true", async () => ({ giay_to: true, lo_nguon: false, quote: "  " }), "loi_model"],
  ["sai khuôn: null", async () => null, "loi_model"],
  ["sai khuôn: mảng", async () => [false, false, "phòng"], "loi_model"],
  ["lỗi mạng", async () => { throw new Error("ECONNRESET"); }, "loi_model"],
];

test("ACT-AC-4 cổng ảnh: ma trận model giả, chỉ «không cái nào» ra cong_khai; dòng kiểm có model, run_id, quote", async () => {
  const webp = await ANH();
  const sai = [];
  for (const [ten, goi, ky] of MA_TRAN_CONG) {
    let d;
    try { d = await goc.kiemCong(webp, { goiModel: goi, model: "haiku", runId: "run-act-4" }); }
    catch (e) { sai.push(`${ten}: kiemCong ném «${e.message}», cần ${ky}`); continue; }
    if (d.ket_qua !== ky) sai.push(`${ten}: ${d.ket_qua}, cần ${ky}`);
    if (d.model !== "haiku" || d.run_id !== "run-act-4") sai.push(`${ten}: thiếu model/run_id`);
    if (!d.quote) sai.push(`${ten}: thiếu quote`);
    if (ky === "loi_model" && d.quote !== (ten === "lỗi mạng" ? goc.CAN_CU_LOI.goi_loi : goc.CAN_CU_LOI.sai_khuon)) sai.push(`${ten}: quote lỗi «${d.quote}» sai loại`);
  }
  assert.deepEqual(sai, [], `ACT-AC-4: ${sai.join(" · ")}`);
});

test("ACT-AC-4 thân gửi model chỉ có ảnh + câu cố định", async () => {
  const webp = await ANH();
  let than;
  await goc.kiemCong(webp, { goiModel: async (t) => { than = t; return { giay_to: false, lo_nguon: false, quote: "x" }; }, model: "deepseek", runId: "r" });
  assert.deepEqual(Object.keys(than).sort(), ["anh_webp_base64", "cau_hoi", "model"], "ACT-AC-4: thân gửi có khoá lạ");
  assert.equal(than.cau_hoi, goc.CAU_HOI_CONG, "ACT-AC-4: câu hỏi không phải câu cố định");
  assert.equal(than.anh_webp_base64, webp.toString("base64"), "ACT-AC-4: ảnh gửi không phải ảnh thu nhỏ");
  const chu = JSON.stringify({ ...than, anh_webp_base64: "" });
  for (const x of ["offer_", "http", "S03:", "chữ bài"]) assert.ok(!chu.includes(x), `ACT-AC-4: thân gửi chứa «${x}»`);
});

test("ACT-AC-4 model ngoài ba model được phép bị từ chối trước khi gọi", async () => {
  let goi = 0;
  await assert.rejects(goc.kiemCong(await ANH(), { goiModel: async () => { goi++; return {}; }, model: "gpt-5", runId: "r" }), /ngoài ba model/, "ACT-AC-4: model lạ không bị từ chối trước khi gọi");
  assert.equal(goi, 0, "ACT-AC-4: model lạ vẫn được gọi");
  assert.deepEqual([...goc.MODEL_DUOC_PHEP], ["haiku", "deepseek", "glm"], "ACT-AC-4: danh sách model được phép khác đúng ba model");
});

// ---- AC-5: bộ soát khoá công khai (hàm thuần; lệnh dựng gọi nó trước khi ghi — chiều đỏ trên DB ở anh-cong-khai.itest.mjs).
test("ACT-AC-5 bộ soát khoá: khoá ngẫu nhiên sạch; khoá suy từ media_key, băm URL (hex/base64/base64url, cắt đầu, cắt giữa), sha nội dung thì nêu tên cột", async () => {
  const { createHash } = await import("node:crypto");
  const NGUON = { media_key: "Rk9PQkFSYWN0LXItMDAwMA", media_url: "https://anh-nguon.example/x/0.jpg", noi_dung_sha256: goc.sha256(Buffer.from("anh")) };
  const bam = (a, cach) => createHash(a).update(NGUON.media_url).digest(cach);
  const sai = [];
  for (let i = 0; i < 200; i++) { const v = goc.soatKhoaCongKhai(goc.khoaCongKhai(), NGUON); if (v.length) sai.push(`khoá ngẫu nhiên bị báo: ${v.join("; ")}`); }
  const CA = [
    ["media.media_key", NGUON.media_key],
    ["media.media_url", bam("sha256", "base64url").slice(0, 22)],
    ["media.media_url", bam("sha256", "hex").slice(0, 22)],
    ["media.media_url", bam("sha256", "hex").slice(30, 52)],
    ["media.media_url", bam("md5", "hex").slice(0, 22)],
    ["media.media_url", bam("sha1", "base64url").slice(0, 22)],
    ["media.media_url", bam("md5", "base64").slice(0, 22)],
    ["media_anh_kiem.noi_dung_sha256", NGUON.noi_dung_sha256.slice(0, 22)],
    ["media_anh_kiem.noi_dung_sha256", Buffer.from(NGUON.noi_dung_sha256, "hex").toString("base64url").slice(5, 27)],
  ];
  for (const [cot, khoa] of CA) {
    const v = goc.soatKhoaCongKhai(khoa, NGUON);
    if (!v.some((x) => x.includes(cot))) sai.push(`khoá suy từ ${cot} («${khoa}») không bị nêu — ${v.join("; ") || "sạch"}`);
  }
  if (!goc.soatKhoaCongKhai("ngắn", NGUON).some((x) => x.includes("khuôn"))) sai.push("khoá sai khuôn không bị nêu");
  assert.deepEqual(sai, [], `ACT-AC-5: ${sai.join(" · ")}`);
});

// ---- AC-5 (đích supabase): tải lên lỗi thì day ném — lệnh dựng không ghi dòng cho ảnh chưa lên thùng.
test("ACT-AC-5 đích supabase: tải lên trả lỗi thì day ném, trả ok thì không", async () => {
  const { taoDich } = await import("./day-anh.mjs");
  const env = { SUPABASE_URL: "https://thu.invalid", SUPABASE_SERVICE_ROLE_KEY: "k", SUPABASE_BUCKET_ANH: "b" };
  const loi = taoDich({ loai: "supabase", env, fetchImpl: async () => ({ ok: false, status: 500 }) });
  await assert.rejects(loi.day("abcdefgh12345678901234.webp", Buffer.from("x")), /500/, "ACT-AC-5: supabase trả 500 mà day không ném");
  const ok = taoDich({ loai: "supabase", env, fetchImpl: async () => ({ ok: true, status: 200 }) });
  await ok.day("abcdefgh12345678901234.webp", Buffer.from("x"));
});

// ---- AC-5 (đích supabase): thiếu RIÊNG từng biến (hai biến kia đủ) thì không dựng được đích, thông điệp nêu đúng tên biến.
test("ACT-AC-5 đích supabase thiếu riêng từng biến: ném, nêu tên biến, không in giá trị", async () => {
  const { taoDich, BIEN_SUPABASE } = await import("./day-anh.mjs");
  const DU = { SUPABASE_URL: "https://gia-tri-url.invalid", SUPABASE_SERVICE_ROLE_KEY: "gia-tri-khoa", SUPABASE_BUCKET_ANH: "gia-tri-thung" };
  assert.deepEqual([...BIEN_SUPABASE].sort(), Object.keys(DU).sort(), "ACT-AC-5: danh sách biến của đích supabase khác ba biến");
  for (const thieu of Object.keys(DU)) {
    const env = { ...DU, [thieu]: "" };
    let loi = null;
    try { taoDich({ loai: "supabase", env, fetchImpl: async () => ({ ok: true }) }); } catch (e) { loi = String(e.message); }
    assert.ok(loi?.includes(thieu), `ACT-AC-5: thiếu ${thieu} mà đích supabase vẫn dựng được hay không nêu tên — ${loi}`);
    for (const v of Object.values(DU)) assert.ok(!loi.includes(v), `ACT-AC-5: thông điệp in giá trị biến`);
  }
});

test("ACT-AC-7 dòng in của lệnh đo: mỗi cột đúng số theo đầu bảng", async () => {
  const { DAU_BANG, dongIn } = await import("../scripts/do-anh-cong-khai.mjs");
  const r = { source: "S03", kind: "sale", tin: 11, co_tep: 7, da_xet: 5, cong_khai: 3, ti_le: 3 / 11, ly_do: { giay_to: 2 } };
  const dau = DAU_BANG.split(" | "), cot = dongIn(r).split(" | ");
  const can = { "nguồn": "S03", kind: "sale", "tin đang chào": "11", "có ảnh đầu có tệp": "7", "đã xét": "5", "công khai": "3", "tỉ lệ": "27.3%", "loại theo lý do": '{"giay_to":2}' };
  const sai = dau.length !== cot.length ? [`${cot.length} cột, đầu bảng ${dau.length}`] : dau.filter((t, i) => cot[i] !== can[t]).map((t) => `${t}: ${cot[dau.indexOf(t)]}`);
  assert.deepEqual(sai, [], `ACT-AC-7: dòng in lệch đầu bảng — ${sai.join(" · ")}`);
});

test("ACT-AC-8 trang soát mẫu: mỗi tin một mục, hiện mọi ảnh đã xét bị loại và ảnh thu nhỏ đã đẩy", async () => {
  const { trangSoat } = await import("./anh-cong-khai-mau.mjs");
  const muc = [
    { nhom: "cong_khai", object_key: "AbCdEfGh12345678.webp", anh: [{ local_file: "s1__a.jpg", ket_qua: "giay_to", quote: "sổ" }, { local_file: "s1__b.jpg", ket_qua: "cong_khai", quote: "phòng" }] },
    { nhom: "lo_nguon", object_key: null, anh: ["giay_to", "qua_nho", "lo_nguon"].map((k, i) => ({ local_file: `s1__h${i}.jpg`, ket_qua: k, quote: null })) },
  ];
  const { html, theoNhom } = trangSoat({ hat: "h", goc: "/kho", thuMucAnh: "/dich", muc });
  const sai = [];
  if ((html.match(/data-muc /g) ?? []).length !== 2) sai.push("số mục khác số tin");
  const loai = [...html.matchAll(/data-anh-loai="([^"]+)"/g)].map((m) => m[1]).join(",");
  if (loai !== "giay_to,giay_to,qua_nho,lo_nguon") sai.push(`ảnh loại trên trang: ${loai}`);
  if (!html.includes('data-anh-cong-khai src="file:///dich/AbCdEfGh12345678.webp"')) sai.push("thiếu ảnh thu nhỏ đã đẩy");
  if (JSON.stringify(theoNhom) !== '{"cong_khai":1,"lo_nguon":1}') sai.push(`đếm nhóm ${JSON.stringify(theoNhom)}`);
  assert.deepEqual(sai, [], `ACT-AC-8: ${sai.join(" · ")}`);
});

test("ACT-AC-4 lệnh dựng từ chối model ngoài ba model trước khi chạm DB", async () => {
  const { dungAnhCongKhai } = await import("../anh-cong-khai.mjs");
  const client = { query: async () => { throw new Error("chạm DB"); } };
  await assert.rejects(dungAnhCongKhai(client, { model: "gpt-5", goiModel: async () => ({}), dich: {} }),
    (e) => { assert.match(e.message, /ngoài ba model/, `ACT-AC-4: lệnh dựng nhận model ngoài trước khi chạm DB — ${e.message}`); return true; });
});

test("HT69-AC-9 đích xoá: thư mục và supabase trả xoa | khong_co; sai thùng, lỗi máy chủ, khoá sai khuôn thì ném", async () => {
  const { taoDich } = await import("./day-anh.mjs");
  const k = "ht69abcdefgh.webp";
  const d = mkdtempSync(join(tmpdir(), "ht69-dich-"));
  const tm = taoDich({ loai: "thu-muc", thuMuc: d });
  await tm.day(k, Buffer.from("x"));
  assert.deepEqual([await tm.xoa(k), await tm.xoa(k)], ["xoa", "khong_co"]);
  await assert.rejects(tm.xoa("../x.webp"), /object_key sai khuôn/);
  rmSync(d, { recursive: true, force: true });
  const env = { SUPABASE_URL: "https://thu.example", SUPABASE_SERVICE_ROLE_KEY: "khoa-gia", SUPABASE_BUCKET_ANH: "thung" };
  const goi = [];
  const dich = (status, than) => taoDich({ loai: "supabase", env, fetchImpl: async (u, o) => { goi.push([o.method, u]); return { ok: status < 300, status, json: async () => than }; } });
  assert.equal(await dich(200, {}).xoa(k), "xoa");
  assert.deepEqual(goi, [["DELETE", `https://thu.example/storage/v1/object/thung/${k}`]]);
  assert.equal(await dich(404, {}).xoa(k), "khong_co");
  assert.equal(await dich(400, { statusCode: "404", error: "not_found", message: "Object not found" }).xoa(k), "khong_co");
  await assert.rejects(dich(400, { statusCode: "404", error: "Bucket not found", message: "Bucket not found" }).xoa(k), /supabase xoá trả 400/);
  await assert.rejects(dich(404, { message: "Bucket not found" }).xoa(k), /supabase xoá trả 404/);
  await assert.rejects(dich(500, {}).xoa(k), /supabase xoá trả 500/);
  await assert.rejects(dich(403, { statusCode: "403" }).xoa(k), /supabase xoá trả 403/);
});
