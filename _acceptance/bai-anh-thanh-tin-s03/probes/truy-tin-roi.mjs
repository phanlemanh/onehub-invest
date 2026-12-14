// truy-tin-roi.mjs — GT9 vòng 5 (GS 08/12): ngày 15/11 ra 53 tin mới (vòng 4 đo 55 trên DB máy thu 01/12). Tin rơi là tin nào, rơi
// do mã GT9 hay do dữ liệu? Cùng một mã (cây hiện tại), hai trạng thái dữ liệu trên CÙNG bản chép:
//   1 — bản chép nguyên.
//   2 — bỏ mọi bài S03 thu sau mốc CAT (giờ lượt đo vòng 4 trên máy thu, 01/12 16:04:57Z): xấp xỉ kho bài lúc vòng 4 đo. Nhãn và
//       bài của 15–18/11 không đổi sau mốc (đếm 08/12), nên phần khác giữa hai lượt chỉ đến từ bài thu sau mốc.
// Mỗi trạng thái: bật công tắc từ 15/11 (tin mới) rồi từ 2000-01-01 (tin tồn) — cùng cách đếm của do-may-thu.mjs.
// Tin rơi = tin mới của ngày có ở lượt 2 mà vắng ở lượt 1; với mỗi tin rơi, ghi lý do sổ của bài ở lượt 1 và tin chữ khớp (người,
// loại, giá lệch ≤2%) kèm giờ thu bài đầu của tin chữ đó. Mã tin chỉ ghi ra .acceptance-runs (máy này), không lên hồ sơ hay kênh.
// Chỉ chạy trên bản chép oneinvest_suite_* (db/db-thu.sh … --chay); bản chép bị sửa (xoá bài), DB lượt tự xoá khi xong.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const ROOT = resolve(new URL("../../..", import.meta.url).pathname);
const DB = process.env.DATABASE_URL ?? "";
if (!/\/oneinvest_suite_[a-z0-9_]+$/.test(DB)) {
  console.error("truy-tin-roi: cần DATABASE_URL trỏ bản chép oneinvest_suite_* (chạy qua db/db-thu.sh … --chay)");
  process.exit(2);
}
const { default: pg } = await import(join(ROOT, "pipeline/node_modules/pg/lib/index.js"));
const { runTransformZalo } = await import(join(ROOT, "pipeline/transform-zalo.mjs"));

const CAT = process.env.GT9_CAT ?? "2026-12-01T16:04:57Z";
const TU_NGAY = "2026-11-15";
const NGAY = ["2026-11-15", "2026-11-16", "2026-11-17", "2026-11-18"];
const OUT = join(ROOT, ".acceptance-runs/bai-anh-thanh-tin-s03");
mkdirSync(OUT, { recursive: true });

const c = new pg.Client({ connectionString: DB });
await c.connect();
const nhieu = async (sql, p = []) => (await c.query(sql, p)).rows;
await c.query(readFileSync(join(ROOT, "db/migrations/119_s03_image_reads.sql"), "utf8"));

const datCongTac = (tuNgay) => c.query(
  "UPDATE s03_image_read_switch SET enabled = true, from_date = $1, changed_by = 'truy-tin-roi', changed_at = now()", [tuNgay]);
async function transform() {
  const log = console.log, warn = console.warn;
  console.log = () => {}; console.warn = () => {};
  await c.query("BEGIN");
  try { await runTransformZalo(c); await c.query("COMMIT"); }
  catch (e) { await c.query("ROLLBACK").catch(() => {}); throw e; }
  finally { console.log = log; console.warn = warn; }
}
const tinAnh = () => nhieu(`
  SELECT o.offer_id, o.kind, o.price_vnd, o.bedrooms, o.seller_ref, o.post_ids,
         to_char(min(p.posted_at) AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYY-MM-DD') AS ngay_vn
    FROM sale_offers o JOIN s03_image_offer_ids i USING (offer_id)
    LEFT JOIN LATERAL (SELECT posted_at FROM stg_zalo_posts s WHERE s.post_id = ANY(o.post_ids)) p ON true
   WHERE o.retired_at IS NULL
   GROUP BY o.offer_id, o.kind, o.price_vnd, o.bedrooms, o.seller_ref, o.post_ids`);

/** Một trạng thái dữ liệu: tin mới theo ngày (offer_id → dòng), tin tồn theo ngày, sổ bài của các ngày đo. */
async function do1() {
  await datCongTac(TU_NGAY);
  await transform();
  const anhB = await tinAnh();
  const so = new Map((await nhieu(`SELECT r.post_id, r.outcome, coalesce(r.reason, '') AS reason
      FROM s03_image_post_reads r JOIN stg_zalo_posts p USING (post_id)
     WHERE p.posted_at >= '2026-11-14T17:00:00Z' AND p.posted_at < '2026-11-18T17:00:00Z'`)).map((r) => [r.post_id, r]));
  await datCongTac("2000-01-01");
  await transform();
  const ngayDau = new Map();
  for (const r of await tinAnh()) for (const id of r.post_ids) ngayDau.set(id, r.ngay_vn);
  const laTon = (r) => r.post_ids.some((id) => (ngayDau.get(id) ?? r.ngay_vn) < TU_NGAY);
  const moi = Object.fromEntries(NGAY.map((d) => [d, new Map(anhB.filter((r) => r.ngay_vn === d && !laTon(r)).map((r) => [r.offer_id, r]))]));
  const ton = Object.fromEntries(NGAY.map((d) => [d, anhB.filter((r) => r.ngay_vn === d && laTon(r)).length]));
  return { moi, ton, so };
}

const t0 = Date.now();
const mot = await do1();
const { rowCount: xoa } = await c.query("DELETE FROM stg_zalo_posts WHERE captured_at > $1", [CAT]);
const hai = await do1();

/** Tin chữ S03 sống của một người đăng: loại, giá, PN, giờ thu sớm nhất của các bài trong tin. */
async function tinChuCua(seller) {
  return nhieu(`SELECT o.offer_id, o.kind, o.price_vnd, o.bedrooms,
         min(p.captured_at) AS thu_dau, min(p.posted_at) AS dang_dau
    FROM sale_offers o LEFT JOIN stg_zalo_posts p ON p.post_id = ANY(o.post_ids)
   WHERE o.source = 'S03' AND o.retired_at IS NULL AND o.seller_ref = $1
     AND o.offer_id NOT IN (SELECT offer_id FROM s03_image_offer_ids)
   GROUP BY 1, 2, 3, 4`, [seller]);
}

// Lượt 2 đã xoá bài sau mốc khỏi bản chép, nên tin chữ khớp phải dò trên trạng thái lượt 1: dựng lại lượt 1 là đắt (bài đã xoá),
// thay vào đó ghi tin chữ còn lại ở lượt 2 — khớp ở lượt 1 mà không còn ở lượt 2 nghĩa là tin chữ ấy chỉ có bài thu sau mốc.
const dong = [], tong = {};
for (const d of NGAY) {
  const roi = [...hai.moi[d].values()].filter((r) => !mot.moi[d].has(r.offer_id));
  const them = [...mot.moi[d].values()].filter((r) => !hai.moi[d].has(r.offer_id));
  tong[d] = { mot: mot.moi[d].size, hai: hai.moi[d].size, roi: roi.length, them: them.length, ton1: mot.ton[d], ton2: hai.ton[d] };
  for (const r of roi) {
    const lyDo = [...new Set(r.post_ids.map((id) => {
      const s = mot.so.get(id);
      return s ? `${s.outcome}${s.reason ? ":" + s.reason : ""}` : "khong-so";
    }))].join(" ");
    const chuCon = (await tinChuCua(r.seller_ref))
      .filter((t) => t.kind === r.kind && t.price_vnd && Math.abs(Number(t.price_vnd) - Number(r.price_vnd)) / Number(r.price_vnd) <= 0.02);
    dong.push(`| ${d} | rơi | ${r.offer_id} | ${r.post_ids.length} | ${lyDo} | ${chuCon.length} |`);
  }
  for (const r of them) dong.push(`| ${d} | thêm | ${r.offer_id} | ${r.post_ids.length} | — | — |`);
}
await c.end();

const md = [
  "# GT9 truy tin rơi — cùng mã, hai trạng thái dữ liệu", "",
  `- DB: \`${DB.replace(/\/\/[^@]*@/, "//***@")}\` · lúc ${new Date().toISOString()} · ${((Date.now() - t0) / 60000).toFixed(1)} phút`,
  `- Lượt 1: bản chép nguyên. Lượt 2: bỏ ${xoa} bài S03 thu sau ${CAT} (mốc lượt đo vòng 4).`, "",
  "| Ngày | Tin mới lượt 1 | Tin mới lượt 2 | Rơi (có ở 2, vắng ở 1) | Thêm (có ở 1, vắng ở 2) | Tồn lượt 1 | Tồn lượt 2 |",
  "|---|---:|---:|---:|---:|---:|---:|",
  ...NGAY.map((d) => `| ${d} | ${tong[d].mot} | ${tong[d].hai} | ${tong[d].roi} | ${tong[d].them} | ${tong[d].ton1} | ${tong[d].ton2} |`), "",
  "## Từng tin (mã tin chỉ ở máy này)", "",
  "Lý do sổ: kết quả của bài trong tin ở lượt 1. Tin chữ khớp ở lượt 2: số tin chữ cùng người, cùng loại, giá lệch ≤2% còn lại khi đã bỏ bài thu sau mốc (0 = tin chữ khớp ở lượt 1 chỉ gồm bài thu sau mốc).", "",
  "| Ngày | Chiều | Tin | Số bài | Lý do sổ lượt 1 | Tin chữ khớp ở lượt 2 |", "|---|---|---|---:|---|---:|",
  ...dong, "",
];
writeFileSync(join(OUT, "truy-tin-roi.md"), md.join("\n"));
// Ra màn chỉ bảng số, không mã tin.
console.log(md.slice(0, 8 + NGAY.length).join("\n"));
const lyDoDem = {};
for (const l of dong.filter((x) => x.includes("| rơi |"))) { const k = l.split("|")[5].trim(); lyDoDem[k] = (lyDoDem[k] ?? 0) + 1; }
console.log("Lý do sổ của tin rơi (lượt 1):", JSON.stringify(lyDoDem));
console.log(`truy-tin-roi: xong, chi tiết ở ${join(OUT, "truy-tin-roi.md")}`);
