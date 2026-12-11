#!/usr/bin/env node
// ke-thua-chu-dau-tu.mjs — DA15: truyền chủ đầu tư từ dự án, phân khu xuống toà.
//   node pipeline/ke-thua-chu-dau-tu.mjs          chỉ đếm
//   node pipeline/ke-thua-chu-dau-tu.mjs --ghi    rút dòng cũ, ghi dòng mới
// Chỉ chạy với DB của máy này; đích ngoài máy thì thoát 2 trước khi nối. Chưa vào chuỗi chạy đêm (DA16 đặt lịch).
import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import pg from "pg";
import { kiemDich, thamSoTuUrl } from "./lib/danh-ba-vat-the.mjs";
import { chay } from "./lib/ke-thua-chu-dau-tu.mjs";

export async function main(argv = process.argv.slice(2)) {
  const la = argv.filter((a) => a !== "--ghi");
  if (la.length) { console.error(`ke-thua-chu-dau-tu: tham số lạ ${la.join(" ")}`); return 2; }
  const url = process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest";
  const dich = kiemDich(thamSoTuUrl(url), { dbThat: true });
  if (!dich.ok) { console.error(`ke-thua-chu-dau-tu: ${dich.ly_do}`); return 2; }
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  try {
    const kq = await chay({ client, ghi: argv.includes("--ghi") });
    console.log(JSON.stringify({ ...kq, lech: kq.lech.length, mauThuan: kq.mauThuan.length }));
    for (const k of kq.mauThuan) console.log(`mâu thuẫn: ${k}`);
    return 0;
  } finally {
    await client.end();
  }
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = await main();
