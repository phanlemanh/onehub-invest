// xep-hang-gia.mjs — CG9 bang-hang-gia-m2: chấm hạng giá mọi tin đang rao vào offer_price_rank (migration 104).
// docs/superpowers/specs/2026-11-14-bang-hang-gia-m2-design.md §2.2. Luật nằm ở sql/420_price_rank.sql; tệp này lo giao dịch,
// khoá, luật phi lý ON11 (lib/deal-plausibility.mjs) và báo cáo. Ba job đêm gọi bằng job_run sau bước định vị (AC-11).
// Một giao dịch: xoá trọn rồi chèn — lỗi giữa chừng thì bảng cũ còn nguyên, người đọc không thấy bảng rỗng.
// DB chưa áp 104 → in «chưa áp 104», không ghi, thoát 0.
import { randomUUID } from "node:crypto";
import { readFileSync, realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import pg from "pg";

import { PLAUSIBILITY, implausibleReason } from "./lib/deal-plausibility.mjs";
import { PROPERTY_TYPE } from "./lib/vocab.generated.mjs";

const DB_URL =
  process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest";

/** Câu chấm chỉ cấp phường (420, CG9) — đọc theo vị trí tệp này. Chạy khi DB chưa có view offer_project (105). */
export const SQL_420 = readFileSync(new URL("./sql/420_price_rank.sql", import.meta.url), "utf8");
/** Câu chấm có cấp dự án (422, CG10) — chạy khi DB có view offer_project. */
export const SQL_420_DU_AN = readFileSync(new URL("./sql/422_price_rank_du_an.sql", import.meta.url), "utf8");
/** Dải m² dự án × PN (421, CG10) — chạy khi DB có cả view offer_project lẫn bảng project_area_band (106). */
export const SQL_421 = readFileSync(new URL("./sql/421_project_area_band.sql", import.meta.url), "utf8");
/** Mặt bằng S03 so S06 mỗi nhóm cấp dự án (423, CG15) — chạy sau 422 khi DB có view offer_project và bảng 107. */
export const SQL_423 = readFileSync(new URL("./sql/423_project_source_baseline.sql", import.meta.url), "utf8");
/** Khoảng giá/m² suy ra cho tin thiếu m² (425, CG16) — chạy sau 422, 421, 423 khi DB có view offer_project, bảng 106 và bảng 121. */
export const SQL_425 = readFileSync(new URL("./sql/425_khoang_gia_suy_ra.sql", import.meta.url), "utf8");
/** CG11: hạng giá cấp toà, lùi phân khu → offer_price_rank_toa (147), sau 422 trong cùng giao dịch. */
export const SQL_424 = readFileSync(new URL("./sql/424_offer-price-rank-toa.sql", import.meta.url), "utf8");

/** Công tắc nhãn «Giá tốt · suy ra» (CG16, Hỏi-3): bật khi kiểm ngược gắn ít nhất MAU_TOI_THIEU tin và đúng từ NGUONG_KIEM_NGUOC. */
export const NGUONG_KIEM_NGUOC = 0.9;
export const MAU_TOI_THIEU = 30;

/** Khoá advisory riêng của bước chấm — hai job đêm chạy chồng thì xếp hàng. */
export const KHOA_XEP_HANG = "SELECT pg_advisory_xact_lock(hashtext('xep-hang-gia'))";

/** Loại hình mà diện tích ghi trên tin là diện tích sàn của chính căn — luật «phòng quá nhỏ» chỉ đúng nghĩa ở đây. */
export const LOAI_DIEN_TICH_SAN = new Set([PROPERTY_TYPE.apartment, PROPERTY_TYPE.room]);

/**
 * Lý do phi lý ON11 của một tin cho bước chấm. Tin không có diện tích không bị coi là phi lý ở đây: tin thuê thiếu m² được so
 * theo giá tháng cùng số phòng ngủ (QĐ4), tin bán thiếu m² rơi vào «thieu-gia» ở 420. Chỉ còn luật số phòng ngủ ngoài khoảng.
 * «Phòng quá nhỏ» (diện tích chia số phòng ngủ dưới 20 m²) chỉ áp cho căn hộ và phòng: nhà phố ghi diện tích đất, nhà nhiều
 * tầng nên chia cho số phòng là phép đo sai (đo 14/11 trên bản chép máy thu: 18.709 tin nhà S06 bị loại oan; ON11 viết khi tin
 * S03 chưa có loại hình — giới hạn đã ghi ở lib/deal-plausibility.mjs).
 * @param {{ area_m2: unknown, bedrooms: unknown, property_type?: string | null }} r
 * @returns {string | null}
 */
export function lyDoPhiLy(r) {
  const area = r.area_m2 == null ? null : Number(r.area_m2);
  if (area !== null && Number.isFinite(area) && area > 0) {
    const ly = implausibleReason({ areaM2: area, bedrooms: r.bedrooms });
    return ly === "phong-qua-nho" && !LOAI_DIEN_TICH_SAN.has(r.property_type ?? "") ? null : ly;
  }
  const beds = r.bedrooms == null ? null : Number(r.bedrooms);
  return beds !== null && Number.isFinite(beds) && beds > PLAUSIBILITY.maxBedrooms ? "phong-ngu-ngoai-khoang" : null;
}

/** GT19, GT21: gom tin S03 cùng căn của một loại tin. Nạp mô-đun lúc chạy để lỗi ở bộ đọc bài S03 không chặn bước chấm hạng. */
async function gomTinCungCan(c, loaiTin, anh) {
  const [{ docTinCungCan }, { gomCungCan }] = await Promise.all([import("./lib/doc-tin-cung-can.mjs"), import("./lib/nhom-cung-can.mjs")]);
  const tin = await docTinCungCan(c, { loaiTin, anh });
  return { tin: tin.length, nhom: gomCungCan(tin, { moiTin: anh?.values() }) };
}

/** Chạy `viec` trong điểm lưu riêng; hỏng thì lùi về trước `viec`, in một dòng cảnh báo và trả null. */
async function trongDiemLuu(c, loi, log, viec) {
  await c.query("SAVEPOINT nhom_cung_can");
  try {
    // Phần này lọc theo vài trăm mã tin nên cần vòng lặp lồng mà bước chấm đã tắt; trả lại khi xong. JIT tốn hơn phần nó tiết kiệm ở cỡ này. Quá 60 giây thì bỏ nhóm, giữ hạng.
    const cu = (await c.query("SELECT current_setting('enable_nestloop') AS n, current_setting('jit') AS j, current_setting('statement_timeout') AS t")).rows[0];
    await c.query("SELECT set_config('enable_nestloop', 'on', true), set_config('jit', 'off', true), set_config('statement_timeout', '60s', true)");
    const kq = await viec();
    await c.query("SELECT set_config('enable_nestloop', $1, true), set_config('jit', $2, true), set_config('statement_timeout', $3, true)", [cu.n, cu.j, cu.t]);
    await c.query("RELEASE SAVEPOINT nhom_cung_can");
    return kq;
  } catch (e) {
    await c.query("ROLLBACK TO SAVEPOINT nhom_cung_can");
    log(`xep-hang-gia: CẢNH BÁO ${loi}: ${String(e?.message ?? e).slice(0, 200)}`);
    return null;
  }
}

/**
 * GT19, GT21: ghi mã nhóm tin cùng căn vào cột 189, tin bán và tin thuê ở hai điểm lưu riêng: một bên hỏng thì bên kia và hạng vẫn ghi đủ, mã nhóm bên hỏng để trống.
 * Ảnh đọc một lần ở điểm lưu riêng: thiếu cột hay đọc hỏng thì chỉ mất dấu ảnh.
 * @typedef {{ tin: number, nhom: number, tinTrongNhom: number, ms: number }} KetQuaNhom
 * @returns {Promise<{ ban: KetQuaNhom | null, thue: KetQuaNhom | null, anh: { tin: number, ms: number } | null }>}
 */
async function ghiNhomCungCan(c, gomNhom, log) {
  const co189 = (await c.query(`SELECT 1 FROM pg_attribute WHERE attrelid = to_regclass('offer_price_rank') AND attname = 'same_home_group' AND NOT attisdropped`)).rowCount;
  if (!co189) { log("xep-hang-gia: chưa áp 189 — bỏ nhóm cùng căn"); return { ban: null, thue: null, anh: null }; }
  const t0 = Date.now();
  const anh = await trongDiemLuu(c, "không đọc được ảnh tin S03, gom không có dấu ảnh", log, async () => {
    const kq = await (await import("./lib/doc-tin-cung-can.mjs")).docAnhS03(c);
    if (!kq) throw new Error("bảng bài S03 chưa có cột media_files");
    return kq;
  });
  const msAnh = Date.now() - t0;
  const gom = (loaiTin, loi) => trongDiemLuu(c, loi, log, async () => {
    const t1 = Date.now(), { tin, nhom } = await gomNhom(c, loaiTin, anh);
    await c.query(`UPDATE offer_price_rank h SET same_home_group = x.nhom FROM unnest($1::text[], $2::text[]) AS x(offer_id, nhom) WHERE h.offer_id = x.offer_id`,
      [[...nhom.keys()], [...nhom.values()]]);
    return { tin, nhom: new Set(nhom.values()).size, tinTrongNhom: nhom.size, ms: Date.now() - t1 };
  });
  const ban = await gom("sale", "nhóm cùng căn hỏng, để trống mã nhóm, hạng vẫn ghi");
  const thue = await gom("rent_lt", "nhóm tin thuê hỏng, để trống mã nhóm tin thuê, hạng và nhóm tin bán vẫn ghi");
  return { ban, thue, anh: anh && { tin: anh.size, ms: msAnh } };
}

/**
 * Chấm lại toàn bộ bảng. Tự mở giao dịch khi `c` chưa ở giao dịch; `savepoint: true` khi người gọi đã mở (test).
 * `sauXoa` chỉ cho ca đột biến của phép đo (ném lỗi sau khi xoá để chứng bảng cũ còn nguyên).
 * CG10: dò view `offer_project` (105) và bảng `project_area_band` (106) theo search_path — không ghi `public.` (bài học #456):
 * có view thì chấm bằng 422 (cấp dự án), không thì 420 (chỉ phường) và in một dòng; có 106 thì xoá trọn rồi ghi dải m² (421)
 * trong cùng giao dịch, chưa áp 106 thì in một dòng và bỏ dải. `tenView`, `boDo106` chỉ cho ca đột biến của phép đo.
 * CG15: có bảng project_source_baseline (107) thì xoá trọn rồi ghi mặt bằng S03/S06 (423, `sql423` cho ca đột biến) sau 422;
 * chưa áp 107 thì in một dòng và bỏ. `boDo107` chỉ cho ca đột biến (ghi mà không dò bảng).
 * CG16: có bảng offer_inferred_price_range (121) thì xoá trọn rồi ghi khoảng giá/m² suy ra (425, `sql425` cho ca đột biến) sau
 * 422, 421, 423 — chỉ khi có view và bảng 106 (không thì bảng để rỗng); chưa áp 121 thì in một dòng và bỏ. `boDo121` chỉ cho ca
 * đột biến (ghi mà không dò bảng). 425 chỉ đọc hạng, dải, tin: không đổi offer_price_rank, project_area_band, area_m2.
 * Cùng câu 425 kiểm ngược nhãn và ghi một dòng inferred_label_backtest; `nguongKiemNguoc` chỉ cho ca đột biến của phép đo.
 * CG11: có view offer_building (117) và bảng offer_price_rank_toa (147) — dò theo search_path — thì xoá trọn rồi ghi hạng cấp
 * toà/phân khu (424, `sql424` cho ca đột biến) sau cùng; thiếu một trong hai thì in đúng một dòng và bỏ, offer_price_rank y như
 * trước. `tenViewToa` chỉ cho ca đột biến (dò tên khác).
 * GT19, GT21: có cột same_home_group (189) thì ghi mã nhóm tin bán, rồi tin thuê S03 cùng căn sau cùng, không đổi cột nào khác; `gomNhom` chỉ cho ca đột biến.
 * @param {import("pg").Client} c
 * @param {{ runId?: string, savepoint?: boolean, sql?: string, sauXoa?: () => Promise<void>, log?: (s: string) => void,
 *   tenView?: string, boDo106?: boolean, sql423?: string, boDo107?: boolean, sql425?: string, boDo121?: boolean,
 *   nguongKiemNguoc?: number, sql424?: string, tenViewToa?: string,
 *   gomNhom?: (c: import("pg").Client, loaiTin: "sale"|"rent_lt", anh: Map<string, object> | null) => Promise<{ tin: number, nhom: Map<string, string> }> }} [opts]
 * @returns {Promise<{ chuaAp104: boolean, runId: string | null, tong: number, capDuAn: boolean, dai: number | null,
 *   matBang: number | null, khoangSuyRa: number | null, nhanSuyRa: number | null, toa: number | null,
 *   nhomCungCan: KetQuaNhom | null, nhomCungCanThue: KetQuaNhom | null,
 *   kiemNguoc: { nMau: number, nGan: number, nDung: number, doDungPct: number | null, bat: boolean } | null,
 *   theoKind: Record<string, { nhan: number, chiSo: number, khongCham: Record<string, number> }> }>}
 */
export async function xepHangGia(c, { runId = `xhg-${randomUUID()}`, savepoint = false, sql, sauXoa, log = console.log,
  tenView = "offer_project", boDo106 = false, sql423, boDo107 = false, sql425, boDo121 = false, nguongKiemNguoc = NGUONG_KIEM_NGUOC,
  sql424, tenViewToa = "offer_building", gomNhom = gomTinCungCan } = {}) {
  if (!(await c.query("SELECT to_regclass('offer_price_rank') AS t")).rows[0].t) {
    log("xep-hang-gia: chưa áp 104 — bỏ qua, không ghi");
    return { chuaAp104: true, runId: null, tong: 0, capDuAn: false, dai: null, matBang: null, khoangSuyRa: null, nhanSuyRa: null,
      toa: null, nhomCungCan: null, nhomCungCanThue: null, kiemNguoc: null, theoKind: {} };
  }
  const coView = Boolean((await c.query("SELECT to_regclass($1) AS t", [tenView])).rows[0].t);
  const co106 = boDo106 || Boolean((await c.query("SELECT to_regclass('project_area_band') AS t")).rows[0].t);
  if (!coView) log("xep-hang-gia: chưa có offer_project — chỉ chấm cấp phường");
  else if (!co106) log("xep-hang-gia: chưa áp 106 — bỏ dải diện tích");
  const co107 = boDo107 || Boolean((await c.query("SELECT to_regclass('project_source_baseline') AS t")).rows[0].t);
  if (!co107) log("xep-hang-gia: chưa áp 107 — bỏ mặt bằng hai nguồn");
  const co121 = boDo121 || Boolean((await c.query("SELECT to_regclass('offer_inferred_price_range') AS t")).rows[0].t);
  if (!co121) log("xep-hang-gia: chưa áp 121 — bỏ khoảng giá suy ra");
  const coToa = Boolean((await c.query("SELECT to_regclass($1) AS t", [tenViewToa])).rows[0].t);
  const co147 = Boolean((await c.query("SELECT to_regclass('offer_price_rank_toa') AS t")).rows[0].t);
  if (!coToa) log("xep-hang-gia: chưa có offer_building — bỏ hạng cấp toà");
  else if (!co147) log("xep-hang-gia: chưa áp 147 — bỏ hạng cấp toà");
  const cau = sql ?? (coView ? SQL_420_DU_AN : SQL_420);
  const [mo, xong, lui] = savepoint
    ? ["SAVEPOINT xep_hang_gia", "RELEASE SAVEPOINT xep_hang_gia", "ROLLBACK TO SAVEPOINT xep_hang_gia"]
    : ["BEGIN", "COMMIT", "ROLLBACK"];
  await c.query(mo);
  try {
    await c.query(KHOA_XEP_HANG);
    // Câu 420 gom 100 nghìn tin qua nhiều CTE; ước lượng dòng trên CTE kém nên bộ lập kế hoạch dễ chọn vòng lặp lồng (đo 14/11
    // trên bản chép chưa ANALYZE: 50 phút/lượt; tắt vòng lặp lồng: 3,5 giây). Chỉ trong giao dịch của bước chấm.
    await c.query("SELECT set_config('enable_nestloop', 'off', true)");
    const tin = await c.query(`SELECT offer_id, area_m2, bedrooms, property_type FROM sale_offers`);
    const phiLy = [];
    for (const r of tin.rows) {
      const ly = lyDoPhiLy(r);
      if (ly) phiLy.push({ offer_id: r.offer_id, ly_do: ly });
    }
    await c.query(`DELETE FROM offer_price_rank`);
    if (co106) await c.query(`DELETE FROM project_area_band`);
    if (co107) await c.query(`DELETE FROM project_source_baseline`);
    if (co121) await c.query(`DELETE FROM offer_inferred_price_range`);
    if (sauXoa) await sauXoa();
    await c.query(cau, [runId, JSON.stringify(phiLy)]);
    let dai = null;
    if (co106 && coView) dai = (await c.query(SQL_421, [runId, JSON.stringify(phiLy)])).rowCount;
    let matBang = null;
    if (co107) matBang = coView ? (await c.query(sql423 ?? SQL_423, [runId])).rowCount : 0;
    let khoangSuyRa = null;
    let nhanSuyRa = null;
    let kiemNguoc = null;
    if (co121) {
      khoangSuyRa = 0;
      nhanSuyRa = 0;
      if (coView && co106) {
        // Tắt vòng lặp lồng làm chi phí ước tính của view 105 (unnest lateral) vượt ngưỡng JIT: đo 21/11 trên bản chép, JIT
        // biên dịch 745 ms trong 1.035 ms của 425, việc thật ~300 ms. Tắt JIT riêng cho 425 rồi trả lại; đầu ra không đổi.
        const jitCu = (await c.query("SELECT current_setting('jit') AS j")).rows[0].j;
        await c.query("SELECT set_config('jit', 'off', true)");
        khoangSuyRa = (await c.query(sql425 ?? SQL_425, [runId, nguongKiemNguoc, MAU_TOI_THIEU])).rowCount;
        await c.query("SELECT set_config('jit', $1, true)", [jitCu]);
        nhanSuyRa = (await c.query(`SELECT count(*)::int AS n FROM offer_inferred_price_range WHERE nhan IS NOT NULL`)).rows[0].n;
        const k = (await c.query(`SELECT * FROM inferred_label_backtest WHERE run_id = $1`, [runId])).rows[0];
        if (k) {
          kiemNguoc = { nMau: k.n_mau, nGan: k.n_gan, nDung: k.n_dung, doDungPct: k.do_dung_pct == null ? null : Number(k.do_dung_pct),
            bat: k.bat };
        }
      }
    }
    let toa = null;
    if (coToa && co147) {
      await c.query(`DELETE FROM offer_price_rank_toa`);
      toa = (await c.query(sql424 ?? SQL_424, [runId, JSON.stringify(phiLy)])).rowCount;
    }
    const { ban: nhomCungCan, thue: nhomCungCanThue, anh: anhS03 } = await ghiNhomCungCan(c, gomNhom, log);
    const dem = await c.query(`
      SELECT kind,
             count(*) FILTER (WHERE nhan IS NOT NULL)::int AS nhan,
             count(*) FILTER (WHERE nhan IS NULL AND hang_pct IS NOT NULL)::int AS chi_so,
             coalesce(jsonb_object_agg(ld, so) FILTER (WHERE ld IS NOT NULL), '{}'::jsonb) AS khong_cham
        FROM (SELECT kind, nhan, hang_pct, NULL::text AS ld, NULL::int AS so FROM offer_price_rank
              UNION ALL
              SELECT kind, NULL, NULL, split_part(ly_do, ':', 1), count(*)::int FROM offer_price_rank
               WHERE hang_pct IS NULL GROUP BY kind, split_part(ly_do, ':', 1)) x
       GROUP BY kind ORDER BY kind`);
    await c.query(xong);
    const theoKind = {};
    let tong = 0;
    for (const r of dem.rows) {
      theoKind[r.kind] = { nhan: r.nhan, chiSo: r.chi_so, khongCham: r.khong_cham };
      tong += r.nhan + r.chi_so + Object.values(r.khong_cham).reduce((a, b) => a + Number(b), 0);
    }
    log(`xep-hang-gia: ${tong} tin (run ${runId})${dai === null ? "" : ` · dải m² ${dai} nhóm`}${matBang === null ? "" : ` · mặt bằng hai nguồn ${matBang} nhóm`}${khoangSuyRa === null ? "" : ` · khoảng giá suy ra ${khoangSuyRa} tin, nhãn ${nhanSuyRa}`}${toa === null ? "" : ` · cấp toà/phân khu ${toa} tin`}`);
    if (kiemNguoc) {
      log(`  kiểm ngược suy ra: gắn ${kiemNguoc.nGan}, đúng ${kiemNguoc.nDung} (${kiemNguoc.doDungPct ?? "—"}%) — nhãn ${kiemNguoc.bat ? "bật" : "tắt"}`);
    }
    if (nhomCungCan) log(`  nhóm cùng căn: ${nhomCungCan.tinTrongNhom}/${nhomCungCan.tin} tin bán S03 vào ${nhomCungCan.nhom} nhóm (${nhomCungCan.ms} ms)`);
    if (nhomCungCanThue) log(`  nhóm tin thuê: ${nhomCungCanThue.tinTrongNhom}/${nhomCungCanThue.tin} tin thuê S03 vào ${nhomCungCanThue.nhom} nhóm (${nhomCungCanThue.ms} ms)`);
    if (anhS03) log(`  ảnh để gom: ${anhS03.tin} tin S03 có ảnh (${anhS03.ms} ms)`);
    for (const [k, v] of Object.entries(theoKind)) {
      log(`  ${k}: có nhãn ${v.nhan} · chỉ số ${v.chiSo} · không chấm ${JSON.stringify(v.khongCham)}`);
    }
    return { chuaAp104: false, runId, tong, capDuAn: coView, dai, matBang, khoangSuyRa, nhanSuyRa, toa, nhomCungCan, nhomCungCanThue, kiemNguoc, theoKind };
  } catch (e) {
    await c.query(lui).catch(() => {});
    throw e;
  }
}

async function main() {
  const c = new pg.Client({ connectionString: DB_URL });
  await c.connect();
  try {
    await xepHangGia(c);
  } finally {
    await c.end();
  }
}

const isMain = process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) main().catch((e) => { console.error(e); process.exit(1); });
