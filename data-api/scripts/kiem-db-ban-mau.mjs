#!/usr/bin/env node
// Check, READ-ONLY, that DATABASE_URL is the sandbox sample database and nothing else: every table of schema `public`
// (outside extension tables) belongs to db/schema.sql, the marker data_api_dataset says 'test', and every data table
// holds exactly the rows seed.sql puts there (tables seed.sql leaves empty hold 0). The four API-client tables
// (api_agreements, api_clients, api_keys, api_usage_daily) are not compared: issuing keys and calling the API write there.
//
// Usage: node scripts/kiem-db-ban-mau.mjs [--ky-vong <file>]     (default scripts/ban-mau-ky-vong.json)
// Output: «ĐẠT <cell>» on stdout, «KHÔNG ĐẠT <cell>: <detail>» on stderr.
// Exit: 0 every cell passes · 1 a cell differs · 2 bad usage or no DATABASE_URL.
// The session is READ ONLY (SET SESSION CHARACTERISTICS AS TRANSACTION READ ONLY): no statement of this check can write.
// Never prints DATABASE_URL, its password or its host.
import { readFileSync, realpathSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";
import { bamTenBang, bangPublic, KY_VONG_MAC_DINH, loiSach } from "./dung-db-ban-mau.mjs";

/** Kết nối mà mọi giao dịch đều chỉ đọc — lệnh soát chỉ dùng kết nối này. */
export async function moKetNoiChiDoc(url) {
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  await client.query("SET SESSION CHARACTERISTICS AS TRANSACTION READ ONLY");
  return client;
}

/** Soát DB theo kỳ vọng; trả ô đạt và ô lệch (mỗi lời lệch gọi tên bảng hay ô). Không dựa vào ràng buộc CHECK của bảng dấu. */
export async function soatDb(client, kv) {
  const dat = [];
  const loi = [];
  const boQua = new Set(kv.bo_qua);
  const rong = new Set(kv.bang_rong);
  const coThat = await bangPublic(client);
  // Mỗi bảng của DB khớp đúng một ô kỳ vọng: theo tên (bảng có dòng) hay theo băm tên (bảng rỗng).
  const canDong = (t) => (t in kv.bang ? kv.bang[t] : rong.has(bamTenBang(t)) ? 0 : undefined);
  const la = coThat.filter((t) => canDong(t) === undefined);
  if (la.length) loi.push(`tập bảng: bảng lạ ${la.join(", ")}`);
  const thieu = Object.keys(kv.bang).filter((t) => !coThat.includes(t));
  const bamCo = new Set(coThat.map(bamTenBang));
  const thieuRong = [...rong].filter((h) => !bamCo.has(h));
  if (thieu.length) loi.push(`tập bảng: thiếu ${thieu.join(", ")}`);
  if (thieuRong.length) loi.push(`tập bảng: thiếu ${thieuRong.length} bảng rỗng (băm ${thieuRong.join(", ")})`);
  if (!la.length && !thieu.length && !thieuRong.length) dat.push(`tập bảng: ${coThat.length} bảng`);

  if (!coThat.includes("data_api_dataset")) loi.push("dấu data_api_dataset: không có bảng");
  else {
    const r = await client.query("SELECT environment FROM data_api_dataset ORDER BY environment");
    const gt = r.rows.map((x) => String(x.environment));
    if (gt.length === 1 && gt[0] === "test") dat.push("dấu data_api_dataset: test");
    else loi.push(`dấu data_api_dataset: ${gt.length ? gt.join(", ") : "không dòng nào"}, cần đúng một dòng test`);
  }

  for (const t of coThat) {
    const n = canDong(t);
    if (boQua.has(t) || n === undefined) continue;
    const r = await client.query(`SELECT count(*)::int AS n FROM public.${pg.escapeIdentifier(t)}`);
    const co = r.rows[0].n;
    if (co === n) dat.push(`số dòng ${t}: ${co}`);
    else loi.push(`số dòng ${t}: ${co}, cần ${n}`);
  }
  return { dat, loi };
}

async function main() {
  const a = process.argv.slice(2);
  const dung = (m) => {
    console.error(`kiem-db-ban-mau: ${m}`);
    process.exit(2);
  };
  for (const x of a) if (x.startsWith("--") && x !== "--ky-vong") dung(`cờ lạ ${x}`);
  const i = a.indexOf("--ky-vong");
  const tep = i >= 0 ? a[i + 1] : KY_VONG_MAC_DINH;
  if (!tep) dung("--ky-vong thiếu tệp");
  const url = process.env.DATABASE_URL;
  if (!url) dung("thiếu DATABASE_URL");
  const kv = JSON.parse(readFileSync(tep, "utf8"));

  let client;
  try {
    client = await moKetNoiChiDoc(url);
    const { dat, loi } = await soatDb(client, kv);
    for (const d of dat) console.log(`ĐẠT ${d}`);
    for (const l of loi) console.error(`KHÔNG ĐẠT ${l}`);
    process.exitCode = loi.length ? 1 : 0;
  } catch (e) {
    console.error(`KHÔNG ĐẠT kết nối: ${loiSach(e, url)}`);
    process.exitCode = 1;
  } finally {
    await client?.end().catch(() => {});
  }
}

// Gọi trực tiếp hay được nhập: so đường THẬT của hai phía. Qua đường tắt (symlink, ví dụ ~/dev/one-invest), argv[1] giữ
// đường tắt còn import.meta.url đã là đường thật — so thẳng thì lệch và lệnh thoát 0 mà không làm gì (PB38 Ngoài-1, AC-10).
if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) await main();
