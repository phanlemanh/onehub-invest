// dien-tich-suy-ra.mjs — GC2 dien-tich-suy-ra-toa-truc: phát biểu diện tích suy ra dạng dải cho tin căn hộ S03 thiếu m².
// Tập dải mong muốn do pipeline/sql/430_dien_tich_suy_ra.sql dựng (chỉ đọc); tệp này so với phát biểu sống `dtsr-*`, rút dòng
// không còn đúng và chèn dòng thiếu trong một giao dịch. Không đụng area_m2, price_perm2, thước giá: bộ phân xử chỉ đưa phát biểu
// lớp inferred vào field_provenance dạng gợi ý (061). Thiết kế: docs/superpowers/specs/2026-12-02-dien-tich-suy-ra-toa-truc-design.md.

import { readFileSync } from "node:fs";
import { sourcesAllowed } from "./vocab.generated.mjs";

export const RULE = Object.freeze({ truc: "dtsr-truc", toa: "dtsr-toa", phan_khu: "dtsr-phan-khu" });
export const TAT_CA_RULE = Object.freeze(Object.values(RULE));
export const METHOD_VERSION = "dien-tich-suy-ra@154";
export const N_MIN = 5;
export const LY_DO = Object.freeze({ daiDoi: "dtsr: dải đổi", tinCoSo: "dtsr: tin có số", hetNhom: "dtsr: hết nhóm" });
/** Ngưỡng thử ngược (Cổng Phạm vi 02/12, Hỏi-1): theo loại và theo mỗi mức có ≥ 30 tin thử. */
export const NGUONG = Object.freeze({ trung: 0.8, toiThieuMuc: 30 });
/** Đối chiếu danh mục (Hỏi-4): toà × PN có ≥ 3 căn danh bạ mang diện tích. */
export const DANH_MUC_TOI_THIEU = 3;

const SQL_DAI = readFileSync(new URL("../sql/430_dien_tich_suy_ra.sql", import.meta.url), "utf8");

const cat = (tu, toi) => SQL_DAI.slice(SQL_DAI.indexOf(tu), SQL_DAI.indexOf(toi));
/** Hai CTE đầu của 430: tin và nơi gắn của tin. Phần nặng của câu, vì nó tính trọn hai view offer_unit, offer_building. */
const NEN_GAN = cat("WITH tin AS", "), muc AS (");
const BANG_GAN = "pg_temp.dtsr_gan";
const quaBangTam = (sql) => sql.replace(NEN_GAN, () => `WITH gan AS (SELECT * FROM ${BANG_GAN}`);

/** PL22: dựng nơi gắn một lần cho cả hai câu của lượt ghi (thử ngược, tập dải). Kết quả từng dòng như khi mỗi câu tự dựng. Bảng tạm sống trong
 *  một giao dịch riêng của phần tính nên tự mất khi xong hay khi lỗi; nơi gọi không được đang mở giao dịch (`ghiDai` cũng tự mở ở phần ghi). */
async function voiGanTam(client, viec) {
  await client.query("BEGIN");
  try {
    await client.query(`CREATE TEMP TABLE dtsr_gan ON COMMIT DROP AS ${NEN_GAN}) SELECT * FROM gan`);
    await client.query(`ANALYZE ${BANG_GAN}`);
    const r = await viec();
    await client.query("COMMIT");
    return r;
  } catch (e) {
    await client.query("ROLLBACK").catch(() => {});
    throw e;
  }
}

/** Tập dải mong muốn: [{ offer_id, kind, post_ids, muc, nhom, pn, wc, n, p10, p90 }] (p10, p90 là chuỗi số 0,1 m²). `chan` = ô
 *  «kind:muc» không phát (tin lùi lên mức kế còn đủ mẫu). */
export async function dungDai(client, { nMin = N_MIN, chan = [], ganTam = false } = {}) {
  return (await client.query(ganTam ? quaBangTam(SQL_DAI) : SQL_DAI, [nMin, chan])).rows;
}

const MUC = ["truc", "toa", "phan_khu"];
/**
 * Ô loại × mức bị chặn từ bảng thử ngược của chính lượt (GS phán (A) 02/12; ngưỡng Hỏi-1 giữ nguyên): ô có ≥ toiThieuMuc tin thử mà tỉ
 * lệ trúng < ngưỡng; sau đó loại mà phần còn lại (các ô không bị chặn, ≥ toiThieuMuc tin thử) vẫn < ngưỡng thì chặn cả loại. Trả [{ o: "kind:muc", trung, n }].
 */
export function oChan(bang, { nguong = NGUONG.trung, toiThieuMuc = NGUONG.toiThieuMuc } = {}) {
  const chan = [];
  const conLai = {};
  for (const r of bang) {
    const n = Number(r.n_thu), t = Number(r.trung);
    if (n >= toiThieuMuc && t / n < nguong) chan.push({ o: `${r.kind}:${r.muc}`, trung: t, n });
    else {
      const l = (conLai[r.kind] ??= { n: 0, t: 0 });
      l.n += n;
      l.t += t;
    }
  }
  for (const [k, l] of Object.entries(conLai)) {
    if (l.n >= toiThieuMuc && l.t / l.n < nguong) {
      for (const m of MUC) if (!chan.some((c) => c.o === `${k}:${m}`)) chan.push({ o: `${k}:${m}`, trung: l.t, n: l.n, caLoai: true });
    }
  }
  return chan;
}
/** HT64 (Cổng Phạm vi 11/12, Mạnh «duyệt»): Hỏi-1 = B — bỏ vế cả loại; Hỏi-2 = vùng đệm 2 điểm. oChan ở trên giữ nghĩa luật A. */
export const LUAT = Object.freeze({ A: "A", B: "B", C: "C" });
export const LUAT_DANG_CHAY = LUAT.B;
export const VUNG_DEM = 0.02;
export const LY_DO_CHAN = Object.freeze({ duoi: "duoi-nguong", dem: "vung-dem", caLoai: "ca-loai" });

/**
 * Phán ô chặn của lượt (HT64). Ô ≥ toiThieuMuc tin thử: tỉ lệ < nguong → `duoi-nguong`; ô có trong `truoc` (ô chặn của dòng sổ
 * `dtsr:dai` lượt trước) mà nguong ≤ tỉ lệ < nguong + h → `vung-dem` (giữ chặn, không chặn mới). Ô < toiThieuMuc không phán riêng.
 * Luật A: phần còn lại của loại (ô không bị chặn) < nguong → chặn mọi mức của loại (như oChan). Luật C: MỌI tin thử của loại gộp
 * lại (kể cả ô đã chặn) < nguong → chặn mọi mức còn lại của loại. Luật B: không vế cả loại. Trả [{ o, trung, n, ly_do }].
 */
export function phanChan(bang, { luat = LUAT_DANG_CHAY, truoc = [], h = VUNG_DEM, nguong = NGUONG.trung, toiThieuMuc = NGUONG.toiThieuMuc } = {}) {
  const daChan = new Set(truoc.map((c) => (typeof c === "string" ? c : c.o)));
  // Mốc trên của vùng đệm so bằng số nguyên: 0,8 + 0,02 trong số thực là 0,8200000000000001, ô đúng 82 % sẽ bị giữ nhầm.
  const tranDem = Math.round((nguong + h) * 1e6);
  const chan = [];
  const conLai = {};
  const caLoai = {};
  for (const r of bang) {
    const n = Number(r.n_thu), t = Number(r.trung), o = `${r.kind}:${r.muc}`;
    const tong = (caLoai[r.kind] ??= { n: 0, t: 0 });
    tong.n += n;
    tong.t += t;
    if (n >= toiThieuMuc && t / n < nguong) chan.push({ o, trung: t, n, ly_do: LY_DO_CHAN.duoi });
    else if (n >= toiThieuMuc && daChan.has(o) && t * 1e6 < tranDem * n) chan.push({ o, trung: t, n, ly_do: LY_DO_CHAN.dem });
    else {
      const l = (conLai[r.kind] ??= { n: 0, t: 0 });
      l.n += n;
      l.t += t;
    }
  }
  const goc = luat === LUAT.A ? conLai : luat === LUAT.C ? caLoai : {};
  for (const [k, l] of Object.entries(goc)) {
    if (l.n >= toiThieuMuc && l.t / l.n < nguong) {
      for (const m of MUC) if (!chan.some((c) => c.o === `${k}:${m}`)) chan.push({ o: `${k}:${m}`, trung: l.t, n: l.n, ly_do: LY_DO_CHAN.caLoai });
    }
  }
  return chan;
}

/** Ô không phán được vì dưới toiThieuMuc tin thử — vẫn phát như luật hiện có; dòng log AC-7 liệt kê chúng. */
export const oNho = (bang, { toiThieuMuc = NGUONG.toiThieuMuc } = {}) =>
  bang.filter((r) => Number(r.n_thu) < toiThieuMuc).map((r) => `${r.kind}:${r.muc}`);

/** Một dòng chữ cho nhật ký: «ô bị chặn: rent_lt:toa 92/116; …» (rỗng → «không ô nào bị chặn»). */
export const chuChan = (chan) => (chan.length ? `ô bị chặn (dưới ngưỡng ${NGUONG.trung * 100} %): ${chan.map((c) => `${c.o} ${c.trung}/${c.n}${c.ly_do ? ` (${c.ly_do})` : c.caLoai ? " (cả loại)" : ""}`).join("; ")}` : "không ô nào bị chặn");

/** HT64: dòng sổ `ops_audit` mỗi lượt ghi dải — sync-cloud (SHRINK_AUDIT) đọc `detail.remaining`, lượt kế đọc `detail.chan` (vùng đệm). */
export const HANH_DONG_SO = "dtsr:dai";

/** Dòng sổ `dtsr:dai` mới nhất `{ at, detail }`; DB không có ops_audit → null. */
export async function docSoDai(client) {
  if (!(await client.query("SELECT to_regclass('public.ops_audit') IS NOT NULL AS ok")).rows[0].ok) return null;
  const { rows } = await client.query("SELECT at, detail FROM ops_audit WHERE action = $1 ORDER BY at DESC, id DESC LIMIT 1", [HANH_DONG_SO]);
  return rows[0] ?? null;
}

/** Từ dải theo tin → dòng phát biểu theo post. Post chung của nhiều tin đích: giữ tin có offer_id nhỏ nhất (mỗi post ≤ 1 dòng). */
export function dongPhatBieu(dai) {
  const theoPost = new Map();
  for (const d of [...dai].sort((x, y) => String(x.offer_id).localeCompare(String(y.offer_id)))) {
    for (const p of d.post_ids ?? []) {
      const sk = `S03:${p}`;
      if (theoPost.has(sk)) continue;
      theoPost.set(sk, {
        subject_key: sk,
        value: d.p90,
        value_low: d.p10,
        rule_id: RULE[d.muc],
        evidence: { muc: d.muc, nhom: d.nhom, pn: d.pn, wc: d.wc ?? null, n: d.n, p10: Number(d.p10), p90: Number(d.p90), living_area_source: "Estimated", co_so: "tin-rao", offer_id: d.offer_id },
      });
    }
  }
  return [...theoPost.values()];
}

const khoa = (r) => `${r.subject_key}\u0001${r.value}\u0001${r.value_low}\u0001${r.rule_id}`;

/**
 * So dòng mong muốn với phát biểu sống `dtsr-*`, rút dòng không còn đúng, chèn dòng thiếu. `write: false` chỉ đếm. Trả
 * { chen, rut, rut_theo_ly_do: { [lý do]: n }, theo_muc: { truc, toa, phan_khu } } — theo_muc đếm dòng sống mong muốn.
 * `boRut` chỉ cho lối thử chiều đỏ của E4 (bỏ bước rút) — đường chạy thật không bao giờ đặt.
 */
export async function ghiDai(client, { write = false, runId = null, nMin = N_MIN, boRut = false, chan = undefined, khongChan = false,
  luat = LUAT_DANG_CHAY, h = VUNG_DEM, nguong = NGUONG.trung, toiThieuMuc = NGUONG.toiThieuMuc, truoc = undefined } = {}) {
  // Ô bị chặn: tính từ thử ngược của chính lượt theo luật đang chạy (HT64: B, vùng đệm h), ô chặn lượt trước đọc từ dòng sổ
  // `dtsr:dai` mới nhất. `chan` truyền thẳng chỉ cho lối thử; `khongChan` chỉ cho chiều đỏ của E6; `nguong`/`toiThieuMuc` khác
  // mặc định chỉ cho ca cụm dùng một lần (fixture nhỏ) — đường chạy thật không đặt.
  let bang = null;
  let oBiChan;
  // Chỉ lượt ghi dùng bảng tạm: lượt chỉ đếm có thể chạy trong giao dịch chỉ đọc, nơi không tạo được bảng.
  const tinhMong = async (ganTam) => {
    if (khongChan) oBiChan = [];
    else if (chan) oBiChan = chan;
    else {
      bang = (await thuNguoc(client, { nMin, ganTam })).bang;
      const tr = truoc ?? (await docSoDai(client))?.detail?.chan ?? [];
      oBiChan = phanChan(bang, { luat, truoc: tr, h, nguong, toiThieuMuc });
    }
    return dongPhatBieu(await dungDai(client, { nMin, chan: oBiChan.map((c) => (typeof c === "string" ? c : c.o)), ganTam }));
  };
  const mong = write ? await voiGanTam(client, () => tinhMong(true)) : await tinhMong(false);
  const tenLuat = khongChan ? "khong-chan" : chan ? "truyen-tay" : luat;
  const nho = bang ? oNho(bang, { toiThieuMuc }) : [];
  const chanRa = oBiChan.map((c) => (typeof c === "string" ? { o: c, trung: null, n: null } : c));
  const { rows: song } = await client.query(
    `SELECT id, subject_key, value, value_low, rule_id FROM field_assertions
      WHERE retracted_at IS NULL AND field = 'living_area' AND rule_id = ANY ($1::text[])`, [TAT_CA_RULE]);
  const coSo = new Set((await client.query(
    `SELECT 'S03:' || p AS sk FROM sale_offers o, unnest(o.post_ids) p WHERE o.source = 'S03' AND o.area_m2 > 0`)).rows.map((r) => r.sk));
  // Rào tập rỗng (review S4 vòng 2): câu dải trả 0 dòng mà còn phát biểu sống (view gắn hỏng, bản chép thiếu dữ liệu…) → dừng, không
  // rút sạch mọi dải. Lượt nạp bắt lỗi này thành JOB WARN, phát biểu cũ giữ nguyên.
  if (write && !mong.length && song.length && !oBiChan.length) {
    throw new Error(`tập dải rỗng mà còn ${song.length} phát biểu sống — dừng, không rút (kiểm view gắn trước)`);
  }
  const mongKhoa = new Map(mong.map((r) => [khoa(r), r]));
  const mongSk = new Set(mong.map((r) => r.subject_key));
  const songKhoa = new Set(song.map(khoa));
  const rut = song.filter((r) => !mongKhoa.has(khoa(r))).map((r) => ({
    id: r.id,
    ly_do: mongSk.has(r.subject_key) ? LY_DO.daiDoi : coSo.has(r.subject_key) ? LY_DO.tinCoSo : LY_DO.hetNhom,
  }));
  const chen = mong.filter((r) => !songKhoa.has(khoa(r)));
  const rutTheoLyDo = {};
  for (const r of rut) rutTheoLyDo[r.ly_do] = (rutTheoLyDo[r.ly_do] ?? 0) + 1;
  const theoMuc = { truc: 0, toa: 0, phan_khu: 0 };
  for (const r of mong) theoMuc[r.evidence.muc]++;
  let remaining = null;
  if (write) {
    // HT64 AC-1: mọi lượt --write (kể cả không đổi dòng nào) ghi đúng một dòng sổ trong cùng giao dịch — giữ trạng thái vùng đệm.
    await client.query("BEGIN");
    try {
      // Một lượt ghi dải tại một thời điểm (lượt nạp S03 và lệnh tay), trần 60 s — vòng 3, mục máy đề xuất Known limits, sửa rẻ.
      await client.query("SET LOCAL statement_timeout = '60s'");
      const { rows: [{ duoc }] } = await client.query("SELECT pg_try_advisory_xact_lock(hashtext('dien-tich-suy-ra')) AS duoc");
      if (!duoc) throw new Error("lượt ghi dải khác đang chạy — bỏ lượt này");
      for (const [lyDo, ids] of Object.entries(Object.groupBy(boRut ? [] : rut, (r) => r.ly_do))) {
        await client.query(`UPDATE field_assertions SET retracted_at = clock_timestamp(), retract_reason = $2 WHERE id = ANY ($1::bigint[])`,
          [ids.map((r) => r.id), lyDo]);
      }
      if (chen.length) await client.query(
          `INSERT INTO field_assertions (resource_name, subject_key, field, value, value_low, evidence_tier, method, method_version,
                                         rule_id, evidence, observed_at, run_id)
           SELECT 'Property', sk, 'living_area', v, vl, 'inferred', 'e1_rule', $5, r, e, clock_timestamp(), $6
             FROM unnest($1::text[], $2::text[], $3::text[], $4::text[], $7::jsonb[]) AS x(sk, v, vl, r, e)`,
          [chen.map((r) => r.subject_key), chen.map((r) => r.value), chen.map((r) => r.value_low), chen.map((r) => r.rule_id),
            METHOD_VERSION, runId, chen.map((r) => JSON.stringify(r.evidence))],
        );
      if ((await client.query("SELECT to_regclass('public.offer_area_band') IS NOT NULL AS ok")).rows[0].ok) {
        remaining = (await client.query("SELECT count(*)::int AS n FROM offer_area_band")).rows[0].n;
      }
      const detail = { remaining, chan: chanRa, luat: tenLuat, h, nho, run_id: runId,
        bang: bang?.map((r) => ({ kind: r.kind, muc: r.muc, n_thu: Number(r.n_thu), trung: Number(r.trung) })) ?? null };
      await client.query("INSERT INTO ops_audit (actor, action, env, detail) VALUES ('machine:dien-tich-suy-ra', $1, 'local', $2::jsonb)",
        [HANH_DONG_SO, JSON.stringify(detail)]);
      await client.query("COMMIT");
    } catch (e) {
      await client.query("ROLLBACK").catch(() => {});
      throw e;
    }
  }
  return { chen: chen.length, rut: rut.length, rut_theo_ly_do: rutTheoLyDo, theo_muc: theoMuc, chan: chanRa, remaining, luat: tenLuat, h, nho };
}

/** Câu thử ngược: giấu từng số, mức sâu nhất còn ≥ nMin mẫu sau khi giấu, dải p10–p90 làm tròn 0,1; một dòng mỗi tin thử. */
export function sqlThuNguoc() {
  const nen = SQL_DAI.slice(SQL_DAI.indexOf("WITH tin AS"), SQL_DAI.indexOf("), dich AS"));
  return `${nen}), dem AS (
  SELECT muc, k, pn, count(*) AS n FROM mau GROUP BY 1, 2, 3
), thu AS (
  SELECT DISTINCT ON (g.offer_id) g.offer_id, g.kind, g.a::float8 AS a, g.pn, m.muc, m.k
    FROM gan g JOIN muc m USING (offer_id) JOIN dem d ON d.muc = m.muc AND d.k = m.k AND d.pn = g.pn
   WHERE g.a IS NOT NULL AND d.n - 1 >= $1
   ORDER BY g.offer_id, m.tt
), kq AS (
  SELECT t.offer_id, t.kind, t.muc, t.a,
         round((percentile_cont(0.1) WITHIN GROUP (ORDER BY y.a))::numeric, 1) AS p10,
         round((percentile_cont(0.9) WITHIN GROUP (ORDER BY y.a))::numeric, 1) AS p90
    FROM thu t
    JOIN muc mx ON mx.muc = t.muc AND mx.k = t.k AND mx.offer_id <> t.offer_id
    JOIN gan y ON y.offer_id = mx.offer_id AND y.a IS NOT NULL AND y.pn = t.pn
   GROUP BY 1, 2, 3, 4
)
SELECT kind, muc, count(*)::int AS n_thu, sum((a BETWEEN p10 AND p90)::int)::int AS trung,
       round(percentile_cont(0.5) WITHIN GROUP (ORDER BY p90 - p10)::numeric, 1)::float8 AS rong_tv
  FROM kq GROUP BY 1, 2 ORDER BY 1, 2`;
}

/** Phán ngưỡng trên bảng thử ngược [{ kind, muc, n_thu, trung }]: theo loại (gộp mức) và theo mỗi mức có ≥ toiThieuMuc tin thử. */
export function phanNguong(bang, { nguong = NGUONG.trung, toiThieuMuc = NGUONG.toiThieuMuc } = {}) {
  const duoi = [];
  const loai = {};
  for (const r of bang) {
    const l = (loai[r.kind] ??= { n: 0, t: 0 });
    l.n += r.n_thu;
    l.t += r.trung;
    if (r.n_thu >= toiThieuMuc && r.trung / r.n_thu < nguong) duoi.push(`${r.kind} · ${r.muc}: ${r.trung}/${r.n_thu}`);
  }
  for (const [k, l] of Object.entries(loai)) if (l.n > 0 && l.t / l.n < nguong) duoi.unshift(`${k}: ${l.t}/${l.n}`);
  return { ma: duoi.length ? 1 : 0, duoi };
}

/**
 * Kiểm ô đang phát (E6, vế GS phán (A)): mọi ô loại × mức có phát biểu dải sống phải KHÔNG nằm trong ô bị chặn của thử ngược cùng giờ.
 * Trả { phat: [{ o, n }], chan, xau: [ô đang phát mà bị chặn], ma }.
 */
export async function kiemPhat(client, { nMin = N_MIN, nguong = NGUONG.trung, toiThieuMuc = NGUONG.toiThieuMuc } = {}) {
  // HT64: phán theo luật đang chạy cùng vùng đệm (ô chặn lượt trước từ sổ) — như lượt ghi vừa chạy.
  const truoc = (await docSoDai(client))?.detail?.chan ?? [];
  const chan = phanChan((await thuNguoc(client, { nMin, nguong, toiThieuMuc })).bang, { truoc, nguong, toiThieuMuc });
  const { rows } = await client.query(
    `SELECT o.kind || ':' || (f.evidence ->> 'muc') AS o, count(DISTINCT o.offer_id)::int AS n
       FROM field_assertions f JOIN sale_offers o ON o.offer_id = f.evidence ->> 'offer_id'
      WHERE f.retracted_at IS NULL AND f.rule_id = ANY ($1::text[]) GROUP BY 1 ORDER BY 1`, [TAT_CA_RULE]);
  const bi = new Set(chan.map((c) => c.o));
  const xau = rows.filter((r) => bi.has(r.o));
  return { phat: rows, chan, xau, ma: xau.length ? 1 : 0 };
}

/** Thử ngược trên DB (chỉ đọc). Trả { bang, ma, duoi }. */
export async function thuNguoc(client, { nMin = N_MIN, nguong = NGUONG.trung, toiThieuMuc = NGUONG.toiThieuMuc, ganTam = false } = {}) {
  const bang = (await client.query(ganTam ? quaBangTam(sqlThuNguoc()) : sqlThuNguoc(), [nMin])).rows;
  return { bang, ...phanNguong(bang, { nguong, toiThieuMuc }) };
}

/**
 * Đối chiếu danh mục (Hỏi-4): toà × PN có dải mức toà và ≥ DANH_MUC_TOI_THIEU căn danh bạ mang diện tích (phát biểu Unit
 * living_area + bedrooms sống, căn thuộc toà qua units.building_key) mà trung vị nằm ngoài dải → một thẻ review_queue data_quality
 * `dtsr-danh-muc:<building_key>:<pn>` (không chèn khi đã có thẻ mở cùng mã). Trả { nhom_lech, the_moi }.
 */
export async function doiChieuDanhMuc(client, { write = false, nMin = N_MIN } = {}) {
  const nen = SQL_DAI.slice(SQL_DAI.indexOf("WITH tin AS"), SQL_DAI.indexOf("), dich AS"));
  const { rows } = await client.query(`${nen}), dai AS (
  SELECT k AS toa, pn, count(*) AS n_mau,
         round((percentile_cont(0.1) WITHIN GROUP (ORDER BY a))::numeric, 1) AS p10,
         round((percentile_cont(0.9) WITHIN GROUP (ORDER BY a))::numeric, 1) AS p90
    FROM mau WHERE muc = 'toa' GROUP BY 1, 2 HAVING count(*) >= $1
), can AS (
  -- Mỗi căn một dòng, giá trị theo luật chung của danh bạ (113): bậc cao nhất, mới nhất; bỏ giá trị kế thừa.
  SELECT u.building_key AS toa, v.bedrooms_total AS pn, v.living_area AS dt,
         coalesce(nullif(array_to_string(v.nguon, ','), ''), 'danh-ba') AS nguon
    FROM units u JOIN v_unit_thuoc_tinh v ON v.unit_key = u.unit_key
   WHERE v.living_area IS NOT NULL AND v.bedrooms_total IS NOT NULL
), dm AS (
  SELECT toa, pn, count(*) AS n_dm, percentile_cont(0.5) WITHIN GROUP (ORDER BY dt) AS tv, min(nguon) AS nguon FROM can GROUP BY 1, 2
)
SELECT d.toa, d.pn, d.n_mau::int, d.p10::float8, d.p90::float8, m.n_dm::int, round(m.tv::numeric, 1)::float8 AS tv, m.nguon
  FROM dai d JOIN dm m USING (toa, pn)
 WHERE m.n_dm >= ${DANH_MUC_TOI_THIEU} AND (m.tv < d.p10 OR m.tv > d.p90)
 ORDER BY 1, 2`, [nMin]);
  let theMoi = 0;
  if (write) {
    for (const r of rows) {
      const id = `dtsr-danh-muc:${r.toa}:${r.pn}`;
      const { rowCount } = await client.query(
        `INSERT INTO review_queue (item_type, item_id, title, evidence, status)
         SELECT 'data_quality', $1, $2, $3::jsonb, 'pending'
          WHERE NOT EXISTS (SELECT 1 FROM review_queue WHERE item_type = 'data_quality' AND item_id = $1 AND status = 'pending')`,
        [id, `Diện tích danh mục lệch dải suy ra: toà ${r.toa}, ${r.pn} PN`,
          JSON.stringify({ dai: [r.p10, r.p90], danh_muc_trung_vi: r.tv, n_danh_muc: r.n_dm, nguon: r.nguon, n_mau: r.n_mau })],
      );
      theMoi += rowCount;
    }
  }
  return { nhom_lech: rows.length, the_moi: theMoi, nhom: rows };
}

/** Bước cuối lượt nạp S03 (sau buocGhepCan): ghi dải trong giao dịch riêng; lỗi chỉ là một dòng cảnh báo, không ném. */
/**
 * HT64 AC-8: câu đếm tin thuê dài hạn S03 trên danh sách công khai — chép vế VISIBLE của app/src/lib/offers-public.ts (test
 * HT64-AC-8/cau-dem so từng vế với mã cổng). `boDai` thay vế diện tích bằng chuỗi cũ `o.area_m2 > 0` (chiều đỏ: không có dải).
 */
export const cauDemMan = ({ boDai = false } = {}) => `SELECT count(*) FILTER (WHERE o.area_m2 > 0)::int AS co_so,
       count(*) FILTER (WHERE NOT coalesce(o.area_m2 > 0, false))::int AS co_dai
  FROM sale_offers o
 WHERE o.kind = 'rent_lt' AND o.source = 'S03'
   AND o.property_type IS NOT NULL AND o.property_type <> 'unknown'
   AND o.price_vnd > 0 AND ${boDai ? "o.area_m2 > 0" : "(o.area_m2 > 0 OR EXISTS (SELECT 1 FROM offer_area_band b WHERE b.offer_id = o.offer_id))"} AND o.area_id IS NOT NULL
   AND (o.price_vnd >= 500000 AND o.price_vnd < 500000000)
   AND o.source = ANY(ARRAY[${sourcesAllowed("listings", "portal").map((s) => `'${s}'`).join(", ")}]::text[])
   AND o.last_seen >= now() - interval '30 days'`;

/** Số tin thuê S03 trên màn: `coSo` có m², `coDai` không m² mà có dải (0 khi `boDai`). */
export async function demMan(client, { boDai = false } = {}) {
  const { rows: [r] } = await client.query(cauDemMan({ boDai }));
  return { coSo: r.co_so, coDai: r.co_dai };
}

/** HT64 AC-7: một dòng log đủ để đọc vì sao bảng dải co mà không mở DB. */
export const dongLuat = (r) => `dien-tich-suy-ra: luật ${r.luat}, vùng đệm ${Math.round(r.h * 100)} điểm; ${chuChan(r.chan)}; ô chưa đủ mẫu: ${
  r.nho.length ? r.nho.join(", ") : "không"}; còn ${r.remaining ?? "?"} dòng offer_area_band`;

export async function buocDienTichSuyRa(client, { log = console.warn, runId = null, ...tuyChon } = {}) {
  try {
    const r = await ghiDai(client, { write: true, runId, ...tuyChon });
    log(dongLuat(r));
    log(`dien-tich-suy-ra: chèn ${r.chen}, rút ${r.rut} (trục ${r.theo_muc.truc}, toà ${r.theo_muc.toa}, phân khu ${r.theo_muc.phan_khu})`);
    return r;
  } catch (e) {
    log(`JOB WARN [dien-tich-suy-ra] ${e.message}`);
    return null;
  }
}
