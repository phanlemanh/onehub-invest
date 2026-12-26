#!/usr/bin/env node
// label-nhap-ghep.mjs — PL35 tap-nhan-ghep-tin-hai-khu (AC-5, AC-6, AC-7): nháp nhãn toà, trục, căn cho bài của lát
// `hai-khu-ghep`, ghi vào eval_label_items.draft theo khuôn màn /ops/labels đọc (app/src/lib/labels-cuon-chieu.ts nhapTuDraft).
//   node --env-file=.env pipeline/label-nhap-ghep.mjs --lat hai-khu-ghep [--gioi-han N] [--lam-lai] [--thu]
// Tác tử đi qua cửa agent (BT9 mot-cua-goi-model, ADR-0020 điều 1): một tiến trình agent/src/runtime/cua-dong.ts mỗi lượt; model,
// đường gọi (anthropic thẳng / Gateway, tự lùi), trần tiền của lượt và sổ ai_calls do cửa giữ theo việc «label-nhap-ghep» của
// agent/config/model-agent.json. Hết tiền: lát dừng, in `JOB FAIL [label-nhap-ghep] het-tien`, thoát 4; hết trần của lượt: in
// `JOB FAIL [label-nhap-ghep] het-tran`, thoát 4. --tran-usd <USD> đặt trần khác cho lượt này.
// Tác tử chỉ nhận chữ bài và danh sách toà/trục của
// khu đọc từ danh bạ — không nhận, không đọc phát biểu hay kết quả gắn của PL20. Mỗi ô kèm câu trích nguyên văn; câu trích
// không có trong chữ bài thì ô đó để trống. Bài đã có nhãn người: không đổi draft. Lệnh không ghi eval_labels (Luật 7: nháp
// chờ người duyệt). Bài đã có nháp thì bỏ qua, trừ khi --lam-lai. --thu: gọi tác tử, in, không ghi.
// va-nhap-ghep-luu-dang-tra-loi (01/12): trần token ra MAX_TOKEN_RA (Haiku 5.5 nghĩ trước khi trả, max_tokens tính cả thinking —
// trần 600 cũ cắt JSON giữa chừng); mỗi lời gọi xếp một trong bảy dạng trả lời (dangTraLoi), đếm theo dạng và — khi có
// --ghi-dang <tệp.jsonl> — ghi một dòng dạng trả lời kèm đầu/cuối chữ khi không đọc được. Sổ ai_calls (052): cửa ghi một dòng
// mỗi lời gọi, kể cả với --thu (lời gọi thử vẫn tốn tiền); cột trace = `<lát>/<item_id>`.
import { execFileSync } from "node:child_process";
import { appendFileSync, realpathSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

import { moCuaAgent } from "./lib/cua-agent.mjs";
import { khuCuaNhom } from "./lib/eval-labels.mjs";
import { docDanhBaKhu, KHU_SLUG } from "./lib/mau-hai-khu.mjs";

export const CACH_DOC = "ghep";
/** Trần token ra mỗi lời gọi, hai đường — bằng MAX_TOKEN_RA của đọc gộp S03 (agent/src/enrich/doc-gop-s03/doc.ts), cùng model,
 * cùng luật giữ thinking mặc định. max_tokens của Haiku 5.5 tính cả token thinking. */
export const MAX_TOKEN_RA = 8000;
/** Bảy dạng trả lời của model, theo thứ tự ưu tiên khi xếp (dangTraLoi). Lỗi gọi (không có trả lời) đếm riêng là `loi-goi`. */
export const DANG = Object.freeze(["tu-choi", "object", "cat-max-tokens", "rong", "mang", "khong-ngoac", "json-hong"]);
/** Khoá siêu dữ liệu lời gọi gắn lên kết quả (không liệt kê được — không đổi object trả về) và lên lỗi của tác tử. */
export const META = Symbol.for("label-nhap-ghep.meta");
export const O_GHEP = Object.freeze(["building", "stack", "unit_number"]);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DATABASE_URL = process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest";

/** Chuẩn hoá để so câu trích: NFC, chữ thường, gộp khoảng trắng. */
const chuanTrich = (s) => String(s ?? "").normalize("NFC").toLowerCase().replace(/\s+/g, " ").trim();
/** Câu trích có nguyên văn trong chữ bài (sau chuẩn hoá khoảng trắng và hoa thường). */
export const trichCo = (trich, chu) => { const q = chuanTrich(trich); return q.length > 0 && chuanTrich(chu).includes(q); };

/**
 * Trả lời của tác tử → draft khuôn màn. Ô chỉ có mặt khi có giá trị VÀ câu trích có trong chữ bài; còn lại để trống
 * (không có khoá — màn hiện ô rỗng, người tự điền).
 * @param {Record<string, { v?: unknown, trich?: string } | null | undefined>} traLoi
 * @param {string} chu chữ bài
 */
export function draftTuTraLoi(traLoi, chu) {
  const o = {}, can_cu = {}, bo = [];
  for (const f of O_GHEP) {
    const x = traLoi?.[f];
    const v = x?.v === null || x?.v === undefined ? "" : String(x.v).trim();
    if (!v) continue;
    if (!trichCo(x.trich, chu)) { bo.push(f); continue; }
    o[f] = v;
    can_cu[f] = { trich: String(x.trich), basis: "chu_bai" };
  }
  return { draft: { hien: CACH_DOC, o_nguoi: [], cach_doc: { [CACH_DOC]: { trang_thai: "co", o, can_cu } } }, bo };
}

const HUONG_DAN = `Bạn đọc một bài rao bất động sản trong nhóm cư dân và điền ba ô vị trí của căn được rao:
- building: tên toà, chọn đúng một tên trong danh sách toà cho sẵn; bài nêu toà không có trong danh sách hoặc nêu nhiều toà thì để null.
- stack: mã trục (hai chữ số cuối của mã căn, ví dụ căn 1210 thì trục 10); chỉ điền khi bài nêu mã căn hoặc trục.
- unit_number: mã căn đúng như bài viết (ví dụ S1.01-1210); chỉ điền khi bài nêu.
Mỗi ô kèm "trich": câu trích NGUYÊN VĂN, ngắn, chép từ bài làm căn cứ. Không suy đoán; không có căn cứ trong bài thì v = null.
Chỉ trả về một object JSON: {"building":{"v":...,"trich":...},"stack":{"v":...,"trich":...},"unit_number":{"v":...,"trich":...}}`;

/** Lỗi hết tiền nhà cung cấp (HTTP 402 hay kiểu billing_error / insufficient_funds — cửa agent phân lớp): nhapLat dừng cả lát. */
export class LoiHetTien extends Error {
  constructor(chiTiet) { super(`label-nhap-ghep: nhà cung cấp hết tiền (${chiTiet ?? "-"})`); this.het_tien = true; this.lop_dung = "het-tien"; }
}
/** Khoá sai / bị từ chối trên mọi đường (cửa agent đã tự lùi đường): dừng cả lát. */
export class LoiKhoa extends Error {
  constructor(chiTiet) { super(`label-nhap-ghep: nhà cung cấp từ chối khoá (${chiTiet ?? "-"})`); this.lop_dung = "khoa"; }
}
/** Lời gọi kế có thể vượt trần tiền của lượt (tran_usd của việc label-nhap-ghep trong agent/config/model-agent.json, hay
 * --tran-usd): cửa không gửi; dừng cả lát. */
export class LoiHetTran extends Error {
  constructor(chiTiet) { super(`label-nhap-ghep: hết trần tiền của lượt (${chiTiet ?? "-"})`); this.het_tran = true; this.lop_dung = "het-tran"; }
}
/** Cửa không mở được (tệp cấu hình sai, thiếu khoá mọi đường) hay tiến trình cửa chết giữa lượt: dừng cả lát. */
export class LoiCua extends Error {
  constructor(lop, chiTiet) { super(`label-nhap-ghep: cửa agent ${lop} (${chiTiet ?? "-"})`); this.lop_dung = lop; }
}

/** Dòng lỗi của cửa → lỗi của lát theo lớp (một bảng, test canh). */
export function loiTuCua(d) {
  if (d.lop === "het-tien") return new LoiHetTien(d.loi);
  if (d.lop === "khoa") return new LoiKhoa(d.loi);
  if (d.lop === "het-tran" || d.lop === "het-tran-chung") return new LoiHetTran(d.loi);
  if (d.lop === "cau-hinh" || d.lop === "tran-khong-doc-duoc") return new LoiCua(d.lop, d.loi);
  return new Error(`label-nhap-ghep: lời gọi lỗi (${d.lop ?? "khac"})`);
}

/** Lời của một bài gửi qua cửa — lời dặn + chữ vào, đúng như bộ gọi thẳng cũ (PL35). */
export const loiCuaBai = ({ chu, toa, truc }) => ({
  system: HUONG_DAN,
  input: `Danh sách toà: ${toa.join(", ") || "(trống)"}\nTrục đã biết: ${truc.join(", ") || "(trống)"}\n\nBài:\n${chu}`,
});

/**
 * Tác tử qua cửa agent (BT9, ADR-0020 điều 1): một tiến trình cửa mỗi lượt (lib/cua-agent.mjs); model, đường, trần tiền và sổ
 * ai_calls do cửa giữ (việc «label-nhap-ghep» trong agent/config/model-agent.json). Trả hàm gọi `(vao, {trace}) → object` cùng
 * khuôn tác tử cũ, kèm `model` và `dong()` (đóng tiến trình, trả số USD đã chi).
 * @param {{ root?: string, tranUsd?: number, chay?: Function }} o
 */
export async function tacTuCua({ root, tranUsd, chay } = {}) {
  const cua = await moCuaAgent({ viec: "label-nhap-ghep", root, tranUsd, maxTokens: MAX_TOKEN_RA, chay });
  const goi = async (vao, { trace } = {}) => {
    const d = await cua.goi({ ...loiCuaBai(vao), max_tokens: MAX_TOKEN_RA, trace, kieu_ra: "json-object" });
    if (!d.ok) throw d.lop === "chet" ? new LoiCua("chet", d.loi) : loiTuCua(d);
    return docTraLoi(d.text ?? "", { model: d.model ?? cua.model, stop: d.finish ?? null, in: d.usage?.in ?? null, out: d.usage?.out ?? null });
  };
  goi.model = cua.model;
  goi.dong = cua.dong;
  return goi;
}

/**
 * Xếp dạng trả lời: `tu-choi` (stop refusal / content_filter / content-filter) · `object` (đọc được object JSON) · `cat-max-tokens` (stop
 * max_tokens / length) · `rong` (không chữ) · `mang` (JSON mảng) · `khong-ngoac` (không có «{») · `json-hong` (còn lại).
 * @param {{ text?: string|null, stop?: string|null }} t
 * @returns {{ dang: string, o: object|null }}
 */
export function dangTraLoi({ text, stop } = {}) {
  if (stop === "refusal" || stop === "content_filter" || stop === "content-filter") return { dang: "tu-choi", o: null };
  const s = String(text ?? "").replace(/```(?:json)?/g, "");
  const a = s.indexOf("{"), b = s.lastIndexOf("}");
  let o = null;
  try { o = a >= 0 && b > a ? JSON.parse(s.slice(a, b + 1)) : null; } catch { o = null; }
  if (o && typeof o === "object" && !Array.isArray(o)) return { dang: "object", o };
  if (stop === "max_tokens" || stop === "length") return { dang: "cat-max-tokens", o: null };
  if (!s.trim()) return { dang: "rong", o: null };
  const m = s.indexOf("["), n = s.lastIndexOf("]");
  let arr = null;
  try { arr = m >= 0 && n > m ? JSON.parse(s.slice(m, n + 1)) : null; } catch { arr = null; }
  if (Array.isArray(arr)) return { dang: "mang", o: null };
  if (a < 0) return { dang: "khong-ngoac", o: null };
  return { dang: "json-hong", o: null };
}

/** Lỗi trả lời không đọc được — mang dạng, để đếm và để ghi sổ. */
export class LoiDang extends Error {
  constructor(dang) { super(`label-nhap-ghep: trả lời của model không phải object JSON (dạng: ${dang})`); this.dang = dang; }
}

/** Chữ model trả về → object JSON; không đọc được là LỖI (đếm vào loi, không ghi nháp rỗng — nháp rỗng làm lần sau bỏ qua bài).
 * Siêu dữ liệu `meta` (model, stop, token, chữ) gắn lên kết quả hay lỗi qua khoá META. */
function docTraLoi(raw, meta) {
  const { dang, o } = dangTraLoi({ text: raw, stop: meta.stop });
  const m = { ...meta, dang, text: String(raw ?? "") };
  if (dang !== "object") { const e = new LoiDang(dang); e[META] = m; throw e; }
  Object.defineProperty(o, META, { value: m, enumerable: false });
  return o;
}

/** Một dòng «dạng trả lời: …» theo thứ tự DANG rồi `loi-goi`; dạng 0 lời gọi không in. */
export function dongDang(dem) {
  const thu = [...DANG, "loi-goi"];
  const ds = thu.filter((d) => dem?.[d]).map((d) => `${d} ${dem[d]}`);
  return `dạng trả lời: ${ds.length ? ds.join(" · ") : "(không lời gọi)"}`;
}

/** Dòng tệp --ghi-dang cho một lời gọi; chữ đầu/cuối chỉ khi không đọc được và có chữ. */
export function dongGhiDang(item_id, dang, meta) {
  const text = meta?.text ?? "";
  const d = { item_id, dang, ghi_draft: dang === "object", stop: meta?.stop ?? null, in: meta?.in ?? null, out: meta?.out ?? null, ky_tu: text.length };
  if (dang !== "object" && text) { d.dau = text.slice(0, 160); d.cuoi = text.slice(-160); }
  return d;
}

/**
 * Nháp cả lát. Đọc: eval_label_items, eval_labels (chỉ để biết bài đã có nhãn người), stg_zalo_posts (chữ, tên nhóm), danh bạ
 * khu (buildings, stacks, asset_nodes, registry_aliases). Ghi: eval_label_items.draft của bài chưa có nhãn người.
 * @param {import("pg").Client} c
 * @param {{ lat: string, tacTu: (vao: {chu: string, toa: string[], truc: string[]}) => Promise<object|null>, gioiHan?: number, lamLai?: boolean, thu?: boolean }} o
 */
export async function nhapLat(c, { lat, tacTu, gioiHan = Infinity, lamLai = false, thu = false, ghiDang = null, dauDang = {} }) {
  const danhBa = {};
  for (const [khu, slug] of Object.entries(KHU_SLUG)) {
    const d = await docDanhBaKhu(c, slug);
    const tenToa = new Map(d.toa.map((t) => [t.key, t.ten[0] ?? t.key]));
    danhBa[khu] = { toa: d.toa.flatMap((t) => t.ten), truc: d.truc.map((s) => `${tenToa.get(s.toa_key)}/${s.truc}`) };
  }
  const { rows } = await c.query(
    `SELECT i.item_id::int, i.ref_id, i.draft IS NOT NULL AS co_nhap, p.text, p.group_name,
            EXISTS (SELECT 1 FROM eval_labels l WHERE l.item_id = i.item_id) AS co_nguoi
       FROM eval_label_items i
       JOIN LATERAL (SELECT text, group_name FROM stg_zalo_posts WHERE post_id = i.ref_id ORDER BY captured_at DESC LIMIT 1) p ON true
      WHERE i.lat = $1 AND (i.ghep->>'trung_voi') IS NULL
      ORDER BY i.item_id`, [lat]);
  const kq = { lat, tong: rows.length, bo_co_nguoi: 0, bo_co_nhap: 0, bo_khu: 0, goi: 0, ghi: 0, o_bo_trich: 0, loi: 0, mau: [], dang: {} };
  if (ghiDang) writeFileSync(ghiDang, JSON.stringify({ dau: true, ...dauDang, max_token_ra: MAX_TOKEN_RA, model: tacTu.model ?? null, lat, thu, at: new Date().toISOString() }) + "\n");
  for (const r of rows) {
    if (r.co_nguoi) { kq.bo_co_nguoi++; continue; }
    if (r.co_nhap && !lamLai) { kq.bo_co_nhap++; continue; }
    const khu = khuCuaNhom(r.group_name);
    if (!khu) { kq.bo_khu++; continue; }
    if (kq.goi >= gioiHan) break;
    kq.goi++;
    let traLoi, loi = null;
    const t0 = Date.now();
    try { traLoi = await tacTu({ chu: r.text ?? "", ...danhBa[khu] }, { trace: `${lat}/${r.item_id}` }); } catch (e) { loi = e; }
    const meta = (loi ? loi[META] : traLoi?.[META]) ?? null;
    const dang = loi ? (loi.dang ?? "loi-goi") : (meta?.dang ?? "object");
    kq.dang[dang] = (kq.dang[dang] ?? 0) + 1;
    if (ghiDang) appendFileSync(ghiDang, JSON.stringify(dongGhiDang(r.item_id, dang, meta)) + "\n");
    if (loi) {
      const e = loi;
      kq.loi++; kq.loi_cuoi = String(e.message ?? e);
      if (e?.het_tien) { kq.het_tien = true; break; } // hết tiền: mọi lời gọi sau cũng hỏng — dừng cả lát
      if (e?.het_tran) { kq.het_tran = true; break; } // hết trần tiền của lượt: cửa không gửi lời kế — dừng cả lát
      if (e?.lop_dung === "khoa") { kq.khoa_sai = true; break; } // khoá sai, hết đường: dừng cả lát, không bắn tiếp
      if (["cau-hinh", "chet", "tran-khong-doc-duoc"].includes(e?.lop_dung)) { kq.cua_hong = e.lop_dung; break; } // cửa không dùng được
      continue;
    }
    const { draft, bo } = draftTuTraLoi(traLoi, r.text ?? "");
    kq.o_bo_trich += bo.length;
    if (kq.mau.length < 3) kq.mau.push({ item_id: r.item_id, o: draft.cach_doc[CACH_DOC].o, bo });
    if (thu) continue;
    // Điều kiện lặp lại ngay ở câu ghi: người có thể vừa gắn trong lúc tác tử đọc.
    const res = await c.query(
      `UPDATE eval_label_items SET draft = $2::jsonb
        WHERE item_id = $1 AND NOT EXISTS (SELECT 1 FROM eval_labels l WHERE l.item_id = $1)`, [r.item_id, JSON.stringify(draft)]);
    kq.ghi += res.rowCount;
  }
  return kq;
}

function docCo(argv) {
  const co = { lamLai: false, thu: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--lam-lai") co.lamLai = true;
    else if (a === "--thu") co.thu = true;
    else if (a === "--lat") co.lat = argv[++i];
    else if (a === "--gioi-han") co.gioiHan = Number(argv[++i]);
    else if (a === "--ghi-dang") co.ghiDang = argv[++i];
    else if (a === "--tran-usd") co.tranUsd = Number(argv[++i]);
    else throw new Error(`label-nhap-ghep: cờ lạ «${a}»`);
  }
  if (!co.lat) throw new Error("label-nhap-ghep: thiếu --lat");
  if (co.ghiDang !== undefined && !co.ghiDang) throw new Error("label-nhap-ghep: --ghi-dang cần đường tệp");
  if (co.gioiHan !== undefined && !(Number.isInteger(co.gioiHan) && co.gioiHan > 0)) throw new Error("label-nhap-ghep: --gioi-han phải là số nguyên dương");
  if (co.tranUsd !== undefined && !(Number.isFinite(co.tranUsd) && co.tranUsd >= 0)) throw new Error("label-nhap-ghep: --tran-usd phải là số không âm");
  return co;
}

/** Sha của mã đang chạy (dòng đầu tệp --ghi-dang, nối số đo với một bản mã); không đọc được thì null. */
function shaMa() {
  try { return execFileSync("git", ["rev-parse", "HEAD"], { cwd: ROOT, encoding: "utf8" }).trim(); } catch { return null; }
}

async function main() {
  const co = docCo(process.argv.slice(2));
  const c = new pg.Client({ connectionString: DATABASE_URL });
  await c.connect();
  let tacTu = null;
  try {
    try { tacTu = await tacTuCua({ tranUsd: co.tranUsd }); } catch (e) {
      console.error(e.message ?? e); console.error(`JOB FAIL [label-nhap-ghep] cua-${e.lop ?? "chet"}`); process.exitCode = 1; return;
    }
    const { tranUsd: _t, ...coLat } = co;
    const kq = await nhapLat(c, { ...coLat, tacTu, dauDang: { sha: shaMa() } });
    console.log(`label-nhap-ghep: lát ${kq.lat} · ${kq.tong} bài · gọi ${kq.goi} · ghi ${kq.ghi}${co.thu ? " (--thu: không ghi)" : ""}`);
    console.log(`bỏ: có nhãn người ${kq.bo_co_nguoi} · đã có nháp ${kq.bo_co_nhap} · nhóm không khớp khu ${kq.bo_khu} · ô bỏ vì câu trích không có trong bài ${kq.o_bo_trich} · lỗi gọi ${kq.loi}`);
    console.log(dongDang(kq.dang));
    for (const m of kq.mau) console.log(`mẫu item ${m.item_id}: ${JSON.stringify(m.o)}${m.bo.length ? ` · bỏ ${m.bo.join(",")}` : ""}`);
    if (kq.het_tien) { console.error(`lỗi gọi cuối: ${kq.loi_cuoi}`); console.error("JOB FAIL [label-nhap-ghep] het-tien"); process.exitCode = 4; }
    else if (kq.het_tran) { console.error(`lỗi gọi cuối: ${kq.loi_cuoi}`); console.error("JOB FAIL [label-nhap-ghep] het-tran"); process.exitCode = 4; }
    else if (kq.khoa_sai) { console.error(`lỗi gọi cuối: ${kq.loi_cuoi}`); console.error("JOB FAIL [label-nhap-ghep] khoa"); process.exitCode = 1; }
    else if (kq.cua_hong) { console.error(`lỗi gọi cuối: ${kq.loi_cuoi}`); console.error(`JOB FAIL [label-nhap-ghep] cua-${kq.cua_hong}`); process.exitCode = kq.cua_hong === "tran-khong-doc-duoc" ? 7 : 1; }
    else if (kq.loi) { console.error(`lỗi gọi cuối: ${kq.loi_cuoi}`); process.exitCode = 1; }
  } finally {
    const chi = tacTu ? await tacTu.dong() : null;
    if (chi !== null) console.log(`cửa agent: đã chi ${Number(chi).toFixed(4)} USD (giá của agent/config/model-agent.json)`);
    await c.end();
  }
}

const isMain = process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) main().catch((e) => { console.error(e.message ?? e); process.exit(1); });
