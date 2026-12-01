// do-gia-thue-sai.mjs — hồ sơ _acceptance/s03-loc-gia-thue-sai (PL44), AC-6: thước «tin thuê giá sai» S03 trên dữ liệu thật.
//
//   node pipeline/scripts/do-gia-thue-sai.mjs          chỉ đọc (giao dịch read-only), in hai ô tin thuê 100 triệu–1 tỷ hiện tại
//   node pipeline/scripts/do-gia-thue-sai.mjs --kiem   CHỈ trên DB thử `oneinvest_<…>` (db-thu), trong BEGIN…ROLLBACK, hai lượt trên
//       CÙNG bản chép: «trước» = transform-zalo luật PL43 tiêm qua `luatPl43: LUAT_PL43` rồi xếp hạng giá (420); lùi về điểm lưu;
//       «sau» = transform-zalo luật PL44 rồi 420. Ngưỡng (hợp đồng AC-6), ở lượt sau: ô một (tin thuê S03 sống giá > 100 triệu, < 1 tỷ
//       mà không bài nào ghi «N tr/triệu + đơn vị tháng» — đếm bằng THANG_THUOC của thước, viết độc lập với luật) = 0; ô hai (cùng
//       khoảng giá, CÓ đơn vị tháng) bằng lượt trước; tin rò ≤ 90; tin thuê «giá tốt» rò ≤ 17; tin S03 sống giảm ≤ 80. Vượt ngưỡng
//       nào thì thoát 1 gọi tên ngưỡng; DB sai thoát 2.
//
// Tệp mẫu (để người đọc, không ngưỡng): 20 tin rời kho chọn ngẫu nhiên, hạt giống cố định; chữ đã gạt URL/SĐT, chuỗi từ 8 chữ số trở
// lên thành «#», tên nguồn thật che bằng mã (sổ nguồn rỗng thì không ghi, thoát 1). Ghi ra `.acceptance-runs/s03-loc-gia-thue-sai/`;
// cờ `--ghi-evidence` chép thêm vào `_acceptance/s03-loc-gia-thue-sai/evidence/mau-roi-kho.md`.
import { execFileSync } from "node:child_process";
import { mkdirSync, realpathSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

import { maskSourceNames } from "../lib/mask-source-names.mjs";
import { docSourceNameEntries } from "../lib/source-name-entries.mjs";
import { loadStgPosts } from "../lib/test-posts.mjs";
import { LUAT_PL43, LUAT_PL44, gatSo, laYeuCau, runTransformZalo } from "../transform-zalo.mjs";
import { xepHangGia } from "../xep-hang-gia.mjs";
import { cheSo, chonNgauNhien, docNhan, khoi } from "./do-yeu-cau-lot-tin.mjs";

const DB_URL = process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest";
const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
export const TEP_MAU = path.join(GOC, ".acceptance-runs/s03-loc-gia-thue-sai/mau-roi-kho.md");
export const TEP_MAU_EVIDENCE = path.join(GOC, "_acceptance/s03-loc-gia-thue-sai/evidence/mau-roi-kho.md");
export const HAT_GIONG = "pl44-roi-kho";

/** Ngưỡng hợp đồng AC-6. */
export const NGUONG = Object.freeze({ oMotTran: 0, boOanTran: 0, roTran: 90, giaTotThueRoTran: 17, giamTran: 80, mauRoiKho: 20 });
export const TRUONG_MAU = Object.freeze(["ma_tin", "ly_do", "kind", "price_vnd", "nhan", "chu_bai"]);

// Đơn vị tháng của thước: liệt kê từng dạng viết, KHÔNG dùng lại biểu thức của luật (THUE_THANG trong transform-zalo.mjs), để ô một
// không đếm vòng tròn theo chính luật đang đo. Hai biểu thức lệch nhau thì ô một hay ô hai đỏ — đó là điều thước phải bắt.
const DANG_THANG = [
  String.raw`\/\s*th`, String.raw`\/\s*tháng`, String.raw`\/\s*thang`, String.raw`\/\s*thg`,
  String.raw`\/\s*(?:1|một|mỗi)\s*th`, String.raw`\/\s*(?:1|một|mỗi)\s*tháng`, String.raw`\/\s*(?:1|một|mỗi)\s*thang`, String.raw`\/\s*(?:1|một|mỗi)\s*thg`,
  String.raw`(?:1|một|mỗi)\s*tháng`, String.raw`(?:1|một|mỗi)\s*thang`, String.raw`(?:1|một|mỗi)\s*thg`, "tháng", "thang", "thg",
];
// Số tiền đứng trước đơn vị tháng: «150tr», «150 triệu», hoặc giá viết bằng đồng đủ hai nhóm nghìn («150.000.000đ», «150.000.000 vnđ»).
const SO_TIEN = [String.raw`\d\s*(?:tr|triệu)`, String.raw`\d{1,3}(?:[.,]\d{3}){2,}\s*(?:đồng|đ|vnđ|vnd)?`];
export const THANG_THUOC = new RegExp(String.raw`(?:${SO_TIEN.join("|")})\s*(?:${DANG_THANG.join("|")})(?![\p{L}])`, "iu");
export const coThang = (text) => THANG_THUOC.test(gatSo(text ?? ""));

/**
 * Hai ô tin thuê 100 triệu–1 tỷ trên các tin S03 đang sống. `tin`: [{offer_id, kind, price_vnd, post_ids}]; `chu`: post_id → chữ.
 * Tin «có tháng» khi ít nhất một bài của nó ghi đơn vị tháng.
 */
export function demO({ tin, chu }) {
  let khongThang = 0, coThangN = 0;
  for (const o of tin) {
    const g = Number(o.price_vnd);
    if (o.kind !== "rent_lt" || !(g > 1e8 && g < 1e9)) continue;
    if (o.post_ids.some((id) => coThang(chu.get(id)))) coThangN++;
    else khongThang++;
  }
  return { o_mot: khongThang, o_hai: coThangN };
}

/**
 * Ô ba (S4 vòng 1, GS; đếm theo BÀI từ vòng 2, GS phán 17:24Z 28/11): bài có đơn vị tháng nằm trong một tin THUÊ sống ở lượt trước mà
 * ở lượt sau không nằm trong tin THUÊ sống nào — tin thuê thật bị bỏ oan, kể cả bị gom vào tin bán. Đếm theo bài, không theo offer_id:
 * offer_id nghỉ khi hai nhóm gom lại (khoá dính thừa kế theo nhóm nhiều bài hơn) dù bài vẫn ở trong tin thuê sống.
 * `truocTin`, `sauTin`: tin sống hai lượt [{offer_id, kind, post_ids}]. Trả { n, bai, doiKhoa } — `doiKhoa`: offer_id thuê có tháng
 * nghỉ chỉ vì gom lại (mọi bài có tháng của nó vẫn trong tin thuê sống), dòng thông tin, không ngưỡng.
 */
export function demBoOan({ truocTin, sauTin, chu }) {
  const thueSau = new Set(sauTin.filter((o) => o.kind === "rent_lt").flatMap((o) => o.post_ids));
  const songSau = new Set(sauTin.map((o) => o.offer_id));
  const bai = new Set(), doiKhoa = [];
  for (const o of truocTin) {
    if (o.kind !== "rent_lt") continue;
    const thang = o.post_ids.filter((id) => coThang(chu.get(id)));
    const mat = thang.filter((id) => !thueSau.has(id));
    for (const id of mat) bai.add(id);
    if (thang.length && !mat.length && !songSau.has(o.offer_id)) doiKhoa.push({ offer_id: o.offer_id, bai: thang });
  }
  return { n: bai.size, bai: [...bai].sort(), doiKhoa };
}

/** So hai lượt, trả tên các ngưỡng hỏng (rỗng = đạt). `sau.bo_oan` = ô ba. */
export function xet({ truoc, sau, mau }) {
  const hong = [];
  if (sau.o_mot > NGUONG.oMotTran) hong.push(`ô một: tin thuê 100 triệu–1 tỷ không tháng ${sau.o_mot} > ${NGUONG.oMotTran}`);
  if (sau.bo_oan > NGUONG.boOanTran) hong.push(`ô ba: bài có đơn vị tháng rời tin thuê sống ${sau.bo_oan} > ${NGUONG.boOanTran}`);
  if (sau.o_hai !== truoc.o_hai) hong.push(`ô hai: tin thuê 100 triệu–1 tỷ có tháng ${truoc.o_hai} → ${sau.o_hai}`);
  if (sau.ro > NGUONG.roTran) hong.push(`tin rò ${sau.ro} > ${NGUONG.roTran}`);
  if (sau.gia_tot_thue_ro > NGUONG.giaTotThueRoTran) hong.push(`tin thuê «giá tốt» rò ${sau.gia_tot_thue_ro} > ${NGUONG.giaTotThueRoTran}`);
  const giam = truoc.tin - sau.tin;
  if (giam > NGUONG.giamTran) hong.push(`tin S03 giảm ${giam} > ${NGUONG.giamTran}`);
  if (mau.roiKho < Math.min(NGUONG.mauRoiKho, mau.tongRoiKho)) hong.push(`mẫu thiếu: ${mau.roiKho} < ${NGUONG.mauRoiKho} tin rời kho`);
  return hong;
}
/** Mã thoát của lượt `--kiem`: 0 đạt, 1 hỏng một ngưỡng hay tệp mẫu. */
export const maThoat = (hong) => (hong.length ? 1 : 0);

/** Nội dung tệp mẫu. Mỗi mục đủ TRUONG_MAU (thiếu thì ném «mẫu thiếu trường»); `che(text)` trả null khi không che được (ném). */
export function vietMau(roiKho, { sha, hatGiong = HAT_GIONG, che, tong }) {
  const dong = [
    "# Mẫu tin S03 rời kho theo luật PL44 (AC-6)",
    "",
    `sha: ${sha}`,
    `hat_giong: ${hatGiong}`,
    "",
    "Sinh bởi `pipeline/scripts/do-gia-thue-sai.mjs --kiem` trên bản chép DB máy thu (ROLLBACK). Chữ đã gạt URL và SĐT, chuỗi từ",
    "8 chữ số trở lên thành «#», tên nguồn thật che bằng mã. Mỗi mục: mã tin · lý do rời · loại ở luật PL43 · giá · nhãn Haiku · chữ bài.",
    "Không có ngưỡng: người đọc ghi tin nào là tin rao thật bị bỏ oan.",
    "",
    `## ${roiKho.length} trong ${tong} tin rời kho, chọn ngẫu nhiên`,
    "",
  ];
  if (!roiKho.length) dong.push("(không có)");
  for (const m of roiKho) {
    const thieu = TRUONG_MAU.filter((k) => !(k in m));
    if (thieu.length) throw new Error(`mẫu thiếu trường: ${thieu.join(", ")} (${m.ma_tin ?? "?"})`);
    const t = che(m.chu_bai ?? "");
    if (t == null) throw new Error("không che được tên nguồn — không ghi tệp mẫu");
    const gia = m.price_vnd == null ? "—" : Number(m.price_vnd).toLocaleString("vi-VN");
    dong.push(`- \`${m.ma_tin}\` · ${m.ly_do} · ${m.kind ?? "—"} · ${gia} đ · nhãn ${m.nhan ?? "chưa nhãn"}: ${t.replace(/\s+/g, " ").trim()}`);
  }
  return `${dong.join("\n")}\n`;
}

/** Lý do một tin rời kho ở luật PL44 (để người đọc phân nhóm): P3, P4, hay khác (gom lại, đổi giá ra khỏi khoảng). */
export function lyDoRoi(o, chu) {
  const g = Number(o.price_vnd);
  if (o.kind === "rent_lt" && g > 1e8 && g < 1e9 && !o.post_ids.some((id) => coThang(chu.get(id)))) return "P3 thuê > 100 triệu không tháng";
  if (o.post_ids.some((id) => laYeuCau(chu.get(id) ?? "", LUAT_PL44))) return "P4 câu tìm";
  return "khác";
}

// ---------------- DB ----------------

async function imLog(fn) {
  const goc = console.log;
  console.log = () => {};
  try { return await fn(); } finally { console.log = goc; }
}

async function luot(c, nhan, chu, luatPl43) {
  await imLog(() => runTransformZalo(c, { luatPl43 }));
  await xepHangGia(c, { savepoint: true, log: () => {} });
  const k = await khoi(c, nhan);
  const { rows } = await c.query("SELECT offer_id, kind, price_vnd::text, post_ids FROM sale_offers WHERE source = 'S03'");
  return { ...k.k, ...demO({ tin: rows, chu }), rows, giaTot: k.giaTot };
}

const inKhoi = (ten, l) => console.log(
  `${ten}: tin S03 ${l.tin} · tin rò ${l.ro} · tin thuê ${l.thue} · tin thuê «giá tốt» ${l.gia_tot_thue} · tin thuê «giá tốt» rò ${l.gia_tot_thue_ro} · ` +
  `ô một (100 triệu–1 tỷ không tháng) ${l.o_mot} · ô hai (có tháng) ${l.o_hai}`);

async function main() {
  const kiem = process.argv.includes("--kiem");
  const ten = DB_URL.split("?")[0].split("/").pop() ?? "";
  if (kiem && !/^oneinvest_[a-z0-9_]+$/.test(ten)) {
    console.error(`do-gia-thue-sai --kiem: chỉ chạy trên DB thử oneinvest_<…>, không phải «${ten}»`);
    return 2;
  }
  const c = new pg.Client({ connectionString: DB_URL, ...(kiem ? {} : { options: "-c default_transaction_read_only=on" }) });
  await c.connect();
  try {
    await c.query("BEGIN");
    const { posts } = await loadStgPosts(c, "zalo");
    const chu = new Map(posts.map((p) => [p.post_id, p.text]));
    if (!kiem) {
      const { rows } = await c.query("SELECT offer_id, kind, price_vnd::text, post_ids FROM sale_offers WHERE source = 'S03'");
      const o = demO({ tin: rows, chu });
      console.log(`hiện tại: tin S03 ${rows.length} · ô một (thuê 100 triệu–1 tỷ không tháng) ${o.o_mot} · ô hai (có tháng) ${o.o_hai}`);
      return 0;
    }
    await c.query("SELECT pg_advisory_xact_lock(33033)");
    const entries = await docSourceNameEntries(c);
    if (!entries.length) {
      console.error("do-gia-thue-sai: sổ nguồn rỗng — không che được tên nguồn trong tệp mẫu, dừng");
      return 1;
    }
    const nhan = await docNhan(c);
    const t0 = Date.now();
    await c.query("SAVEPOINT pl44_truoc");
    const truoc = await luot(c, nhan, chu, LUAT_PL43);
    inKhoi("trước (luật PL43)", truoc);
    await c.query("ROLLBACK TO SAVEPOINT pl44_truoc");
    const sau = await luot(c, nhan, chu, LUAT_PL44);
    inKhoi("sau (luật PL44)", sau);
    console.log(`hai lượt transform-zalo + 420: ${((Date.now() - t0) / 1000).toFixed(0)} giây`);

    const giaSau = new Map(sau.rows.map((o) => [o.offer_id, o]));
    const truocTheoId = new Map(truoc.rows.map((o) => [o.offer_id, o]));
    const doiGia = sau.rows.filter((o) => truocTheoId.has(o.offer_id) && truocTheoId.get(o.offer_id).price_vnd !== o.price_vnd);
    const roi = truoc.rows.filter((o) => !giaSau.has(o.offer_id));
    const boOan = demBoOan({ truocTin: truoc.rows, sauTin: sau.rows, chu });
    sau.bo_oan = boOan.n;
    console.log(`ô ba (bài có đơn vị tháng rời tin thuê sống): ${boOan.n}${boOan.n ? ` — bài ${boOan.bai.join(", ")}` : ""}`);
    console.log(`thông tin (không ngưỡng): số offer_id thuê có tháng đổi vì gom lại: ${boOan.doiKhoa.length}` +
      (boOan.doiKhoa.length ? ` — ${boOan.doiKhoa.map((d) => `${d.offer_id} (bài ${d.bai.join(", ")})`).join("; ")}` : ""));
    const demLy = {};
    const muc = roi.map((o) => {
      const ly = lyDoRoi(o, chu);
      demLy[ly] = (demLy[ly] ?? 0) + 1;
      const nhanTin = o.post_ids.some((id) => nhan.get(id)?.listing_intent === "inquiry") ? "inquiry"
        : o.post_ids.map((id) => nhan.get(id)?.listing_intent).find(Boolean) ?? null;
      return { ma_tin: o.offer_id, ly_do: ly, kind: o.kind, price_vnd: o.price_vnd, nhan: nhanTin, chu_bai: chu.get(o.post_ids[0]) ?? "" };
    });
    const giaTotThue = (l) => l.rows.filter((o) => o.kind === "rent_lt" && l.giaTot.has(o.offer_id)).length;
    console.log(`tin đổi giá ${doiGia.length} (thuê ${doiGia.filter((o) => o.kind === "rent_lt").length} · bán ${doiGia.filter((o) => o.kind === "sale").length}) · ` +
      `tin thuê «giá tốt» ${giaTotThue(truoc)} → ${giaTotThue(sau)} · tin rời kho ${roi.length} ${JSON.stringify(demLy)} · tin mới ${sau.rows.filter((o) => !truocTheoId.has(o.offer_id)).length}`);

    const mau = chonNgauNhien(muc, NGUONG.mauRoiKho, HAT_GIONG, (m) => m.ma_tin);
    const hong = xet({ truoc, sau, mau: { roiKho: mau.length, tongRoiKho: muc.length } });
    const sha = execFileSync("git", ["rev-parse", "HEAD"], { cwd: GOC, encoding: "utf8" }).trim();
    let md = null;
    try {
      md = vietMau(mau, { sha, tong: muc.length, che: (t) => maskSourceNames(cheSo(gatSo(t)), entries) });
    } catch (e) {
      hong.push(e.message);
    }
    const dich = md == null ? [] : process.argv.includes("--ghi-evidence") ? [TEP_MAU, TEP_MAU_EVIDENCE] : [TEP_MAU];
    for (const t of dich) {
      mkdirSync(path.dirname(t), { recursive: true });
      writeFileSync(t, md);
      console.log(`tệp mẫu: ${path.relative(GOC, t)} (${mau.length} mục)`);
    }
    console.log(hong.length ? `KẾT: hỏng — ${hong.join(" · ")}` : "KẾT: đạt");
    return maThoat(hong);
  } finally {
    await c.query("ROLLBACK").catch(() => {});
    await c.end();
  }
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().then((m) => process.exit(m), (e) => { console.error(e); process.exit(2); });
}
