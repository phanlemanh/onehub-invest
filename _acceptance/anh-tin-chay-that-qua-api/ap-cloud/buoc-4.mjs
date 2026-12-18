#!/usr/bin/env node
// PB40 anh-tin-chay-that-qua-api — bước 4: sync tự chép `media_public` lên cloud sau lượt đủ 3b. Lệnh này CHỈ ĐỌC (máy thu: giao
// dịch READ ONLY; cloud: Management API trong BEGIN READ ONLY … ROLLBACK; nhật ký sync tại máy). Không ghi gì, không đổi sync.
//
//   node buoc-4.mjs kiem-sau
//     1. lượt sync đầu tiên BẮT ĐẦU sau giờ cuối của lượt đủ (luot-3b.json `den`) đã xong, có «leak gate PASS»; in số phút từ giờ
//        cuối lượt đủ tới lúc sync xong (AC-6: ≤ 15 phút);
//     2. số dòng media_public trên cloud = số dòng máy thu thuộc tin sống (sync chép theo khoá ngoại tới sale_offers);
//     3. mọi media_key, object_key trên cloud đúng khuôn của sync (22 ký tự, object_key thêm .webp);
//     4. 0 ô trên cloud chứa host nguồn — danh sách host đọc LÚC CHẠY từ media.media_url của máy thu, không in ra (tên miền nguồn
//        thật là tầng A); lệch thì in bảng, cột, media_key của dòng.
import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const DIR = dirname(fileURLToPath(import.meta.url));
const ROOT = join(DIR, "../../..");
const REF = "smqpqiigzulwpmrsrhci";
export const TEP_LOG_SYNC = join(homedir(), "dev/onehub-invest/pipeline/logs/cloud-sync.log");
export const KHUON = { media_key: /^[A-Za-z0-9_-]{22}$/, object_key: /^[A-Za-z0-9_-]{22}\.webp$/ };
const COT = ["media_key", "originating_system_name", "resource_record_key", "object_key"];
export const TRAN_PHUT = 15;

/** Giờ bắt đầu (UTC) suy từ run_id của sync «YYYYMMDDHHMMSS-xxxxxx». */
export function batDauRun(runId) {
  const m = /^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})-/.exec(runId);
  return m ? new Date(`${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}Z`) : null;
}

/** Lượt sync đầu tiên bắt đầu từ `sau` trở đi, đọc từ các dòng «sync xong» của nhật ký. Không có → null. */
export function luotSyncSau(logText, sau) {
  const t0 = new Date(sau);
  for (const dong of logText.split("\n")) {
    const m = /^sync xong (\S+) \(run (\S+)\):(.*)$/.exec(dong);
    if (!m) continue;
    const bd = batDauRun(m[2]);
    if (bd && bd >= t0) return { run: m[2], xong: m[1], bat_dau: bd.toISOString(), leak_pass: /leak gate PASS/.test(m[3]) };
  }
  return null;
}

/** Soát các dòng cloud: khuôn khoá + host nguồn. Trả danh sách lỗi (không chứa host). */
export function soatDong(dong, host) {
  const loi = [];
  const ha = host.map((h) => h.toLowerCase()).filter(Boolean);
  for (const r of dong) {
    for (const [cot, re] of Object.entries(KHUON)) if (!re.test(String(r[cot] ?? ""))) loi.push(`media_public.${cot} sai khuôn ở dòng ${r.media_key}`);
    for (const cot of COT) {
      const v = String(r[cot] ?? "").toLowerCase();
      if (ha.some((h) => v.includes(h))) loi.push(`media_public.${cot} mang host nguồn ở dòng ${r.media_key}`);
    }
  }
  return loi;
}

async function mgmt(sql) {
  const env = readFileSync(join(homedir(), ".oneinvest/cloud.env"), "utf8");
  const token = env.match(/SUPABASE_MGMT_TOKEN=(\S+)/)?.[1];
  if (!token) throw new Error("thiếu SUPABASE_MGMT_TOKEN trong ~/.oneinvest/cloud.env");
  const res = await fetch(`https://api.supabase.com/v1/projects/${REF}/database/query`, {
    method: "POST", headers: { Authorization: `Bearer ${token}`, "content-type": "application/json" }, body: JSON.stringify({ query: sql }),
  });
  const body = await res.text();
  if (!res.ok) throw new Error(`mgmt ${res.status}: ${body.slice(0, 200)}`);
  return JSON.parse(body);
}

async function mayThu() {
  const { createRequire } = await import("node:module");
  const pg = createRequire(join(ROOT, "pipeline/package.json"))("pg");
  const c = new pg.Client({ connectionString: process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest" });
  await c.connect();
  try {
    await c.query("BEGIN READ ONLY");
    const so = (await c.query(`SELECT count(*)::int AS n FROM media_public p WHERE EXISTS (SELECT 1 FROM sale_offers o WHERE o.offer_id = p.resource_record_key)`)).rows[0].n;
    const host = (await c.query(`SELECT DISTINCT lower(substring(media_url FROM '^[a-zA-Z]+://([^/:?#]+)')) AS h FROM media WHERE media_url ~ '^[a-zA-Z]+://'`)).rows.map((r) => r.h).filter(Boolean);
    await c.query("ROLLBACK");
    return { so, host };
  } finally { await c.end(); }
}

const docCloud = async () => (await mgmt(`BEGIN READ ONLY;\nSELECT coalesce(json_agg(json_build_object(${COT.map((c) => `'${c}', ${c}`).join(", ")})), '[]') AS r FROM media_public;\nROLLBACK;`))[0].r;

/** Đường lệnh; `d` tiêm được cho test. Trả mã thoát. */
export async function chay(argv, d = {}) {
  const log = d.log ?? console.log;
  if (argv[0] !== "kiem-sau") { log("dùng: buoc-4.mjs kiem-sau"); return 2; }
  const luot = d.luot ?? (existsSync(join(DIR, "luot-3b.json")) ? JSON.parse(readFileSync(join(DIR, "luot-3b.json"), "utf8")) : null);
  if (!luot?.den) { log("kiem-sau: chưa có luot-3b.json có giờ cuối (lượt đủ chưa xong)"); return 1; }
  const s = luotSyncSau(d.logSync ?? readFileSync(TEP_LOG_SYNC, "utf8"), luot.den);
  if (!s) { log(`kiem-sau: chưa có lượt sync nào bắt đầu sau ${luot.den}`); return 1; }
  const phut = (new Date(s.xong) - new Date(luot.den)) / 60000;
  const loi = [];
  if (!s.leak_pass) loi.push(`lượt sync ${s.run} không có «leak gate PASS»`);
  if (phut > TRAN_PHUT) loi.push(`sync xong sau ${phut.toFixed(1)} phút > ${TRAN_PHUT}`);
  const mt = await (d.mayThu ?? mayThu)();
  const cloud = await (d.docCloud ?? docCloud)();
  if (cloud.length !== mt.so) loi.push(`số dòng lệch: cloud ${cloud.length}, máy thu ${mt.so}`);
  if (!mt.host.length) loi.push("không đọc được host nguồn nào từ máy thu — không soát được");
  loi.push(...soatDong(cloud, mt.host));
  log(`kiem-sau: sync ${s.run} xong ${s.xong} (${phut.toFixed(1)} phút sau lượt đủ) · cloud ${cloud.length} dòng · máy thu ${mt.so} · soát ${mt.host.length} host nguồn`);
  for (const l of loi.slice(0, 20)) log(`ĐỎ  ${l}`);
  if (loi.length > 20) log(`… thêm ${loi.length - 20} lỗi`);
  log(loi.length ? `kiểm sau: ĐỎ (${loi.length})` : "kiểm sau: đạt");
  return loi.length ? 1 : 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  chay(process.argv.slice(2)).then((m) => { process.exitCode = m; }, (e) => { console.error(`buoc-4: ${e.message}`); process.exitCode = 1; });
}
