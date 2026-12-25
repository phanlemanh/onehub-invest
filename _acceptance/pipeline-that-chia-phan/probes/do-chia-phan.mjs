// do-chia-phan.mjs — HT72: đo thử pipeline_that chia N phần, mỗi phần một DB lượt, KHÔNG sửa mã sản phẩm: gọi chay-that.mjs --danh-sach
// của từng phần qua db/db-thu.sh. Ghi giờ từng phần, từng ca; mỗi 30 giây ghi RAM container, đĩa máy ảo, tải máy, số lượt pipeline_that của khe khác.
//   node do-chia-phan.mjs --phan 3 --ra <thư mục> [--liet]
import { spawn, spawnSync } from "node:child_process";
import { createWriteStream, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { loadavg } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const GOC = path.resolve(arg("--goc", process.cwd())), N = Number(arg("--phan", "3")), RA = path.resolve(arg("--ra", "."));
// phút, trung vị 13 lượt M5 ngày 21/12 (pipeline-that-gio-tung-ca-2112.md)
const NANG = [["DO1-AC-6 ", 29.2], ["SLT-DC-7, ", 20.8], ["AC-8 ", 11.7], ["AC-5 ", 7.7], ["AC-6 ", 7.6], ["AC-4 ", 7.5], ["DO1-AC-9 ", 4.3], ["AC-9 ", 3.8], ["SLT-DC-10 ", 1.6]];
const ds = JSON.parse(readFileSync(path.join(GOC, "scripts/ci-bo-qua.json"), "utf8")).pipeline;
const nang = (m) => NANG.find(([t]) => m.ca.startsWith(t))?.[1] ?? 0;
// Ca nặng đứng riêng; ca nhẹ của một tệp đi chung một đơn vị. LPT: nặng nhất trước, vào phần nhẹ nhất.
const dv = [], nhe = new Map();
for (const m of ds) { const p = nang(m); if (p) dv.push({ p, ca: [m] }); else { if (!nhe.has(m.tep)) { const d = { p: 0.05, ca: [] }; nhe.set(m.tep, d); dv.push(d); } nhe.get(m.tep).ca.push(m); } }
const phan = Array.from({ length: N }, () => ({ p: 0, ca: [] }));
for (const d of dv.sort((a, b) => b.p - a.p)) { const f = phan.reduce((x, y) => (y.p < x.p ? y : x)); f.p += d.p; f.ca.push(...d.ca); }
const hop = phan.flatMap((f) => f.ca);
if (hop.length !== ds.length || new Set(hop).size !== ds.length) { console.error("hợp các phần khác danh sách"); process.exit(2); }
phan.forEach((f, i) => console.log(`phần ${i + 1}/${N}: ước ${f.p.toFixed(1)}′, ${f.ca.length} ca — ${f.ca.filter(nang).map((m) => m.ca.split(" ")[0]).join(" ")}`));
if (process.argv.includes("--liet")) process.exit(0);
// Chỉ chạy trên máy phát triển: khe phụ hỏng thì may-phu chạy lại lệnh ở máy thu, nơi bộ thu đang chạy — phải từ chối ở đó.
const { vaiMay } = await import(pathToFileURL(path.join(GOC, "scripts/lib/vai-may.mjs")).href);
if (vaiMay() !== "may-phat-trien") { console.error("do-chia-phan: chỉ đo trên máy phát triển"); process.exit(6); }
const SAN_GB = Number(arg("--san-gb", "25"));
// Đĩa máy ảo, đọc qua colima. Không đọc được thì null, bên gọi coi là không đủ chỗ.
const diaGb = () => { const r = spawnSync("colima", ["ssh", "--", "df", "-BM", "--output=avail", "/var/lib/docker"], { encoding: "utf8", timeout: 20000 }); const m = /(\d+)M/.exec(r.stdout ?? ""); return r.status === 0 && m ? +(m[1] / 1024).toFixed(1) : null; };
// Lượt pipeline_that của khe khác: đếm tiến trình chay-that không phải của lượt đo này.
const khac = () => { const r = spawnSync("ps", ["-axo", "command"], { encoding: "utf8" }); return (r.stdout ?? "").split("\n").filter((l) => /^(\S*\/)?node chay-that\.mjs/.test(l) && !l.includes(RA)).length; };
mkdirSync(RA, { recursive: true });
const env = { ...process.env }; for (const k of ["DATABASE_URL", "TEST_DATABASE_URL_ADMIN", "NODE_TEST_CONTEXT"]) delete env[k];
const mau = createWriteStream(path.join(RA, "mau.tsv")); mau.write("giay\tcpu\tram\tdia_gb\ttai_1p\tluot_khac\n");
const t0 = Date.now(), giay = () => Math.round((Date.now() - t0) / 1000);
const con = []; let dung = null;
const dungHet = (ly) => { if (dung) return; dung = ly; console.error(`do-chia-phan: DỪNG — ${ly}`); for (const c of con) c.kill("SIGTERM"); };
for (const s of ["SIGTERM", "SIGINT"]) process.on(s, () => dungHet(s));
const doMau = () => { const r = spawnSync("docker", ["stats", "--no-stream", "--format", "{{.CPUPerc}}\t{{.MemUsage}}", "one-invest-db"], { encoding: "utf8", timeout: 20000 }); const d = diaGb();
  mau.write(`${giay()}\t${(r.stdout || "?\t?").trim()}\t${d}\t${loadavg()[0].toFixed(1)}\t${khac()}\n`);
  if (d === null || d < SAN_GB) dungHet(`đĩa máy ảo ${d ?? "không đọc được"} GB, sàn ${SAN_GB} GB`); return d; };
const chayPhan = (f, i) => { const tep = path.join(RA, `ds-${i + 1}.json`), w = createWriteStream(path.join(RA, `phan-${i + 1}.log`)), bd = giay(); let out = "", mo;
  writeFileSync(tep, JSON.stringify({ pipeline: f.ca }));
  const daMo = new Promise((r) => { mo = r; });
  const c = spawn("bash", ["../db/db-thu.sh", `oneinvest_suite_pt_do${N}p${i + 1}`, "--chay", "node", "chay-that.mjs", "--danh-sach", tep], { cwd: path.join(GOC, "pipeline"), env, stdio: ["ignore", "pipe", "pipe"] });
  con.push(c);
  for (const o of [c.stdout, c.stderr]) o.on("data", (d) => { w.write(d); out += d; if (/chay-that: |^ *[✔✖▶]/m.test(out)) mo(); });
  const xong = new Promise((r) => c.on("close", (ma, tin) => { mo(); w.end(); r({ phan: i + 1, uoc: +f.p.toFixed(1), ma: ma ?? tin, batDau: bd, giay: giay() - bd, soCa: f.ca.length, ca: [...out.matchAll(/^\s*([✔✖﹣]) (.+?) \((\d[\d.]*)ms\)/gm)].filter((m) => Number(m[3]) > 5000).map((m) => [m[1], m[2].slice(0, 40), Math.round(m[3] / 1000)]), dem: [...out.matchAll(/^ℹ (tests|pass|fail|skipped) (\d+)$/gm)].map((m) => `${m[1]} ${m[2]}`).join(" ") }); }));
  return { daMo, xong }; };
// Mở từng phần một: phần trước dựng DB xong thì đo đĩa, còn đủ chỗ cho một bản nữa trên sàn mới mở phần kế.
const dia = [doMau()]; const nhip = setInterval(doMau, 30000); const chay = [];
for (const [i, f] of phan.entries()) {
  if (dung) break;
  const ban = i ? Math.max(1, ...dia.slice(1).map((d, k) => dia[k] - d)) : 0;
  if (i && dia.at(-1) - ban < SAN_GB) { dungHet(`đĩa ${dia.at(-1)} GB không đủ thêm một bản ${ban.toFixed(1)} GB trên sàn ${SAN_GB} GB`); break; }
  const p = chayPhan(f, i); chay.push(p.xong); await p.daMo; dia.push(doMau()); console.log(`mở phần ${i + 1} ở giây ${giay()}, đĩa còn ${dia.at(-1)} GB`);
}
const kq = await Promise.all(chay); clearInterval(nhip); dia.push(doMau()); mau.end();
const ket = { N, luc: new Date(t0).toISOString(), dung, giay: giay(), dia, kq };
writeFileSync(path.join(RA, "ket-qua.json"), JSON.stringify(ket, null, 1)); console.log(JSON.stringify(ket));
process.exitCode = dung ? 5 : kq.every((k) => k.ma === 0) ? 0 : 1;
