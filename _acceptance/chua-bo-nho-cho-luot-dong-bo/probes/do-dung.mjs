// do-dung.mjs — HT130 E4 (AC-4): hai mươi lượt mô hình (trọn, đổi kiểu × có, không NG5 × năm trần), tối đa bốn lượt một lúc.
// Mức thật: lượt cùng kịch bản có --expose-gc, ép dọn rác lúc thoát khi mọi gói còn được giữ. Khoảng cho phép viết trước: 80% tới 125%.
// Chiều đỏ: bản sao tệp đo chỉ nhận lần dọn rác lớn phải có ít nhất một lượt dưới 80%, nếu không thì phép đo này không bắt được cách đọc sai.
import { execFile } from "node:child_process";
import { mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const TEP_DO = path.resolve(HERE, "../../../scripts/lib/do-bo-nho.cjs");
const MO_HINH = path.join(HERE, "mo-hinh.mjs");
const KIEU = ["tron", "doi-kieu"], NG5 = ["0", "1"], TRAN = [480, 600, 819, 1000, 1400], SAN = 80, NOC = 125;
const KHUON = /^BO NHO \[cloud-sync\] ma 0 giu (\d+) MB tran \d+ MB ti-le \d+ rss \d+ MB don (\d+)$/m;
const tam = mkdtempSync(path.join(realpathSync(tmpdir()), "ht130-dd-"));
process.on("exit", () => rmSync(tam, { recursive: true, force: true }));

const chay = (co, kieu, ng5) => new Promise((xong) =>
  execFile(process.execPath, [...co, MO_HINH, kieu, "350", ng5], { encoding: "utf8", timeout: 120_000, env: { PATH: process.env.PATH } },
    (loi, ra, err) => xong({ ma: loi ? (loi.code ?? loi.signal) : 0, ra, err })));
async function boBon(viec) {
  const kq = Array(viec.length);
  let i = 0;
  await Promise.all(Array.from({ length: 4 }, async () => { while (i < viec.length) { const k = i++; kq[k] = await viec[k](); } }));
  return kq;
}

const thuc = path.join(tam, "thuc.cjs");
writeFileSync(thuc, 'process.on("exit", () => { global.gc(); global.gc(); console.error("THAT " + process.memoryUsage().heapUsed / 1048576); });');
const goc = readFileSync(TEP_DO, "utf8"), NEO = "boGhi.stop().statistics;";
if (!goc.includes(NEO)) throw new Error("mỏ neo của chiều đỏ đã đổi");
const chiLon = path.join(tam, "chi-lon.cjs");
writeFileSync(chiLon, goc.replace(NEO, 'boGhi.stop().statistics.filter((x) => x.gcType.startsWith("MarkSweep"));'));

const loi = [];
const canh = KIEU.flatMap((k) => NG5.map((n) => [k, n]));
const that = new Map((await boBon(canh.map(([k, n]) => async () => {
  const r = await chay(["--expose-gc", "--require", thuc], k, n);
  const m = Number(r.err.match(/^THAT ([\d.]+)$/m)?.[1]);
  if (r.ma !== 0 || !(m > 100)) throw new Error(`lượt mức thật ${k} NG5=${n} hỏng: mã ${r.ma}`);
  return [`${k}/${n}`, m];
}))));
const luot = canh.flatMap(([k, n]) => TRAN.map((t) => ({ k, n, t })));
const do_ = (tep) => boBon(luot.map(({ k, n, t }) => async () => {
  const r = await chay([`--max-old-space-size=${t}`, "--require", tep], k, n);
  const m = r.err.match(KHUON);
  return m ? { giu: Number(m[1]), don: Number(m[2]), pt: Math.round((Number(m[1]) / that.get(`${k}/${n}`)) * 100) } : { hong: r.ma };
}));
const kq = await do_(TEP_DO);
console.log("kiểu      NG5  trần   thật   đo    đo/thật  lần dọn");
luot.forEach(({ k, n, t }, i) => {
  const x = kq[i], th = that.get(`${k}/${n}`);
  if (x.hong !== undefined) { loi.push(`${k} NG5=${n} trần ${t}: lượt không có dòng đo, mã ${x.hong}`); return; }
  console.log(`${k.padEnd(9)} ${n}    ${String(t).padStart(4)}  ${th.toFixed(0).padStart(5)}  ${String(x.giu).padStart(4)}  ${String(x.pt).padStart(5)}%   ${x.don}`);
  const ti = (x.giu / th) * 100;
  if (ti < SAN || ti > NOC) loi.push(`${k} NG5=${n} trần ${t}: đo ${x.giu} MB, thật ${th.toFixed(0)} MB, ${ti.toFixed(1)}%`);
});
const cay = await do_(chiLon);
const duoi = cay.filter((x) => x.pt < SAN);
console.log(`chiều đỏ, chỉ đọc sau lần dọn lớn: ${duoi.length} lượt dưới ${SAN}%, thấp nhất ${Math.min(...cay.map((x) => x.pt ?? 999))}%`);
if (!duoi.length) loi.push("chiều đỏ không đỏ: bản chỉ đọc sau lần dọn lớn vẫn trong khoảng");
for (const l of loi) console.log(`LỖI: ${l}`);
console.log(`độ sai: ${luot.length} lượt, ${loi.length} lỗi`);
process.exit(loi.length ? 1 : 0);
