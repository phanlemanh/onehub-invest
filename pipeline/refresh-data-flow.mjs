// refresh-data-flow.mjs — DF1 `dong-chay-len-cloud`: chạy một tệp pipeline/sql/*.sql (ở cloud-sync: 600_data_flow.sql)
// trên DB local bằng pg — không cần psql/docker trong PATH của launchd. Bước `refresh-data-flow` của scripts/cloud-sync.sh:
// tệp tự mở/đóng giao dịch, chạy một lượt simple-query. In một dòng thời gian; lỗi → mã 1 (job_run ghi `JOB FAIL`).
// DF6 (`bai-nhan-tru-bai-chi-anh`): trước khi chạy tệp, nạp nhánh từng bài S03 (ảnh đã ghép, Yêu cầu, ảnh chưa ghép —
// lib/nhanh-bai-s03.mjs) vào bảng tạm của CÙNG phiên; 600 đọc bảng ấy. Chạy 600 trần (không qua đây) thì khối không có ba khoá nhánh.
import { readFile } from "node:fs/promises";
import { realpathSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";
import { giayNapCuoi, napNhanhBai } from "./lib/nhanh-bai-s03.mjs";
import { canKhiCoView, dinhViKhiCoView, toaKhiCoView } from "./lib/than-600.mjs";

export { DONG_DINH_VI, DONG_GAN_CAN, DONG_KHOP_TOA, DONG_KHOP_TRUC, canKhiCoView, dinhViKhiCoView, toaKhiCoView } from "./lib/than-600.mjs";

const LOCAL_URL = "postgres://oneinvest:oneinvest@localhost:5433/oneinvest";

/**
 * Nạp nhánh bài S03 rồi chạy `sql` trên client `c` (đã nối). Đường duy nhất của bước làm tươi — CLI và phép đo cùng gọi.
 * @param {import("pg").Client} c
 * @param {string} sql
 * @returns {Promise<Record<string, number>>} số bài theo nhánh
 */
export async function chayLamTuoi(c, sql) {
  const dem = await napNhanhBai(c);
  await c.query(await canKhiCoView(c, await toaKhiCoView(c, await dinhViKhiCoView(c, sql))));
  return dem;
}

// ── do-duoi-600: đo đuôi dài của bước (chỉ đo — không đổi lời gọi, kết quả, thứ tự hay mã thoát) ─────────────────────────
// Một dòng mỗi lượt, dòng CUỐI tiến trình in: `DO 600 nhanh_bai <s> than_sql <s> con_lai <s> tong <s> mau <n> mau_khoa <n> chup <0|1>`.
// nhanh_bai = giờ napNhanhBai; than_sql = lời gọi query có văn bản dài nhất (thân 600 đã biến đổi); con_lai = phần dư.
// Kết nối phụ (application_name do-600) lấy mẫu pg_stat_activity của pid chính mỗi DO_600_NHIP_MS (mặc định 5 s); vượt
// DO_600_NGUONG_GIAY (mặc định 120) thì chụp một lần mọi phiên không rỗi (≤ 30 dòng `DO 600 CHUP`) kèm tải máy (`DO 600 TAI`).
// Lỗi của bộ đo bị nuốt: một dòng `DO 600 loi-do <thông điệp>`. DO_600_TAT=1 tắt hẳn (chỉ cho phép so chi phí AC-6).
const NHIP_MS = Number(process.env.DO_600_NHIP_MS ?? 5000);
const NGUONG_GIAY = Number(process.env.DO_600_NGUONG_GIAY ?? 120);
const CAU_MAU =
  process.env.DO_600_CAU_MAU ?? "SELECT state, wait_event_type, wait_event FROM pg_stat_activity WHERE pid = $1";
const CAU_CHUP = `SELECT datname, pid, coalesce(state, '-') AS state,
       coalesce(wait_event_type, '-') || '/' || coalesce(wait_event, '-') AS cho,
       coalesce(round(extract(epoch FROM now() - query_start))::int, 0) AS tuoi,
       left(regexp_replace(coalesce(query, ''), '\\s+', ' ', 'g'), 80) AS cau
  FROM pg_stat_activity
 WHERE backend_type = 'client backend' AND state IS DISTINCT FROM 'idle' AND pid <> pg_backend_pid()
 ORDER BY query_start NULLS LAST
 LIMIT 30`;

const motDong = (e) => String(e?.message ?? e).split("\n")[0];

/**
 * Bọc `client.query` để ghi giờ từng lời gọi; lời gọi và kết quả đi qua nguyên vẹn. Trả bộ ghi: `dai()` = giây của lời gọi
 * có văn bản dài nhất. Lỗi trong phần ghi bị nuốt vào `loi`.
 * @param {{ query: Function }} client
 */
export function bocDo(client) {
  const goc = client.query;
  const ghi = { dai: 0, giay: 0, loi: null };
  const nhan = (text, t) => {
    try {
      const n = typeof text === "string" ? text.length : typeof text?.text === "string" ? text.text.length : 0;
      if (n >= ghi.dai) Object.assign(ghi, { dai: n, giay: (performance.now() - t) / 1000 });
    } catch (e) {
      ghi.loi ??= e;
    }
  };
  client.query = function (...args) {
    const t = performance.now();
    const r = goc.apply(this, args);
    if (r && typeof r.then === "function") {
      return r.then(
        (v) => (nhan(args[0], t), v),
        (e) => {
          nhan(args[0], t);
          throw e;
        },
      );
    }
    nhan(args[0], t);
    return r;
  };
  return ghi;
}

/**
 * Kết nối phụ lấy mẫu trạng thái của `pidChinh`; tự chụp một lần khi đồng hồ (tính từ `t0`) vượt ngưỡng. Không bao giờ ném.
 * @param {string} url
 * @param {number} pidChinh
 * @param {number} t0 performance.now() lúc bước bắt đầu
 */
function moTheoDoi(url, pidChinh, t0) {
  const tt = { mau: 0, mau_khoa: 0, chup: null, tai: null, loi: null, dung: false };
  const phu = new pg.Client({ connectionString: url, application_name: "do-600", connectionTimeoutMillis: 3000 });
  let dangDong = false;
  const hong = (e) => {
    if (dangDong) return; // lỗi do chính lúc đóng kết nối phụ — không phải lỗi đo
    tt.loi ??= e;
    tt.dung = true;
  };
  phu.on("error", hong);
  let ban = false;
  let timer = null;
  const nhip = async () => {
    if (ban || tt.dung) return;
    ban = true;
    try {
      const { rows } = await phu.query(CAU_MAU, [pidChinh]);
      tt.mau++;
      if (rows[0]?.wait_event_type === "Lock" && rows[0]?.wait_event === "advisory") tt.mau_khoa++;
      if (!tt.chup && (performance.now() - t0) / 1000 >= NGUONG_GIAY) {
        tt.chup = (await phu.query(CAU_CHUP)).rows;
        tt.tai = os.loadavg();
      }
    } catch (e) {
      hong(e);
    } finally {
      ban = false;
    }
  };
  const san = phu.connect().then(
    () => {
      if (tt.dung) return;
      timer = setInterval(nhip, NHIP_MS);
      timer.unref();
    },
    (e) => hong(e),
  );
  const cho = (p) => Promise.race([p, new Promise((r) => setTimeout(r, 700).unref())]);
  tt.dong = async () => {
    dangDong = true;
    tt.dung = true;
    if (timer) clearInterval(timer);
    await cho(san);
    await cho(phu.end().catch(() => {}));
  };
  return tt;
}

/** In các dòng DO 600 (dòng tổng in cuối). Không bao giờ ném. */
function inDo({ tong, ghi, tt, loiKhac }) {
  try {
    const loi = loiKhac ?? ghi?.loi ?? tt?.loi;
    for (const r of tt?.chup ?? []) {
      console.log(`DO 600 CHUP ${r.datname ?? "-"} ${r.pid} ${r.state} ${r.cho} ${r.tuoi} ${r.cau}`);
    }
    if (tt?.tai) console.log(`DO 600 TAI ${tt.tai.map((x) => x.toFixed(2)).join(" ")}`);
    if (loi) console.log(`DO 600 loi-do ${motDong(loi)}`);
    const nhanh = giayNapCuoi();
    const than = ghi?.giay ?? 0;
    const conLai = Math.max(0, tong - nhanh - than);
    const f = (x) => x.toFixed(2);
    console.log(
      `DO 600 nhanh_bai ${f(nhanh)} than_sql ${f(than)} con_lai ${f(conLai)} tong ${f(tong)} mau ${tt?.mau ?? 0} mau_khoa ${tt?.mau_khoa ?? 0} chup ${tt?.chup ? 1 : 0}`,
    );
  } catch (e) {
    console.log(`DO 600 loi-do ${motDong(e)}`);
  }
}

async function main() {
  const file = process.argv[2];
  if (!file) {
    console.error("cách dùng: node refresh-data-flow.mjs <tệp .sql>");
    process.exit(2);
  }
  const sql = await readFile(file, "utf8");
  const url = process.env.DATABASE_URL ?? LOCAL_URL;
  const client = new pg.Client({ connectionString: url });
  const doBat = process.env.DO_600_TAT !== "1";
  const t0 = performance.now();
  let tong = 0;
  let ghi = null;
  let tt = null;
  let loiKhac = null;
  try {
    await client.connect();
    if (doBat) {
      try {
        ghi = bocDo(client);
        tt = moTheoDoi(process.env.DO_600_URL_PHU ?? url, client.processID, t0);
      } catch (e) {
        loiKhac = e;
      }
    }
    const dem = await chayLamTuoi(client, sql);
    tong = (performance.now() - t0) / 1000;
    console.log(`refresh-data-flow: ${path.basename(file)} xong trong ${tong.toFixed(2)} giây — nhánh bài S03 ${JSON.stringify(dem)}`);
  } catch (e) {
    tong = (performance.now() - t0) / 1000;
    console.error(`refresh-data-flow: ${path.basename(file)} lỗi: ${String(e?.message ?? e).split("\n")[0]}`);
    process.exitCode = 1;
  } finally {
    if (tt) await tt.dong().catch((e) => (loiKhac ??= e));
    await client.end().catch(() => {});
    if (doBat) inDo({ tong, ghi, tt, loiKhac });
  }
}

const isMain = process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) await main();
