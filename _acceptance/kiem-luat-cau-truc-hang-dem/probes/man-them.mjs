// man-them.mjs — LC3 E7b (AC-7): 14 ngày số của tám luật, dựng bằng chính hàm của lệnh đo (dungDong), tên vật là tên giả. Gọi qua man-them.sh.
// Cùng hình với ca của app/tests/luat-danh-ba.test.tsx: ngày thứ 5 không đo, L4 hỏng ở ngày thứ 8, hôm nay L6 thêm một toà và L7 hết giờ.
import { createRequire } from "node:module";
import { LUAT, LY_DO, dungDong } from "../../../pipeline/lib/luat-danh-ba.mjs";

const pg = createRequire(new URL("../../../app/package.json", import.meta.url))("pg");
const url = process.env.DATABASE_URL ?? "";
if (!/@127\.0\.0\.1:\d+\/oneinvest_suite_lco_man$/.test(url) || url.includes(":5433/")) { console.error("man-them: chỉ chạy trên cụm dùng một lần"); process.exit(2); }
const SO_NGAY = 14;
const ngay = (i) => new Date(Date.now() + 7 * 3600e3 + (i - SO_NGAY + 1) * 864e5).toISOString().slice(0, 10); // ngày Việt Nam, i = 13 là hôm nay
const NEN = { L1: 3, L2: 26, L3: 4, L4: 41, L5: 5, L6: 19, L7: 5, L8: 0 };
const PHU = { L2: { trung: 1 }, L3: { phan_khu: 1, can_xet: 3, loai_hang: 7 }, L4: { can: 18054, chua_khai: 2, day_s09: 0 }, L6: { co_can: 17 },
  L7: { sai_loai: 3, tin_sai_loai: 707, nghi: 0, tin_nghi: 0, lech: 2, tin_lech: 8 }, L8: { tin: 0, chua_duyet: 170 } };
const TEN = { L1: "Toà mẫu", L2: "Khu Mẫu Đông và Khu Mẫu", L3: "Shophouse Khu Mẫu", L4: "Dãy liền kề mẫu", L5: "Phân khu mẫu", L6: "Toà mẫu chưa có phân khu", L7: "Tin trỏ nút mẫu", L8: "Dự án mẫu" };

const db = new pg.Client({ connectionString: url });
await db.connect();
try {
  await db.query("DELETE FROM dq_check_results WHERE check_name LIKE 'luat-danh-ba:%'");
  const cu = [];
  let n = 0;
  for (let i = 0; i < SO_NGAY; i++) {
    if (i === 4) continue;
    const d = ngay(i);
    const so = { ...NEN, ...(i === 7 ? { L4: LY_DO.cauHong } : {}), ...(i === SO_NGAY - 1 ? { L6: 20, L7: LY_DO.hetGio } : {}) };
    const dong = dungDong(LUAT.map(({ ma, ban }) => typeof so[ma] === "string" ? { ma, ban, khoa: null, daXet: 0, phu: {}, lyDo: so[ma] }
      : { ma, ban, khoa: Array.from({ length: so[ma] }, (_, k) => ({ k: `${ma}:${k}`, ten: `${TEN[ma]} ${k + 1}` })), daXet: 100, phu: PHU[ma] ?? {}, lyDo: null }), cu, d);
    for (const r of dong) {
      await db.query("INSERT INTO dq_check_results (checked_at, check_name, entity, status, detail) VALUES ($1, $2, $3, $4, $5)", [`${d}T00:01:00+07:00`, r.check_name, r.entity, r.status, JSON.stringify(r.detail)]);
      cu.push({ ma: r.check_name.split(":")[1], ngay: d, detail: r.detail });
      n++;
    }
  }
  console.log(`man-them: ${n} dòng, từ ${ngay(0)} tới ${ngay(SO_NGAY - 1)}, không đo ngày ${ngay(4)}, L4 hỏng ngày ${ngay(7)}`);
} finally {
  await db.end();
}
