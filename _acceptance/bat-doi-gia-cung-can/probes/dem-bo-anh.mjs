// GT17 AC-10: đếm bài chỉ có ảnh theo TẬP BĂM TỆP của sổ dấu vết, không dùng khoá gom của mã đang chấm. Chỉ in số đếm và offer_id.
//   dem-bo-anh.mjs <chụp của so-tin.mjs> [--kiem] [--pha doi-bai|bo-nguoi]
// --kiem: thoát 1 khi một bộ ảnh cùng nhãn nằm ở hai tin, một tin mang hai bộ ảnh, có bài ảnh lượt này đọc được mà không ở tin sống nào, có người đăng
// không tra được từ tin, hay số nền bằng 0.
// Sổ dấu vết ghi đè theo bài: bài nay đã ghép vào tin chữ thì không được xét lại và còn dòng «accepted» của lượt trước. Dòng của lượt này là dòng có
// read_at mới nhất (cả lượt một giao dịch). Người của dòng cũ vẫn phải tra được, từ bất kỳ tin sống nào, kể cả tin có chữ.
// --pha doi-bai: trong bản sao của ảnh chụp, dời một bài ảnh sang tin ảnh khác → vế «hai bộ ảnh» phải đỏ, ghim offer_id của tin nhận.
// --pha bo-nguoi: trong bản sao, bỏ mọi bài của một người khỏi các tin → hai vế «bài ảnh» và «người đăng» phải đỏ.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

if (!/\/oneinvest_gt6_[a-z0-9_]+$/.test(process.env.DATABASE_URL ?? "")) { console.error("LỖI: cần DB thử oneinvest_gt6_*"); process.exit(2); }
const [tep, ...co] = process.argv.slice(2), pg = createRequire(`${process.cwd()}/pipeline/`)("pg");
const c = new pg.Client({ connectionString: process.env.DATABASE_URL });
await c.connect();
const R = (await c.query(`SELECT r.post_id, r.label_id::text AS nhan, r.outcome, r.reason, r.file_sha256 AS bam, p.sender_id AS nguoi, p.posted_at,
    r.read_at = max(r.read_at) OVER () AS luot_nay FROM s03_image_post_reads r
  JOIN (SELECT DISTINCT ON (post_id) post_id, sender_id, posted_at FROM stg_zalo_posts ORDER BY post_id, captured_at DESC) p USING (post_id)`)).rows;
const nguoiBai = new Map((await c.query("SELECT DISTINCT ON (post_id) post_id, sender_id FROM stg_zalo_posts ORDER BY post_id, captured_at DESC")).rows.map((r) => [r.post_id, r.sender_id]));
await c.end();

const T = JSON.parse(readFileSync(tep, "utf8")).tin.map(([k, v]) => ({ id: v.offer_id, bai: k.split(",") }));
const boCua = (r) => [...new Set(r.bam ?? [])].sort().join(",") || `khong-bam:${r.post_id}`;
const doc = new Map(R.filter((r) => r.outcome === "accepted").map((r) => [r.post_id, r]));
let phaId = null;
if (co.includes("bo-nguoi")) {
  const bo = [...doc.values()].find((r) => r.luot_nay && r.nguoi)?.nguoi;
  if (!bo) { console.log("ĐỎ: không có người đăng nào để phá"); process.exit(1); }
  for (const t of T) t.bai = t.bai.filter((p) => nguoiBai.get(p) !== bo);
} else if (co.includes("doi-bai")) {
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
const nguoi = new Set([...doc.values()].map((r) => r.nguoi)), coTin = new Set([...tinCua.keys()].map((p) => nguoiBai.get(p))), mat = [...nguoi].filter((n) => !coTin.has(n)).length;
const cu = [...doc.values()].filter((r) => !r.luot_nay).length, roi = [...doc.values()].filter((r) => r.luot_nay && !tinCua.has(r.post_id)).length;
console.log(`  bài ảnh trong tin ${trong.length} · bộ ảnh ${theoBo.size} · tin ảnh ${theoTin.size} · bộ cùng nhãn ở hai tin ${lap.length} (tin dư ${du}) · bộ ở hai tin vì nhãn khác ${nhieu(theoBo).length - new Set(lap.map(([k]) => k.split("|")[0])).size} · ` +
  `tin mang hai bộ ${haiBo.length} · tin nhiều người đăng ${nhieu(nguoiTin).length}, bài của người đăng sau ${baiSau} · bài nhãn xung đột ${R.filter((r) => r.reason === "nhan-xung-dot").length} · ` +
  `người đăng ${nguoi.size}, không tra được từ tin ${mat} · bài lượt này đọc được mà không ở tin sống nào ${roi} · dòng sổ của lượt trước ${cu}${phaId ? ` · phá: dời một bài sang ${phaId}` : ""}`);
if (co.includes("--kiem")) {
  const loi = [];
  if (!trong.length || !theoBo.size || !nguoi.size) loi.push("không có bài ảnh trong tin — phép đếm không có ô dương");
  if (lap.length) loi.push(`${lap.length} bộ ảnh cùng nhãn nằm ở hai tin trở lên, dư ${du} tin (mong 0): ${[...lap[0][1]].slice(0, 3).join(", ")}`);
  if (haiBo.length) loi.push(`${haiBo.length} tin mang hai bộ ảnh (mong 0): ${haiBo.slice(0, 5).join(", ")}`);
  if (roi) loi.push(`${roi} bài ảnh lượt này đọc được mà không ở tin sống nào (mong 0)`);
  if (mat) loi.push(`${mat} người đăng không tra được từ tin (mong 0)`);
  for (const l of loi) console.log(`ĐỎ: ${l}`);
  if (loi.length) process.exitCode = 1; else console.log("  đạt");
}
