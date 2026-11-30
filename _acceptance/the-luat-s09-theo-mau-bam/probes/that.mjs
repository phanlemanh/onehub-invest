#!/usr/bin/env node
// that.mjs — DA66 E5 (AC-5): thẻ luật S09 trên DB máy thu, giao dịch READ ONLY, đầu vào đọc bằng hàm của bộ dựng (không chép SQL).
//   node _acceptance/the-luat-s09-theo-mau-bam/probes/that.mjs          (DATABASE_URL vắng → DB máy thu :5433)
// In dòng đếm «luật S09 L · cặp trùng tên C · cặp phủ F · cặp thẻ mới M · thẻ pending T» và so với đếm SQL độc lập; cấy trong bộ nhớ
// một luật phủ đúng cap của thẻ luật pending cũ nhất → F = so_ma của thẻ ấy (cặp còn trùng tên), M = C − F; đối chứng đỏ: luật boolean
// (mã trước DA66) nối cả C. Không in mã, tên dự án (quét đầu ra). Thoát 0 đạt, 1 lệch, 2 hỏng. Ngoài CI (cần DB máy thu).
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const GOC = execFileSync("git", ["-C", import.meta.dirname, "rev-parse", "--show-toplevel"], { encoding: "utf8" }).trim();
const pg = createRequire(join(GOC, "pipeline/package.json"))("pg");
const dung = await import(pathToFileURL(join(GOC, "pipeline/lib/s09-dung.mjs")).href);
const can = await import(pathToFileURL(join(GOC, "pipeline/lib/s09-danh-ba-can.mjs")).href);
const lenh = await import(pathToFileURL(join(GOC, "pipeline/noi-du-an-s09-luat.mjs")).href);

const c = new pg.Client({ connectionString: process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest" });
await c.connect();
const ra = [], lech = [];
const o = (ten, gt, dat) => { ra.push(`${dat ? "PASS" : "FAIL"} ${ten}: ${gt}`); if (!dat) lech.push(ten); };
let maAn = [];
try {
  await c.query("BEGIN READ ONLY");
  await c.query("SET LOCAL statement_timeout = '60s'");
  const t = await dung.theLuatS09(c);
  ra.push(lenh.dongDem(t));
  for (const w of t.canhBao) ra.push(`cảnh báo: ${w}`);
  // Đếm độc lập (SQL thẳng, không qua hàm dựng): luật S09 theo căn cứ, thẻ luật pending, dòng nối S09 đường thẻ luật.
  const [d] = (await c.query(`SELECT
      (SELECT count(*)::int FROM project_link_rules WHERE source = 'S09' AND can_cu = $1 AND dao_at IS NULL) AS luat,
      (SELECT count(*)::int FROM review_queue WHERE item_type = 'entity_match' AND item_id LIKE 's09-luat-du-an:%' AND status = 'pending') AS cho,
      (SELECT count(*)::int FROM project_links WHERE source = 'S09' AND ((status = 'chua_noi' AND ly_do = 'cho-the-luat') OR (status = 'noi' AND can_cu = 'the-luat'))) AS trung,
      (SELECT count(*)::int FROM project_links WHERE source = 'S09' AND status = 'noi' AND can_cu = 'the-luat') AS phu`, [can.CAN_CU_LUAT_S09])).rows;
  o("luật S09", `${t.dem.luat} · đếm ${d.luat}`, t.dem.luat === d.luat);
  o("thẻ pending", `${t.dem.cho} · đếm ${d.cho}`, t.dem.cho === d.cho);
  o("cặp trùng tên", `${t.dem.trung_ten} · dòng nối đường thẻ luật ${d.trung}`, t.dem.trung_ten === d.trung);
  o("cặp phủ", `${t.dem.phu} · dòng nối the-luat ${d.phu}`, t.dem.phu === d.phu);
  o("cặp thẻ mới = trùng tên − phủ", `${t.dem.moi} = ${t.dem.trung_ten} − ${t.dem.phu}`, t.dem.moi === t.dem.trung_ten - t.dem.phu);

  const dv = await dung.docDauVaoDuAnS09(c);
  maAn = dv.duAn.flatMap((x) => [x.du_an_id, x.ten]).filter((s) => typeof s === "string" && s.length >= 4);
  const theCu = dv.luat.the.filter((x) => x.status === "pending")[0];
  if (!theCu) o("cấy luật phủ thẻ pending cũ nhất", "không có thẻ pending — thước không đo được gì", false);
  else {
    const cap = theCu.evidence.cap;
    const tap = new Map(cap.map((x) => [can.khoaCapS09(x.du_an_id, x.node_id), -1]));
    const xep = (capDuyet) => dung.phanLopDauVaoS09({ ...dv, luat: { ...dv.luat, capDuyet } }).filter((x) => x.kq.duong === can.DUONG.theLuat);
    const ds = xep(tap);
    const conTrung = cap.filter((x) => ds.some((y) => y.da.du_an_id === x.du_an_id && y.kq.node_id === x.node_id)).length;
    const F = ds.filter((x) => x.kq.noi).length, C = ds.length;
    o("cấy: cặp phủ = cặp của thẻ cũ còn trùng tên", `${F} · thẻ cũ ${cap.length} cặp, còn trùng ${conTrung}`, F === conTrung);
    o("cấy: cặp thẻ phần thêm = C − F", `${C - F} = ${C} − ${F}`, C - F === ds.filter((x) => !x.kq.noi).length);
    o("cấy: mọi cặp nối mang rule_id của luật cấy", String(ds.filter((x) => x.kq.noi).every((x) => x.kq.rule_id === -1)), ds.filter((x) => x.kq.noi).every((x) => x.kq.rule_id === -1));
    const doBoolean = xep({ get: () => -1, size: 1 }).filter((x) => x.kq.noi).length;
    o("đối chứng đỏ: luật boolean nối cả C", `${doBoolean} / ${C}`, doBoolean === C && (C > F || C === 0));
  }
  await c.query("ROLLBACK");
} catch (e) {
  console.log(`HONG ${e.message}`);
  await c.end();
  process.exit(2);
}
await c.end();
const out = ra.join("\n");
const ro = maAn.filter((s) => out.includes(s)).length;
console.log(out);
console.log(`${ro === 0 ? "PASS" : "FAIL"} đầu ra không chứa mã hay tên dự án: ${ro} chuỗi lộ (soát ${maAn.length})`);
if (ro) lech.push("lộ mã/tên");
console.log(lech.length ? `that: LỆCH ${lech.length} ô — ${lech.join("; ")}` : "that: khớp mọi ô");
process.exit(lech.length ? 1 : 0);
