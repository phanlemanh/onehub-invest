#!/usr/bin/env node
// lam-tuoi-ban-chieu.mjs — DN8 sửa đồng bộ danh bạ (danh-ba-len-cloud-sua-dong-bo) AC-4: làm tươi bốn bảng chiếu danh bạ của máy thu
// (migration 175, hàm lam_tuoi_ban_chieu()) khi bản chiếu cũ hơn ngưỡng. scripts/cloud-sync.sh gọi bước này SAU sync-cloud, NGOÀI
// job_run: lượt sync không chờ làm tươi; lượt kế gửi bản mới.
//   node pipeline/lam-tuoi-ban-chieu.mjs --neu-cu <giây>
// Mỗi kết cục in đúng một dòng. Thoát 0: đã làm tươi · máy thu chưa áp 175 · bản chiếu còn non · đang có lượt khác. Lỗi khác thoát 1
// (tác vụ in JOB WARN, không đổi mã thoát của lượt sync). Đối số sai thoát 2. Trần một lượt: statement_timeout 30 phút.
// Khoá HMAC là GUC onehub.danh_ba_khoa cấp DB của máy thu (đặt theo hồ sơ áp); lệnh này không đọc, không in khoá.
import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import pg from "pg";

const TEN = "lam-tuoi-ban-chieu";
const TRAN_LUOT = "30min";

const gio = (giay) => (giay / 3600).toFixed(1);

/**
 * Làm tươi khi bản chiếu cũ hơn `neuCuGiay`. `client` là pg.Client đã kết nối tới DB máy thu.
 * @returns {Promise<{ket: "chua-175"|"con-non"|"dang-chay"|"da-lam-tuoi", tuoiGiay?: number, soDong?: object, giay?: number}>}
 */
export async function lamTuoiNeuCu({ client, neuCuGiay, log = console.log }) {
  const { rows: [h] } = await client.query(
    "SELECT to_regprocedure('lam_tuoi_ban_chieu()') IS NOT NULL AS co_ham, to_regclass('danh_ba_chieu_phien') IS NOT NULL AS co_phien");
  if (!h.co_ham || !h.co_phien) {
    log(`${TEN}: bỏ qua — máy thu chưa áp db/migrations/175`);
    return { ket: "chua-175" };
  }
  const { rows: [p] } = await client.query(
    "SELECT extract(epoch FROM now() - lam_luc)::float8 AS tuoi FROM danh_ba_chieu_phien");
  if (p && p.tuoi < neuCuGiay) {
    log(`${TEN}: còn non (${gio(p.tuoi)} giờ < ${gio(neuCuGiay)} giờ)`);
    return { ket: "con-non", tuoiGiay: p.tuoi };
  }
  let kq;
  try {
    ({ rows: [{ kq }] } = await client.query("SELECT lam_tuoi_ban_chieu() AS kq"));
  } catch (e) {
    if (/đang có lượt làm tươi khác/.test(String(e?.message))) {
      log(`${TEN}: bỏ qua — đang có lượt làm tươi khác`);
      return { ket: "dang-chay" };
    }
    throw e;
  }
  const soDong = kq?.so_dong ?? {};
  const giay = Number(kq?.giay ?? 0);
  log(`${TEN}: xong ${giay} s · ${Object.entries(soDong).map(([t, n]) => `${t} ${n}`).join(" · ")}`);
  return { ket: "da-lam-tuoi", soDong, giay, tuoiGiay: p?.tuoi };
}

/** Đọc `--neu-cu <giây>` (số nguyên ≥ 0). Sai thì trả null. */
export function docNeuCu(argv) {
  const i = argv.indexOf("--neu-cu");
  if (i < 0 || !/^[0-9]+$/.test(argv[i + 1] ?? "")) return null;
  return Number(argv[i + 1]);
}

async function main() {
  const neuCu = docNeuCu(process.argv.slice(2));
  if (neuCu === null) {
    console.error(`${TEN}: dùng --neu-cu <giây> (số nguyên ≥ 0)`);
    process.exit(2);
  }
  const url = process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest";
  const client = new pg.Client({ connectionString: url });
  try {
    await client.connect();
    await client.query(`SET statement_timeout = '${TRAN_LUOT}'`);
    await lamTuoiNeuCu({ client, neuCuGiay: neuCu });
  } catch (e) {
    console.error(`${TEN}: lỗi — ${e?.message ?? e}`);
    process.exitCode = 1;
  } finally {
    await client.end().catch(() => {});
  }
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) main();
