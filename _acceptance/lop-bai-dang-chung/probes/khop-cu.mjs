// khop-cu.mjs — E2 (AC-1): trên DB thử oneinvest_gt2_*, so cặp ảnh → chữ của lớp lần đăng (capAnhChu(lanDang)) với luật PL28
// (ganBaiAnh) trên mọi bài S03 thật. Chỉ in số và post_id. Rào main theo argv[1].
//   node khop-cu.mjs                      → số cặp so (> 0), lệch 0, thoát 0; không cặp nào thì thoát 3
//   node khop-cu.mjs --cua-so-mot-ben 60  → chiều đỏ: chỉ bên ganBaiAnh chạy cửa sổ 60 s, phải lệch, thoát 1, in post_id đầu
import { realpathSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const GOC = join(dirname(fileURLToPath(import.meta.url)), "../../..");
const nap = (p) => import(pathToFileURL(join(GOC, p)).href);

/** So hai Map ảnh → chữ: số cặp so (hợp hai tập khoá), số lệch, post_id ảnh đầu tiên lệch (theo thứ tự chữ). */
export function soCap(moi, cu) {
  const khoa = [...new Set([...moi.keys(), ...cu.keys()])].sort();
  const lech = khoa.filter((k) => moi.get(k) !== cu.get(k));
  return { so: khoa.length, lech: lech.length, dau: lech[0] ?? null };
}

const laMain = process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url);
if (laMain) {
  const i = process.argv.indexOf("--cua-so-mot-ben");
  const cuaSo = i >= 0 ? Number(process.argv[i + 1]) : null;
  const url = process.env.DATABASE_URL ?? "";
  const ten = url.split("/").pop()?.split("?")[0] ?? "";
  if (!/^oneinvest_gt2_[a-z0-9_]+$/.test(ten)) { console.error(`khop-cu: DATABASE_URL phải trỏ DB thử oneinvest_gt2_* (đang: localhost:5433/${ten || "?"})`); process.exit(2); }
  const pg = createRequire(join(GOC, "pipeline/package.json"))("pg");
  const { loadStgPosts } = await nap("pipeline/lib/test-posts.mjs");
  const { ganBaiAnh, laChiAnh } = await nap("pipeline/lib/gop-anh.mjs");
  const { capAnhChu, lanDang } = await nap("pipeline/lib/lan-dang.mjs");
  const c = new pg.Client({ connectionString: url });
  await c.connect();
  let posts;
  try { ({ posts } = await loadStgPosts(c, "zalo")); } finally { await c.end(); }
  const chu = posts.filter((p) => !laChiAnh(p.text));
  const anh = posts.filter((p) => laChiAnh(p.text));
  const cu = ganBaiAnh(chu, anh, cuaSo ? { cuaSoGiay: cuaSo } : {});
  const r = soCap(capAnhChu(lanDang(posts)), cu);
  console.log(`  ${posts.length} bài · ${anh.length} bài chỉ-ảnh · cặp ảnh → chữ so ${r.so} · lệch ${r.lech}${r.dau ? ` · post_id đầu ${r.dau}` : ""}${cuaSo ? ` (ganBaiAnh cửa sổ ${cuaSo} s)` : ""}`);
  process.exit(r.so === 0 ? 3 : r.lech ? 1 : 0);
}
