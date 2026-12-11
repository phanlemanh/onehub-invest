// ba-noi-truoc-sau.mjs — E5 (AC-4), E6 (AC-5): chạy một nơi đọc của một bản kho (--goc) trên DB thử, ghi kết quả ra JSON; hoặc so hai
// tệp JSON (--so). Chỉ in số đếm và mã bài/mã tin (không chữ bài, tên nhóm, tên người). Rào main theo argv[1]: import tệp này không chạy gì.
//   node ba-noi-truoc-sau.mjs --noi transform|doc-anh --goc <thư mục kho> --ra <tệp.json>   (DATABASE_URL phải là DB oneinvest_gt2_*)
//   node ba-noi-truoc-sau.mjs --so <truoc.json> <sau.json> [--bo <khoá-bỏ.json> …]   (nhiều --bo thì hợp lại)
//   node ba-noi-truoc-sau.mjs --noi nguon-anh --goc <thư mục kho>   (E6 vòng 2: cấy album lên DB thử rồi kiểm cach đúng nguồn)
//   node ba-noi-truoc-sau.mjs --noi kho-tam --goc <thư mục kho> --ra <thư mục>   (E6 vòng 5: kho ảnh tạm cho SNAPSHOTS_DIR)
//   --so … --can <tiền tố>: thoát 3 khi không có khoá nào mang tiền tố đó được so (đối chứng dương của phần cần kho ảnh)
import { mkdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const SO_CAP_CAY = 20;
const SO_LAN_KHO = 200;
const TIEN_TO_CAY = "gt2-cay-";

/**
 * So hai kết quả cùng nơi: trả số khoá so, số khoá lệch và khoá lệch đầu tiên (theo thứ tự chữ). `bo`: khoá có album (bản trước
 * GT2 không biết album nên lệch ở đó là đúng thiết kế) — bỏ khỏi phép so, đếm riêng.
 */
export function soKetQua(truoc, sau, bo = new Set()) {
  const khoa = [...new Set([...Object.keys(truoc), ...Object.keys(sau)])].filter((k) => !bo.has(k)).sort();
  const lech = khoa.filter((k) => JSON.stringify(truoc[k] ?? null) !== JSON.stringify(sau[k] ?? null));
  return { so: khoa.length, khoa, lech: lech.length, dau: lech[0] ?? null, ds: lech, bo: [...new Set([...Object.keys(truoc), ...Object.keys(sau)])].filter((k) => bo.has(k)).length };
}

/** Tập post_id có khoá album, đọc thẳng bằng SQL (độc lập với docAlbum của bản đang đo). DB chưa có cột → rỗng. */
async function tapAlbumSql(c) {
  const { rows: cot } = await c.query(`SELECT 1 FROM information_schema.columns WHERE table_schema = current_schema()
    AND table_name = 'stg_zalo_posts' AND column_name = 'album_meta'`);
  if (!cot.length) return new Set();
  const { rows } = await c.query(`SELECT post_id FROM (SELECT DISTINCT ON (post_id) post_id, album_meta FROM stg_zalo_posts
    ORDER BY post_id, captured_at DESC) d WHERE album_meta->>'group_layout_id' IS NOT NULL`);
  return new Set(rows.map((r) => r.post_id));
}

/**
 * Bài chữ dính album (vòng 3): chu_ref của mọi lần đăng chứa ảnh có khoá album, tính bằng lớp của bản HEAD (thư mục chạy probe) hai
 * lần — có khoá album (bản sau gán album theo khoá) và không khoá (bản trước gán từng ảnh theo giờ, đúng luật ganBaiAnh — E1, E2).
 * Hai bản lệch ở các bài chữ này là đúng thiết kế, nên --so bỏ chúng và đếm riêng.
 */
async function chuDinhAlbum(c, album) {
  const ve = (t) => pathToFileURL(join(process.cwd(), t)).href;
  const { docAlbum, kemAlbum, lanDang } = await import(ve("pipeline/lib/lan-dang.mjs"));
  const { loadStgPosts, testMarker } = await import(ve("pipeline/lib/test-posts.mjs"));
  const posts = (await loadStgPosts(c, "zalo")).posts.filter((p) => !testMarker(p));
  const out = new Set();
  if (!album.size) return out;
  for (const ds of [posts, kemAlbum(posts, await docAlbum(c))]) {
    for (const l of lanDang(ds).lan.values()) if (l.chu_ref && l.anh_refs.some((id) => album.has(id))) out.add(l.chu_ref);
  }
  return out;
}

/**
 * Quan hệ cach ↔ nguồn trên MỌI bài chỉ-ảnh của tập đọc (không cần kho ảnh) và trên ảnh của tập đọc khi có:
 *   cach album ⇔ bài có khoá album (tập SQL độc lập) · cach suy-ra ⇒ đã gán · cach null ⇒ chưa gán và không album ·
 *   bài cấy (ảnh lẻ không chữ cùng album với ảnh đã gán) ⇒ đã gán · ảnh nguon rieng ⇒ cach rieng · ảnh nguon ghep ⇒ suy-ra|album.
 * @returns {{ vi_pham: {post_id: string, luat: string}[], dem: Record<string, number> }}
 */
export function kiemNguon({ loai, tap }, albumSet, caySet = new Set()) {
  const vi = [];
  const dem = { bai_anh: 0, album: 0, suy_ra: 0, khong: 0, cay_da_gan: 0, anh: 0, anh_rieng: 0, anh_ghep: 0 };
  for (const l of loai) {
    if (!l.ly_do.startsWith("chi-anh")) continue;
    dem.bai_anh++;
    const gan = l.ly_do === "chi-anh-da-gan", coAlbum = albumSet.has(l.post_id);
    if (l.cach === "album") dem.album++; else if (l.cach === "suy-ra") dem.suy_ra++; else dem.khong++;
    if ((l.cach === "album") !== coAlbum) vi.push({ post_id: l.post_id, luat: coAlbum ? "bài có khoá album mà cach không phải album" : "cach album mà bài không có khoá album" });
    else if (l.cach === "suy-ra" && !gan) vi.push({ post_id: l.post_id, luat: "cach suy-ra mà bài chưa gán" });
    else if (!l.cach && (gan || coAlbum)) vi.push({ post_id: l.post_id, luat: "thiếu cach ở bài đã gán hay có album" });
    if (caySet.has(l.post_id)) { if (gan) dem.cay_da_gan++; else vi.push({ post_id: l.post_id, luat: "ảnh cấy cùng album với ảnh đã gán mà chưa gán" }); }
  }
  for (const b of tap) for (const a of b.anh) {
    dem.anh++;
    if (a.nguon === "rieng") { dem.anh_rieng++; if (a.cach !== "rieng") vi.push({ post_id: b.post_id, luat: "ảnh riêng mà cach khác rieng" }); }
    else { dem.anh_ghep++; if (a.cach !== "suy-ra" && a.cach !== "album") vi.push({ post_id: b.post_id, luat: "ảnh ghép mà cach không phải suy-ra hay album" }); }
  }
  return { vi_pham: vi, dem };
}

/**
 * Cấy album lên DB thử (một lần, lặp lại thì dùng lại): mỗi cặp là một ảnh đã gán X và một ảnh chưa gán Y cùng hội thoại, cùng
 * người; cả hai mang cùng group_layout_id qua bộ nạp GT0 (albumMetaOf). Thiếu cột album_meta thì áp migration 077 trên DB thử.
 * @returns {Promise<Set<string>>} post_id các ảnh Y (phải thành đã gán)
 */
async function cayAlbum(c, goc, loai) {
  const { readFileSync: doc } = await import("node:fs");
  await c.query(doc(join(goc, "db/migrations/077_stg_s03_album_meta.sql"), "utf8"));
  const { rows: co } = await c.query(`SELECT DISTINCT post_id, album_meta->>'id_in_group' thu FROM stg_zalo_posts
    WHERE album_meta->>'group_layout_id' LIKE '${TIEN_TO_CAY}%'`);
  if (co.length) return new Set(co.filter((r) => r.thu === "2").map((r) => r.post_id));
  const { albumMetaOf } = await import(pathToFileURL(join(goc, "pipeline/import-airbnb.mjs")).href);
  const daCo = await tapAlbumSql(c);
  const { rows } = await c.query(`SELECT DISTINCT ON (post_id) post_id, sender_id, conversation_id FROM stg_zalo_posts
    WHERE sender_id IS NOT NULL AND conversation_id IS NOT NULL ORDER BY post_id, captured_at DESC`);
  const nguoi = new Map(rows.map((r) => [r.post_id, `${r.conversation_id}|${r.sender_id}`]));
  const nhom = new Map();
  for (const l of [...loai].sort((a, b) => String(a.post_id).localeCompare(String(b.post_id)))) {
    if (!l.ly_do.startsWith("chi-anh") || daCo.has(l.post_id) || !nguoi.has(l.post_id)) continue;
    const k = nguoi.get(l.post_id);
    if (!nhom.has(k)) nhom.set(k, { gan: null, khong: null });
    const g = nhom.get(k);
    if (l.ly_do === "chi-anh-da-gan") g.gan ??= l.post_id; else g.khong ??= l.post_id;
  }
  const cap = [...nhom.values()].filter((g) => g.gan && g.khong).slice(0, SO_CAP_CAY);
  const cay = new Set();
  for (const [i, g] of cap.entries()) {
    const meta = (thu) => albumMetaOf({ meta: { albumMeta: { group_layout_id: `${TIEN_TO_CAY}${i}`, id_in_group: thu, total_item_in_group: 2 } } });
    await c.query("UPDATE stg_zalo_posts SET album_meta = $2 WHERE post_id = $1", [g.gan, meta("1")]);
    await c.query("UPDATE stg_zalo_posts SET album_meta = $2 WHERE post_id = $1", [g.khong, meta("2")]);
    cay.add(g.khong);
  }
  return cay;
}

async function chay(noi, goc, ra) {
  const url = process.env.DATABASE_URL ?? "";
  const ten = url.split("/").pop()?.split("?")[0] ?? "";
  if (!/^oneinvest_gt2_[a-z0-9_]+$/.test(ten)) throw new Error(`DATABASE_URL phải trỏ DB thử oneinvest_gt2_* (đang: localhost:5433/${ten || "?"})`);
  const pg = createRequire(join(goc, "pipeline/package.json"))("pg");
  const c = new pg.Client({ connectionString: url });
  await c.connect();
  try {
    await c.query("SET statement_timeout = '600s'");
    const out = {};
    if (noi === "transform") {
      const { baiAnhCuaTin } = await import(pathToFileURL(join(goc, "pipeline/transform-media.mjs")).href);
      for (const [offerId, rows] of await baiAnhCuaTin(c)) out[`tin:${offerId}`] = rows.map((r) => r.post_id);
      // Vòng 3 (REJECT vòng 2: bản chép đã có khoá album, 5/3.479 tin lệch): tin có ảnh mang khoá album — đọc bằng SQL độc lập — ở
      // bản này thì bỏ khỏi phép so, đếm riêng; --so hợp tệp bỏ của cả bản trước lẫn bản sau (ảnh album rời tin này sang tin khác).
      const album = await tapAlbumSql(c);
      writeFileSync(`${ra}.bo.json`, JSON.stringify(Object.keys(out).filter((k) => out[k].some((id) => album.has(id)))));
    } else if (noi === "doc-anh") {
      const { napTapDoc } = await import(pathToFileURL(join(goc, "pipeline/lib/vlm-anh.mjs")).href);
      const { tap, loai } = await napTapDoc(c);
      // loai không phụ thuộc tệp ảnh trên đĩa (M5 không có kho ảnh): đây là phần so chính; tap so thêm khi có.
      for (const l of loai) if (l.ly_do.startsWith("chi-anh")) out[`bai:${l.post_id}`] = l.ly_do;
      // Vòng 3 (REJECT vòng 2: M5 không có kho ảnh nên tap rỗng, bản bỏ ảnh ghép không lệch): lý do loại của bài chữ cũng không phụ
      // thuộc tệp ảnh — bài chữ chỉ có ảnh ghép là «het-anh» khi còn lượt ảnh, thành «khong-anh» khi ảnh ghép bị bỏ.
      for (const l of loai) if (!l.ly_do.startsWith("chi-anh") && l.ly_do !== "bai-thu") out[`chu:${l.post_id}`] = l.ly_do;
      for (const b of tap) out[`tap:${b.post_id}`] = b.anh.map((a) => a.sha256);
      // Khoá có album (bài album, bài chữ có ảnh album): bản trước GT2 không biết album — --so bỏ khỏi phép so, đếm riêng.
      const album = await tapAlbumSql(c);
      const bo = [...album].map((id) => `bai:${id}`);
      for (const b of tap) if (b.anh.some((a) => a.cach === "album")) bo.push(`tap:${b.post_id}`);
      for (const id of await chuDinhAlbum(c, album)) bo.push(`chu:${id}`, `tap:${id}`);
      writeFileSync(`${ra}.bo.json`, JSON.stringify(bo));
    } else if (noi === "kho-tam") {
      // Vòng 5 (REJECT vòng 4: M5 không có kho ảnh nên tap rỗng, phần sha256 và «nguon rieng ⇒ rieng, nguon ghep ⇒ suy-ra|album» xanh
      // mà chưa đo lần nào): dựng kho ảnh tạm cho SNAPSHOTS_DIR — mỗi tệp của SO_LAN_KHO lần đăng có chữ và ảnh ghép (bài chữ lẫn ảnh
      // ghép, theo lớp của bản HEAD) một tệp PNG nhỏ, nội dung riêng theo đường tệp. Bản trước và bản sau đọc cùng kho này.
      const { docAlbum, kemAlbum, lanDang } = await import(pathToFileURL(join(goc, "pipeline/lib/lan-dang.mjs")).href);
      const { loadStgPosts, testMarker } = await import(pathToFileURL(join(goc, "pipeline/lib/test-posts.mjs")).href);
      const { localFile } = await import(pathToFileURL(join(goc, "pipeline/media-rows.mjs")).href);
      const posts = (await loadStgPosts(c, "zalo")).posts.filter((p) => !testMarker(p));
      const lan = [...lanDang(kemAlbum(posts, await docAlbum(c))).lan.values()].filter((l) => l.chu_ref && l.anh_refs.length)
        .sort((a, b) => String(a.chu_ref).localeCompare(String(b.chu_ref))).slice(0, SO_LAN_KHO);
      const ids = [...new Set(lan.flatMap((l) => [l.chu_ref, ...l.anh_refs]))];
      const { rows } = await c.query(`SELECT DISTINCT ON (post_id) post_id, snapshot_id, media_files FROM stg_zalo_posts
        WHERE post_id = ANY ($1) AND jsonb_typeof(media_files) = 'array' ORDER BY post_id, captured_at DESC`, [ids]);
      const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
      let tep = 0;
      for (const r of rows) for (const e of r.media_files) {
        const local = localFile(e, r.snapshot_id);
        if (!local) continue;
        const dich = join(ra, local.split("__")[0], local);
        mkdirSync(join(dich, ".."), { recursive: true });
        writeFileSync(dich, Buffer.concat([PNG, Buffer.from(local)]));
        tep++;
      }
      console.log(`  kho ảnh tạm: ${lan.length} lần đăng · ${rows.length} bài có media_files · ${tep} tệp`);
      if (!tep) process.exitCode = 3;
      return;
    } else if (noi === "nguon-anh") {
      const { napTapDoc } = await import(pathToFileURL(join(goc, "pipeline/lib/vlm-anh.mjs")).href);
      const cay = await cayAlbum(c, process.cwd(), (await napTapDoc(c)).loai);
      const kq = await napTapDoc(c);
      const { vi_pham, dem } = kiemNguon(kq, await tapAlbumSql(c), cay);
      console.log(`  cặp album cấy: ${cay.size} · ${Object.entries(dem).map(([k, v]) => `${k} ${v}`).join(" · ")} · vi phạm ${vi_pham.length}`);
      if (vi_pham.length) { console.log(`  vi phạm đầu: post_id ${vi_pham[0].post_id} — ${vi_pham[0].luat}`); process.exitCode = 1; }
      else if (!cay.size || !dem.album) { console.log("  không cấy được cặp album nào — thiếu đối chứng"); process.exitCode = 3; }
      // Vòng 5: luật ảnh của tập đọc chỉ được đo khi tập đọc có cả ảnh riêng lẫn ảnh ghép (kho ảnh tạm SNAPSHOTS_DIR).
      else if (!dem.anh_rieng || !dem.anh_ghep) { console.log("  tập đọc thiếu ảnh riêng hay ảnh ghép — luật ảnh chưa được đo"); process.exitCode = 3; }
      return;
    } else throw new Error(`--noi lạ: ${noi}`);
    writeFileSync(ra, JSON.stringify(out));
    console.log(`  ${noi} @ ${goc.split("/").pop()}: ${Object.keys(out).length} khoá`);
  } finally {
    await c.end();
  }
}

const laMain = process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url);
if (laMain) {
  const a = process.argv.slice(2);
  const lay = (k) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : null; };
  if (a.includes("--so")) {
    const i = a.indexOf("--so");
    const bo = new Set(a.flatMap((x, j) => (x === "--bo" ? JSON.parse(readFileSync(a[j + 1], "utf8")) : [])));
    const r = soKetQua(JSON.parse(readFileSync(a[i + 1], "utf8")), JSON.parse(readFileSync(a[i + 2], "utf8")), bo);
    const can = lay("--can");
    const soCan = can ? r.khoa.filter((k) => k.startsWith(can)).length : null;
    console.log(`  số khoá so: ${r.so}${can ? ` (${can} ${soCan})` : ""} · lệch: ${r.lech} · bỏ vì có album: ${r.bo}${r.dau ? ` · lệch đầu: ${r.dau}` : ""}`);
    if (r.lech) console.log(`  lệch (tối đa 5): ${r.ds.slice(0, 5).join(", ")}`);
    process.exit(r.lech ? 1 : r.so && soCan !== 0 ? 0 : 3);
  }
  await chay(lay("--noi"), lay("--goc"), lay("--ra"));
}
