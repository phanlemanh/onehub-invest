// do-chu-in-dam.mjs — hồ sơ _acceptance/s03-chu-in-dam-unicode-doc-nham-thue (PL46), AC-7: thước «chữ kiểu Unicode» S03 trên dữ liệu thật.
//
//   node pipeline/scripts/do-chu-in-dam.mjs          chỉ đọc (giao dịch read-only), in ô một hiện tại (tin thuê có bài bán chữ kiểu)
//   node pipeline/scripts/do-chu-in-dam.mjs --kiem   CHỈ trên DB thử `oneinvest_<…>` (db-thu), trong BEGIN…ROLLBACK, hai lượt trên CÙNG
//       bản chép: «trước» = transform-zalo với chữ đọc = chữ gốc (tiêm qua `chuDoc`) rồi xếp hạng giá (420); lùi về điểm lưu; «sau» =
//       transform-zalo luật PL46 (chữ đọc NFKC) rồi 420. Ngưỡng (hợp đồng AC-7), ở lượt sau: tin thuê S03 sống có ít nhất một bài bán
//       chữ kiểu (giá ≥ 1 tỷ, đếm bằng phép đếm riêng của thước) = 0; tin chứa bài ORIGAMI Treo-9 chỉ còn bài thuê; tin S03 sống tăng
//       trong 40–140; bài chữ kiểu là Yêu cầu trong 250–330; bài ô G (chữ kiểu, trong tin sống ở lượt trước, NFKC là câu tìm) không
//       còn trong tin nào; offer_id của tin chỉ gồm bài thường đổi ≤ 5; tin rò PL42 và tin thuê «giá tốt» rò không tăng. Vượt ngưỡng
//       nào thì thoát 1 gọi tên ngưỡng; DB sai thoát 2.
//
// Tệp mẫu (để người đọc, không ngưỡng): 20 tin mới chọn ngẫu nhiên, hạt giống cố định; chữ đã gạt URL/SĐT, chuỗi từ 8 chữ số trở lên
// thành «#», tên nguồn thật che bằng mã (sổ nguồn rỗng thì không ghi, thoát 1). Ghi ra `.acceptance-runs/s03-chu-in-dam-unicode-doc-nham-thue/`.
import { execFileSync } from "node:child_process";
import { mkdirSync, realpathSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

import { maskSourceNames } from "../lib/mask-source-names.mjs";
import { docSourceNameEntries } from "../lib/source-name-entries.mjs";
import { loadStgPosts } from "../lib/test-posts.mjs";
import { LUAT_PL44, chuDocS03, docBaiS03, gatSo, laYeuCau, runTransformZalo, tangLoai } from "../transform-zalo.mjs";
import { xepHangGia } from "../xep-hang-gia.mjs";
import { cheSo, chonNgauNhien, docNhan, khoi } from "./do-yeu-cau-lot-tin.mjs";

const DB_URL = process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest";
const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
export const TEP_MAU = path.join(GOC, ".acceptance-runs/s03-chu-in-dam-unicode-doc-nham-thue/mau-tin-moi.md");
export const HAT_GIONG = "pl46-chu-in-dam";
/** Bài thuê ORIGAMI 5,5 tr/tháng của Treo-9 (PL44, d-20261128T172059Z-19). */
export const BAI_ORIGAMI = "68758fbd53a0f84fb78759dfa7fc7c33";

/**
 * Ngưỡng hợp đồng AC-7. Bài chữ kiểu là Yêu cầu: hai đường đếm độc lập (đầu ra transform `bai_yeu_cau` và parser NFKC) lệch
 * nhau ≤ 2% và cả hai > 250 — thay khoảng tuyệt đối 283–373 đặt SAU KHI đã thấy số 347 (Mạnh chọn B 30/11, sổ d-20261130T095821Z-21).
 * Ô G rỗng không còn là hỏng: in số và căn cứ; bài ô G còn trong tin vẫn phải = 0.
 */
export const NGUONG = Object.freeze({ thueCoBaiBanKieuTran: 0, tinTangTu: 40, tinTangDen: 140, yeuCauSan: 250, yeuCauLechTran: 0.02, oGTran: 0, offerThuongDoiTran: 5, mau: 20 });
export const TRUONG_SO = Object.freeze({
  truoc: ["tin", "ro", "gia_tot_thue_ro"],
  sau: ["tin", "ro", "gia_tot_thue_ro", "thue_co_bai_ban_kieu", "origami_ban", "yeu_cau_kieu", "yeu_cau_kieu_parser", "o_g_tong", "o_g_con", "offer_thuong_doi"],
});

// Phép đếm riêng của thước: chữ kiểu = Mathematical Alphanumeric (U+1D400–1D7FF) hoặc toàn khổ (U+FF01–FF5E).
const KIEU = /[\u{1D400}-\u{1D7FF}\u{FF01}-\u{FF5E}]/u;
export const coKieuChu = (text) => KIEU.test(text ?? "");

/** Bài bán chữ kiểu (hợp đồng AC-7): có chữ kiểu và đọc NFKC (luật PL44) ra giá từ 1 tỷ — giá ấy không bao giờ là giá thuê. */
export function laBaiBanKieu(text) {
  if (!coKieuChu(text)) return false;
  const { pr } = docBaiS03(text, { luat: LUAT_PL44 });
  return pr.priceVnd != null && pr.priceVnd >= 1e9;
}

/** Bài chữ kiểu mà NFKC là câu tìm — nhánh Yêu cầu của transform (không ra loại, `laYeuCau` đúng). */
export function laYeuCauKieu(text, chuDoc = chuDocS03) {
  if (!coKieuChu(text)) return false;
  const { chu, pr } = docBaiS03(text, { chuDoc, luat: LUAT_PL44 });
  return !pr.kind && laYeuCau(chu, LUAT_PL44);
}

/**
 * Các ô của một lượt. `tin`: tin S03 sống [{offer_id, kind, post_ids}]; `chu`: post_id → chữ gốc.
 * `oG`: tập bài ô G (tính từ lượt trước); `truocTin`: tin sống lượt trước (để đếm offer_id bài thường đổi).
 */
export function demO({ tin, chu, oG = new Set(), truocTin = null }) {
  let thueCoBaiBanKieu = 0;
  const trongTin = new Set();
  for (const o of tin) {
    for (const id of o.post_ids) trongTin.add(id);
    if (o.kind !== "rent_lt") continue;
    if (o.post_ids.some((id) => laBaiBanKieu(chu.get(id)))) thueCoBaiBanKieu++;
  }
  // ORIGAMI (Treo-9): bài phải có trong bản chép và nằm trong ĐÚNG MỘT tin sống — tin thuê, không bài bán chữ kiểu nào.
  // Vắng bài, rơi khỏi mọi tin, ở hai tin, hay tin thành tin bán đều tính hỏng (origami_ban = 1).
  const tinOri = tin.filter((o) => o.post_ids.includes(BAI_ORIGAMI));
  const oriDung = chu.has(BAI_ORIGAMI) && tinOri.length === 1 && tinOri[0].kind === "rent_lt"
    && !tinOri[0].post_ids.some((id) => laBaiBanKieu(chu.get(id)));
  const origamiBan = oriDung ? 0 : 1;
  const oGCon = [...oG].filter((id) => trongTin.has(id)).length;
  let offerThuongDoi = 0;
  if (truocTin) {
    const songSau = new Set(tin.map((o) => o.offer_id));
    for (const o of truocTin) if (o.post_ids.every((id) => !coKieuChu(chu.get(id))) && !songSau.has(o.offer_id)) offerThuongDoi++;
  }
  return { thue_co_bai_ban_kieu: thueCoBaiBanKieu, origami_ban: origamiBan, o_g_con: oGCon, offer_thuong_doi: offerThuongDoi };
}

/** So hai lượt; trả tên các ngưỡng hỏng (rỗng = đạt). Thiếu trường số → ném lỗi gọi tên trường. */
export function kiemNguong({ truoc, sau, mau = null }) {
  for (const [ben, ds] of Object.entries(TRUONG_SO)) {
    const v = ben === "truoc" ? truoc : sau;
    for (const k of ds) if (typeof v?.[k] !== "number") throw new Error(`thước thiếu trường ${ben}.${k}`);
  }
  const hong = [];
  if (sau.thue_co_bai_ban_kieu > NGUONG.thueCoBaiBanKieuTran) hong.push(`thueCoBaiBanKieuTran: tin thuê có bài bán chữ kiểu ${sau.thue_co_bai_ban_kieu} > ${NGUONG.thueCoBaiBanKieuTran}`);
  if (sau.origami_ban > 0) hong.push(`origami: bài ${BAI_ORIGAMI.slice(0, 8)}… không nằm trong đúng một tin thuê sống chỉ gồm bài không bán`);
  const tang = sau.tin - truoc.tin;
  if (tang < NGUONG.tinTangTu) hong.push(`tinTangTu: tin S03 tăng ${tang} < ${NGUONG.tinTangTu}`);
  if (tang > NGUONG.tinTangDen) hong.push(`tinTangDen: tin S03 tăng ${tang} > ${NGUONG.tinTangDen}`);
  const [yt, yp] = [sau.yeu_cau_kieu, sau.yeu_cau_kieu_parser];
  if (yt <= NGUONG.yeuCauSan || yp <= NGUONG.yeuCauSan) hong.push(`yeuCauSan: bài chữ kiểu là Yêu cầu transform ${yt} · parser ${yp} — cần cả hai > ${NGUONG.yeuCauSan}`);
  if (Math.abs(yt - yp) > NGUONG.yeuCauLechTran * Math.max(yt, yp)) hong.push(`yeuCauLech: bài chữ kiểu là Yêu cầu transform ${yt} · parser ${yp} lệch quá ${NGUONG.yeuCauLechTran * 100}%`);
  if (sau.o_g_con > NGUONG.oGTran) hong.push(`oGTran: bài ô G còn trong tin ${sau.o_g_con} > ${NGUONG.oGTran}`);
  if (sau.offer_thuong_doi > NGUONG.offerThuongDoiTran) hong.push(`offerThuongDoiTran: offer_id tin bài thường đổi ${sau.offer_thuong_doi} > ${NGUONG.offerThuongDoiTran}`);
  if (sau.ro > truoc.ro) hong.push(`ro: tin rò ${truoc.ro} → ${sau.ro}`);
  if (sau.gia_tot_thue_ro > truoc.gia_tot_thue_ro) hong.push(`giaTotThueRo: tin thuê «giá tốt» rò ${truoc.gia_tot_thue_ro} → ${sau.gia_tot_thue_ro}`);
  if (mau && mau.n < Math.min(NGUONG.mau, mau.tong)) hong.push(`mau: ${mau.n} < ${NGUONG.mau} tin mới`);
  return hong;
}

export const TRUONG_MAU = Object.freeze(["ma_tin", "kind", "price_vnd", "chu_bai"]);

/** Nội dung tệp mẫu. Mỗi mục đủ TRUONG_MAU (thiếu thì ném «mẫu thiếu trường»); `che(text)` trả null khi không che được (ném). */
export function vietMau(moi, { sha, hatGiong = HAT_GIONG, che, tong }) {
  const dong = [
    "# Mẫu tin S03 mới theo luật PL46 (AC-7)",
    "",
    `sha: ${sha}`,
    `hat_giong: ${hatGiong}`,
    "",
    "Sinh bởi `pipeline/scripts/do-chu-in-dam.mjs --kiem` trên bản chép DB máy thu (ROLLBACK). Chữ đã đọc NFKC, gạt URL và SĐT, chuỗi",
    "từ 8 chữ số trở lên thành «#», tên nguồn thật che bằng mã. Mỗi mục: mã tin · loại · giá · chữ bài đầu. Không ngưỡng.",
    "",
    `## ${moi.length} trong ${tong} tin mới, chọn ngẫu nhiên`,
    "",
  ];
  if (!moi.length) dong.push("(không có)");
  for (const m of moi) {
    const thieu = TRUONG_MAU.filter((k) => !(k in m));
    if (thieu.length) throw new Error(`mẫu thiếu trường: ${thieu.join(", ")} (${m.ma_tin ?? "?"})`);
    const t = che(m.chu_bai ?? "");
    if (t == null) throw new Error("không che được tên nguồn — không ghi tệp mẫu");
    const gia = m.price_vnd == null ? "—" : Number(m.price_vnd).toLocaleString("vi-VN");
    dong.push(`- \`${m.ma_tin}\` · ${m.kind ?? "—"} · ${gia} đ: ${t.replace(/\s+/g, " ").trim()}`);
  }
  return `${dong.join("\n")}\n`;
}

// ---------------- DB ----------------

async function imLog(fn) {
  const goc = console.log;
  console.log = () => {};
  try { return await fn(); } finally { console.log = goc; }
}

async function luot(c, nhan, chuDoc) {
  const kq = await imLog(() => runTransformZalo(c, chuDoc ? { chuDoc } : {}));
  await xepHangGia(c, { savepoint: true, log: () => {} });
  const k = await khoi(c, nhan);
  const { rows } = await c.query("SELECT offer_id, kind, price_vnd::text, post_ids FROM sale_offers WHERE source = 'S03'");
  // Vòng 2 S4 (finding AC-7): Yêu cầu đếm trên đầu ra của chính lượt transform (bài nguồn «yeu-cau»), không đọc lại bằng parser.
  return { ...k.k, rows, baiYeuCau: new Set(kq.bai_yeu_cau) };
}

async function main() {
  const kiem = process.argv.includes("--kiem");
  const ten = DB_URL.split("?")[0].split("/").pop() ?? "";
  if (kiem && !/^oneinvest_[a-z0-9_]+$/.test(ten)) {
    console.error(`do-chu-in-dam --kiem: chỉ chạy trên DB thử oneinvest_<…>, không phải «${ten}»`);
    return 2;
  }
  const c = new pg.Client({ connectionString: DB_URL, ...(kiem ? {} : { options: "-c default_transaction_read_only=on" }) });
  await c.connect();
  try {
    await c.query("BEGIN");
    const { posts } = await loadStgPosts(c, "zalo");
    const chu = new Map(posts.map((p) => [p.post_id, p.text]));
    const baiKieu = posts.filter((p) => coKieuChu(p.text));
    const yeuCauKieu = (chuDoc) => baiKieu.filter((p) => laYeuCauKieu(p.text, chuDoc)).length;
    if (!kiem) {
      const { rows } = await c.query("SELECT offer_id, kind, price_vnd::text, post_ids FROM sale_offers WHERE source = 'S03'");
      const o = demO({ tin: rows, chu });
      console.log(`hiện tại: tin S03 ${rows.length} · bài chữ kiểu ${baiKieu.length} · tin thuê có bài bán chữ kiểu ${o.thue_co_bai_ban_kieu} · ` +
        `ORIGAMI hỏng ${o.origami_ban} · bài chữ kiểu là Yêu cầu (luật PL46) ${yeuCauKieu(chuDocS03)}`);
      return 0;
    }
    await c.query("SELECT pg_advisory_xact_lock(33033)");
    const entries = await docSourceNameEntries(c);
    if (!entries.length) {
      console.error("do-chu-in-dam: sổ nguồn rỗng — không che được tên nguồn trong tệp mẫu, dừng");
      return 1;
    }
    const nhan = await docNhan(c);
    const t0 = Date.now();
    const chuGoc = (t) => t ?? "";
    await c.query("SAVEPOINT pl46_truoc");
    const truoc = await luot(c, nhan, chuGoc);
    await c.query("ROLLBACK TO SAVEPOINT pl46_truoc");
    // Ô G: bài chữ kiểu nằm trong một tin sống ở lượt trước mà NFKC là câu tìm.
    const trongTinTruoc = new Set(truoc.rows.flatMap((o) => o.post_ids));
    const oG = new Set(baiKieu.filter((p) => trongTinTruoc.has(p.post_id) && laYeuCauKieu(p.text)).map((p) => p.post_id));
    const yeuCauLuot = (l) => baiKieu.filter((p) => l.baiYeuCau.has(p.post_id)).length;
    Object.assign(truoc, demO({ tin: truoc.rows, chu }), { yeu_cau_kieu: yeuCauLuot(truoc) });
    const sau = await luot(c, nhan, null);
    const yeuCauParser = yeuCauKieu(chuDocS03);
    Object.assign(sau, demO({ tin: sau.rows, chu, oG, truocTin: truoc.rows }),
      { yeu_cau_kieu: yeuCauLuot(sau), yeu_cau_kieu_parser: yeuCauParser, o_g_tong: oG.size });
    console.log(`thông tin: bài chữ kiểu là Yêu cầu đọc lại bằng parser — chữ gốc ${yeuCauKieu(chuGoc)} · NFKC ${yeuCauParser}`);
    const inKhoi = (nhanLuot, l) => console.log(`${nhanLuot}: tin S03 ${l.tin} · tin rò ${l.ro} · tin thuê «giá tốt» rò ${l.gia_tot_thue_ro} · ` +
      `tin thuê có bài bán chữ kiểu ${l.thue_co_bai_ban_kieu} · ORIGAMI hỏng ${l.origami_ban} · bài chữ kiểu là Yêu cầu ${l.yeu_cau_kieu}`);
    inKhoi("trước (chữ gốc)", truoc);
    inKhoi("sau (luật PL46, NFKC)", sau);
    console.log(`ô G: ${oG.size} bài (${[...oG].map((id) => id.slice(0, 8)).join(", ")}) · còn trong tin ${sau.o_g_con} · offer_id tin bài thường đổi ${sau.offer_thuong_doi}`);
    if (!oG.size) {
      // AC-7 (sửa 30/11): ô G rỗng thì ghi số và căn cứ, không hỏng.
      const cauTimKieu = baiKieu.filter((p) => laYeuCauKieu(p.text)).length;
      console.log(`ô G rỗng: 0 bài — căn cứ: ${cauTimKieu} bài chữ kiểu đọc NFKC là câu tìm, không bài nào nằm trong ${truoc.rows.length} tin S03 sống của lượt trước`);
    }
    console.log(`hai lượt transform-zalo + 420: ${((Date.now() - t0) / 1000).toFixed(0)} giây`);

    // Lát nhãn `s03-loai-tin` (tangLoai) đọc cùng chữ NFKC với transform từ vòng 1 S4 (SLT-DC-9); số lệch phải về 0 — chỉ in.
    const tang = tangLoai(baiKieu);
    const lech = baiKieu.filter((p) => (tang.get(p.post_id) === "van-bo") !== !docBaiS03(p.text).pr.kind).length;
    console.log(`thông tin (không ngưỡng): bài chữ kiểu mà lát nhãn tangLoai lệch transform: ${lech}`);

    const idTruoc = new Set(truoc.rows.map((o) => o.offer_id));
    const moi = sau.rows.filter((o) => !idTruoc.has(o.offer_id))
      .map((o) => ({ ma_tin: o.offer_id, kind: o.kind, price_vnd: o.price_vnd, chu_bai: chuDocS03(chu.get(o.post_ids[0]) ?? "") }));
    const mau = chonNgauNhien(moi, NGUONG.mau, HAT_GIONG, (m) => m.ma_tin);
    const hong = kiemNguong({ truoc, sau, mau: { n: mau.length, tong: moi.length } });
    const sha = execFileSync("git", ["rev-parse", "HEAD"], { cwd: GOC, encoding: "utf8" }).trim();
    try {
      const md = vietMau(mau, { sha, tong: moi.length, che: (t) => maskSourceNames(cheSo(gatSo(t)), entries) });
      mkdirSync(path.dirname(TEP_MAU), { recursive: true });
      writeFileSync(TEP_MAU, md);
      console.log(`tệp mẫu: ${path.relative(GOC, TEP_MAU)} (${mau.length} mục)`);
    } catch (e) {
      hong.push(e.message);
    }
    console.log(hong.length ? `KẾT: hỏng — ${hong.join(" · ")}` : "KẾT: đạt");
    return hong.length ? 1 : 0;
  } finally {
    await c.query("ROLLBACK").catch(() => {});
    await c.end();
  }
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().then((m) => process.exit(m), (e) => { console.error(e); process.exit(2); });
}
