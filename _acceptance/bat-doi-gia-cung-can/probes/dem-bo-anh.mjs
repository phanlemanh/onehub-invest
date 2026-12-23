// GT17 AC-10: đếm bài chỉ có ảnh theo TẬP BĂM TỆP của sổ dấu vết, không dùng khoá gom của mã đang chấm. Chỉ in số đếm và offer_id.
//   dem-bo-anh.mjs <chụp của so-tin.mjs> [--kiem] [--pha doi-bai]
// --kiem: thoát 1 khi một bộ ảnh cùng nhãn nằm ở hai tin, một tin mang hai bộ ảnh, có người đăng không tra được từ tin, hay số nền bằng 0.
// --pha doi-bai: trong bản sao của ảnh chụp, dời một bài ảnh sang tin ảnh khác → vế «hai bộ ảnh» phải đỏ, ghim offer_id của tin nhận.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

if (!/\/oneinvest_gt6_[a-z0-9_]+$/.test(process.env.DATABASE_URL ?? "")) { console.error("LỖI: cần DB thử oneinvest_gt6_*"); process.exit(2); }
const [tep, ...co] = process.argv.slice(2), pg = createRequire(`${process.cwd()}/pipeline/`)("pg");
const c = new pg.Client({ connectionString: process.env.DATABASE_URL });
await c.connect();
const R = (await c.query(`SELECT r.post_id, r.label_id::text AS nhan, r.outcome, r.reason, r.file_sha256 AS bam, p.sender_id AS nguoi, p.posted_at FROM s03_image_post_reads r
  JOIN (SELECT DISTINCT ON (post_id) post_id, sender_id, posted_at FROM stg_zalo_posts ORDER BY post_id, captured_at DESC) p USING (post_id)`)).rows;
await c.end();

const T = JSON.parse(readFileSync(tep, "utf8")).tin.map(([k, v]) => ({ id: v.offer_id, bai: k.split(",") }));
const boCua = (r) => [...new Set(r.bam ?? [])].sort().join(",") || `khong-bam:${r.post_id}`;
const doc = new Map(R.filter((r) => r.outcome === "accepted").map((r) => [r.post_id, r]));
let phaId = null;
if (co.includes("--pha")) {
  const anh = T.filter((t) => t.bai.every((p) => doc.has(p))), cho = anh.find((t) => t.bai.length > 1);
  const nhan = cho && anh.find((t) => t !== cho && boCua(doc.get(t.bai[0])) !== boCua(doc.get(cho.bai[0])));
  if (!nhan) { console.log("ĐỎ: không có hai tin ảnh khác bộ để phá"); process.exit(1); }
  nhan.bai.push(cho.bai.pop()); phaId = nhan.id;
}
const tinCua = new Map(T.flatMap((t) => t.bai.map((p) => [p, t.id])));
const trong = [...doc.values()].filter((r) => tinCua.has(r.post_id));
const gom = (khoa, gt) => { const m = new Map(); for (const r of trong) m.set(khoa(r), (m.get(khoa(r)) ?? new Set()).add(gt(r))); return m; };
const theoBo = gom(boCua, (r) => tinCua.get(r.post_id)), theoBoNhan = gom((r) => `${boCua(r)}|${r.nhan}`, (r) => tinCua.get(r.post_id)), theoTin = gom((r) => tinCua.get(r.post_id), boCua);
const nguoiTin = gom((r) => tinCua.get(r.post_id), (r) => r.nguoi), nhieu = (m) => [...m].filter(([, s]) => s.size > 1);
const lap = nhieu(theoBoNhan), du = lap.reduce((n, [, s]) => n + s.size - 1, 0), haiBo = nhieu(theoTin).map(([k]) => k).sort((a, b) => (b === phaId) - (a === phaId));
const baiSau = [...theoTin.keys()].reduce((n, k) => { const ds = trong.filter((r) => nguoiTin.get(k).size > 1 && tinCua.get(r.post_id) === k).sort((a, b) => a.posted_at - b.posted_at); return n + ds.filter((r) => r.nguoi !== ds[0].nguoi).length; }, 0);
const nguoi = new Set([...doc.values()].map((r) => r.nguoi)), mat = [...nguoi].filter((n) => !trong.some((r) => r.nguoi === n)).length;
console.log(`  bài ảnh trong tin ${trong.length} · bộ ảnh ${theoBo.size} · tin ảnh ${theoTin.size} · bộ cùng nhãn ở hai tin ${lap.length} (tin dư ${du}) · bộ ở hai tin vì nhãn khác ${nhieu(theoBo).length - new Set(lap.map(([k]) => k.split("|")[0])).size} · ` +
  `tin mang hai bộ ${haiBo.length} · tin nhiều người đăng ${nhieu(nguoiTin).length}, bài của người đăng sau ${baiSau} · bài nhãn xung đột ${R.filter((r) => r.reason === "nhan-xung-dot").length} · ` +
  `người đăng ${nguoi.size}, không tra được từ tin ${mat}${phaId ? ` · phá: dời một bài sang ${phaId}` : ""}`);
if (co.includes("--kiem")) {
  const loi = [];
  if (!trong.length || !theoBo.size || !nguoi.size) loi.push("không có bài ảnh trong tin — phép đếm không có ô dương");
  if (lap.length) loi.push(`${lap.length} bộ ảnh cùng nhãn nằm ở hai tin trở lên, dư ${du} tin (mong 0): ${[...lap[0][1]].slice(0, 3).join(", ")}`);
  if (haiBo.length) loi.push(`${haiBo.length} tin mang hai bộ ảnh (mong 0): ${haiBo.slice(0, 5).join(", ")}`);
  if (mat) loi.push(`${mat} người đăng không tra được từ tin (mong 0)`);
  for (const l of loi) console.log(`ĐỎ: ${l}`);
  if (loi.length) process.exitCode = 1; else console.log("  đạt");
}
