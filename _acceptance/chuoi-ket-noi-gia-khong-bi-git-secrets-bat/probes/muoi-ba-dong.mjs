#!/usr/bin/env node
// E1 (AC-1): luật bắt chuỗi kết nối có tài khoản viết thẳng chạy trên cây gốc 798a7c734 ra đúng 13 dòng của lượt quét M5
// (thừa hay thiếu đều thoát 1, gọi tên; quét không miễn gì), trên cây HEAD ra 0 ngoài phạm vi miễn (sổ d-20261211T043006Z-11).
// Chỉ in tệp và số dòng, không in giá trị.
// Chiều đỏ tự kiểm: danh sách bớt một dòng thì phép so phải báo thiếu.
// Chạy: node _acceptance/chuoi-ket-noi-gia-khong-bi-git-secrets-bat/probes/muoi-ba-dong.mjs
import { readFileSync, realpathSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
// Danh sách viết sẵn dùng chung với E6: muoi-ba-dong.json cùng thư mục.
const DS = JSON.parse(readFileSync(new URL("./muoi-ba-dong.json", import.meta.url), "utf8"));
const MUOI_BA = DS.dong;
const GOC = DS.goc;

/** So danh sách ra với danh sách mong; trả lời báo thừa, thiếu. */
function so(ra, mong) {
  const thua = ra.filter((x) => !mong.includes(x));
  const thieu = mong.filter((x) => !ra.includes(x));
  return [...thua.map((x) => `thừa ${x}`), ...thieu.map((x) => `thiếu ${x}`)];
}

async function main() {
  const { baoCao, khongMien, quetCay } = await import(pathToFileURL(path.join(ROOT, "scripts/lib/chuoi-ket-noi-gia.mjs")).href);
  let ma = 0;
  const goc = baoCao(quetCay({ root: ROOT, rev: GOC, mien: khongMien }));
  const lechGoc = so(goc, MUOI_BA);
  console.log(`cây gốc ${GOC}: ${goc.length} dòng${lechGoc.length ? "" : " — khớp đúng 13 dòng của lượt quét M5"}`);
  for (const x of goc) console.log(`  ${x}`);
  for (const l of lechGoc) { console.log(`  LỆCH ${l}`); ma = 1; }
  if (MUOI_BA.length !== 13) { console.log("danh sách viết sẵn không đủ 13 dòng"); ma = 1; }

  const head = baoCao(quetCay({ root: ROOT, rev: "HEAD" }));
  const mien = quetCay({ root: ROOT, rev: "HEAD", mien: khongMien }).length - head.length;
  console.log(`cây HEAD: ${head.length} dòng ngoài phạm vi miễn (${mien} dòng trong phạm vi miễn)`);
  for (const x of head) { console.log(`  CÒN ${x}`); ma = 1; }

  // Chiều đỏ: danh sách bớt dòng cuối thì phép so phải gọi tên đúng dòng thiếu.
  const bot = so(goc, MUOI_BA.slice(0, -1));
  const doDung = bot.length === 1 && bot[0] === `thừa ${MUOI_BA.at(-1)}`;
  console.log(`chiều đỏ (danh sách bớt một dòng): ${doDung ? "phép so báo đúng dòng lệch" : `KHÔNG ĐỎ ĐÚNG: ${bot.join(", ")}`}`);
  if (!doDung) ma = 1;

  console.log(ma ? "E1 FAIL" : "E1 OK");
  process.exitCode = ma;
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => { console.log(`E1 FAIL — ${e?.message ?? e}`); process.exitCode = 1; });
}
