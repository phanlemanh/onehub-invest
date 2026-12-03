// khoang-gia-suy-ra-do.mjs — hồ sơ khoang-gia-m2-suy-ra (CG16), AC-4 (E4): đo trên DB thử chép từ DB máy thu
// (_acceptance/khoang-gia-m2-suy-ra/probes/do-may-thu.sh dựng/xoá). KHÔNG chạy trên DB `oneinvest`: tên DB phải là
// oneinvest_cg16_do_* (thoát 2). Các bước:
//   1. chấm bằng xepHangGia khi CHƯA có bảng 121 → md5 offer_price_rank (A);
//   2. áp migration 121 hai lần; chấm lại (có 425) → md5 (B), dòng kiểm ngược;
//   3. đếm độc lập «đạt ngưỡng trước công tắc» bằng SQL viết riêng ở tệp này (không dùng SQL_425) và so TỪNG MÃ tin bán S03 với
//      cột dat_nguong; in mã lệch;
//   4. hai nhánh công tắc: bat = true → số nhãn = số đạt; bat = false → 0; nhánh không xảy ra in rõ; bat tính lại độc lập;
//   5. A = B; in số «Giá tốt» bán S03; thời gian 425 so 422 (< 20%).
// Thoát 1 khi một điều kiện hỏng. Đối chứng --doi-chung-diem-giua: lệnh đếm dùng điểm giữa dải thay p10 → phải lệch cột
// dat_nguong, in hai số, thoát 1.
import { execFileSync } from "node:child_process";
import { readFileSync, realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import pg from "pg";

import { MAU_TOI_THIEU, NGUONG_KIEM_NGUOC, SQL_420_DU_AN, lyDoPhiLy, xepHangGia } from "../xep-hang-gia.mjs";

const MIG_121 = new URL("../../db/migrations/121_offer_inferred_price_range.sql", import.meta.url);
const SQL_425_TEP = new URL("../sql/425_khoang_gia_suy_ra.sql", import.meta.url);

/** Đếm độc lập: tin bán S03 thiếu m² mà đầu đắt (giá ÷ cận dưới dải) đạt ngưỡng Căn giá tốt của nhóm dự án × PN có m² thật. */
export function sqlDemDocLap({ diemGiua = false } = {}) {
  const canDuoi = diemGiua ? "((b.p10 + b.p90) / 2)" : "b.p10";
  return `
SELECT x.offer_id
  FROM (
    SELECT o.offer_id, o.price_vnd::numeric / ${canDuoi} AS dau_dat, o.price_vnd::numeric / b.p90 AS dau_re, g.n, g.trung_vi, g.p20
      FROM sale_offer_records o
      JOIN offer_price_rank h ON h.offer_id = o.offer_id AND h.ly_do = 'thieu-gia' AND h.kind = 'sale'
      JOIN offer_project op ON op.offer_id = o.offer_id
      JOIN project_area_band b ON b.project_node_id = op.project_node_id AND b.bedrooms = o.bedrooms
      CROSS JOIN LATERAL (
        SELECT max(r.n) AS n, max(r.trung_vi) AS trung_vi, max(r.p20) AS p20
          FROM offer_price_rank r
         WHERE r.cap = 'du_an' AND r.thuoc = 'gia-m2' AND r.kind = 'sale' AND r.nut = op.project_node_id::text
           AND r.property_type = o.property_type AND r.pn_nhom = o.bedrooms) g
     WHERE o.retired_at IS NULL AND o.source = 'S03' AND op.status = 'mot_du_an' AND o.property_type = 'apartment'
       AND o.bedrooms IS NOT NULL AND o.price_vnd > 0 AND (o.area_m2 IS NULL OR o.area_m2 <= 0) AND b.p10 > 0 AND b.p90 > 0
  ) x
 WHERE x.n >= 10 AND x.dau_dat <= x.p20 AND round((1 - x.dau_dat / x.trung_vi) * 100, 1) >= 5
   AND x.dau_re >= 5000000 AND x.dau_dat <= 500000000
 ORDER BY 1`;
}

const MD5_HANG = `SELECT md5(string_agg(row(offer_id, kind, property_type, bedrooms, thuoc, gia_tri, cap, nut, pn_nhom, n, trung_vi, p20,
  hang_pct, duoi_trung_vi_pct, nhan, can_xac_minh, ly_do)::text, '|' ORDER BY offer_id)) AS h FROM offer_price_rank`;

/** Thời gian (ms) một câu trong giao dịch tự lùi. */
async function doGio(c, truoc, cau, thamSo) {
  await c.query("BEGIN");
  try {
    await c.query("SELECT set_config('enable_nestloop', 'off', true)");
    for (const t of truoc) await c.query(t);
    const t0 = performance.now();
    await c.query(cau, thamSo);
    return performance.now() - t0;
  } finally {
    await c.query("ROLLBACK");
  }
}

export async function main(argv = process.argv.slice(2)) {
  const diemGiua = argv.includes("--doi-chung-diem-giua");
  const url = process.env.DATABASE_URL ?? "";
  const ten = url.replace(/\?.*$/, "").split("/").pop();
  if (!/^oneinvest_cg16_do_[a-z0-9_]+$/.test(ten ?? "")) {
    console.error(`khoang-gia-suy-ra-do: DATABASE_URL phải trỏ DB thử oneinvest_cg16_do_* (đang: ${ten || "—"})`);
    return 2;
  }
  const c = new pg.Client({ connectionString: url });
  await c.connect();
  const hong = [];
  const log = (s) => console.log(s);
  try {
    await c.query("ANALYZE");
    if ((await c.query(`SELECT to_regclass('offer_inferred_price_range') AS t`)).rows[0].t) {
      console.error("khoang-gia-suy-ra-do: bản chép đã có bảng 121 — không đo được nhánh «không 425»");
      return 1;
    }
    // 1. chấm chưa có 121
    await xepHangGia(c, { log });
    const md5A = (await c.query(MD5_HANG)).rows[0].h;
    // 2. áp 121 hai lần, chấm có 425
    const mig = readFileSync(MIG_121, "utf8");
    await c.query(mig);
    await c.query(mig);
    const kq = await xepHangGia(c, { log });
    const md5B = (await c.query(MD5_HANG)).rows[0].h;
    const kn = kq.kiemNguoc;
    if (!kn) { console.error("khoang-gia-suy-ra-do: lượt có 121 không ghi dòng kiểm ngược"); return 1; }

    // 3. đếm độc lập, so từng mã
    const docLap = (await c.query(sqlDemDocLap({ diemGiua }))).rows.map((r) => r.offer_id);
    const cot = (await c.query(`SELECT r.offer_id FROM offer_inferred_price_range r JOIN sale_offer_records o ON o.offer_id = r.offer_id
      WHERE r.kind = 'sale' AND o.source = 'S03' AND r.dat_nguong ORDER BY 1`)).rows.map((r) => r.offer_id);
    const thieu = docLap.filter((x) => !cot.includes(x));
    const thua = cot.filter((x) => !docLap.includes(x));
    console.log(`\n| Ô | Số |\n|---|---:|`);
    console.log(`| Đạt ngưỡng trước công tắc (cột dat_nguong, bán S03) | ${cot.length} |`);
    console.log(`| Đạt ngưỡng — lệnh đếm độc lập${diemGiua ? " (ĐỐI CHỨNG điểm giữa dải)" : ""} | ${docLap.length} |`);
    if (thieu.length || thua.length) {
      hong.push(`đếm độc lập lệch cột dat_nguong: độc lập ${docLap.length} ≠ cột ${cot.length}; chỉ độc lập: ${thieu.slice(0, 10).join(", ")}`
        + `${thieu.length > 10 ? "…" : ""}; chỉ cột: ${thua.slice(0, 10).join(", ")}${thua.length > 10 ? "…" : ""}`);
    }

    // 4. công tắc
    const batDocLap = kn.nGan >= MAU_TOI_THIEU && kn.nGan > 0 && kn.nDung / kn.nGan >= NGUONG_KIEM_NGUOC;
    const nhan = (await c.query(`SELECT count(*)::int AS n FROM offer_inferred_price_range r JOIN sale_offer_records o
      ON o.offer_id = r.offer_id WHERE r.nhan = 'gia-tot-suy-ra' AND o.source = 'S03'`)).rows[0].n;
    console.log(`| Mang «Giá tốt · suy ra» (bán S03) | ${nhan} |`);
    console.log(`| Kiểm ngược: mẫu · gắn · đúng · độ đúng · bat | ${kn.nMau} · ${kn.nGan} · ${kn.nDung} · ${kn.doDungPct ?? "—"}% · ${kn.bat} |`);
    if (batDocLap !== kn.bat) hong.push(`bat tính lại độc lập ${batDocLap} ≠ dòng sổ ${kn.bat}`);
    if (kn.bat) {
      if (nhan !== cot.length) hong.push(`bat = true mà số nhãn ${nhan} ≠ số đạt ngưỡng ${cot.length}`);
      console.log("nhánh bat=false không chạy lượt này");
    } else {
      if (nhan !== 0) hong.push(`bat = false mà ${nhan} tin mang nhãn`);
      console.log("nhánh bat=true không chạy lượt này");
    }

    // 5. hạng không đổi, «Giá tốt» bán S03, thời gian
    if (md5A !== md5B) hong.push(`md5 offer_price_rank lệch: không 425 ${md5A} ≠ có 425 ${md5B}`);
    const giaTot = (await c.query(`SELECT count(*)::int AS n FROM offer_price_rank r JOIN sale_offer_records o ON o.offer_id = r.offer_id
      WHERE r.kind = 'sale' AND r.nhan = 'gia-tot' AND o.source = 'S03'`)).rows[0].n;
    const khoang = (await c.query(`SELECT kind, count(*)::int AS n FROM offer_inferred_price_range GROUP BY 1 ORDER BY 1`)).rows;
    console.log(`| «Giá tốt» bán S03 (offer_price_rank) | ${giaTot} |`);
    for (const r of khoang) console.log(`| Dòng khoảng suy ra · ${r.kind} | ${r.n} |`);
    console.log(`| md5 offer_price_rank không 425 / có 425 | ${md5A === md5B ? "bằng nhau" : "LỆCH"} (${md5B}) |`);
    const phiLy = JSON.stringify((await c.query(`SELECT offer_id, area_m2, bedrooms, property_type FROM sale_offers`)).rows
      .map((r) => ({ offer_id: r.offer_id, ly_do: lyDoPhiLy(r) })).filter((r) => r.ly_do));
    // Luật đo (giám sát 20/11): --lap N lượt liên tiếp 422 rồi 425 trên cùng bản chép, ghi uptime từng lượt, phán theo TRUNG VỊ
    // tỉ lệ — không chọn lượt đẹp. Mặc định một lượt như cũ.
    const iLap = argv.indexOf("--lap");
    const soLap = iLap >= 0 ? Math.max(1, Number(argv[iLap + 1]) || 1) : 1;
    const tiLes = [];
    for (let l = 1; l <= soLap; l++) {
      const tai = execFileSync("uptime", { encoding: "utf8" }).trim().replace(/^.*load averages?: /, "");
      const ms422 = await doGio(c, ["DELETE FROM offer_price_rank"], SQL_420_DU_AN, ["xhg-do-422", phiLy]);
      // Cùng điều kiện như xep-hang-gia.mjs: 425 chạy với JIT tắt (422 giữ JIT như lượt chấm thật).
      const ms425 = await doGio(c, ["DELETE FROM offer_inferred_price_range", "DELETE FROM inferred_label_backtest WHERE run_id = 'xhg-do-425'",
        "SELECT set_config('jit', 'off', true)"],
        readFileSync(SQL_425_TEP, "utf8"), ["xhg-do-425", NGUONG_KIEM_NGUOC, MAU_TOI_THIEU]);
      const tiLe = Math.round((ms425 / ms422) * 1000) / 10;
      tiLes.push(tiLe);
      console.log(`| Thời gian 425 / 422${soLap > 1 ? ` · lượt ${l} (load ${tai})` : ""} | ${Math.round(ms425)} ms / ${Math.round(ms422)} ms = ${tiLe}% |`);
    }
    const xep = [...tiLes].sort((a, b) => a - b);
    const trungVi = xep.length % 2 ? xep[(xep.length - 1) / 2] : (xep[xep.length / 2 - 1] + xep[xep.length / 2]) / 2;
    if (soLap > 1) console.log(`| Thời gian 425 / 422 · trung vị ${soLap} lượt | ${trungVi}% |`);
    if (trungVi > 20) hong.push(`bước 425 chiếm ${trungVi}% thời gian 422 (≥ 20%)`);
  } finally {
    await c.end();
  }
  if (hong.length) {
    console.error(`\nkhoang-gia-suy-ra-do: HỎNG\n  ${hong.join("\n  ")}`);
    return 1;
  }
  console.log("\nkhoang-gia-suy-ra-do: đạt");
  return 0;
}

const isMain = process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) main().then((k) => process.exit(k), (e) => { console.error(e); process.exit(1); });
