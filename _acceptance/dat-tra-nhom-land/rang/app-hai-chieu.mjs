// app-hai-chieu.mjs — PB44-AC-9: ba test đối chiếu API với màn xanh; bản chép giữ luật suy loại cũ thì ca CG8-AC-6 phải đỏ với «propertyType null».
// Chạy trong DB thử của lượt (rang/chay.sh app).
import { spawnSync } from "node:child_process";
import { readFileSync, unlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../app");
const chay = (doi, tep) => spawnSync("node", ["--import", "tsx", "--test", "--test-reporter=spec", "--test-concurrency=1", ...doi, ...tep], { cwd: APP, encoding: "utf8", maxBuffer: 1 << 28 });
const that = chay([], ["can-gia-cung-loai-db", "gia-tot-du-an-doc", "hang-gia-doc"].map((t) => `tests/${t}.test.tsx`));
process.stdout.write(that.stdout + that.stderr);
if (that.status !== 0) process.exit(1);

const goc = readFileSync(path.join(APP, "tests/can-gia-cung-loai-db.test.tsx"), "utf8");
const cu = goc.replace('pt === "Land" ? "land"', 'pst === "Unimproved Land" ? "land"');
if (cu === goc) { console.error("PB44 chiều đỏ app: không áp được luật cũ"); process.exit(1); }
const tepMut = `tests/.pb44-mut-${process.pid}.test.tsx`;
writeFileSync(path.join(APP, tepMut), cu);
let dot;
try { dot = chay(["--test-name-pattern=^CG8-AC-6 "], [tepMut]); } finally { unlinkSync(path.join(APP, tepMut)); }
const dong = /CG8-AC-6 \S+: propertyType null/.exec(dot.stdout + dot.stderr);
if (dot.status === 0 || !dong) { process.stdout.write(dot.stdout + dot.stderr); console.error("PB44 chiều đỏ app không đỏ: luật cũ vẫn qua"); process.exit(1); }
console.log(`PB44-AC-9 chiều đỏ: luật cũ → ${dong[0]}`);
