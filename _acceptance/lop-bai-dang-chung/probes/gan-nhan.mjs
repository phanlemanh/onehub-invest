// gan-nhan.mjs — E7 (AC-6): dựng và soát lát gắn nhãn trên DB thử oneinvest_gt2_*. Chỉ in số và item_id. Rào main theo argv[1].
//   node gan-nhan.mjs dung                 lát mới gt2-moi (30 bài chữ có ảnh ghép, chưa ghép; tới 10 lần đăng album khi bản chép
//                                          có khoá album) + lát cũ gt2-cu (ghep khuôn trước GT2)
// Lớp dựng như label-ghep: bài kèm khoá album (kemAlbum + docAlbum) — vòng 3, REJECT vòng 2 (AC-6: probe dựng lớp thiếu album).
//   node gan-nhan.mjs kiem-lop gt2-moi      mọi ghep khác null mang luat lan-dang@1 + cach; cụm bằng lớp
//   node gan-nhan.mjs bam <lát> <tệp>       chụp cột ghep của lát ra tệp
//   node gan-nhan.mjs so <lát> <tệp>        so phần cụm của cột ghep với ảnh chụp; khác thì thoát 1, in item_id đầu tiên
import { readFileSync, realpathSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const GOC = join(dirname(fileURLToPath(import.meta.url)), "../../..");
const nap = (p) => import(pathToFileURL(join(GOC, p)).href);

async function moi() {
  const url = process.env.DATABASE_URL ?? "";
  const ten = url.split("/").pop()?.split("?")[0] ?? "";
  if (!/^oneinvest_gt2_[a-z0-9_]+$/.test(ten)) throw new Error(`DATABASE_URL phải trỏ DB thử oneinvest_gt2_* (đang: localhost:5433/${ten || "?"})`);
  const pg = createRequire(join(GOC, "pipeline/package.json"))("pg");
  const c = new pg.Client({ connectionString: url });
  await c.connect();
  await c.query("SET statement_timeout = '600s'");
  return c;
}
/** Bài S03 kèm khoá album, đúng như label-ghep.mjs dựng lớp. */
async function baiCoAlbum(c) {
  const { loadStgPosts } = await nap("pipeline/lib/test-posts.mjs");
  const { docAlbum, kemAlbum } = await nap("pipeline/lib/lan-dang.mjs");
  const { posts } = await loadStgPosts(c, "zalo");
  return kemAlbum(posts, await docAlbum(c));
}
// Phần cụm của ghep: dấu trùng (trung_voi, khu_trung, an_tay) do nhomTrung thêm cả khi giữ cụm cũ — không phải ghép lại.
const cum = (g) => (g ? { chu_ref: g.chu_ref ?? null, anh_refs: g.anh_refs ?? null, so_chu_gan: g.so_chu_gan ?? null, cach: g.cach ?? null, luat: g.luat ?? null } : null);
const dongLat = async (c, lat) => (await c.query(`SELECT item_id::text, ref_id, ghep FROM eval_label_items WHERE lat = $1 ORDER BY item_id`, [lat])).rows;

async function dung(c) {
  const { lanDang } = await nap("pipeline/lib/lan-dang.mjs");
  const { textHash } = await nap("pipeline/lib/eval-labels.mjs");
  const posts = await baiCoAlbum(c);
  const theoId = new Map(posts.map((p) => [p.post_id, p]));
  const coChu = [...lanDang(posts).lan.values()].filter((l) => l.chu_ref).sort((x, y) => x.chu_ref.localeCompare(y.chu_ref));
  // Tới 10 lần đăng album đứng đầu lát mới, để E7 so cả cụm album với lớp; còn lại theo thứ tự mã bài.
  const album = coChu.filter((l) => l.cach === "album").slice(0, 10).map((l) => l.chu_ref);
  const chu = [...album, ...coChu.map((l) => l.chu_ref).filter((id) => !album.includes(id))];
  const them = async (lat, ids, ghep) => {
    let n = 0;
    for (const id of ids) {
      const r = await c.query(
        `INSERT INTO eval_label_items (lat, source_code, ref_id, text_hash, split, seed, ghep) VALUES ($1, 'S03', $2, $3, 'dev', 'gt2', $4::jsonb)
         ON CONFLICT DO NOTHING`, [lat, id, textHash(theoId.get(id).text), ghep ? JSON.stringify(ghep(id)) : null]);
      n += r.rowCount;
    }
    return n;
  };
  await c.query(`DELETE FROM eval_label_items WHERE lat IN ('gt2-moi', 'gt2-cu')`);
  const a = await them("gt2-moi", chu.slice(0, 30), null);
  // Lát cũ: khuôn ghep trước GT2 (không cach, không luat), cụm cố ý khác lớp để thấy được nếu bị ghi lại.
  // Vòng 6 (phát hiện E10 vòng 5: lát cũ không có ảnh album nào): tới 3 lần đăng album (≥ 2 ảnh) ngoài lát mới đứng đầu lát cũ,
  // ghep giữ ảnh album trừ ảnh đầu (khác lớp); thẻ còn lại chỉ bài chữ như trước.
  const lanTheo = new Map(coChu.map((l) => [l.chu_ref, l]));
  const conLai = chu.slice(30);
  const albumCu = conLai.filter((id) => lanTheo.get(id).cach === "album" && lanTheo.get(id).anh_refs.length >= 2).slice(0, 3);
  const cu = [...albumCu, ...conLai.filter((id) => !albumCu.includes(id)).slice(0, 10 - albumCu.length)];
  const b = await them("gt2-cu", cu, (id) => ({ chu_ref: id, anh_refs: albumCu.includes(id) ? lanTheo.get(id).anh_refs.slice(1) : [], so_chu_gan: 0, trung_voi: null }));
  console.log(`  dựng lát: gt2-moi ${a} thẻ (${album.length} lần đăng album) · gt2-cu ${b} thẻ (${albumCu.length} lần đăng album) (từ ${chu.length} lần đăng có bài chữ)`);
  if (a === 0 || b === 0) process.exit(1);
}

async function kiemLop(c, lat) {
  const { lanDang } = await nap("pipeline/lib/lan-dang.mjs");
  const { lan, theoBai } = lanDang(await baiCoAlbum(c));
  let so = 0, lech = 0, dau = null, album = 0;
  for (const r of await dongLat(c, lat)) {
    if (!r.ghep) continue;
    so += 1;
    if (r.ghep.cach === "album") album += 1;
    const l = lan.get(theoBai.get(r.ref_id)?.lan_id);
    // Vòng 5 (REJECT vòng 4: chỉ kiểm khoá cach có mặt): cach của thẻ phải bằng cach của lần đăng trong lớp.
    const ok = r.ghep.luat === "lan-dang@1" && "cach" in r.ghep && l && r.ghep.chu_ref === l.chu_ref
      && JSON.stringify(r.ghep.anh_refs) === JSON.stringify(l.anh_refs) && (r.ghep.cach ?? null) === (l.cach ?? null);
    if (!ok) { lech += 1; dau ??= r.item_id; }
  }
  console.log(`  ${lat}: ${so} thẻ có ghép (${album} thẻ album) · lệch lớp hay thiếu luat/cach ${lech}${dau ? ` · item_id đầu ${dau}` : ""}`);
  // Bản chép có lần đăng album mà lát không có thẻ album nào: phép đo không phủ album — đỏ.
  const coAlbum = [...lan.values()].some((l) => l.cach === "album");
  if (coAlbum && !album) console.log("  ĐỎ: lớp có lần đăng album mà lát không có thẻ album nào");
  process.exit(so > 0 && lech === 0 && (!coAlbum || album > 0) ? 0 : 1);
}

const laMain = process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url);
if (laMain) {
  const [lenh, lat, tep] = process.argv.slice(2);
  const c = await moi();
  try {
    if (lenh === "dung") await dung(c);
    else if (lenh === "kiem-lop") await kiemLop(c, lat);
    else if (lenh === "bam") writeFileSync(tep, JSON.stringify(Object.fromEntries((await dongLat(c, lat)).map((r) => [r.item_id, cum(r.ghep)]))));
    else if (lenh === "so") {
      const cu = JSON.parse(readFileSync(tep, "utf8"));
      const nay = Object.fromEntries((await dongLat(c, lat)).map((r) => [r.item_id, cum(r.ghep)]));
      const khac = Object.keys(cu).filter((k) => JSON.stringify(cu[k]) !== JSON.stringify(nay[k]));
      console.log(`  ${lat}: ${Object.keys(cu).length} thẻ so · cột ghep đổi ${khac.length}${khac.length ? ` · item_id đầu ${khac[0]}` : ""}`);
      process.exitCode = khac.length ? 1 : 0;
    } else throw new Error(`lệnh lạ: ${lenh}`);
  } finally {
    await c.end();
  }
}
