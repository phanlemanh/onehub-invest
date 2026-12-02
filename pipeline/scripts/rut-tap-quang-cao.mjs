#!/usr/bin/env node
// GT8 (ro-quang-cao-ngoai-so-tin) Task 1 — rút tập quảng cáo cho thước AC-2 theo Hỏi-1 (sổ d-11).
// Tiêu chí ĐỘC LẬP với luật nhãn: bản chữ S03 khác nhau có từ hai cụm giá (khuôn số + tỷ/triệu), xếp theo băm chữ
// kèm hạt giống cố định, lấy N bản đầu. Không gọi nhanBaiS03 hay luật nào của transform để chọn.
// Chỉ đọc DB. Đầu ra chứa chữ bài → CHỈ ghi vào research-local/ (gitignored); kho chỉ giữ băm (do-nhan-bai-audit --ghim).
//
//   node pipeline/scripts/rut-tap-quang-cao.mjs --ra research-local/gt8-tap-quang-cao/tap.json [--n 50] [--hat gt8-qc-20261201]
import fs from "node:fs";
import path from "node:path";
import pg from "pg";

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const RA = arg("--ra");
const N = Number(arg("--n", "50"));
const HAT = arg("--hat", "gt8-qc-20261201");
if (!RA || !RA.includes("research-local")) { console.error("rut-tap-quang-cao: --ra phải nằm trong research-local/ (chữ bài không vào kho)"); process.exit(2); }

// Cụm giá: số (có thể có . , ) theo sau bởi tỷ/tỉ/ty/triệu/tr; chuẩn hoá về tỷ để đếm cụm KHÁC nhau.
const KHUON_GIA = /(\d+(?:[.,]\d+)?)\s*(tỷ|tỉ|ty|triệu|trieu|tr)(?![\p{L}])/giu;
export function cumGia(chu) {
  const s = new Set();
  for (const m of (chu ?? "").normalize("NFKC").matchAll(KHUON_GIA)) {
    const so = Number(m[1].replace(",", "."));
    if (!Number.isFinite(so) || so <= 0) continue;
    const ty = /^t(ỷ|ỉ|y)$/i.test(m[2]) ? so : so / 1000;
    s.add(Math.round(ty * 1000) / 1000);
  }
  return s.size;
}

const c = new pg.Client({ connectionString: process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest" });
await c.connect();
const { rows } = await c.query(
  `SELECT md5(text) AS id, text AS chu FROM (SELECT DISTINCT text FROM stg_zalo_posts WHERE text IS NOT NULL AND text <> '') t
    ORDER BY md5(text || $1)`,
  [HAT],
);
await c.end();
const tap = [];
for (const r of rows) { if (cumGia(r.chu) >= 2) tap.push({ id: r.id, chu: r.chu, nhan: null }); if (tap.length >= N) break; }
fs.mkdirSync(path.dirname(RA), { recursive: true });
fs.writeFileSync(RA, JSON.stringify({ hat: HAT, n: tap.length, tieu_chi: "≥2 cụm giá khác nhau, xếp md5(text||hạt)", tap }, null, 1));
console.log(`rut-tap-quang-cao: ${tap.length} bản → ${RA}`);
