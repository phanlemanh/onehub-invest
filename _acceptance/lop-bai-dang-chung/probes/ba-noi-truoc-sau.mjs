// ba-noi-truoc-sau.mjs — E5 (AC-4), E6 (AC-5): chạy một nơi đọc của một bản kho (--goc) trên DB thử, ghi kết quả ra JSON; hoặc so hai
// tệp JSON (--so). Chỉ in số đếm và mã bài/mã tin (không chữ bài, tên nhóm, tên người). Rào main theo argv[1]: import tệp này không chạy gì.
//   node ba-noi-truoc-sau.mjs --noi transform|doc-anh --goc <thư mục kho> --ra <tệp.json>   (DATABASE_URL phải là DB oneinvest_gt2_*)
//   node ba-noi-truoc-sau.mjs --so <truoc.json> <sau.json>
import { readFileSync, realpathSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const CACH = new Set(["rieng", "suy-ra", "album"]);

/** So hai kết quả cùng nơi: trả số khoá so, số khoá lệch và khoá lệch đầu tiên (theo thứ tự chữ). */
export function soKetQua(truoc, sau) {
  const khoa = [...new Set([...Object.keys(truoc), ...Object.keys(sau)])].sort();
  const lech = khoa.filter((k) => JSON.stringify(truoc[k] ?? null) !== JSON.stringify(sau[k] ?? null));
  return { so: khoa.length, lech: lech.length, dau: lech[0] ?? null };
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
    } else if (noi === "doc-anh") {
      const { napTapDoc } = await import(pathToFileURL(join(goc, "pipeline/lib/vlm-anh.mjs")).href);
      const { tap, loai } = await napTapDoc(c);
      // loai không phụ thuộc tệp ảnh trên đĩa (M5 không có kho ảnh): đây là phần so chính; tap so thêm khi có.
      for (const l of loai) if (l.ly_do.startsWith("chi-anh")) out[`bai:${l.post_id}`] = l.ly_do;
      for (const b of tap) out[`tap:${b.post_id}`] = b.anh.map((a) => a.sha256);
      const cach = tap.flatMap((b) => b.anh.map((a) => a.cach));
      writeFileSync(`${ra}.cach.json`, JSON.stringify({ co_cach: cach.filter((x) => x !== undefined).length, sai: cach.filter((x) => x !== undefined && !CACH.has(x)).length, tong: cach.length }));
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
    const r = soKetQua(JSON.parse(readFileSync(a[i + 1], "utf8")), JSON.parse(readFileSync(a[i + 2], "utf8")));
    console.log(`  số khoá so: ${r.so} · lệch: ${r.lech}${r.dau ? ` · lệch đầu: ${r.dau}` : ""}`);
    process.exit(r.lech ? 1 : r.so ? 0 : 3);
  }
  await chay(lay("--noi"), lay("--goc"), lay("--ra"));
}
