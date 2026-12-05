#!/usr/bin/env node
// dung-db-kiem.mjs — NG1 E14 (AC-11), phần kiểm chạy BÊN TRONG DB lượt do dung-db.sh dựng. In relkind, số dòng bảng/view, lệch hai chiều.
//   (không cờ)      → kiểm ngay sau bước dựng (ca --chay-trong: migration tự làm tươi lần đầu).
//   --ap            → áp migration qua apGanTin rồi kiểm (ca dump nguồn chưa có migration).
//   --buoc-db-thu   → áp, cấy một đổi đầu vào (một tin có nơi gắn nghỉ), chạy đúng khối làm tươi rút từ db/db-thu.sh, kiểm = 0;
//                     chiều đỏ: cấy đổi thứ hai, BỎ khối làm tươi → phải thấy lệch > 0 và in số dòng lệch.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

const GOC = fileURLToPath(new URL("../../../", import.meta.url));

export function khoiLamTuoiDbThu(sh) {
  const m = /-c "(DO \\\$\\\$ BEGIN[\s\S]*?lam_tuoi_offer_registry_link\(\); END IF; END \\\$\\\$)"/.exec(sh);
  return m ? m[1].replace(/\\\$/g, "$") : null;
}

async function soDo(c) {
  const [k] = (await c.query(`SELECT relkind FROM pg_class WHERE oid = to_regclass('public.offer_registry_link')`)).rows;
  const [d] = (await c.query(`SELECT (SELECT count(*) FROM offer_registry_link)::int AS bang, (SELECT count(*) FROM v_offer_registry_link)::int AS view,
      (SELECT count(*) FROM (SELECT * FROM offer_registry_link EXCEPT SELECT * FROM v_offer_registry_link) a)::int AS thua,
      (SELECT count(*) FROM (SELECT * FROM v_offer_registry_link EXCEPT SELECT * FROM offer_registry_link) a)::int AS thieu`)).rows;
  return { relkind: k?.relkind ?? null, ...d };
}
const in1 = (nhan, s) => console.log(`${nhan}: relkind ${s.relkind} · bảng ${s.bang} · view ${s.view} · lệch ${s.thua}+${s.thieu}`);
const dat = (s) => s.relkind === "r" && s.thua === 0 && s.thieu === 0;

async function main() {
  const pg = createRequire(GOC + "pipeline/package.json")("pg");
  const c = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await c.connect();
  const { rows: [{ db }] } = await c.query("SELECT current_database() AS db");
  if (!/^oneinvest_suite_[a-z0-9_]+$/.test(db)) throw new Error(`DB đích ${db} không phải DB lượt`);
  const { apGanTin } = await import(pathToFileURL(GOC + "pipeline/lib/gan-tin-tinh-san.mjs").href);
  let rc = 0;
  try {
    if (process.argv.includes("--ap") || process.argv.includes("--buoc-db-thu")) await apGanTin(c);
    const s = await soDo(c);
    in1(`${db} sau dựng`, s);
    if (!dat(s)) rc = 1;
    if (process.argv.includes("--buoc-db-thu")) {
      const khoi = khoiLamTuoiDbThu(readFileSync(GOC + "db/db-thu.sh", "utf8"));
      if (!khoi) { console.log("FAIL không rút được khối làm tươi trong db/db-thu.sh"); return 1; }
      const cay = async () => {
        const [o] = (await c.query(`SELECT offer_id FROM offer_registry_link WHERE muc IS NOT NULL ORDER BY offer_id LIMIT 1`)).rows;
        await c.query(`UPDATE sale_offer_records SET retired_at = now() WHERE offer_id = $1`, [o.offer_id]);
        return o.offer_id;
      };
      const o1 = await cay();
      await c.query(khoi);
      const s1 = await soDo(c);
      in1(`cấy đổi (${o1} nghỉ) rồi chạy khối làm tươi của db-thu.sh`, s1);
      if (!dat(s1)) rc = 1;
      const o2 = await cay();
      const s2 = await soDo(c);
      in1(`chiều đỏ: cấy đổi (${o2} nghỉ), BỎ khối làm tươi`, s2);
      if (s2.thua + s2.thieu === 0) { console.log("FAIL chiều đỏ không thấy lệch — phép đo không phân biệt được bước làm tươi"); rc = 1; }
      else console.log(`ok   chiều đỏ thấy ${s2.thua + s2.thieu} dòng lệch khi bỏ khối làm tươi`);
    }
  } finally { await c.end(); }
  return rc;
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) main().then((rc) => process.exit(rc), (e) => { console.error(e); process.exit(1); });
