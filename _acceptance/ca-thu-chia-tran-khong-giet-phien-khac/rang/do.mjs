// Phép đo của HT101 ca thử chia trần không giết phiên khác. Không chạm DB. Bản cũ đọc ở commit gốc GOC_SHA.
//   node _acceptance/ca-thu-chia-tran-khong-giet-phien-khac/rang/do.mjs E1|E2|E3
import { execFile, execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const GOC = path.resolve(import.meta.dirname, '../../..'), GOC_SHA = '275b1da20dd1666bf35e34bbfa1bb950b38415c1';
const TEP = 'scripts/zalo-import-chia-tran-zcode.test.mjs', KEM = ['scripts/zalo-import-daily.sh', 'scripts/lib/job-step.sh'];
const TEN_CU = 'doc-gop-phong-term.mjs', LECH = 12_000;
const oGoc = (f) => execFileSync('git', ['show', `${GOC_SHA}:${f}`], { cwd: GOC, encoding: 'utf8' });
const moi = fs.readFileSync(path.join(GOC, TEP), 'utf8'), cu = oGoc(TEP);
const TEN_MOI = moi.match(/^const TEN_PHOT = "([^"]+)";$/m)?.[1];
if (!TEN_MOI) { console.error('không đọc được TEN_PHOT của tệp đang chấm'); process.exit(2); }
const tam = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'ht101-')));
// Bản cũ giết theo tên trên cả máy, nên trong phép đo nó mang tên tệp giả riêng: không đụng lượt test thật của phiên nào.
const TEN_CU_RIENG = `phot-cu-${path.basename(tam)}.mjs`, cuRieng = cu.replaceAll(TEN_CU, TEN_CU_RIENG);
const cuMotMinh = cu.replaceAll(TEN_CU, `phot-cu-mot-minh-${path.basename(tam)}.mjs`);
const ngu = (ms) => new Promise((r) => setTimeout(r, ms));
const moiChay = [];
process.on('exit', () => { for (const p of moiChay) try { p.kill('SIGKILL'); } catch {} fs.rmSync(tam, { recursive: true, force: true }); });
for (const t of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(t, () => process.exit(1)); // bị ngắt giữa chừng cũng dọn
let hong = 0, dem = 0;
const xet = (dung, loi) => { console.log(`${dung ? 'ok  ' : 'FAIL'} ${loi}`); if (!dung) hong++; };
/** Cây con đủ để tệp test chạy. Bản mới dùng script và job-step của cây đang chấm, bản cũ dùng của commit gốc. */
function cay(test) {
  const g = path.join(tam, `cay-${++dem}`);
  for (const f of KEM) { fs.mkdirSync(path.dirname(path.join(g, f)), { recursive: true }); fs.writeFileSync(path.join(g, f), test === moi ? fs.readFileSync(path.join(GOC, f)) : oGoc(f)); }
  fs.writeFileSync(path.join(g, TEP), test);
  return g;
}
const chay = (test, mau) => new Promise((xong) => {
  const { NODE_TEST_CONTEXT, ...env } = process.env;
  execFile(process.execPath, ['--test', '--test-reporter=tap', `--test-name-pattern=${mau}`, TEP], { cwd: cay(test), encoding: 'utf8', env, maxBuffer: 1 << 26 },
    (loi, ra) => xong({ ma: loi ? loi.code ?? 128 : 0, ra, ca: [...ra.matchAll(/^(not ok|ok) \d+ - (.*)$/gm)].filter((m) => !/# SKIP/.test(m[2])).map((m) => [m[2], m[1] === 'ok']) }));
});
const cap = (test, mau) => Promise.all([chay(test, mau), ngu(LECH).then(() => chay(test, mau))]);
const doCua = (r) => r.ca.filter(([, d]) => !d).map(([t]) => t);

// Cặp bản cũ chỉ chạy hai ca giữ tiến trình mồ côi 40 giây: lệch 12 giây thì lượt 1 luôn dọn trúng lúc lượt 2 đang chờ. Chạy đủ
// năm ca thì hai lượt cũ chờ lẫn nhau rồi trôi về cùng nhịp, số ca đỏ đổi theo giờ.
const NAM = '2311-5 \\([56]\\)', HAI = '2311-5 \\(6\\) chiều đỏ';
async function E1() {
  const [m, c, mot] = await Promise.all([cap(moi, '.'), cap(cuRieng, HAI), chay(cuMotMinh, NAM)]);
  const tron = moi.match(/^test\(/gm).length;
  m.forEach((r, i) => xet(r.ma === 0 && r.ca.length === tron && tron >= 24 && !doCua(r).length, `bản mới, hai lượt trọn tệp cùng lúc, lượt ${i + 1}: ${r.ca.length - doCua(r).length}/${r.ca.length} ca đạt`));
  const d = c.flatMap(doCua);
  xet(c.every((r) => r.ca.length === 2) && d.length > 0 && c.some((r) => /Missing expected rejection/.test(r.ra)), `chiều đỏ, bản cũ, hai lượt cùng lúc: ${d.length} ca đỏ, «Missing expected rejection»`);
  xet(mot.ma === 0 && mot.ca.length === 5, `đối chứng, bản cũ chạy một mình: ${mot.ca.length - doCua(mot).length}/${mot.ca.length} ca đạt`);
}
/** Tiến trình của «phiên khác»: cùng tên tệp giả, thư mục khác. */
function phienKhac(ten) {
  const d = path.join(tam, `phien-khac-${++dem}`), f = path.join(d, 'pipeline', ten);
  fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, 'setInterval(() => {}, 1000);\n');
  const p = spawn(process.execPath, [f], { stdio: 'ignore' }); moiChay.push(p);
  return p;
}
async function E2() {
  const CA = '2311-5 \\([56]\\):';
  const [km, kc] = [phienKhac(TEN_MOI), phienKhac(TEN_CU_RIENG)];
  await ngu(500);
  xet(km.exitCode === null && kc.exitCode === null, 'đối chứng: hai tiến trình của phiên khác đang sống trước khi chạy');
  const [m, c] = await Promise.all([chay(moi, CA), chay(cuRieng, CA)]);
  await ngu(300);
  xet(m.ma === 0 && m.ca.length === 2, 'bản mới: ca (5) và (6) đạt dù phiên khác có tiến trình cùng tên tệp');
  xet(km.exitCode === null && km.signalCode === null, 'bản mới: tiến trình của phiên khác còn sống');
  xet(c.ca.length === 2 && /not ok .*\(5\)/.test(c.ra) && /phải bị KILL/.test(c.ra), 'chiều đỏ, bản cũ: ca (5) đếm nhầm tiến trình của phiên khác nên đỏ');
  xet(kc.signalCode === 'SIGKILL', `chiều đỏ, bản cũ: tiến trình của phiên khác bị giết (${kc.signalCode})`);
}
/** Mọi chỗ bản mới được khác bản cũ, [chữ cũ, chữ mới, số lần]. Ngoài danh sách này hai tệp phải bằng nhau từng chữ. */
const DOI = [
  [`setInterval(() => {}, 1000);\\n';\nconst DG_PHOT`, `setTimeout(() => {}, 300_000);\\n'; // tự hết sau 5 phút: lượt test bị ngắt giữa ca thì không sót mãi\nconst DG_PHOT`, 1],
  [`const DG_PHOT = '#!/bin/bash\\nnode "$(dirname "$0")/doc-gop-phong-term.mjs"\\n';`,
    `const TEN_PHOT = "node-gia-phot-term.mjs";\nconst DG_PHOT = \`#!/bin/bash\\nnode "$(dirname "$0")/\${TEN_PHOT}"\\n\`;\n// Đếm và dọn theo đường đầy đủ trong ROOT tạm của ca, không theo tên tệp: hai lượt test cùng máy thì cùng tên tệp.\nconst tepPhot = (root) => join(root, "pipeline", TEN_PHOT);`, 1],
  [`join(root, "pipeline", "doc-gop-phong-term.mjs")`, 'tepPhot(root)', 1],
  ['const demTheoDau =', 'const pidTheoDau =', 1],
  ['.filter((l) => l.includes(dau)).length;', '.filter((l) => l.includes(dau)).map((l) => parseInt(l, 10));', 1],
  ['if (demTheoDau(dau) === 0)', 'if (pidTheoDau(dau).length === 0)', 1],
  ['return demTheoDau(dau);', 'return pidTheoDau(dau).length;', 1],
  ['{ try { execFileSync("pkill", ["-9", "-f", dau]); } catch {} };', '{ for (const pid of pidTheoDau(dau)) try { process.kill(pid, "SIGKILL"); } catch {} };', 1],
  ['donCon("doc-gop-phong-term.mjs")', 'donCon(tepPhot(root))', 1],
  ['choHet("doc-gop-phong-term.mjs")', 'choHet(tepPhot(root))', 2],
];
/** Lời gọi đếm hay dọn không bó trong thư mục tạm của ca, cùng mọi lệnh tìm hay giết theo tên. */
const theoTen = (s) => [...s.matchAll(/\b(?:choHet|donCon)\((?!dau\b)(?!tepPhot\(root\)\))(?!join\(root,)[^\n]{0,40}/g)].map((m) => m[0]).concat(s.match(/\b(?:pkill|killall|pgrep)\b/g) ?? []);
async function E3() {
  let ke = cu, khop = true;
  for (const [a, b, n] of DOI) { khop &&= ke.split(a).length === n + 1; ke = ke.replaceAll(a, () => b); }
  xet(khop && ke === moi, `bản mới bằng bản cũ từng chữ sau đúng ${DOI.length} chỗ đổi đã khai`);
  for (const [ten, a, b] of [['mẫu lỗi mong đợi', '/phải được kẹp và báo/));', '/./));'], ['chuỗi đột biến', ': # đột biến: bỏ', ': # khác: bỏ'], ['trần thời gian', 'ZALO_IMPORT_TRAN_TONG: "6"', 'ZALO_IMPORT_TRAN_TONG: "9"']]) {
    xet(moi.includes(a) && ke !== moi.replace(a, () => b), `chiều đỏ: đổi một ${ten} thì bị nêu`);
  }
  xet(theoTen(moi).length === 0, `bản mới: ${theoTen(moi).length} chỗ đếm hay giết ngoài thư mục tạm của ca`);
  xet(theoTen(cu).length === 4, `chiều đỏ, bản cũ: ${theoTen(cu).length} chỗ`);
  const lui = theoTen(moi.replace('choHet(tepPhot(root))', 'choHet(TEN_PHOT)'));
  xet(lui.length === 1, `chiều đỏ: đếm lại theo hằng TEN_PHOT thì bị nêu (${lui.length} chỗ)`);
}
const phep = { E1, E2, E3 }[process.argv[2]];
if (!phep) { console.error('dùng: do.mjs E1|E2|E3'); process.exit(2); }
await phep();
console.log(hong ? `CHƯA ĐẠT: ${hong} dòng` : 'ĐẠT');
process.exit(hong ? 1 : 0); // tiến trình mồi còn sống sẽ giữ node lại; chúng bị dừng ở 'exit'
