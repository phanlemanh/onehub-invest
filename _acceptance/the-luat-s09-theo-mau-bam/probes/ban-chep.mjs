#!/usr/bin/env node
// ban-chep.mjs — DA66 E6 (AC-6): áp thẻ luật S09 trên BẢN CHÉP DB máy thu (không bao giờ DB «oneinvest»), cấy một dự án S09 mới trùng
// tên nút của một cặp đã áp, dựng lại, áp lần hai, đảo.
//   bash db/db-thu.sh oneinvest_suite_da66 --chay node _acceptance/the-luat-s09-theo-mau-bam/probes/ban-chep.mjs
// Đạt: dòng nối «noi · the-luat» = số cặp của thẻ đã áp; dự án cấy chua_noi · cho-the-luat và có thẻ phần thêm đúng 1 cặp; áp lần hai
// khongDoi; sau đảo 0 dòng noi · the-luat của luật ấy. Thoát 0 đạt, 1 lệch (in ô), 2 hỏng/không phải bản chép. Không in mã, tên dự án.
// ĐỐI CHỨNG ĐỎ (đo một lần, tay): chạy cùng lệnh với lib/s09-danh-ba-can.mjs của main (luật boolean) → «dự án cấy bị nối không qua thẻ».
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const GOC = execFileSync("git", ["-C", import.meta.dirname, "rev-parse", "--show-toplevel"], { encoding: "utf8" }).trim();
const pg = createRequire(join(GOC, "pipeline/package.json"))("pg");
const dung = await import(pathToFileURL(join(GOC, "pipeline/lib/s09-dung.mjs")).href);
const lenh = await import(pathToFileURL(join(GOC, "pipeline/noi-du-an-s09-luat.mjs")).href);

const url = process.env.DATABASE_URL;
if (!url) { console.log("HONG thiếu DATABASE_URL — chạy qua db/db-thu.sh --chay"); process.exit(2); }
const c = new pg.Client({ connectionString: url });
await c.connect();
const db = (await c.query("SELECT current_database() AS d")).rows[0].d;
if (!/^oneinvest_(suite|dbv)_/.test(db)) { console.log(`HONG «${db}» không phải DB của riêng lượt — từ chối DB sống`); await c.end(); process.exit(2); }

const CAY = "da66-cay-0001";
const lech = [];
const o = (ten, gt, dat) => { console.log(`${dat ? "PASS" : "FAIL"} ${ten}: ${gt}`); if (!dat) lech.push(ten); };
const dungLai = () => c.query("BEGIN").then(async () => {
  try { await dung.buocS09DanhBa(c, { log: () => {} }); await c.query("COMMIT"); } catch (e) { await c.query("ROLLBACK"); throw e; }
});
try {
  await dungLai(); // trạng thái thẻ khớp mã đang đo trước khi áp
  const t = await lenh.dungTheLuatS09(c);
  if (!t.so_ma) { console.log("FAIL không có cặp chờ thẻ luật trên bản chép — thước không đo được gì"); process.exit(1); }
  const k = await lenh.apTheLuatS09(c, { bam: t.bam, nguoi: "da66-ban-chep" });
  await dungLai();
  const demTheLuat = async (rid) => (await c.query(
    "SELECT count(*)::int AS n FROM project_links WHERE source = 'S09' AND status = 'noi' AND can_cu = 'the-luat' AND rule_id = $1", [rid])).rows[0].n;
  const N = await demTheLuat(k.rule_id);

  // Cấy: bản danh mục mới nhất cộng một dự án mới mang đúng tên nút của cặp đầu đã áp.
  const { rows: [nut] } = await c.query("SELECT name FROM asset_nodes WHERE id = $1", [t.cap[0].node_id]);
  await c.query(`INSERT INTO stg_s09_danh_ba (snapshot_id, dong, kind, source_id, payload, meta, fetched_at)
    SELECT snapshot_id, (SELECT max(dong) + 1 FROM stg_s09_danh_ba s WHERE s.snapshot_id = d.snapshot_id), kind, source_id,
           jsonb_set(payload, '{data}', (payload -> 'data') || jsonb_build_array(jsonb_build_object('id', $1::text, 'name', $2::text,
             'project_locations', (payload -> 'data' -> 0 -> 'project_locations')))), meta, now()
      FROM stg_s09_danh_ba d WHERE kind = 'danh-muc' AND source_id = 'danh-muc' ORDER BY fetched_at DESC NULLS LAST, snapshot_id DESC LIMIT 1`,
    [CAY, nut.name]);
  await dungLai();
  const { rows: [l] } = await c.query("SELECT status, ly_do FROM project_links WHERE source = 'S09' AND source_project_id = $1", [CAY]);
  const t2 = await lenh.dungTheLuatS09(c);
  const k2 = await lenh.apTheLuatS09(c, { bam: t.bam, nguoi: "da66-ban-chep" });
  await lenh.daoTheLuatS09(c, { ruleId: k.rule_id, nguoi: "da66-ban-chep" });
  const sauDao = await demTheLuat(k.rule_id);
  console.log(`cặp thẻ áp ${t.so_ma} · noi the-luat sau áp ${N} · dự án cấy cho-the-luat: ${l?.ly_do === "cho-the-luat" ? "có" : "không"} · thẻ phần thêm 1 cặp: ${t2.so_ma === 1 && t2.cap[0]?.du_an_id === CAY ? "có" : "không"} · áp lần hai khongDoi: ${k2.khongDoi} · sau đảo noi the-luat ${sauDao}`);
  o("noi the-luat = cặp thẻ áp", `${N} · ${t.so_ma}`, N === t.so_ma);
  if (l?.status === "noi") o("dự án cấy bị nối không qua thẻ", "noi", false);
  else o("dự án cấy chua_noi · cho-the-luat", `${l?.status} · ${l?.ly_do}`, l?.status === "chua_noi" && l?.ly_do === "cho-the-luat");
  o("thẻ phần thêm đúng 1 cặp (dự án cấy)", `${t2.so_ma}`, t2.so_ma === 1 && t2.cap[0]?.du_an_id === CAY);
  o("áp lần hai khongDoi", String(k2.khongDoi), k2.khongDoi === true);
  o("sau đảo 0 dòng noi the-luat của luật", String(sauDao), sauDao === 0);
} catch (e) {
  console.log(`HONG ${e.message}`);
  await c.end();
  process.exit(2);
}
await c.end();
console.log(lech.length ? `ban-chep: LỆCH ${lech.length} ô — ${lech.join("; ")}` : "ban-chep: khớp mọi ô");
process.exit(lech.length ? 1 : 0);
