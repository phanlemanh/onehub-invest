// day-cloud.mjs — GT22 AC-9 (E9): không gọi cloud. Đếm số dòng và số khoá rút của từng bảng gửi cloud có nội dung phụ thuộc trạng thái chào hay hạng giá, xét
// bằng đúng chốt chặn xoá của lượt đẩy; tập cột gửi không đổi, offer_status không rời máy, nhánh không thêm tệp DDL cloud nào.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { apLuat, BAN_GOC, docGoc, GOC, ket, lenh, noi, q } from "./chung.mjs";
import { dongChan, xetChan } from "../../../pipeline/lib/chan-xoa-cloud.mjs";

const c = await noi(), loi = [];
// Bảng → câu lấy khoá đúng như lượt đẩy gửi: bảng con chỉ theo tin sống, số tin theo toà lấy ở câu tính của bảng chiếu (190).
const SONG = (t, k = "offer_id") => `SELECT t.${k}::text AS k FROM ${t} t JOIN sale_offers o ON o.offer_id = t.offer_id`;
const BANG = {
  sale_offers: "SELECT offer_id AS k FROM sale_offers", offer_price_rank: SONG("offer_price_rank"), offer_area_band: SONG("offer_area_band"),
  property_offers: "SELECT t.property_id || '|' || t.offer_id AS k FROM property_offers t JOIN sale_offers o ON o.offer_id = t.offer_id",
  registry_building_listing_counts: "SELECT building_key AS k FROM v_chieu_listing_counts", properties: "SELECT id::text AS k FROM properties",
  sellers: "SELECT phone_hash AS k FROM sellers", party_activity_stats: "SELECT party_key AS k FROM party_activity_stats",
};
const khoa = async () => { const m = new Map(); for (const [t, s] of Object.entries(BANG)) m.set(t, new Set((await q(c, s)).map((r) => r.k))); return m; };
lenh("trang-thai-chao.mjs"); lenh("xep-hang-gia.mjs");
const truoc = await khoa();
await apLuat(c);
lenh("trang-thai-chao.mjs"); lenh("xep-hang-gia.mjs");
const sau = await khoa();
const bang = [...truoc].map(([ten, a]) => { const b = sau.get(ten); return { ten, soSo: a.size, xoa: [...a].filter((k) => !b.has(k)).length, cloud: a.size, local: b.size, mien: false }; });
for (const b of bang) console.log(`GT22-AC-9 ${b.ten}: ${b.cloud} → ${b.local} dòng, rút ${b.xoa} khoá`);
const tin = (await q(c, "SELECT coalesce(sum(active_listing_count), 0)::int AS n FROM v_chieu_listing_counts"))[0].n;
console.log(`GT22-AC-9 tổng số tin theo toà sau khi áp: ${tin}`);
const xet = (ds) => xetChan({ bang: ds, now: new Date() }).chan.map((x) => dongChan(x).trim());
loi.push(...xet(bang).map((x) => `GT22-AC-9 lượt đẩy sẽ tự dừng: ${x}`));
if (!(bang.find((b) => b.ten === "offer_price_rank").cloud > 0)) loi.push("GT22-AC-9 không có gì để đo: bảng hạng rỗng");
// Chiều đỏ: giả rút 60% một bảng thì chốt chặn phải gọi tên bảng ấy.
const gia = bang.map((b) => (b.ten === "offer_price_rank" ? { ...b, xoa: Math.ceil(b.soSo * 0.6), local: Math.floor(b.soSo * 0.4) } : b));
if (!xet(gia).some((x) => x.includes("offer_price_rank"))) loi.push("GT22-AC-9 chiều đỏ: rút 60% bảng hạng mà chốt chặn im");
// Tập cột gửi: ba khối khai cột của sync-cloud.mjs bằng bản gốc, không khối nào nhắc offer_status.
const khoi = (s) => ["PII_EXCLUDE", "SOURCE_EXCLUDE", "CLOUD_ALLOW"].map((t) => {
  const m = s.match(new RegExp(`export const ${t} = \\{[\\s\\S]*?\\n\\};`));
  if (!m) throw new Error(`sync-cloud.mjs không còn khối ${t}`);
  return m[0].replace(/\/\/.*$/gm, "").replace(/\s+/g, " ");
}).join("\n");
const nay = khoi(readFileSync(path.join(GOC, "pipeline/sync-cloud.mjs"), "utf8"));
if (nay !== khoi(docGoc("pipeline/sync-cloud.mjs"))) loi.push(`GT22-AC-9 tập cột gửi cloud khác bản ${BAN_GOC}`);
if (nay.includes('"offer_status"')) loi.push("GT22-AC-9 offer_status nằm trong tập cột gửi cloud");
const git = (...a) => execFileSync("git", a, { cwd: GOC, encoding: "utf8" }).trim();
const ddl = git("diff", "--name-only", git("merge-base", "HEAD", "origin/main"), "HEAD", "--", "docs/ops/cloud-schema-*");
if (ddl) loi.push(`GT22-AC-9 nhánh thêm tệp DDL cloud: ${ddl}`);
await c.end();
ket("GT22-AC-9 lượt đẩy cloud chạy thường, không cần cột hay bảng mới", loi);
