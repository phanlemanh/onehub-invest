#!/usr/bin/env node
// thuoc-tinh-can-s16.mjs — DA40 thuoc-tinh-can-s16: thuộc tính căn S16 (stg_s16_can_chi_tiet, migration 113) → phát biểu
// field_assertions resource Unit (S16, lớp fact, phương pháp source_field) cho căn danh bạ có bí danh ma_nguon S16 còn sống.
// Thiết kế: _acceptance/thuoc-tinh-can-s16/design.md §5. Luật trường: pipeline/lib/thuoc-tinh-can-s16.mjs.
//
//   node pipeline/scripts/thuoc-tinh-can-s16.mjs            chạy thử: ghi trong giao dịch rồi huỷ, in đúng bộ số của --ghi
//   node pipeline/scripts/thuoc-tinh-can-s16.mjs --ghi      ghi phát biểu (một giao dịch; chạy lại 0 dòng mới)
//     --snapshot <id>   chọn snapshot (mặc định: snapshot mới nhất có dòng trong bảng nạp)
//     --json            thêm một dòng JSON cuối (bảng số, khoá căn của ô loại hình để trống)
//     --db-that         bắt buộc khi --ghi vào DB tên `oneinvest` (DB máy thu); DB thử oneinvest_* khác thì không cần
// DATABASE_URL (mặc định DB local :5433/oneinvest). Máy chủ ngoài máy này luôn bị chặn.
// Chạy thử không để lại dòng nào nhưng có ghi tạm: trên máy thu cũng phải giữ khoá s4 như lượt ghi.
//
// DA81 (_acceptance/ghi-thuoc-tinh-s16-con-thieu): ô loại hình để trống ở hai trường hợp, xét theo thứ tự, mỗi ô một lý do —
//   shophouse     shophouse ở nhà thấp tầng (luật ở lib);
//   khu-thap-tang ô quy ra `house` mà ghi vào thì một toà đang ở bản chiếu lên cloud (registry_buildings) rời bản chiếu. Đo bằng chính bản
//                 chiếu: ghi thử trọn bộ, xem toà nào rời, quay về điểm lưu, ghi lại không có các ô ấy.
// Ô để trống không bị rút giá trị đã có từ lần thu trước. Ghi xong mà còn toà rời thì huỷ trọn giao dịch, thoát 1.
// Không in mã căn, tên nguồn thật hay snapshot_id (tên snapshot mang tên nguồn); dự án in tên ngắn; evidence chỉ mang mã S16 + băm snapshot.
import { createHash } from "node:crypto";
import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import pg from "pg";
import { duoiDuAn } from "../lib/s16-danh-muc.mjs";
import { maskSourceNames } from "../lib/mask-source-names.mjs";
import { docSourceNameEntries } from "../lib/source-name-entries.mjs";
import { NGUON_S16, gopKhoa, khoaCan, phatBieuTuDong } from "../lib/thuoc-tinh-can-s16.mjs";
import { ASSERTION_FIELD as F, PROPERTY_TYPE as PT } from "../lib/vocab.generated.mjs";

export const TRUONG = [F.living_area, F.building_area_total, F.lot_size_area, F.bedrooms, F.bathrooms, F.direction_faces, F.property_type];
export const PHUONG_PHAP_BAN = "thuoc-tinh-can-s16@1";

/** Lý do để trống ô loại hình → chữ in ra. */
export const LY_DO_GIU = Object.freeze({
  shophouse: "shophouse thấp tầng, chưa xếp nhà phố hay mặt bằng",
  "khu-thap-tang": "nhà thấp tầng, ghi vào thì cả khu rời danh bạ trên cloud",
});
export const GHI_NOT = "ghi nốt sau DA12 và DA80";

/**
 * Đọc + tính, không ghi. Trả { bang, phat, giu, chua_ap }: phat là các dòng sẵn để chèn, giu là ô loại hình để trống vì luật shophouse.
 * Ô để trống vì khu thấp tầng chỉ biết được khi ghi thử — việc của ghiGiuKhu.
 */
export async function tinh(c, { snapshot = null } = {}) {
  const { rows: co } = await c.query("SELECT to_regclass('public.stg_s16_can_chi_tiet') IS NOT NULL AS co");
  if (!co[0].co) return { chua_ap: true, bang: [], phat: [], giu: [] };
  const { rows: sn } = await c.query(
    `SELECT s.snapshot_id, s.collected_at FROM airbnb_snapshots s
      WHERE EXISTS (SELECT 1 FROM stg_s16_can_chi_tiet x WHERE x.snapshot_id = s.snapshot_id)
        AND ($1::text IS NULL OR s.snapshot_id = $1)
      ORDER BY s.collected_at DESC NULLS LAST, s.snapshot_id DESC LIMIT 1`, [snapshot]);
  if (!sn.length) return { chua_ap: false, bang: [], phat: [], giu: [], snapshot: null };
  const { snapshot_id: snap, collected_at: lucThu } = sn[0];
  const { rows } = await c.query(
    `SELECT du_an, toa, ma_can, dong, height_type, property_type, floor_number, bedroom, bathroom, direction, balcony_direction,
            sale_price, area_using, area_building FROM stg_s16_can_chi_tiet WHERE snapshot_id = $1`, [snap]);
  const { rows: bd } = await c.query(
    `SELECT a.value, u.unit_key, u.building_key, u.floor FROM registry_aliases a JOIN units u ON u.unit_key = a.object_key
      WHERE a.source = $1 AND a.kind = 'ma_nguon' AND a.retired_at IS NULL AND a.object_key LIKE 'unt\\_%'`, [NGUON_S16]);
  const biDanh = new Map(bd.map((r) => [r.value, r]));
  // Mã mơ hồ (ở hai toà) theo v_s16_can của DA33: snapshot thuộc tính đã gộp một item mỗi mã nên bảng nạp không còn thấy
  // hai toà — luật chọn toà là của v_s16_can, nhóm mo_ho không phát biểu (bảng phủ ca §2).
  const { rows: mh } = await c.query(
    `SELECT du_an || '/' || ma_can AS k FROM v_s16_can WHERE mo_ho`).catch(() => ({ rows: [] }));
  const moHo = new Set(mh.map((r) => r.k));
  // Căn danh bạ đang mơ hồ toà: phát biểu S16 cũ của chúng phải rút (DA48), kể cả mã không còn trong snapshot này.
  const canMoHo = new Set([...moHo].flatMap((k) => biDanh.get(k)?.unit_key ?? []));
  const danhBaTheoDuAn = new Map();
  for (const r of bd) { const d = r.value.split("/")[0]; danhBaTheoDuAn.set(d, (danhBaTheoDuAn.get(d) ?? 0) + 1); }

  const bam = createHash("sha256").update(snap).digest("hex").slice(0, 12);
  const theoDuAn = new Map();
  const o = (d) => {
    let x = theoDuAn.get(d);
    if (!x) theoDuAn.set(d, (x = { du_an: d, danh_ba: danhBaTheoDuAn.get(d) ?? 0, co_tt: 0, noi: 0, chua_can: 0, nhieu_toa: 0,
      ...Object.fromEntries(TRUONG.map((t) => [t, 0])), gia_cdt: 0, tang_lech: 0 }));
    return x;
  };
  const phat = [];
  const giu = [];
  for (const g of gopKhoa(rows).values()) {
    const x = o(g.du_an);
    x.co_tt++;
    if (g.nhieu_toa || moHo.has(khoaCan(g.du_an, g.ma))) {
      x.nhieu_toa++;
      const mh1 = biDanh.get(khoaCan(g.du_an, g.ma));
      if (mh1) canMoHo.add(mh1.unit_key);
      continue;
    }
    const can = biDanh.get(khoaCan(g.du_an, g.ma));
    if (!can) { x.chua_can++; continue; }
    x.noi++;
    if (g.dong.floor_number && can.floor && String(g.dong.floor_number).trim() !== can.floor) x.tang_lech++;
    if (Number(g.dong.sale_price) > 0) x.gia_cdt++;
    const { phat: p, bo } = phatBieuTuDong(g.dong);
    const noi = { subject_key: can.unit_key, building_key: can.building_key, du_an: g.du_an };
    if (bo.some((b) => b.field === F.property_type && b.ly_do === "shophouse")) giu.push({ ...noi, field: F.property_type, ly_do: "shophouse" });
    for (const t of new Set(p.map((v) => v.field))) x[t]++;
    for (const v of p) {
      phat.push({ ...noi, field: v.field, value: v.value,
        evidence: { nguon: NGUON_S16, snap_bam: bam, lan_thu: lucThu ? new Date(lucThu).toISOString() : null } });
    }
  }
  const bang = [...theoDuAn.values()].sort((a, b) => b.co_tt - a.co_tt || a.du_an.localeCompare(b.du_an));
  return { chua_ap: false, bang, phat, giu, can_mo_ho: [...canMoHo], snapshot: { bam, luc_thu: lucThu }, observed_at: lucThu ?? new Date() };
}

const LOC_MO_HO = `resource_name = 'Unit' AND method = 'source_field'
        AND evidence ->> 'nguon' = $1 AND retracted_at IS NULL AND subject_key = ANY($2::text[])`;

/** Số căn mơ hồ còn phát biểu S16 sống và số phát biểu đó: phần lệnh --ghi sẽ rút. */
export async function demMoHo(c, canMoHo) {
  const { rows } = await c.query(`SELECT count(DISTINCT subject_key)::int AS can, count(*)::int AS phat_bieu FROM field_assertions WHERE ${LOC_MO_HO}`,
    [NGUON_S16, canMoHo]);
  return rows[0];
}

/** Rút mọi phát biểu S16 còn sống của căn đã thành mơ hồ toà (người gọi giữ giao dịch). Trả số dòng đã rút. */
export async function rutMoHo(c, canMoHo) {
  const res = await c.query(`UPDATE field_assertions SET retracted_at = clock_timestamp(), retract_reason = 'chuyen-mo-ho-toa' WHERE ${LOC_MO_HO}`,
    [NGUON_S16, canMoHo]);
  return res.rowCount;
}

/**
 * Ghi phát biểu của một lần thu (người gọi giữ giao dịch). Trả { them, rut, truong: { <trường>: số dòng mới } }.
 * «Lần thu sau thắng» (AC-6): khoá sống của phát biểu không chứa observed_at, nên giá trị được xác nhận lại sẽ giữ mốc cũ và thua
 * giá trị khác của lần giữa. Vì vậy rút mọi phát biểu S16 cũ hơn lần thu này của đúng các căn có mặt, rồi chèn lại trọn bộ.
 * Ô trong `giu` không bị rút: giá trị của lần thu trước còn nguyên dòng cũ (DA81).
 * Chạy lại cùng lần thu: không rút gì (cùng mốc), chèn 0 dòng.
 */
export async function ghiChiTiet(c, phat, observedAt, runId, giu = []) {
  if (!phat.length) return { them: 0, rut: 0, truong: {} };
  const rut = await c.query(
    `UPDATE field_assertions SET retracted_at = clock_timestamp(), retract_reason = 'thay-boi-lan-thu-sau'
      WHERE resource_name = 'Unit' AND method = 'source_field' AND evidence ->> 'nguon' = $3 AND retracted_at IS NULL
        AND subject_key = ANY($1::text[]) AND observed_at < $2
        AND NOT EXISTS (SELECT 1 FROM unnest($4::text[], $5::text[]) AS g(s, f) WHERE g.s = subject_key AND g.f = field)`,
    [[...new Set(phat.map((p) => p.subject_key))], observedAt, NGUON_S16, giu.map((g) => g.subject_key), giu.map((g) => g.field)]);
  const { rows } = await c.query(
    `WITH moi AS (
     INSERT INTO field_assertions (resource_name, subject_key, field, value, evidence_tier, method, method_version, evidence,
                                   observed_at, changed_by, run_id)
     SELECT 'Unit', s, f, v, 'fact', 'source_field', $5, e, $6, 'thuoc-tinh-can-s16', $7
       FROM unnest($1::text[], $2::text[], $3::text[], $4::jsonb[]) AS t(s, f, v, e)
     ON CONFLICT DO NOTHING
     RETURNING field)
     SELECT field, count(*)::int AS n FROM moi GROUP BY field ORDER BY field`,
    [phat.map((p) => p.subject_key), phat.map((p) => p.field), phat.map((p) => p.value),
      phat.map((p) => JSON.stringify(p.evidence)), PHUONG_PHAP_BAN, observedAt, runId]);
  return { them: rows.reduce((t, r) => t + r.n, 0), rut: rut.rowCount, truong: Object.fromEntries(rows.map((r) => [r.field, r.n])) };
}

/** Ghi thẳng một tập phát biểu, trả số dòng mới. Không xét khu thấp tầng: lệnh và mọi bên ghi vào danh bạ thật dùng ghiGiuKhu. */
export const ghi = async (c, phat, observedAt, runId) => (await ghiChiTiet(c, phat, observedAt, runId)).them;

/** Toà đang ở bản chiếu lên cloud. View đọc trực tiếp, không phải bảng làm tươi. */
const toaChieu = async (c) => new Set((await c.query("SELECT building_key FROM registry_buildings")).rows.map((r) => r.building_key));

/**
 * Cả lượt ghi của một lần thu, trong giao dịch của người gọi: rút căn mơ hồ toà, ghi thử để biết khu nào rời bản chiếu, ghi thật không có
 * các ô loại hình ấy, rồi kiểm lại. Còn toà rời thì ném lỗi, người gọi ROLLBACK. Trả { them, rut, truong, rut_mo_ho, giu, phat }.
 */
export async function ghiGiuKhu(c, kq, runId) {
  const truoc = await toaChieu(c);
  const roi = async () => { const sau = await toaChieu(c); return [...truoc].filter((k) => !sau.has(k)); };
  const rutMh = await rutMoHo(c, kq.can_mo_ho);
  const giu = [...kq.giu];
  let phat = kq.phat;
  const laNha = (p) => p.field === F.property_type && p.value === PT.house;
  if (phat.some((p) => laNha(p) && truoc.has(p.building_key))) {
    await c.query("SAVEPOINT ghi_thu");
    await ghiChiTiet(c, phat, kq.observed_at, runId, giu);
    const mat = new Set(await roi());
    await c.query("ROLLBACK TO SAVEPOINT ghi_thu");
    const boKhu = (p) => laNha(p) && mat.has(p.building_key);
    for (const p of phat) if (boKhu(p)) giu.push({ subject_key: p.subject_key, building_key: p.building_key, du_an: p.du_an, field: p.field, ly_do: "khu-thap-tang" });
    phat = phat.filter((p) => !boKhu(p));
  }
  const kqGhi = await ghiChiTiet(c, phat, kq.observed_at, runId, giu);
  const con = await roi();
  if (con.length) throw Object.assign(new Error(`thuoc-tinh-can-s16: huỷ: còn ${con.length} toà rời danh bạ lên cloud`), { ma: 1 });
  return { ...kqGhi, rut_mo_ho: rutMh, giu, phat };
}

/** Gộp ô để trống theo khu và theo dự án, kèm số ô đang có giá trị của lần thu trước. */
export async function gopGiu(c, giu) {
  const khoa = [...new Set(giu.map((g) => g.subject_key))];
  const { rows: song } = await c.query(
    `SELECT DISTINCT subject_key FROM field_assertions WHERE resource_name = 'Unit' AND method = 'source_field' AND evidence ->> 'nguon' = $1
        AND field = $2 AND retracted_at IS NULL AND subject_key = ANY($3::text[])`, [NGUON_S16, F.property_type, khoa]);
  const coCu = new Set(song.map((r) => r.subject_key));
  // Tên khu đi qua bộ che tên nguồn; sổ nguồn trống thì không in tên (maskSourceNames trả null).
  const ten = new Map();
  if (giu.length) {
    const entries = await docSourceNameEntries(c);
    const { rows } = await c.query(
      `SELECT DISTINCT ON (object_key) object_key, value FROM registry_aliases WHERE object_key = ANY($1::text[]) AND kind = 'ten' AND retired_at IS NULL
        ORDER BY object_key, array_position(ARRAY['S09', 'S08', 'S16', 'S03'], source) NULLS LAST, first_seen, id`, [[...new Set(giu.map((g) => g.building_key))]]);
    for (const r of rows) ten.set(r.object_key, maskSourceNames(r.value, entries));
  }
  const gom = (khoaCua, them) => {
    const m = new Map();
    for (const g of giu) {
      const k = `${khoaCua(g)}|${g.ly_do}`;
      const x = m.get(k) ?? { ...them(g), du_an: duoiDuAn(g.du_an), ly_do: g.ly_do, o: 0, dang_co: 0 };
      x.o++;
      if (coCu.has(g.subject_key)) x.dang_co++;
      m.set(k, x);
    }
    return [...m.values()].sort((a, b) => a.ly_do.localeCompare(b.ly_do) || b.o - a.o || a.du_an.localeCompare(b.du_an));
  };
  return { khu: gom((g) => `${g.du_an}|${g.building_key}`, (g) => ({ khu: ten.get(g.building_key) ?? "chưa có tên" })), du_an: gom((g) => g.du_an, () => ({})) };
}

/** Dòng in của ô để trống: mỗi khu một dòng, rồi mỗi dự án một dòng, rồi phép cộng ô. */
export function inGiu({ khu, du_an }, soO) {
  const dong = (loai, ten, x) => `de_trong | ${loai} | ${ten} | ${x.o} ô loại hình | ${LY_DO_GIU[x.ly_do]} | ${GHI_NOT}${x.dang_co ? ` | ${x.dang_co} ô giữ giá trị lần thu trước` : ""}`;
  return [...khu.map((x) => dong("khu", `${x.khu} (${x.du_an})`, x)), ...du_an.map((x) => dong("dự án", x.du_an, x)),
    `o_nguon ${soO.nguon} = o_ghi ${soO.ghi} + o_de_trong ${soO.giu}`].join("\n");
}

/** Số ô (căn × trường; căn hai hướng là một ô): nguồn có số, ghi, để trống. */
export function demO(phat, giu) {
  const ghiO = new Set(phat.map((p) => `${p.subject_key}|${p.field}`)).size;
  const giuO = new Set(giu.map((g) => `${g.subject_key}|${g.field}`)).size;
  return { nguon: ghiO + giuO, ghi: ghiO, giu: giuO };
}

export function inBang(bang) {
  const cot = ["du_an", "danh_ba", "co_tt", "noi", "chua_can", "nhieu_toa", ...TRUONG, "gia_cdt", "tang_lech"];
  const out = [cot.join(" | ")];
  for (const r of bang) out.push(cot.map((k) => (k === "du_an" ? duoiDuAn(r[k]) : r[k])).join(" | "));
  const tong = Object.fromEntries(cot.map((k) => [k, k === "du_an" ? "TONG" : bang.reduce((s, r) => s + r[k], 0)]));
  out.push(cot.map((k) => tong[k]).join(" | "));
  return out.join("\n");
}

function chanDich(url, ghiVao, dbThat) {
  const u = new URL(url.replace(/^postgres(ql)?:/, "http:"));
  const host = process.env.PGHOST ?? u.searchParams.get("host") ?? u.hostname;
  if (!["localhost", "127.0.0.1", "::1", "[::1]", ""].includes(host)) throw Object.assign(new Error(`thuoc-tinh-can-s16: máy chủ ngoài máy này bị chặn (${host})`), { ma: 2 });
  const ten = u.pathname.replace(/^\//, "");
  if (ghiVao && ten === "oneinvest" && !dbThat) throw Object.assign(new Error("thuoc-tinh-can-s16: --ghi vào DB máy thu cần --db-that"), { ma: 2 });
}

async function main() {
  const a = process.argv.slice(2);
  const coGhi = a.includes("--ghi");
  const i = a.indexOf("--snapshot");
  const snapshot = i >= 0 ? a[i + 1] : null;
  const url = process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest";
  chanDich(url, coGhi, a.includes("--db-that"));
  const c = new pg.Client({ connectionString: url });
  await c.connect();
  try {
    await c.query("BEGIN");
    const kq = await tinh(c, { snapshot });
    if (kq.chua_ap) { console.log("thuoc-tinh-can-s16: chưa áp 113 — không có bảng nạp"); await c.query("ROLLBACK"); return; }
    if (!kq.snapshot) { console.log("thuoc-tinh-can-s16: bảng nạp chưa có dòng"); await c.query("ROLLBACK"); return; }
    console.log(`snapshot ${kq.snapshot.bam} · thu ${kq.snapshot.luc_thu ? new Date(kq.snapshot.luc_thu).toISOString() : "?"}`);
    const mh = await demMoHo(c, kq.can_mo_ho);
    const runId = `ttc-${Date.now()}`;
    const r = await ghiGiuKhu(c, kq, runId);
    const soO = demO(r.phat, r.giu);
    const theo = await gopGiu(c, r.giu);
    // Cột loại hình của bảng số đếm ô sẽ ghi: trừ các ô khu thấp tầng vừa biết là phải để trống.
    for (const g of r.giu) if (g.ly_do === "khu-thap-tang") kq.bang.find((x) => x.du_an === g.du_an)[F.property_type]--;
    console.log(inBang(kq.bang));
    console.log(`phat_bieu ${r.phat.length}`);
    console.log(inGiu(theo, soO));
    console.log(`rut_mo_ho ${mh.can} can ${mh.phat_bieu} phat_bieu`);
    console.log(`dong_moi ${r.them} · ${TRUONG.map((t) => `${t} ${r.truong[t] ?? 0}`).join(" · ")}`);
    console.log(`rut_lan_thu_truoc ${r.rut} phat_bieu`);
    if (coGhi) {
      await c.query("COMMIT");
      console.log(`ghi ${r.them} dòng mới · rút ${r.rut_mo_ho} phát biểu vì mơ hồ toà · run_id ${runId}`);
      // Lượt đầu chèn vài trăm nghìn phát biểu: thiếu thống kê thì câu đọc của trang Danh bạ chọn kế hoạch hàng phút (đo 18/11).
      if (r.them > 0 || r.rut > 0 || r.rut_mo_ho > 0) await c.query("ANALYZE field_assertions");
    } else {
      await c.query("ROLLBACK");
      console.log("chạy thử — đã huỷ, không để lại dòng nào (thêm --ghi để ghi)");
    }
    if (a.includes("--json")) {
      console.log(JSON.stringify({ bang: kq.bang.map((x) => ({ ...x, du_an: duoiDuAn(x.du_an) })), phat_bieu: r.phat.length, ghi: coGhi ? r.them : 0,
        dong_moi: { tong: r.them, truong: r.truong }, rut: r.rut, rut_mo_ho: { ...mh, da_rut: coGhi ? r.rut_mo_ho : 0 }, o: soO,
        de_trong: { ...theo, can: r.giu.map((g) => ({ unit_key: g.subject_key, ly_do: g.ly_do })) }, run_id: coGhi ? runId : null }));
    }
  } catch (e) {
    await c.query("ROLLBACK").catch(() => {});
    throw e;
  } finally {
    await c.end();
  }
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => { console.error(e.message); process.exit(e.ma ?? 1); });
}
