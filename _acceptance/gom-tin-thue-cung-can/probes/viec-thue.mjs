// viec-thue.mjs — GT21: việc nhỏ trên DB của lượt (khung.sh gọi). Chỉ nhận DB oneinvest_suite_gt19_thue_*. Chỉ in số đếm và mã tin.
import { cpSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";
if (!/@localhost:5433\/oneinvest_suite_gt19_thue_[a-z]+_\d+$/.test(process.env.DATABASE_URL ?? "")) { console.log("ĐỎ: không phải DB của lượt"); process.exit(2); }
const pg = createRequire(path.resolve("pipeline/package.json"))("pg");
const c = new pg.Client({ connectionString: process.env.DATABASE_URL });
await c.connect();
await c.query("SET jit = off");
const [viec, ...a] = process.argv.slice(2);
const sai = (s) => { console.log(`ĐỎ: ${s}`); process.exitCode = 1; };
const thay = (s, cu, moi) => { if (s.split(cu).length !== 2) throw new Error(`đột biến phải khớp đúng một chỗ: ${cu}`); return s.replace(cu, () => moi); };
/** Hàm gom thật của cây, nhưng tin thuê thì gặp lỗi SQL làm hỏng giao dịch. */
const thueNem = async (k, loaiTin, anh) => {
  if (loaiTin === "rent_lt") await k.query("SELECT 1 / 0");
  const [{ docTinCungCan }, { gomCungCan }] = await Promise.all(["doc-tin-cung-can", "nhom-cung-can"].map((t) => import(pathToFileURL(path.resolve(`pipeline/lib/${t}.mjs`)).href)));
  const ds = await docTinCungCan(k, { loaiTin, anh });
  return { tin: ds.length, nhom: gomCungCan(ds, { moiTin: anh?.values() }) };
};
const VIEC = {
  /** Cây pipeline với một chỗ của tệp luật hay bước xếp hạng bị đổi; node_modules nối về cây thật. */
  "ban-pha": (ra, kieu) => {
    cpSync("db/migrations", path.join(path.dirname(ra), "db/migrations"), { recursive: true }); // bộ đọc nạp vài tệp SQL theo đường tương đối
    cpSync("pipeline", ra, { recursive: true, filter: (x) => !/node_modules|\/logs$|\/state$/.test(x) });
    symlinkSync(path.resolve("pipeline/node_modules"), path.join(ra, "node_modules"));
    const luat = path.join(ra, "lib/nhom-cung-can.mjs"), buoc = path.join(ra, "xep-hang-gia.mjs");
    if (kieu === "bo-anh") writeFileSync(luat, thay(readFileSync(luat, "utf8"), 'if (chungAnh(a, b)) return "anh";', ""));
    else if (kieu === "mot-diem-luu") {
      const co189 = 'log("xep-hang-gia: chưa áp 189 — bỏ nhóm cùng căn"); return { ban: null, thue: null, anh: null }; }';
      let s = readFileSync(buoc, "utf8");
      s = thay(thay(s, 'await c.query("SAVEPOINT nhom_cung_can");', ""), 'await c.query("RELEASE SAVEPOINT nhom_cung_can");', "");
      writeFileSync(buoc, thay(s, co189, `${co189}\n  await c.query("SAVEPOINT nhom_cung_can");`));
    } else throw new Error(`không có kiểu ${kieu}`);
  },
  /** Cấy hai tin thuê đứng một mình, cùng dự án, vào một nhóm sau khi đặt lại chữ bài; ghi mẫu dòng đỏ phải thấy. */
  "cay-trai": async (tep, chu1, chu2) => {
    const { rows } = await c.query(`SELECT array_agg(h.offer_id ORDER BY h.offer_id COLLATE "C") AS tin FROM offer_price_rank h JOIN sale_offers o USING (offer_id) JOIN offer_project p USING (offer_id)
      WHERE h.kind = 'rent_lt' AND h.nhan IS NOT NULL AND o.source = 'S03' AND h.same_home_group IS NULL AND o.area_m2 IS NULL GROUP BY p.project_node_id, o.property_type, o.bedrooms, o.price_vnd HAVING count(*) > 1 ORDER BY 1 LIMIT 1`);
    if (!rows.length) throw new Error("không có cặp nào để cấy");
    const cap = rows[0].tin.slice(0, 2);
    for (const [i, chu] of [chu1, chu2].entries()) await c.query(`UPDATE stg_zalo_posts SET text = $1 WHERE post_id IN (SELECT unnest(post_ids) FROM sale_offers WHERE offer_id = $2)`, [chu, cap[i]]);
    await c.query(`UPDATE offer_price_rank SET same_home_group = $1 WHERE offer_id = ANY($2)`, [cap[0], cap]);
    writeFileSync(tep, `${cap.join(" × ")}: .*mã căn`);
  },
  "xep-nem-thue": async (tep) => {
    const { xepHangGia } = await import(pathToFileURL(path.resolve(tep)).href);
    try { await xepHangGia(c, { gomNhom: thueNem }); } catch (e) { sai(`bước xếp hạng ném lỗi: ${e.message}`); }
  },
  /** Nhóm của một loại tin bằng nhau giữa hai bản chụp (viec.mjs chup); `trong` thì đòi không tin nào của loại ấy còn mã. */
  "so-loai": async (kind, x, y) => {
    const loai = new Set((await c.query(`SELECT offer_id FROM offer_price_rank WHERE kind = $1`, [kind])).rows.map((r) => r.offer_id));
    const [A, B] = [x, y].map((t) => Object.fromEntries(Object.entries(JSON.parse(readFileSync(t, "utf8")).nhom).filter(([k]) => loai.has(k))));
    const lech = [...new Set([...Object.keys(A), ...Object.keys(B)])].filter((i) => A[i] !== B[i]);
    if (!Object.keys(A).length) return sai(`lượt đầu không có nhóm ${kind} nào, không có gì để so`);
    if (lech.length) return sai(`${lech.length} tin ${kind} đổi mã nhóm: ${lech.slice(0, 5).join(", ")}`);
    console.log(`  nhóm ${kind}: 0 mã đổi trên ${Object.keys(A).length} tin trong nhóm`);
  },
  /** Mọi cặp tin một loại chung nhóm ở bản trước vẫn chung nhóm ở bản sau; bản sau được gom thêm (mất ảnh thì mất luôn cớ tách «hai bộ ảnh rời nhau»). */
  "con-cap": async (kind, x, y) => {
    const loai = new Set((await c.query(`SELECT offer_id FROM offer_price_rank WHERE kind = $1`, [kind])).rows.map((r) => r.offer_id));
    const [A, B] = [x, y].map((t) => JSON.parse(readFileSync(t, "utf8")).nhom), nhom = [...Map.groupBy(Object.keys(A).filter((k) => loai.has(k)), (k) => A[k]).values()];
    const cap = nhom.flatMap((g) => g.slice(1).map((k) => [g[0], k])), mat = cap.filter(([p, q]) => B[p] == null || B[p] !== B[q]);
    if (!cap.length) return sai(`lượt đầu không có nhóm ${kind} nào, không có gì để so`);
    if (mat.length) return sai(`${mat.length} cặp tin ${kind} thôi chung nhóm: ${mat.slice(0, 3).map((k) => k.join(" × ")).join(", ")}`);
    console.log(`  nhóm ${kind}: ${cap.length} cặp vẫn chung nhóm, ${Object.keys(B).filter((k) => loai.has(k) && A[k] == null).length} tin gom thêm`);
  },
  "loai-trong": async (kind) => {
    const { rows } = await c.query(`SELECT offer_id FROM offer_price_rank WHERE kind = $1 AND same_home_group IS NOT NULL ORDER BY 1`, [kind]);
    if (rows.length) sai(`${rows.length} tin ${kind} vẫn mang mã nhóm: ${rows.slice(0, 3).map((r) => r.offer_id).join(", ")}`); else console.log(`  không tin ${kind} nào mang mã nhóm`);
  },
  "cay-ma-thue": async (tep) => { const { rows: [r] } = await c.query(`UPDATE offer_price_rank SET same_home_group = offer_id WHERE offer_id = (SELECT min(offer_id) FROM offer_price_rank WHERE kind = 'rent_lt') RETURNING offer_id`); writeFileSync(tep, r.offer_id); },
  "bo-cot-anh": async () => { await c.query("ALTER TABLE stg_zalo_posts RENAME COLUMN media_files TO media_files_cu"); },
  /** Tổng ba phần của bước gom (ảnh, bán, thuê) trong nhật ký không quá trần. */
  giay: (...x) => {
    const tran = Number(x.pop());
    const ms = x.map((t) => { const s = readFileSync(t, "utf8"); return ["nhóm cùng căn", "nhóm tin thuê", "ảnh để gom"].reduce((g, k) => g + Number(new RegExp(`${k}: .*\\((\\d+) ms\\)`).exec(s)?.[1] ?? NaN), 0); });
    console.log(`  phần gom thêm ${ms.join(", ")} mili giây (trần ${tran})`);
    if (!ms.every((m) => m <= tran)) sai("quá trần, hoặc nhật ký thiếu một trong ba số");
  },
};
try { if (!VIEC[viec]) throw new Error(`không có việc «${viec}»`); await VIEC[viec](...a); } catch (e) { console.log(`ĐỎ: ${viec}: ${e.message}`); process.exitCode = 2; } finally { await c.end(); }
