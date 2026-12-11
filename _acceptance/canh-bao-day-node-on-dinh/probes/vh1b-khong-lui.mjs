#!/usr/bin/env node
// vh1b-khong-lui.mjs — VH15 E8 (AC-8): test VH1b không lùi so với origin/main.
//   node _acceptance/canh-bao-day-node-on-dinh/probes/vh1b-khong-lui.mjs [--co-so <ref>]
// So scripts/canh-bao-day/cai.test.mjs của nhánh với bản trên <ref> (mặc định origin/main): tập tên ca bằng nhau (tên trong
// test("…") và mẫu tên trong vòng for, so nguyên văn), không skip/todo, mỗi ca không ít lời gọi `assert.` hơn cơ sở; rồi chạy
// trọn tệp. Chiều đỏ tự kiểm: ba phép phá trên bản chép trong bộ nhớ (đổi tên một ca, test.skip một ca, bớt một assert) — mỗi
// phép phải bị bắt và gọi tên ca. Thoát 0 đạt · 1 lùi hay phép phá lọt · 2 không đọc được cơ sở. Chỉ đọc; không DB, không mạng.
import { execFileSync, spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const TEP = "scripts/canh-bao-day/cai.test.mjs";
const i = process.argv.indexOf("--co-so");
const REF = i >= 0 ? process.argv[i + 1] : "origin/main";

const MO_CA = /\btest(\.skip|\.todo|\.only)?\(\s*(["`])((?:\\.|(?!\2)[^\\])*)\2/g;

/** Tách tệp test thành ca: tên nguyên văn, dạng (test/skip/todo), số `assert.` từ đầu ca tới đầu ca kế. */
export function tachCa(src) {
  const mo = [...src.matchAll(MO_CA)];
  return mo.map((m, k) => {
    const than = src.slice(m.index, k + 1 < mo.length ? mo[k + 1].index : src.length);
    const tuyChon = /^[^\n]*\{\s*(skip|todo)\s*:/.exec(than.slice(m[0].length));
    return { ten: m[3], dang: m[1] ? m[1].slice(1) : tuyChon ? tuyChon[1] : "test", soAssert: (than.match(/\bassert\./g) ?? []).length, viTri: m.index, mo: m[0] };
  });
}

/** Lỗi lùi của `nhanh` so với `coSo` — mỗi lỗi gọi tên ca. */
export function soSanh(coSo, nhanh) {
  const a = tachCa(coSo);
  const b = tachCa(nhanh);
  const loi = [];
  const tenA = new Set(a.map((c) => c.ten));
  const tenB = new Set(b.map((c) => c.ten));
  for (const t of tenA) if (!tenB.has(t)) loi.push(`thiếu ca cơ sở: «${t}»`);
  for (const t of tenB) if (!tenA.has(t)) loi.push(`ca lạ không có ở cơ sở: «${t}»`);
  for (const c of b) if (c.dang !== "test") loi.push(`ca ${c.dang}: «${c.ten}»`);
  const theoTen = new Map(b.map((c) => [c.ten, c]));
  for (const c of a) {
    const m = theoTen.get(c.ten);
    if (m && m.soAssert < c.soAssert) loi.push(`ít assert hơn cơ sở (${m.soAssert} < ${c.soAssert}): «${c.ten}»`);
  }
  return { loi, soCa: a.length };
}

let coSo;
let sha;
try {
  sha = execFileSync("git", ["-C", ROOT, "rev-parse", REF], { encoding: "utf8" }).trim();
  coSo = execFileSync("git", ["-C", ROOT, "show", `${REF}:${TEP}`], { encoding: "utf8", maxBuffer: 1 << 26 });
} catch (e) {
  console.log(`vh1b-khong-lui: không đọc được ${TEP} ở ${REF}: ${e.message.split("\n")[0]}`);
  process.exit(2);
}
const nhanh = readFileSync(path.join(ROOT, TEP), "utf8");
const { loi, soCa } = soSanh(coSo, nhanh);
console.log(`vh1b-khong-lui: cơ sở ${REF} ${sha} · ${soCa} ca`);
const loiTen = loi.filter((l) => /^(thiếu ca|ca lạ)/.test(l));
const loiSkip = loi.filter((l) => /^ca (skip|todo)/.test(l));
const loiAssert = loi.filter((l) => /^ít assert/.test(l));
// Chạy trọn tệp trước: «0 skip, 0 todo» đọc cả chữ nguồn lẫn số skipped/todo của chính lượt chạy — ca tự bỏ qua lúc chạy
// (vd thiếu /usr/bin/plutil) không lộ ra ở chữ nguồn (người chấm M5 vòng 1, mục ngoài hợp đồng «Hình dạng 1»).
const chay = spawnSync(process.execPath, ["--test", TEP], { cwd: ROOT, encoding: "utf8" });
const raChay = `${chay.stdout}${chay.stderr}`;
const fail = /ℹ fail (\d+)/.exec(raChay)?.[1] ?? "?";
const boQuaChay = /ℹ skipped (\d+)/.exec(raChay)?.[1] ?? "?";
const todoChay = /ℹ todo (\d+)/.exec(raChay)?.[1] ?? "?";
if (boQuaChay !== "0" || todoChay !== "0") loiSkip.push(`lượt chạy báo skipped ${boQuaChay}, todo ${todoChay}`);

console.log(loiTen.length ? `tập tên ca LỆCH:\n  ${loiTen.join("\n  ")}` : "tập tên ca bằng nhau");
console.log(loiSkip.length ? `có skip/todo:\n  ${loiSkip.join("\n  ")}` : "0 skip, 0 todo");
console.log(loiAssert.length ? `có ca ít assert hơn cơ sở:\n  ${loiAssert.join("\n  ")}` : "không ca nào ít assert hơn cơ sở");

// Chiều đỏ tự kiểm: ba phép phá trên bản chép trong bộ nhớ, mỗi phép phải bị bắt và gọi tên ca.
const ca0 = tachCa(nhanh).find((c) => c.soAssert > 0 && c.dang === "test");
const thayTai = (viTri, cu, moi) => nhanh.slice(0, viTri) + moi + nhanh.slice(viTri + cu.length);
const PHA = [
  ["đổi tên một ca", thayTai(ca0.viTri, ca0.mo, ca0.mo.slice(0, -1) + " (đổi)" + ca0.mo.slice(-1)), ca0.ten],
  ["test.skip một ca", thayTai(ca0.viTri, ca0.mo, ca0.mo.replace(/^test/, "test.skip")), ca0.ten],
  [
    "bớt một assert",
    (() => {
      const k = nhanh.indexOf("assert.", ca0.viTri);
      return nhanh.slice(0, k) + "void " + nhanh.slice(k + "assert.".length);
    })(),
    ca0.ten,
  ],
];
let phaLot = 0;
for (const [ten, banPha, tenCa] of PHA) {
  const r = soSanh(coSo, banPha);
  const bat = r.loi.some((l) => l.includes(tenCa));
  if (!bat) phaLot++;
  console.log(`chiều đỏ «${ten}»: ${bat ? `bị bắt — ${r.loi.find((l) => l.includes(tenCa))}` : "LỌT"}`);
}

console.log(`node --test cai.test.mjs: fail ${fail}${chay.status === 0 ? "" : ` (thoát ${chay.status})`}`);

process.exit(loi.length || loiSkip.length || phaLot || chay.status !== 0 || fail !== "0" ? 1 : 0);
