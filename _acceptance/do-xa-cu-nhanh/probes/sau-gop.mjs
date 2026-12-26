// HT98, lệnh kiểm sau khi gộp (ap.md mục 5). Chỉ đọc DB: phiên đặt chế độ chỉ đọc.
//   node …/sau-gop.mjs chup --out <tệp>     ngay trước khi kéo main: khu vực của từng bài đang nằm trong một tin S03 sống
//   node …/sau-gop.mjs so --truoc <tệp> --nhat-ky <nhật ký nạp S03>
//                                           sau lượt nạp đầu bằng mã mới: tin nào đổi khu vực thì chạy cả hàm cũ lẫn hàm mới trên chữ
//                                           các bài của nó, với mọi thị trường; hai hàm khác nhau ở một bài thì thoát 1 (lùi)
// Nhật ký phải có một lượt dựng tin mã 0 bắt đầu sau lúc chụp (nới 2 giây vì nhật ký ghi giây tròn); chưa có thì thoát 2, không kết luận.
// Chỉ in số đếm và mã tin. Thoát 0 đạt · 1 hai hàm khác nhau · 2 không đo được.
import { createRequire } from "node:module";
import { readFileSync, writeFileSync } from "node:fs";
import { cu } from "./ham-cu.mjs";
const pg = createRequire(new URL("../../../pipeline/package.json", import.meta.url))("pg");
const [lenh, co, tep, coNk, nhatKy] = process.argv.slice(2);
if (!((lenh === "chup" && co === "--out") || (lenh === "so" && co === "--truoc" && coNk === "--nhat-ky" && nhatKy)) || !tep) { console.error("dùng: chup --out <tệp> | so --truoc <tệp> --nhat-ky <nhật ký nạp>"); process.exit(2); }
const c = new pg.Client({ connectionString: process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest", options: "-c default_transaction_read_only=on" });
let ma = 2;
try {
  await c.connect();
  const nay = (await c.query(`SELECT unnest(post_ids)::text bai, offer_id tin, area_id kv FROM sale_offer_records WHERE source = 'S03' AND retired_at IS NULL ORDER BY 1, 2`)).rows;
  if (!nay.length) throw new Error("không tin S03 nào đang sống");
  if (lenh === "chup") {
    writeFileSync(tep, JSON.stringify({ luc: new Date().toISOString(), dong: nay }), { mode: 0o600 });
    console.log(`chụp ${new Set(nay.map((r) => r.tin)).size} tin, ${nay.length} bài`); ma = 0;
  } else {
    const { luc, dong } = JSON.parse(readFileSync(tep, "utf8"));
    const luot = [...readFileSync(nhatKy, "utf8").matchAll(/^JOB STEP .* bước transform-zalo mã 0 giây (\d+) .*luc (\S+)$/gm)].filter((m) => Date.parse(m[2]) - m[1] * 1000 + 2000 >= Date.parse(luc));
    if (!luot.length) throw new Error(`chưa có lượt dựng tin nào bắt đầu sau lúc chụp ${luc}; chờ lượt nạp kế rồi chạy lại`);
    console.log(`lượt dựng tin mã 0 bắt đầu sau lúc chụp: ${luot.length}`);
    const { matchXaCuCoTienTo: moi } = await import("../../../pipeline/lib/dvhc.mjs");
    const { docBiDanhAnToan, docThiTruongCoXa } = await import("../../../pipeline/lib/osm.mjs");
    const { chuDocS03 } = await import("../../../pipeline/transform-zalo.mjs");
    const sau = new Map(nay.map((r) => [r.bai, r])), doi = new Map(); let roi = 0;
    for (const t of dong) { const s = sau.get(t.bai); if (!s) roi++; if (!s || s.kv !== t.kv) doi.set(t.bai, { tin: t.tin, roi: !s }); }
    const chu = (await c.query(`SELECT DISTINCT ON (post_id) post_id::text bai, text FROM stg_zalo_posts WHERE post_id::text = ANY($1) ORDER BY post_id, captured_at DESC`, [[...doi.keys()]])).rows;
    const bd = await docBiDanhAnToan(c, await docThiTruongCoXa(c)), lech = new Set();
    for (const r of chu) for (const b of bd.values()) { const t = chuDocS03(r.text); if (cu(t, b) !== moi(t, b)) { lech.add(doi.get(r.bai).tin); break; } }
    const tinDoi = new Set([...doi.values()].filter((d) => !d.roi).map((d) => d.tin));
    console.log(`ảnh chụp ${luc}: ${new Set(dong.map((r) => r.tin)).size} tin; ${tinDoi.size} tin đổi khu vực, ${roi} bài không còn trong tin nào; soi ${chu.length} bài bằng cả hai hàm trên ${bd.size} thị trường`);
    console.log(`do hàm mới khác hàm cũ: ${lech.size} tin · do việc khác: ${[...tinDoi].filter((t) => !lech.has(t)).length} tin`);
    if (lech.size) console.log(`LÙI: ${[...lech].slice(0, 20).join(" ")}`);
    if (!bd.size) throw new Error("không có danh sách tên xã cũ, phép soi rỗng");
    ma = lech.size ? 1 : 0;
  }
} catch (e) { console.error(`không đo được: ${e.message}`); ma = 2; } finally { await c.end().catch(() => {}); }
process.exitCode = ma;
