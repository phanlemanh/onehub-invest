// do-tach-600.mjs — đo tách thời gian câu 600 theo mốc mã, gọi qua do-tach-600.sh trên bản chép của riêng lượt (GS giao 03/12).
// Mỗi mốc lấy văn bản 600 từ git. Mốc có số mốc S03 thì đo hai bản: nguyên văn và bản bỏ phần số mốc. Mỗi lượt chạy trong giao dịch rồi
// ROLLBACK nên không để lại dòng nào. Thứ tự các bản xoay theo lượt để tải máy rơi đều; in kèm tải máy của từng lượt.
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { loadavg } from "node:os";
import { join } from "node:path";

import { napNhanhBai } from "../../../pipeline/lib/nhanh-bai-s03.mjs";

const GOC = join(import.meta.dirname, "..", "..", "..");
const pg = createRequire(join(GOC, "pipeline/package.json"))("pg");
const DB_URL = process.env.DATABASE_URL ?? "";
if (!/\/oneinvest_suite_[a-z0-9_]+$/.test(DB_URL)) {
  console.error("do-tach-600: chỉ chạy trên DB của riêng lượt oneinvest_suite_*, gọi qua do-tach-600.sh");
  process.exit(2);
}
const LUOT = Number(process.env.DO_TACH_LUOT ?? 5);
const TRAN_GIAY = 600;
const MOC = [
  ["truoc-SM1", "a57563bb3"],
  ["SM1", "31f48fafd"],
  ["ON25", "d982fd923"],
  ["ON26", "2fedfce9e"],
  ["GT8", "8084e277b"],
];

const doc600 = (sha) => execFileSync("git", ["show", `${sha}:pipeline/sql/600_data_flow.sql`], { cwd: GOC, encoding: "utf8", maxBuffer: 1 << 24 });
function thay(s, tu, thanh) {
  const moi = s.replace(tu, thanh);
  if (moi === s) throw new Error(`do-tach-600: khuôn không khớp ${tu}`);
  return moi;
}
/** Bỏ phần số mốc: khoá advisory, các CTE moc_*, khoá milestones (cùng ba khuôn với do-may-thu.mjs). */
function boSoMoc(s) {
  s = thay(s, /^SELECT pg_advisory_xact_lock\(hashtext\('s03-moc-ngay'\)\);\n/m, "");
  s = thay(s, /,\n-- SM1: bốn số mốc[\s\S]*?\n\)\nINSERT INTO data_flow_snapshot/, "\nINSERT INTO data_flow_snapshot");
  return thay(s, /,\n\s*'milestones', \(SELECT items FROM moc_chuoi\)/, "");
}
/** Bỏ BEGIN/COMMIT của tệp: phép đo tự mở giao dịch và ROLLBACK. */
const than = (s) => thay(thay(s, /^BEGIN;$/m, ""), /^COMMIT;$/m, "");

const BAN = [];
for (const [ten, sha] of MOC) {
  const s = doc600(sha);
  BAN.push({ ten, sql: than(s) });
  if (ten !== "truoc-SM1") BAN.push({ ten: `${ten} bỏ số mốc`, sql: than(boSoMoc(s)) });
}
const trungVi = (ds) => [...ds].sort((a, b) => a - b)[Math.floor(ds.length / 2)];
const c = new pg.Client({ connectionString: DB_URL });
await c.connect();
try {
  await c.query(`SET statement_timeout = '${TRAN_GIAY}s'`);
  await napNhanhBai(c); // cờ nhánh bật, nạp một lần cho mọi bản
  const chay = async (sql) => {
    await c.query("BEGIN");
    const t0 = performance.now();
    try {
      await c.query(sql);
      return performance.now() - t0;
    } finally {
      await c.query("ROLLBACK");
    }
  };
  await chay(BAN[0].sql); // làm ấm bộ đệm, không tính
  const dong = [];
  for (let i = 0; i < LUOT; i++) {
    for (let k = 0; k < BAN.length; k++) {
      const b = BAN[(k + i * 2) % BAN.length];
      const tai = loadavg()[0];
      const ms = await chay(b.sql);
      dong.push({ luot: i + 1, ten: b.ten, ms, tai });
      console.log(`lượt ${i + 1} · ${b.ten} · ${(ms / 1000).toFixed(1)} giây · tải ${tai.toFixed(1)}`);
    }
  }
  const tv = Object.fromEntries(BAN.map((b) => [b.ten, trungVi(dong.filter((d) => d.ten === b.ten).map((d) => d.ms)) / 1000]));
  const { rows: [kh] } = await c.query("SELECT version() AS v, (SELECT count(*) FROM stg_zalo_posts)::int AS bai, (SELECT count(*) FROM sale_offer_records)::int AS tin");
  // Kế hoạch thật của bản hiện tại để thấy bước nào tốn giờ.
  await c.query("BEGIN");
  let keHoach;
  try {
    const cau = BAN.find((b) => b.ten === "GT8").sql;
    const i = cau.search(/^WITH$/m);
    if (i < 0) throw new Error("do-tach-600: không thấy câu WITH của 600");
    await c.query(cau.slice(0, i));
    keHoach = (await c.query(`EXPLAIN (ANALYZE, BUFFERS) ${cau.slice(i)}`)).rows.map((r) => r["QUERY PLAN"]).join("\n");
  } finally {
    await c.query("ROLLBACK");
  }
  const md = [
    "# Đo tách thời gian câu 600",
    "",
    `- Thời điểm: ${new Date().toISOString()} · nguồn chép ${process.env.DO_TACH_NGUON ?? "không ghi"} · ${LUOT} lượt mỗi bản, xen kẽ, sau một lượt làm ấm · ${kh.bai} dòng bài, ${kh.tin} tin · ${kh.v.split(" ").slice(0, 2).join(" ")}`,
    "",
    "| Mốc | Trung vị (giây) | Bỏ số mốc (giây) | Phần số mốc (giây) | Tỉ lệ |",
    "|---|---:|---:|---:|---:|",
    ...MOC.map(([t]) => {
      const a = tv[t], b = tv[`${t} bỏ số mốc`];
      return b === undefined ? `| ${t} | ${a.toFixed(1)} | — | — | — |` : `| ${t} | ${a.toFixed(1)} | ${b.toFixed(1)} | ${(a - b).toFixed(1)} | ${(a / b).toFixed(2)} |`;
    }),
    "",
    "| Lượt | Bản | Giây | Tải máy |",
    "|---|---|---:|---:|",
    ...dong.map((d) => `| ${d.luot} | ${d.ten} | ${(d.ms / 1000).toFixed(1)} | ${d.tai.toFixed(1)} |`),
    "",
  ].join("\n");
  const thuMuc = join(GOC, ".acceptance-runs/so-so-tren-man-theo-ngay");
  mkdirSync(thuMuc, { recursive: true });
  writeFileSync(join(thuMuc, "do-tach-600.md"), md);
  writeFileSync(join(thuMuc, "do-tach-600-ke-hoach.txt"), keHoach);
  console.log(`\n${md}`);
} finally {
  await c.end().catch(() => {});
}
