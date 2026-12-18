#!/usr/bin/env node
/**
 * BT22 thước vòng phút — «bài S03 vào máy → tin đã làm giàu có trên API», bốn chặng, p50 và p90 theo ngày vào máy (giờ VN).
 * CHỈ ĐỌC DB.
 *
 *   node scripts/thuoc-vong-phut/thuoc-vong-phut.mjs [--ngay YYYY-MM-DD] [--so-ngay N] [--json]
 *
 * Đích Mạnh duyệt ở Cổng Phạm vi 16/12 (Hỏi-1): đầu cuối p50 ≤ 10′, p90 ≤ 30′ theo ngày; biên bằng đích là xanh.
 * Ranh chặng 1/2 (Hỏi-2): giờ đóng snapshot của bài sớm nhất — chặng 1 «thu», chặng 2 «nạp và thành tin».
 * Thoát 0: mọi ngày trọn xanh. 1: có ngày đỏ hoặc không có số. 2: không đo được (DB, nhật ký sync, bảng nhãn, cờ).
 * Đầu ra chỉ mang mã S03 (luật 6). Thiết kế: docs/superpowers/specs/2026-12-16-thuoc-vong-phut-design.md.
 *
 * Dựng trên TT1 (scripts/thuoc-dang-den-invest.mjs): bộ đọc nhật ký sync, chọn lượt, cửa sổ ngày, cờ, mở client nhập từ đó;
 * mẫu dùng đúng vị từ lọc dòng sale_offers của pipeline/sync-cloud.mjs (tệp ấy chỉ chạy thân khi gọi trực tiếp).
 */
import { existsSync, readFileSync, realpathSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { childFilterSql, locTinAnh } from "../../pipeline/sync-cloud.mjs";
import { RULE as RULE_DU_AN } from "../../pipeline/lib/du-an-tren-tin-s03.mjs";
import { RULE as RULE_GHEP } from "../../pipeline/lib/ghep-tin-danh-muc.mjs";
import { ASSERTION_METHOD } from "../../pipeline/lib/vocab.generated.mjs";
import {
  KhongDoDuoc,
  STATEMENT_TIMEOUT_MS,
  SO_NGAY_MAC_DINH,
  chonLuotHien,
  cuaSo,
  docCo,
  docHangSoVisible,
  docLuotSync,
  moClient,
  ngayVN,
  tepLogMacDinh,
} from "../thuoc-dang-den-invest.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const TEN = "thuoc-vong-phut";
const SQL_PATH = path.join(ROOT, "pipeline/sql/461_thuoc-vong-phut.sql");
const PHUT = 60_000;

/** Đích đầu cuối (phút) — Hỏi-1, Mạnh duyệt 16/12. */
export const DICH = Object.freeze({ p50: 10, p90: 30 });
/** Ngân sách từng chặng (phút) của bản mục tiêu §4 — chỉ in để đối chiếu, không phán. */
export const NGAN_SACH = Object.freeze([3, 3, 2, 2]);
/** Tên bốn chặng theo Hỏi-2. */
export const CHANG = Object.freeze(["thu", "nạp và thành tin", "model đọc", "lên cloud"]);
export const NHOM = Object.freeze({ chuaThanhTin: "chưa thành tin", chuaDoc: "chưa đọc", choCloud: "chờ lên cloud", xong: "xong" });
export const PHAN = Object.freeze({ xanh: "xanh", do: "đỏ", khongSo: "không có số", doNgay: "dở ngày" });
/** Phát biểu do model sinh: method e2_llm, hoặc rule của luật đọc từ model (nhập từ pipeline/lib, không chép). */
export const RULE_MODEL = Object.freeze([RULE_DU_AN.tenBai, RULE_GHEP.chuModel, RULE_GHEP.model]);
export { KhongDoDuoc };

// ---------- nguồn hằng số ----------

/**
 * PROMPT_VERSION của đọc gộp, đọc từ chính tệp prompt của bộ ghi (tệp TS nhập `.js` nên Node không nạp thẳng được). Đổi
 * phiên bản prompt ở bộ ghi thì thước theo; không đọc được → không đo được.
 */
export function docPromptVersion(goc = ROOT) {
  const tep = "agent/src/enrich/doc-gop-s03/prompt.ts";
  let src;
  try {
    src = readFileSync(path.join(goc, tep), "utf8");
  } catch {
    throw new KhongDoDuoc(`không đọc được ${tep}`);
  }
  const m = /^export const PROMPT_VERSION = "([^"]+)";/m.exec(src);
  if (!m) throw new KhongDoDuoc(`không đọc được hằng số PROMPT_VERSION trong ${tep}`);
  return m[1];
}

/** Giờ chạy: THUOC_VONG_PHUT_LUC (ISO, cho test) hoặc đồng hồ. */
export function gioChay(env = process.env) {
  const v = env.THUOC_VONG_PHUT_LUC;
  if (!v) return new Date();
  const t = new Date(v);
  if (Number.isNaN(t.getTime())) throw new KhongDoDuoc("THUOC_VONG_PHUT_LUC không phải giờ ISO");
  return t;
}

/** Tách tệp 461 thành các câu theo dòng «-- @cau <tên>» đứng đầu câu. */
export function docCau(sql = readFileSync(SQL_PATH, "utf8")) {
  const cau = {};
  let ten = null;
  const dong = [];
  const dong1 = () => {
    if (ten) cau[ten] = dong.join("\n").trim();
    dong.length = 0;
  };
  for (const l of sql.split("\n")) {
    const m = /^-- @cau ([a-z-]+)/.exec(l);
    if (m) {
      dong1();
      ten = m[1];
    } else if (ten) dong.push(l);
  }
  dong1();
  return cau;
}

/** Câu mốc tin với vị từ sync gắn vào chỗ /*LOC_SYNC*\/. `loc` là đầu ra của childFilterSql (" WHERE …" hoặc ""). */
export function cauMocTin(cau, loc) {
  const dk = String(loc).trim().replace(/^WHERE\s+/i, "") || "true";
  const sl = cau.split("/*LOC_SYNC*/").length - 1;
  if (sl !== 1) throw new Error(`461: chỗ /*LOC_SYNC*/ xuất hiện ${sl} lần, cần đúng 1`);
  return cau.replace("/*LOC_SYNC*/", dk);
}

/**
 * Vị từ nhãn của câu moc-tin, rút nguyên văn (phần WHERE của câu nhãn), bỏ vế nối tin và đổi $5 thành $1 — để thước máy thu (E8)
 * đếm trên toàn bảng nhãn đúng vị từ lệnh dùng, không chép tay.
 */
export function viTuNhan461(cau = docCau()["moc-tin"]) {
  const m = /FROM silver_labels s\s+WHERE ([\s\S]*?)\) nh ON true/.exec(cau);
  if (!m) throw new Error("461: không thấy câu nhãn");
  const vt = m[1].replace(/\s+/g, " ").trim();
  const noi = "s.post_id = ANY(u.post_ids) AND ";
  if (!vt.includes(noi) || vt.split("$5").length !== 2) throw new Error("461: câu nhãn đổi khuôn");
  return vt.replace(noi, "").replace("$5", "$1");
}

// ---------- mốc của một tin ----------

const ms = (x) => (x == null ? null : new Date(x).getTime());

/** Giờ đầu tiên ≥ t trong dãy tăng dần (tìm nhị phân), không có → null. */
export function dauTienTu(day, t) {
  let lo = 0;
  let hi = day.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (day[mid] < t) lo = mid + 1;
    else hi = mid;
  }
  return lo < day.length ? day[lo] : null;
}

/**
 * Năm mốc của một tin từ mốc thô. Mốc kẹp tăng dần: M*_k = max(M*_{k-1}, M_k); mốc vắng làm đứt chuỗi (mốc sau đó chưa tới).
 * M1 vắng (bài không có giờ thu) thì lấy M0 và đếm là kẹp ở chặng 1. M3 = phát biểu model sau nhãn, không có thì lượt
 * transform kế sau nhãn (giờ phát biểu S03 đầu tiên ≥ nhãn trong `gioTransform`), chưa có thì chưa đọc. M4 = giờ xong của lượt
 * sync đầu tiên có giờ bắt đầu ≥ M3* (chonLuotHien của TT1).
 * Trả {tho:[5], moc:[5] (ms hoặc null), kep:[4 bool], nhom}.
 */
export function mocTin(r, { luot, gioTransform = [] }) {
  const m0 = ms(r.m0);
  const m1 = ms(r.m1);
  const m2 = ms(r.m2);
  const l = ms(r.m3l);
  const a = ms(r.m3a);
  const m3 = l == null ? null : a ?? dauTienTu(gioTransform, l);
  const tho = [m0, m1, m2, m3, null];
  const moc = [m0, null, null, null, null];
  const kep = [false, false, false, false];
  if (m1 == null) {
    moc[1] = m0;
    kep[0] = true;
  } else {
    moc[1] = Math.max(m0, m1);
    kep[0] = m1 < m0;
  }
  for (const k of [2, 3]) {
    if (moc[k - 1] == null || tho[k] == null) break;
    moc[k] = Math.max(moc[k - 1], tho[k]);
    kep[k - 1] = tho[k] < moc[k - 1];
  }
  if (moc[3] != null) {
    const lh = chonLuotHien(luot, new Date(moc[3]));
    if (lh) {
      tho[4] = lh.xong.getTime();
      moc[4] = Math.max(moc[3], tho[4]);
      kep[3] = tho[4] < moc[3];
    }
  }
  const nhom = moc[2] == null ? NHOM.chuaThanhTin : moc[3] == null ? NHOM.chuaDoc : moc[4] == null ? NHOM.choCloud : NHOM.xong;
  return { tho, moc, kep, nhom };
}

// ---------- phân vị có tin chưa tới ----------

/**
 * Phân vị kiểu percentile_cont trên CẢ mẫu: tin đã tới (phút) đứng trước, tin chưa tới đứng sau mọi tin đã tới (độ trễ coi là
 * vô cùng). Vị trí rơi vào phần chưa tới (kể cả nội suy với một tin chưa tới) → {chuaToi: tuổi nhỏ nhất của tin chưa tới}.
 * Mẫu rỗng → null.
 */
export function phanVi(daToi, chuaToiTuoi, q) {
  const n = daToi.length + chuaToiTuoi.length;
  if (!n) return null;
  const v = [...daToi].sort((x, y) => x - y);
  const h = q * (n - 1);
  const lo = Math.floor(h);
  const hi = Math.ceil(h);
  const k = v.length;
  if (lo >= k || (hi >= k && h > lo)) return { chuaToi: Math.min(...chuaToiTuoi) };
  return { so: v[lo] + (h - lo) * (v[hi] - v[lo]) };
}

const tron1 = (x) => Math.round(x * 10) / 10;

/** Một ô phân vị cho đầu ra: số phút (1 chữ số thập phân), chuỗi «> X′ (chưa tới)», hoặc null. */
export function oPhanVi(p) {
  if (p == null) return null;
  if (p.chuaToi != null) return `> ${Math.floor(p.chuaToi)}′ (chưa tới)`;
  return tron1(p.so);
}

/** Bốn chặng (ms) của một tin đã có mốc kẹp: hiệu hai mốc kẹp liền nhau, chặng chưa tới là null. */
export function changTin(t) {
  return [1, 2, 3, 4].map((j) => (t.moc[j] == null || t.moc[j - 1] == null ? null : t.moc[j] - t.moc[j - 1]));
}

/** Tuổi (phút) của tin chưa tới ở chặng j (1..4; 0 = đầu cuối): giờ chạy trừ mốc kẹp liền trước, vắng thì mốc gần nhất đã có. */
function tuoi(moc, j, luc) {
  for (let k = j === 0 ? 0 : j - 1; k >= 0; k--) if (moc[k] != null) return (luc - moc[k]) / PHUT;
  return 0;
}

// ---------- một ngày ----------

/**
 * Gộp các tin của một ngày vào máy. `tins` = [{moc, tho, kep, nhom}], `luc` = giờ chạy (ms).
 * Chặng j (1..4) = moc[j] − moc[j−1]; đầu cuối = M4 − M0 tính từ mốc thô, độc lập với kẹp.
 */
export function tongNgay(ngay, tins, luc, khongLenApi = 0, tinhChang = changTin) {
  const cac = tins.map(tinhChang);
  const chang = CHANG.map((ten, i) => {
    const j = i + 1;
    const daToi = [];
    const chuaToi = [];
    tins.forEach((t, x) => {
      if (cac[x][i] != null) daToi.push(cac[x][i] / PHUT);
      else chuaToi.push(tuoi(t.moc, j, luc));
    });
    return {
      ten,
      p50: oPhanVi(phanVi(daToi, chuaToi, 0.5)),
      p90: oPhanVi(phanVi(daToi, chuaToi, 0.9)),
      ngan_sach: NGAN_SACH[i],
      kep: tins.filter((t) => t.kep[i]).length,
    };
  });
  const xong = tins.filter((t) => t.nhom === NHOM.xong);
  const daToi = xong.map((t) => (t.tho[4] - t.tho[0]) / PHUT);
  const chuaToi = tins.filter((t) => t.nhom !== NHOM.xong).map((t) => tuoi(t.moc, 0, luc));
  const p50 = phanVi(daToi, chuaToi, 0.5);
  const p90 = phanVi(daToi, chuaToi, 0.9);
  // kiểm tổng trên tin xong: tổng bốn chặng (mốc kẹp) so với đầu cuối (mốc thô), theo mili giây nên lệch đúng là 0
  let lech = 0;
  let tongDauCuoi = 0;
  const tongChang = [0, 0, 0, 0];
  for (const t of xong) {
    let s = 0;
    tinhChang(t).forEach((d, i) => {
      s += d;
      tongChang[i] += d;
    });
    const dc = t.tho[4] - t.tho[0];
    tongDauCuoi += dc;
    if (s !== dc) lech++;
  }
  const nx = xong.length;
  const dem = (ten) => tins.filter((t) => t.nhom === ten).length;
  return {
    nguon: "S03",
    ngay,
    n: tins.length,
    chang,
    dau_cuoi: { p50: oPhanVi(p50), p90: oPhanVi(p90) },
    nhom: {
      chua_thanh_tin: dem(NHOM.chuaThanhTin),
      chua_doc: dem(NHOM.chuaDoc),
      cho_len_cloud: dem(NHOM.choCloud),
      xong: nx,
    },
    kiem_tong: {
      lech,
      tb_dau_cuoi: nx ? tron1(tongDauCuoi / nx / PHUT) : null,
      tb_tong_chang: nx ? tron1(tongChang.reduce((a, b) => a + b / nx, 0) / PHUT) : null,
    },
    khong_len_api: khongLenApi,
    _p: { p50, p90 },
  };
}

/** Phán một ngày. Hôm nay → dở ngày; ngày trọn không tin → không có số; p50/p90 đầu cuối vượt đích hoặc chưa tới → đỏ. */
export function phan(d, laHomNay) {
  if (laHomNay) return PHAN.doNgay;
  if (!d.n) return PHAN.khongSo;
  const { p50, p90 } = d._p;
  const vuot = (p, dich) => p == null || p.chuaToi != null || p.so > dich;
  return vuot(p50, DICH.p50) || vuot(p90, DICH.p90) ? PHAN.do : PHAN.xanh;
}

/** Thoát 1 khi có ngày trọn đỏ hoặc không có số; dở ngày không tính. */
export function maThoat(dongs) {
  return dongs.some((d) => d.phan === PHAN.do || d.phan === PHAN.khongSo) ? 1 : 0;
}

/** Từ mốc thô của SQL dựng đủ các ngày của cửa sổ (ngày không có tin vẫn có dòng), đã phán. */
export function dungBang(rows, { ngays, luot, gioTransform, luc, homNay }) {
  const theoNgay = new Map(ngays.map((d) => [d, { tins: [], khong: 0 }]));
  for (const r of rows) {
    const o = theoNgay.get(r.ngay);
    if (!o) continue;
    if (r.len_api === false) o.khong++;
    else o.tins.push(mocTin(r, { luot, gioTransform }));
  }
  return ngays.map((ngay) => {
    const o = theoNgay.get(ngay);
    const d = tongNgay(ngay, o.tins, luc, o.khong);
    d.phan = phan(d, ngay === homNay);
    return d;
  });
}

/** Bỏ phần nội bộ trước khi in. */
export const raNgoai = (dongs) => dongs.map(({ _p, ...d }) => d);

// ---------- in ----------

const o = (x) => (x == null ? "—" : String(x));

export function inBang(dongs) {
  const ra = [`Thước vòng phút S03 «vào máy → tin đã làm giàu có trên API» (phút) · đích đầu cuối p50 ≤ ${DICH.p50}′, p90 ≤ ${DICH.p90}′`];
  for (const d of dongs) {
    ra.push("", `S03  ${d.ngay}  n=${d.n}  ${d.phan}`);
    const hang = [
      ["chặng", "p50′", "p90′", "ngân sách′", "đảo thứ tự"],
      ...d.chang.map((c) => [c.ten, o(c.p50), o(c.p90), String(c.ngan_sach), String(c.kep)]),
      ["đầu cuối", o(d.dau_cuoi.p50), o(d.dau_cuoi.p90), `${DICH.p50}/${DICH.p90}`, ""],
    ];
    const rong = hang[0].map((_, i) => Math.max(...hang.map((h) => h[i].length)));
    for (const h of hang) ra.push(`  ${h.map((x, i) => x.padEnd(rong[i])).join("  ").trimEnd()}`);
    const nh = d.nhom;
    ra.push(
      `  nhóm: chưa thành tin ${nh.chua_thanh_tin} · chưa đọc ${nh.chua_doc} · chờ lên cloud ${nh.cho_len_cloud} · xong ${nh.xong}` +
        ` · không lên API ${d.khong_len_api}`,
      `  kiểm tổng (tin xong): đầu cuối TB ${o(d.kiem_tong.tb_dau_cuoi)}′ · tổng chặng TB ${o(d.kiem_tong.tb_tong_chang)}′ · lệch ${d.kiem_tong.lech}`,
    );
  }
  return ra.join("\n");
}

// ---------- DB ----------

/** Chạy `fn(client)` trong MỘT giao dịch READ ONLY có statement_timeout. Ghi vào DB trong đó thì thất bại. */
export async function trongChiDoc(client, fn) {
  await client.query("BEGIN READ ONLY");
  try {
    await client.query(`SET LOCAL statement_timeout = ${STATEMENT_TIMEOUT_MS}`);
    const r = await fn(client);
    await client.query("COMMIT");
    return r;
  } catch (e) {
    await client.query("ROLLBACK").catch(() => {});
    throw e;
  }
}

/**
 * Đo trên một client đã nối. Trả {dongs, rows, gioTransform} — rows (mốc thô, có offer_id) và gioTransform chỉ cho test, không
 * bao giờ in. `cau` chỉ test truyền (bản câu đã sửa cho chiều đỏ); lệnh luôn đọc tệp 461.
 */
export async function doVongPhut(client, { ngays, luot, luc, homNay, promptVersion, hangSo, cau = docCau() }) {
  return trongChiDoc(client, async (c) => {
    const { rows: [bang] } = await c.query("SELECT to_regclass('silver_labels') IS NOT NULL AS co");
    if (!bang?.co) throw new KhongDoDuoc("không có bảng nhãn silver_labels");
    const { coAnh } = await locTinAnh(c);
    const sql = cauMocTin(cau["moc-tin"], childFilterSql("sale_offers", { coAnh }));
    const tu = ngays[0];
    const { rows } = await c.query(sql, [
      tu, ngays[ngays.length - 1], hangSo.KIND_SALE, hangSo.KIND_RENT_LT, promptVersion, ASSERTION_METHOD.e2_llm, RULE_MODEL,
    ]);
    const { rows: [g] } = await c.query(cau["moc-transform"], [tu]);
    const gioTransform = (g?.gio ?? []).map(Number);
    return { rows, gioTransform, dongs: dungBang(rows, { ngays, luot, gioTransform, luc: luc.getTime(), homNay }) };
  });
}

async function main() {
  let co;
  let luc;
  let promptVersion;
  let hangSo;
  try {
    co = docCo(process.argv.slice(2));
    luc = gioChay();
    promptVersion = docPromptVersion();
    hangSo = docHangSoVisible();
  } catch (e) {
    return thoat2(e instanceof KhongDoDuoc ? e.message : `lỗi đọc cấu hình (${e?.code ?? e?.name ?? "?"})`);
  }
  const tepLog = process.env.CLOUD_SYNC_LOG ?? tepLogMacDinh();
  if (!existsSync(tepLog)) return thoat2(`không đọc được nhật ký sync: tệp vắng (${path.basename(tepLog)})`);
  const luot = docLuotSync(readFileSync(tepLog, "utf8"));
  if (!luot.length) return thoat2("nhật ký sync không có dòng «sync xong» nào có giờ");
  const homNay = ngayVN(luc);
  const ngays = cuaSo({ ngay: co.ngay, soNgay: co.soNgay ?? SO_NGAY_MAC_DINH, homNay });
  const client = moClient();
  try {
    await client.connect();
  } catch (e) {
    return thoat2(`không nối được DB (${e.code ?? "lỗi nối"})`);
  }
  let dongs;
  try {
    ({ dongs } = await doVongPhut(client, { ngays, luot, luc, homNay, promptVersion, hangSo }));
  } catch (e) {
    await client.end().catch(() => {});
    return thoat2(e instanceof KhongDoDuoc ? e.message : `lỗi truy vấn đo (${e.code ?? "không mã"})`);
  }
  await client.end().catch(() => {});
  process.stdout.write(co.json ? `${JSON.stringify(raNgoai(dongs))}\n` : `${inBang(dongs)}\n`);
  process.exitCode = maThoat(dongs);
}

function thoat2(lyDo) {
  process.stderr.write(`${TEN}: ${lyDo}\n`);
  process.exitCode = 2;
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => thoat2(`lỗi không lường (${e?.code ?? e?.name ?? "?"})`));
}
