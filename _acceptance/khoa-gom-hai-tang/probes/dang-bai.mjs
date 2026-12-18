#!/usr/bin/env node
// GT5 E8 (AC-8, sửa sau vòng 5): bài có nhãn dạng bài của GT8 khác «một căn» (rổ hàng, bảng giá quảng cáo, bài tìm) không vào tin nào khi
// bật gom hai tầng. Đo trên ĐẦU RA THẬT của lượt nạp, nhãn do chính bộ ghi thật sinh (`nhanBaiS03` trên chữ đọc `docBaiS03`), không gắn tay.
//   Lượt thật: transform-zalo bật gom → mọi bài trong tin S03 có nhãn rỗng; số bài rổ + quảng cáo trên bản chép > 0 (đối chứng dương).
//   Lượt đột biến (chiều đỏ): tiêm `nhanBai` luôn trả rỗng → phải có bài rổ hay quảng cáo lọt vào tin; không lọt thì thước mù, thoát 1.
// Mỗi lượt chạy trong BEGIN … ROLLBACK trên DB lượt. Lệnh của eval là dang-bai.sh (tự dựng bản chép, M5: GT5_NGUON=oneinvest_may_thu).
// Từ chối DB không mang tên oneinvest_suite_* / oneinvest_gt5_*. Chỉ in con số.
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const URL_ = process.env.DATABASE_URL ?? "";
const ten = URL_.replace(/\?.*$/, "").split("/").pop();
if (!/^oneinvest_(suite|gt5)_[a-z0-9_]+$/.test(ten)) { console.error(`từ chối: DB «${ten}» không phải DB lượt`); process.exit(2); }

const pg = (await import(join(ROOT, "pipeline/node_modules/pg/lib/index.js"))).default;
const T = await import(join(ROOT, "pipeline/transform-zalo.mjs"));
const { writeOffers } = await import(join(ROOT, "pipeline/lib/write-offers.mjs"));

const c = new pg.Client({ connectionString: URL_ });
await c.connect();
const tmp = mkdtempSync(join(tmpdir(), "gt5-db8-"));

/** Một lượt nạp bật gom trong ROLLBACK; trả các tin S03 mà bộ ghi nhận. */
async function luot(ten_, nhanBai) {
  let rows = [];
  try {
    await c.query("BEGIN");
    await T.runTransformZalo(c, { gom: "bat", bangDoi: join(tmp, `${ten_}.tsv`), ...(nhanBai ? { nhanBai } : {}),
      ghiTin: async (cl, src, r, opts) => { rows = r; return writeOffers(cl, src, r, opts); } });
  } finally { await c.query("ROLLBACK").catch(() => {}); }
  return rows;
}

let rc = 0;
try {
  const bai = (await c.query(
    `SELECT DISTINCT ON (post_id) post_id, text FROM stg_zalo_posts ORDER BY post_id, captured_at DESC`)).rows;
  const nhan = new Map(bai.map((b) => [b.post_id, T.nhanBaiS03(T.docBaiS03(b.text ?? "").chu)]));
  const dem = {};
  for (const v of nhan.values()) dem[v ?? "rong"] = (dem[v ?? "rong"] ?? 0) + 1;
  console.log(`bài S03 trên bản chép theo nhãn GT8: ${JSON.stringify(dem)}`);
  const doiChung = (dem.ro ?? 0) + (dem["quang-cao"] ?? 0);
  if (doiChung === 0) { console.log("ĐỎ: bản chép không có bài rổ hàng hay quảng cáo — đối chứng dương rỗng"); rc = 1; }

  const lot = (rows) => {
    const d = { tin: rows.length, bai_trong_tin: 0, bai_nhan_khac_rong: 0 };
    for (const r of rows) for (const p of r.post_ids ?? []) { d.bai_trong_tin++; if (nhan.get(p) != null) d.bai_nhan_khac_rong++; }
    return d;
  };
  const that = lot(await luot("that"));
  console.log(`lượt thật: ${JSON.stringify(that)}`);
  if (that.bai_nhan_khac_rong === 0) console.log("đạt: không bài rổ hàng, quảng cáo hay bài tìm nào vào tin");
  else { console.log(`ĐỎ: ${that.bai_nhan_khac_rong} bài có nhãn dạng bài khác «một căn» nằm trong tin`); rc = 1; }

  const dot = lot(await luot("dot-bien", () => null));
  console.log(`lượt đột biến (bỏ nhãn dạng bài): ${JSON.stringify(dot)}`);
  if (dot.bai_nhan_khac_rong > 0) console.log(`đạt: đột biến bị bắt — ${dot.bai_nhan_khac_rong} bài có nhãn khác «một căn» lọt vào tin`);
  else { console.log("ĐỎ: thước mù — bỏ nhãn dạng bài mà không bài nào lọt vào tin"); rc = 1; }
} finally { await c.end(); }
console.log(rc === 0 ? "XANH: dang-bai" : "ĐỎ: dang-bai");
process.exit(rc);
