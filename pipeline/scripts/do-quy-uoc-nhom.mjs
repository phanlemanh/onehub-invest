#!/usr/bin/env node
// do-quy-uoc-nhom.mjs — hồ sơ _acceptance/quy-uoc-nhom-do-theo-nhom (GCQ1) AC-4, AC-6, AC-7: chạy thử quy ước viết theo nhóm trên nhãn
// người, KHÔNG ghi tin, phát biểu, nhãn hay thẻ địa chỉ.
//   node scripts/do-quy-uoc-nhom.mjs                    đo phiên bản mới nhất của mỗi thẻ có quy ước; in một dòng mỗi
//                                                       (thẻ × trường × lớp bài), ghi trạng thái (152) + một dòng dq_check_results
//   node scripts/do-quy-uoc-nhom.mjs --thu              đo, in, không ghi gì
//   node scripts/do-quy-uoc-nhom.mjs --nhap --out <tệp> dựng nháp quy ước cho mọi thẻ đã duyệt (giao dịch chỉ đọc); --out trong cây kho
//                                                       ngoài research-local/ → thoát 2
//   node scripts/do-quy-uoc-nhom.mjs --bam-nam-bang     in băm nội dung năm bảng không được ghi (thước AC-4, AC-9)
// Bộ đọc: CACH_DOC.parser (lib/eval-classify.mjs) cho toà, giá; docTang (transform-zalo) cho dải tầng. Trường tầng luôn thieu_mau ở
// vòng này: nhãn tầng là số, chưa có biên dải để chấm đúng/sai (design §2). Stdout chỉ mã thẻ TN-xxx — không khoá nhóm, tên nhóm.
import { writeFileSync, realpathSync } from "node:fs";
import { dirname, isAbsolute, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import pg from "pg";

import { coBang152, docNguCanh } from "../khai-so-nhom.mjs";
import { CACH_DOC, gopNhan } from "../lib/eval-classify.mjs";
import { khoaNhomThat } from "../lib/eval-labels.mjs";
import {
  apQuyUoc, chuanChu, chuanSo, chuThieu, kiemTep, LOP, lopBai as lopCua, NGUONG_QUY_UOC, soTronTrongChu, wilsonDuoi, xetNguong,
} from "../lib/quy-uoc-nhom.mjs";
import { loadStgPosts } from "../lib/test-posts.mjs";
import { KIND } from "../lib/vocab.generated.mjs";
import { docTang, maToaCan } from "../transform-zalo.mjs";

export const CHECK_NAME = "gcq1-quy-uoc";
/** Năm bảng lượt đo và lệnh nháp không được ghi (AC-4, AC-7, AC-9). */
export const NAM_BANG = Object.freeze(["sale_offer_records", "field_assertions", "eval_labels", "eval_label_items", "group_address_cards"]);
/** Trường nhãn tương ứng ba trường quy ước. */
const TRUONG_NHAN = Object.freeze({ building: "building", price: "price_min_vnd", floor: "floor" });
const LOP_THU_TU = Object.freeze([LOP.neu, LOP.rieng, LOP.im]);
/** Nháp: số bài tối thiểu có số trơn trong khoảng giá để khai đơn vị số trơn. */
export const NHAP_SO_TRON_TOI_THIEU = 3;
const MUC_DICH = Object.freeze({ ban: KIND.sale, thue: KIND.rent_lt, ca_hai: null });
const GOC = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

/** Băm nội dung năm bảng: số dòng + tổng băm từng dòng (không phụ thuộc thứ tự, không dựng chuỗi lớn). */
export async function bamNamBang(client) {
  const ra = {};
  for (const b of NAM_BANG) {
    const { rows: [r] } = await client.query(
      `SELECT count(*)::text AS n, coalesce(sum(hashtextextended(t::text, 0)), 0)::text AS h FROM ${b} t`);
    ra[b] = `${r.n}:${r.h}`;
  }
  return ra;
}

/** Bộ đọc hiện tại trên chữ bài: toà, giá (CACH_DOC.parser), dải và số tầng (docTang), loại tin. */
export function docBoDoc(chu) {
  const d = CACH_DOC.parser.doc(chu);
  const t = docTang(chu);
  return { kind: d.kind, building: d.building, price: d.price_min_vnd, floorBand: t.floorBand, floor: t.floor };
}

const giaTriKq = (truong, kq) => (truong === "floor" ? kq.floorBand : kq[truong]).gia_tri;
const giaTriBoDoc = (truong, b) => (truong === "floor" ? b.floorBand : b[truong]);
const bang = (truong, a, b) => {
  if (a == null || b == null) return a == null && b == null;
  if (truong === "price") return /^\d+$/.test(a) && /^\d+$/.test(b) && BigInt(a) === BigInt(b);
  return chuanChu(a) === chuanChu(b);
};

/**
 * Tổng hợp thuần: mỗi bài có nhãn của nhóm có quy ước → dòng (thẻ × trường × lớp) và trạng thái (thẻ × trường).
 * @param {{ card_code: string, chu: string, kind: string|null, nhan: Record<string, {value: string|null, not_stated: boolean}> }[]} bai
 * @param {Map<string, object>} quyUoc card_code → nội dung mục của phiên bản mới nhất
 */
export function tongHop(bai, quyUoc) {
  const o = new Map();
  const key = (cc, t, l) => `${cc}|${t}|${l}`;
  for (const cc of [...quyUoc.keys()].sort()) {
    for (const truong of Object.keys(TRUONG_NHAN)) {
      for (const lop of LOP_THU_TU) o.set(key(cc, truong, lop), { card_code: cc, truong, lop, n_nhan: 0, n_doi: 0, n_dung: 0, n_sai: 0, lam_sai: 0 });
    }
  }
  for (const b of bai) {
    const qu = quyUoc.get(b.card_code);
    if (!qu) continue;
    const bd = docBoDoc(b.chu);
    const kq = apQuyUoc({ chu: b.chu, kind: bd.kind ?? b.kind ?? null }, bd, qu);
    for (const [truong, fNhan] of Object.entries(TRUONG_NHAN)) {
      const nhan = b.nhan[fNhan];
      if (!nhan) continue; // bài không nhãn trường này
      const dung = nhan.not_stated ? null : nhan.value;
      const truoc = giaTriBoDoc(truong, bd);
      const sau = giaTriKq(truong, kq);
      const x = o.get(key(b.card_code, truong, truong === "floor" ? (truoc != null ? LOP.neu : LOP.im) : lopCua(truoc, dung, b.chu)));
      x.n_nhan++;
      const doi = truong === "floor" ? truoc !== sau : !bang(truong, truoc, sau);
      if (!doi) continue;
      x.n_doi++;
      if (truong === "floor") continue; // nhãn tầng là số: chưa chấm được dải (thieu_mau)
      if (bang(truong, sau, dung)) x.n_dung++;
      else {
        x.n_sai++;
        if (bang(truong, truoc, dung)) x.lam_sai++;
      }
    }
  }
  const dong = [...o.values()].map((x) => ({ ...x, can_duoi: x.truong === "floor" ? null : wilsonDuoi(x.n_dung, x.n_doi) }));
  const trang_thai = [];
  for (const cc of [...quyUoc.keys()].sort()) {
    for (const truong of Object.keys(TRUONG_NHAN)) {
      const cua = dong.filter((d) => d.card_code === cc && d.truong === truong);
      const doi = cua.reduce((a, d) => a + d.n_doi, 0);
      const dung = cua.reduce((a, d) => a + d.n_dung, 0);
      const lamSai = cua.reduce((a, d) => a + d.lam_sai, 0);
      const x = truong === "floor"
        ? { trang_thai: "thieu_mau", can_duoi: null, thieu: null, ly_do: "chua-co-bien-dai" }
        : xetNguong({ doi, dung, lamSaiChuNeu: lamSai });
      trang_thai.push({ card_code: cc, truong, n_doi: doi, n_dung: dung, lam_sai_chu_neu: lamSai, ...x });
    }
  }
  return { dong, trang_thai };
}

/** Bài có nhãn người của các thẻ đã duyệt (mọi lát S03), chữ là chữ người đã đọc (chu_ref của dòng ghép). Chỉ đọc. */
export async function docBaiCoNhan(client, khoaToiThe) {
  const { rows: tins } = await client.query(
    `SELECT i.item_id::text AS item_id, i.ref_id, i.ghep, p.text, g.conversation_id
       FROM eval_label_items i
       LEFT JOIN LATERAL (SELECT text FROM stg_zalo_posts WHERE post_id = coalesce(i.ghep->>'chu_ref', i.ref_id)
                           ORDER BY captured_at DESC LIMIT 1) p ON true
       LEFT JOIN LATERAL (SELECT conversation_id FROM stg_zalo_posts WHERE post_id = i.ref_id
                           ORDER BY captured_at DESC LIMIT 1) g ON true
      WHERE i.source_code = 'S03'
      ORDER BY i.item_id`);
  const theCuaRef = new Map();
  const giu = [];
  for (const t of tins) {
    if (t.conversation_id == null || theCuaRef.has(t.ref_id)) continue; // một bài ở hai lát: tính một lần
    const cc = khoaToiThe.get(khoaNhomThat(t.conversation_id));
    if (!cc) continue;
    theCuaRef.set(t.ref_id, cc);
    giu.push(t);
  }
  if (!giu.length) return [];
  const { rows: nhans } = await client.query(
    `SELECT l.item_id::text AS item_id, l.labeler_id, l.field, l.value, l.not_stated, l.basis
       FROM eval_labels l WHERE l.item_id = ANY ($1::bigint[]) AND l.field = ANY ($2::text[])`,
    [giu.map((t) => t.item_id), Object.values(TRUONG_NHAN)]);
  return gopNhan(giu, nhans).tin.map((t) => ({ card_code: theCuaRef.get(t.id), chu: t.text, nhan: t.nhan, kind: null }));
}

/** Phiên bản mới nhất của mỗi thẻ có quy ước. */
async function docQuyUocMoiNhat(client) {
  const { rows } = await client.query(
    `SELECT DISTINCT ON (card_code) card_code, version, content FROM group_writing_conventions ORDER BY card_code, version DESC`);
  return rows;
}

const so4 = (x) => (x == null ? "-" : x.toFixed(4));

/**
 * Đo một lượt. Người gọi giữ giao dịch. Ghi (khi `ghi`) đúng hai chỗ: trạng thái của phiên bản mới nhất (upsert, một dòng mỗi
 * phiên bản × trường) và MỘT dòng dq_check_results.
 * @param {{ runId?: string, log?: (s: string) => void, ghi?: boolean, chiThe?: string[]|null, _dotBien?: (client) => Promise<void> }} [opts]
 *   `_dotBien`: chỉ cho ca đột biến của itest — chạy sau khi đo, trước khi trả.
 */
export async function doQuyUoc(client, { runId = `gcq1-${new Date().toISOString()}`, log = console.log, ghi = true, chiThe = null, _dotBien } = {}) {
  if (!(await coBang152(client))) {
    log("chưa áp 152");
    return { dong: [], trang_thai: [], chua_ap: true };
  }
  const { theDaDuyet } = await docNguCanh(client);
  const quyUoc = new Map();
  const phienBan = new Map();
  for (const r of await docQuyUocMoiNhat(client)) {
    if (chiThe && !chiThe.includes(r.card_code)) continue;
    if (!theDaDuyet.has(r.card_code)) continue; // thẻ bị bác, nghỉ: không đo
    quyUoc.set(r.card_code, r.content);
    phienBan.set(r.card_code, r.version);
  }
  const khoaToiThe = new Map([...theDaDuyet].filter(([cc]) => quyUoc.has(cc)).map(([cc, t]) => [t.khoa, cc]));
  const bai = (await docBaiCoNhan(client, khoaToiThe)).map((b) => ({
    ...b, kind: MUC_DICH[theDaDuyet.get(b.card_code)?.purpose] ?? null,
  }));
  const { dong, trang_thai } = tongHop(bai, quyUoc);
  for (const d of dong) {
    log(`${d.card_code} ${d.truong} ${d.lop} nhan=${d.n_nhan} doi=${d.n_doi} dung=${d.truong === "floor" ? "-" : d.n_dung} `
      + `sai=${d.truong === "floor" ? "-" : d.n_sai} can_duoi=${so4(d.can_duoi)}`);
  }
  for (const t of trang_thai) {
    const them = [t.ly_do, chuThieu(t)].filter(Boolean).join(" · ");
    log(`${t.card_code} v${phienBan.get(t.card_code)} ${t.truong} ${t.trang_thai} doi=${t.n_doi} dung=${t.n_dung} `
      + `lam_sai=${t.lam_sai_chu_neu} can_duoi=${so4(t.can_duoi)}${them ? ` (${them})` : ""}`);
  }
  const dem = { dat: 0, duoi_nguong: 0, thieu_mau: 0 };
  for (const t of trang_thai) dem[t.trang_thai]++;
  if (ghi) {
    for (const t of trang_thai) {
      await client.query(
        `INSERT INTO group_writing_convention_status
           (card_code, version, truong, trang_thai, n_doi, n_dung, can_duoi, lam_sai_chu_neu, ly_do, do_luc, run_id)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, now(), $10)
         ON CONFLICT (card_code, version, truong) DO UPDATE SET trang_thai = EXCLUDED.trang_thai, n_doi = EXCLUDED.n_doi,
           n_dung = EXCLUDED.n_dung, can_duoi = EXCLUDED.can_duoi, lam_sai_chu_neu = EXCLUDED.lam_sai_chu_neu,
           ly_do = EXCLUDED.ly_do, do_luc = EXCLUDED.do_luc, run_id = EXCLUDED.run_id`,
        [t.card_code, phienBan.get(t.card_code), t.truong, t.trang_thai, t.n_doi, t.n_dung, t.can_duoi, t.lam_sai_chu_neu, t.ly_do, runId]);
    }
    await client.query(
      `INSERT INTO dq_check_results (check_name, entity, status, detail) VALUES ($1, 'S03', 'pass', $2)`,
      [CHECK_NAME, JSON.stringify({ run: runId, nguong: NGUONG_QUY_UOC.canDuoi, the: quyUoc.size, bai: bai.length, ...dem })]);
  }
  if (_dotBien) await _dotBien(client);
  log(`o: dat=${dem.dat} duoi_nguong=${dem.duoi_nguong} thieu_mau=${dem.thieu_mau}`);
  return { dong, trang_thai, dem };
}

// Chuỗi giống mã toà trong chữ bài (cả chữ thường, cả viết liền «S105»): ứng viên bí danh, chỉ giữ khi khớp tên toà danh bạ sau chuanSo.
const UNG_VIEN_TOA = /(?<![\p{L}\p{N}])([A-Za-z]{1,3}[\s.\-]?\d{1,4}(?:[.\-]\d{2,4})?)(?![\p{L}\p{N}]|[.\-]\p{N})/gu;

/** Ứng viên bí danh trong một bài (chữ đã chuanChu). */
export function ungVienToa(chu) {
  const s = String(chu ?? "").normalize("NFC");
  return [...new Set([...[...s.matchAll(UNG_VIEN_TOA)].map((m) => m[1]), ...maToaCan(s)].map(chuanChu))];
}

/**
 * Lớp bài khi CHƯA có nhãn (lát mẫu, design §3 D8): chữ nêu nếu bộ đọc đọc ra; chữ viết riêng nếu chữ có ứng viên toà khớp tên toà danh
 * bạ của thẻ (toà) hay có số trơn (giá); còn lại chữ im.
 * @param {string} chu
 * @param {Set<string>} toa tên toà danh bạ (chuanChu) của dự án thẻ
 * @returns {{ building: string, price: string }}
 */
export function lopMau(chu, toa) {
  const bd = docBoDoc(chu);
  const so = new Set([...toa].map(chuanSo));
  const building = bd.building != null ? LOP.neu : ungVienToa(chu).some((v) => so.has(chuanSo(v))) ? LOP.rieng : LOP.im;
  const price = bd.price != null ? LOP.neu : soTronTrongChu(chu).length ? LOP.rieng : LOP.im;
  return { building, price };
}

/**
 * Nháp thuần cho một thẻ. Bí danh: ứng viên trong bài của nhóm có chuanSo bằng chuanSo của ĐÚNG một tên toà danh bạ của dự án thẻ.
 * Giá: số bài bộ đọc không ra giá mà có số trơn trong khoảng, theo loại tin (bộ đọc, rồi bán/thuê của thẻ).
 * @param {{ card_code: string, duAn: string[], purpose: string|null }} the
 * @param {Set<string>} toa tên toà danh bạ (chuanChu) của hợp các dự án thẻ
 * @param {string[]} chuBai chữ các bài của nhóm
 */
export function nhapMot(the, toa, chuBai) {
  const muc = { card_code: the.card_code };
  if (the.duAn.length > 0) {
    const theoSo = new Map();
    for (const t of toa) theoSo.set(chuanSo(t), [...(theoSo.get(chuanSo(t)) ?? []), t]);
    const biDanh = new Map();
    for (const chu of chuBai) {
      for (const v of ungVienToa(chu)) {
        const ten = theoSo.get(chuanSo(v));
        if (ten?.length === 1 && !biDanh.has(v)) biDanh.set(v, ten[0]);
      }
    }
    if (biDanh.size) muc.bi_danh_toa = [...biDanh].sort().map(([viet, t]) => ({ viet, toa: t }));
  }
  let ban = 0, thue = 0;
  for (const chu of chuBai) {
    const bd = docBoDoc(chu);
    if (bd.price != null) continue;
    const kind = bd.kind ?? MUC_DICH[the.purpose] ?? null;
    const so = soTronTrongChu(chu);
    if (kind === "sale" && so.some((x) => x >= 0.3 && x <= 100)) ban++;
    if (kind === "rent_lt" && so.some((x) => x >= 1 && x <= 500)) thue++;
  }
  const gia = {};
  if (ban >= NHAP_SO_TRON_TOI_THIEU) gia.ban_so_tron = "ty";
  if (thue >= NHAP_SO_TRON_TOI_THIEU) gia.thue_so_tron = "trieu";
  if (Object.keys(gia).length) muc.gia = gia;
  return muc;
}

/**
 * Nháp cho mọi thẻ đã duyệt. Chỉ đọc — người gọi mở giao dịch READ ONLY.
 * @returns {Promise<{ tep: { nhap: true, quy_uoc: object[] }, the: number, bo_bi_danh: number, loi: string[] }>}
 */
export async function dungNhap(client, { chiThe = null } = {}) {
  const ctx = await docNguCanh(client);
  const { posts } = await loadStgPosts(client, "zalo");
  const chuCua = new Map();
  for (const p of posts) {
    if (p.conversation_id == null) continue;
    const k = khoaNhomThat(p.conversation_id);
    if (!chuCua.has(k)) chuCua.set(k, []);
    chuCua.get(k).push(p.text);
  }
  const quy_uoc = [];
  let bo = 0;
  for (const [cc, t] of ctx.theDaDuyet) {
    if (chiThe && !chiThe.includes(cc)) continue;
    if (t.duAn.length === 0) bo++;
    const toa = new Set(t.duAn.flatMap((d) => [...(ctx.toaCuaDuAn.get(String(d)) ?? [])]));
    quy_uoc.push(nhapMot({ card_code: cc, duAn: t.duAn, purpose: t.purpose }, toa, chuCua.get(t.khoa) ?? []));
  }
  const tep = { nhap: true, quy_uoc };
  return { tep, the: quy_uoc.length, bo_bi_danh: bo, loi: kiemTep(tep, ctx) };
}

/** --out chỉ được nằm ngoài cây kho, hoặc trong research-local/ (gitignored). */
export function outHopLe(out, goc = GOC) {
  let g = goc;
  try { g = realpathSync(goc); } catch { /* giữ nguyên */ }
  const r = relative(g, resolve(out));
  const trongKho = r === "" || (!r.startsWith("..") && !isAbsolute(r));
  return !trongKho || r === "research-local" || r.startsWith(`research-local${"/"}`);
}

/** Dòng lệnh → mã thoát. Test gọi thẳng với client trong giao dịch (`trongGiaoDich`: ghi trong SAVEPOINT). */
export async function chayCli(argv, { client: c0 = null, out = console.log, err = console.error, trongGiaoDich = false, goc = GOC } = {}) {
  const co = (k) => argv.includes(k);
  const sau = (k) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : undefined; };
  const nhap = co("--nhap");
  const tepRa = sau("--out");
  if (nhap && !tepRa) { err("do-quy-uoc-nhom: --nhap cần --out <tệp>"); return 2; }
  if (nhap && !outHopLe(tepRa, goc)) {
    err("do-quy-uoc-nhom: --out nằm trong cây kho ngoài research-local/ — không ghi nháp vào kho");
    return 2;
  }
  const client = c0 ?? new pg.Client({ connectionString: process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest" });
  if (!c0) await client.connect();
  const chiDoc = nhap || co("--bam-nam-bang") || co("--thu");
  const [mo, xong, lui] = trongGiaoDich
    ? ["SAVEPOINT do_quy_uoc", "RELEASE SAVEPOINT do_quy_uoc", "ROLLBACK TO SAVEPOINT do_quy_uoc"]
    : [chiDoc ? "BEGIN TRANSACTION READ ONLY" : "BEGIN", "COMMIT", "ROLLBACK"];
  try {
    await client.query(mo);
    if (co("--bam-nam-bang")) out(JSON.stringify(await bamNamBang(client)));
    else if (nhap) {
      const kq = await dungNhap(client);
      if (kq.loi.length) {
        await client.query(lui);
        err(`do-quy-uoc-nhom: nháp không qua kiểm (${kq.loi.length} lỗi)\n${kq.loi.join("\n")}`);
        return 1;
      }
      writeFileSync(tepRa, `${JSON.stringify(kq.tep, null, 2)}\n`);
      const biDanh = kq.tep.quy_uoc.reduce((a, m) => a + (m.bi_danh_toa?.length ?? 0), 0);
      out(`nháp: ${kq.the} thẻ · bí danh toà ${biDanh} · thẻ có đơn vị số trơn ${kq.tep.quy_uoc.filter((m) => m.gia).length}`);
      out(`thẻ 0 dự án bỏ bí danh toà: ${kq.bo_bi_danh}`);
    } else {
      await doQuyUoc(client, { log: out, ghi: !co("--thu") });
    }
    await client.query(xong);
    return 0;
  } catch (e) {
    await client.query(lui).catch(() => {});
    err(e.message);
    return 1;
  } finally {
    if (!c0) await client.end();
  }
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = await chayCli(process.argv.slice(2));
}
