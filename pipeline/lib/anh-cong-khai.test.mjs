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
      .withIccProfile("srgb").jpeg().toBuffer(),
    "dọc 900x1600": await mau(900, 1600).jpeg().toBuffer(),
    "png trong suốt": await mau(1200, 800, { alpha: true }).png().toBuffer(),
    "150x150": await mau(150, 150).jpeg().toBuffer(),
    "tệp hỏng": Buffer.from("không phải ảnh"),
  };
}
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
  assert.ok(vao.exif && vao.icc, "đối chứng: ảnh vào phải có EXIF và ICC — thước không thấy siêu dữ liệu");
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
  ["sai khuôn", async () => ({ giay_to: "false", lo_nguon: false, them: 1 }), "loi_model"],
  ["lỗi mạng", async () => { throw new Error("ECONNRESET"); }, "loi_model"],
];

test("ACT-AC-4 cổng ảnh: sáu ô model giả, chỉ «không cái nào» ra cong_khai; dòng kiểm có model, run_id, quote", async () => {
  const webp = await ANH();
  const sai = [];
  for (const [ten, goi, ky] of MA_TRAN_CONG) {
    const d = await goc.kiemCong(webp, { goiModel: goi, model: "haiku", runId: "run-act-4" });
    if (d.ket_qua !== ky) sai.push(`${ten}: ${d.ket_qua}, cần ${ky}`);
    if (d.model !== "haiku" || d.run_id !== "run-act-4") sai.push(`${ten}: thiếu model/run_id`);
    if (ky !== "loi_model" && !d.quote) sai.push(`${ten}: thiếu quote`);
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
  await assert.rejects(goc.kiemCong(await ANH(), { goiModel: async () => { goi++; return {}; }, model: "gpt-5", runId: "r" }), /ngoài ba model/);
  assert.equal(goi, 0, "ACT-AC-4: model lạ vẫn được gọi");
  for (const m of ["haiku", "deepseek", "glm"]) assert.ok(goc.MODEL_DUOC_PHEP.includes(m));
});
