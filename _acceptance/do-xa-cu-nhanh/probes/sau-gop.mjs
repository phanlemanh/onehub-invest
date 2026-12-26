// HT98, lệnh kiểm sau khi gộp (ap.md mục 5). Chỉ đọc DB: phiên đặt chế độ chỉ đọc.
//   node …/sau-gop.mjs chup --out <tệp>     ngay trước khi kéo main: khu vực của từng bài đang nằm trong một tin S03 sống
//   node …/sau-gop.mjs so --truoc <tệp> --nhat-ky <nhật ký nạp S03, nhiều tệp cách nhau dấu phẩy> --ma <pipeline/lib/dvhc.mjs của checkout mà bộ nạp chạy>
//                                           sau lượt nạp đầu bằng mã mới: chạy cả hàm cũ lẫn hàm đang chạy thật (--ma) trên chữ của mọi bài
//                                           thuộc tin đổi khu vực, bài rời tin và bài mới, với mọi thị trường; khác nhau ở một bài thì thoát 1 (lùi)
// Chỉ kết luận khi có một lượt dựng tin mã 0 bắt đầu SAU lúc mã mới về máy. Giờ mã về là giờ sửa tệp --ma: git chỉ ghi tệp khi nội dung đổi. Lượt
// bắt đầu giữa lúc chụp và lúc kéo main đã nạp mã cũ nên không tính. Nhật ký ghi giây tròn: trừ 2 giây, thà chờ thêm một lượt còn hơn nhận nhầm.
// Chỉ in số đếm và mã tin. Thoát 0 đạt · 1 hai hàm khác nhau · 2 không đo được.
import { createRequire } from "node:module";
import { readFileSync, statSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { BAN_CU, cu } from "./ham-cu.mjs";
const pg = createRequire(new URL("../../../pipeline/package.json", import.meta.url))("pg");
const [lenh, ...doiSo] = process.argv.slice(2), co = {};
for (let i = 0; i < doiSo.length; i += 2) co[doiSo[i]] = doiSo[i + 1];
const can = { chup: ["--out"], so: ["--truoc", "--nhat-ky", "--ma"] }[lenh];
if (!can || Object.keys(co).length !== can.length || can.some((k) => !co[k])) { console.error("dùng: chup --out <tệp> | so --truoc <tệp> --nhat-ky <nhật ký nạp> --ma <pipeline/lib/dvhc.mjs đang chạy>"); process.exit(2); }
const c = new pg.Client({ connectionString: process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest", options: "-c default_transaction_read_only=on" });
const gon = (x) => x.replace(/\s+/g, " ").replace(/^export /, "");
let ma = 2;
try {
  await c.connect();
  const nay = (await c.query(`SELECT unnest(post_ids)::text bai, offer_id tin, area_id kv FROM sale_offer_records WHERE source = 'S03' AND retired_at IS NULL ORDER BY 1, 2`)).rows;
  if (!nay.length) throw new Error("không tin S03 nào đang sống");
  if (lenh === "chup") {
    writeFileSync(co["--out"], JSON.stringify({ luc: new Date().toISOString(), dong: nay }), { mode: 0o600, flag: "wx" }); // tệp đã có thì dừng: chụp lại sau khi kéo main là mất mốc trước
    console.log(`chụp ${new Set(nay.map((r) => r.tin)).size} tin, ${nay.length} bài`); ma = 0;
  } else {
    const { luc, dong } = JSON.parse(readFileSync(co["--truoc"], "utf8")), tepMa = resolve(co["--ma"]), veMay = statSync(tepMa).mtimeMs;
    const { matchXaCuCoTienTo: moi } = await import(pathToFileURL(tepMa).href);
    if (gon(moi.toString()) === gon(BAN_CU)) throw new Error("tệp --ma còn hàm cũ, main chưa được kéo về");
    if (Date.parse(luc) > veMay) throw new Error(`ảnh chụp lấy lúc ${luc}, sau khi mã mới đã về máy; không còn mốc trước để so`);
    const nhatKy = co["--nhat-ky"].split(",").map((f) => readFileSync(f, "utf8")).join("\n");
    const luot = [...nhatKy.matchAll(/^JOB STEP .* bước transform-zalo mã 0 giây (\d+) .*luc (\S+)$/gm)].filter((m) => Date.parse(m[2]) - m[1] * 1000 - 2000 >= veMay);
    if (!luot.length) throw new Error(`chưa có lượt dựng tin nào bắt đầu sau lúc mã mới về máy ${new Date(veMay).toISOString()}; chờ lượt nạp kế rồi chạy lại`);
    console.log(`lượt dựng tin mã 0 bắt đầu sau lúc mã mới về máy: ${luot.length}`);
    const { docBiDanhAnToan, docThiTruongCoXa } = await import("../../../pipeline/lib/osm.mjs");
    const { chuDocS03 } = await import("../../../pipeline/transform-zalo.mjs");
    // Một bài có thể nằm ở nhiều tin: gom theo bài, so tập khu vực của bài và khu vực của từng cặp bài, tin.
    const gom = (ds) => { const m = new Map(); for (const r of ds) (m.get(r.bai) ?? m.set(r.bai, new Map()).get(r.bai)).set(r.tin, r.kv); return m; };
    const tap = (m) => JSON.stringify([...new Set(m.values())].sort()), truoc = gom(dong), sau = gom(nay), tinDoi = new Set(), soi = new Set();
    let roi = 0, vao = 0;
    for (const [b, t] of truoc) { const s = sau.get(b); if (!s) { roi++; soi.add(b); } else if (tap(s) !== tap(t) || [...t].some(([tin, kv]) => s.has(tin) && s.get(tin) !== kv)) for (const tin of s.keys()) tinDoi.add(tin); }
    for (const b of sau.keys()) if (!truoc.has(b)) { vao++; soi.add(b); }
    for (const r of nay) if (tinDoi.has(r.tin)) soi.add(r.bai);
    // Soi thêm mọi bài thu sau lúc chụp, kể cả bài không thành tin: chữ mới, chưa lượt đo nào trước khi gộp chạy qua.
    const chu = (await c.query(`SELECT DISTINCT ON (post_id) post_id::text bai, text FROM stg_zalo_posts WHERE post_id::text = ANY($1) OR captured_at >= $2 ORDER BY post_id, captured_at DESC`, [[...soi], luc])).rows;
    const bd = await docBiDanhAnToan(c, await docThiTruongCoXa(c)), lech = new Set();
    if (!bd.size) throw new Error("không có danh sách tên xã cũ, phép soi rỗng");
    const coChu = new Set(chu.map((r) => r.bai)), matChu = [...soi].filter((b) => !sau.has(b) && !coChu.has(b)).length, thieu = [...soi].filter((b) => sau.has(b) && !coChu.has(b)).length;
    if (thieu) throw new Error(`${thieu} bài đang ở trong tin phải soi mà không còn dòng thu`);
    for (const r of chu) { const t = chuDocS03(r.text); for (const b of bd.values()) if (cu(t, b) !== moi(t, b)) { for (const tin of (sau.get(r.bai) ?? truoc.get(r.bai) ?? new Map([[`bài ${r.bai}`, null]])).keys()) lech.add(tin); break; } }
    console.log(`ảnh chụp ${luc}: ${new Set(dong.map((r) => r.tin)).size} tin; ${tinDoi.size} tin đổi khu vực, ${roi} bài không còn trong tin nào${matChu ? ` (${matChu} bài không còn dòng thu nên không soi được)` : ""}, ${vao} bài mới vào tin; soi ${chu.length} bài bằng cả hai hàm trên ${bd.size} thị trường`);
    console.log(`do hàm mới khác hàm cũ: ${lech.size} tin · do việc khác: ${[...tinDoi].filter((t) => !lech.has(t)).length} tin`);
    if (lech.size) console.log(`LÙI: ${[...lech].slice(0, 20).join(" ")}`);
    ma = lech.size ? 1 : 0;
  }
} catch (e) { console.error(`không đo được: ${e.message}`); ma = 2; } finally { await c.end().catch(() => {}); }
process.exitCode = ma;
