// Chép từ hồ sơ GT5 khoa-gom-hai-tang/probes/gt5-duong-noi.mjs (GT6 tự đủ, không đọc tệp của hồ sơ khác — như cay-rieng.sh).
// GT5 AC-7 — luật đường nối của offer_id, hàm thuần (không DB) để gt5-db.mjs `treo` gọi và gt5-duong-noi.test.mjs đo.
// Dựng lại độc lập với pipeline: đích superseded_by theo đối soát 101 (tin sống nhận nhiều bài nhất, hoà → offer_id nhỏ
// nhất) và điều kiện cần của lối nhận tham lam PL14 (offer-key.mjs) — không gọi mã của pipeline.
import { createHash } from "node:crypto";

export const khoaMoi = (osk) => `offer_${createHash("sha256").update(`S03|${osk}`).digest("hex").slice(0, 16)}`;

/**
 * @param chupTruoc  { offer_id: post_ids[] } tin sống trước lượt
 * @param banGhiNay  [{ offer_id, retired_at, superseded_by }] mọi bản ghi S03 sau lượt
 * @param song       Map offer_id → post_ids[] (string) tin sống sau lượt
 * @param chuoi      true: chỉ xét chuỗi superseded_by dừng ở tin sống
 */
export function xetNoi(chupTruoc, banGhiNay, song, chuoi = false) {
  const co = new Map(banGhiNay.map((x) => [x.offer_id, x]));
  const tinCuaBai = new Map();
  for (const [t, ps] of song) for (const p of ps) tinCuaBai.set(p, [...(tinCuaBai.get(p) ?? []), t]);
  const nhanNhieuNhat = (k) => {
    const dem = new Map();
    for (const p of chupTruoc[k] ?? []) for (const t of tinCuaBai.get(String(p)) ?? []) dem.set(t, (dem.get(t) ?? 0) + 1);
    let best = null;
    for (const [t, n] of dem) if (!best || n > best[1] || (n === best[1] && t < best[0])) best = [t, n];
    return best?.[0] ?? null;
  };
  // Cuối chuỗi superseded_by từ k; vòng lặp → null.
  const cuoiChuoi = (k) => {
    const da = new Set(); let x = k;
    while (co.get(x)?.retired_at != null && co.get(x)?.superseded_by) { if (da.has(x)) return null; da.add(x); x = co.get(x).superseded_by; }
    return x;
  };
  const treo = [], saiDich = [], roiKho = [];
  let nghi = 0;
  for (const k of Object.keys(chupTruoc)) {
    const x = co.get(k);
    if (!x) { treo.push(`${k} (mất bản ghi)`); continue; }
    if (x.retired_at == null) continue;
    nghi++;
    const y = nhanNhieuNhat(k);
    if (chuoi) {
      // Chuỗi dừng ở tin sống: có đường nối. Dừng ở một tin nghỉ không nối (k hay tin sau nó): tin đó nghỉ không nối ở lượt
      // của nó, lượt ấy đã đo chặt (bài có thể quay lại ở lượt sau nữa — lát ngày, bật rồi tắt). Trỏ bản ghi không có, lặp vòng: treo.
      const e = cuoiChuoi(k);
      if (e != null && song.has(e)) continue;
      if (e != null && co.get(e)?.retired_at != null) { roiKho.push(k); continue; }
      void y;
      treo.push(`${k} (chuỗi nối ${e == null ? "lặp vòng" : `dừng ở ${e}, ${co.has(e) ? "tin không sống" : "bản ghi không có"}`})`);
      continue;
    }
    if (x.superseded_by == null) { if (y == null) roiKho.push(k); else treo.push(`${k} (nghỉ không nối mà bài còn ở ${y})`); continue; }
    if (!song.has(x.superseded_by)) saiDich.push(`${k} (trỏ ${x.superseded_by}, tin không sống)`);
    else if (x.superseded_by !== y) saiDich.push(`${k} (trỏ ${x.superseded_by}, tin nhận nhiều bài nhất là ${y ?? "không có"})`);
  }
  return { nghi, treo, saiDich, roiKho };
}

/**
 * Điều kiện cần của lối nhận tham lam PL14: cặp (tin sống t, bản ghi khoá mới k) có n bài chung mà t không mang k
 * thì t đã nhận một khoá có ≥ n bài chung, hoặc tin sống mang k có ≥ n bài chung với k.
 * @param banGhiTruoc { offer_id: [khoá gốc, nghỉ 0|1, post_ids[]] } mọi bản ghi S03 trước lượt
 * @param song        Map offer_id → post_ids[] tin sống sau lượt
 */
export function xetThuaKe(banGhiTruoc, song) {
  const P = new Map();
  for (const [k, [osk, , ps]] of Object.entries(banGhiTruoc)) if (osk != null && k === khoaMoi(osk)) P.set(k, new Set(ps.map(String)));
  const chuBai = new Map();
  for (const [k, ps] of P) for (const p of ps) chuBai.set(p, [...(chuBai.get(p) ?? []), k]);
  const chung = (ps, k) => { const tap = P.get(k); let n = 0; for (const p of ps) if (tap.has(p)) n++; return n; };
  const viPham = [];
  let cap = 0;
  for (const [t, ps] of song) {
    const dem = new Map();
    for (const p of ps) for (const k of chuBai.get(p) ?? []) dem.set(k, (dem.get(k) ?? 0) + 1);
    const nT = dem.get(t) ?? 0;
    for (const [k, n] of dem) {
      cap++;
      if (k === t || nT >= n) continue;
      const nChu = song.has(k) ? chung(song.get(k), k) : -1;
      if (nChu >= n) continue;
      viPham.push(`${t} (chung ${n} bài với ${k} mà chỉ giữ khoá có ${nT} bài chung; ${k} ${nChu < 0 ? "không tin sống nào mang" : `ở tin chỉ ${nChu} bài chung`})`);
    }
  }
  return { soKhoa: P.size, cap, viPham };
}
