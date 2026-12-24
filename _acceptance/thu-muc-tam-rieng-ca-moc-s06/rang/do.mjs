// Phép đo của HT91 thư mục tạm riêng cho ca mốc S06. Không chạm DB. Bản cũ đọc ở commit gốc GOC_SHA, không đọc bản trong cây.
//   node _acceptance/thu-muc-tam-rieng-ca-moc-s06/rang/do.mjs E1|E2|E3
import { execFile, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const GOC = path.resolve(import.meta.dirname, '../../..'), GOC_SHA = '93fd5193bb612c34b0cc9c307893b97e782aa148';
const TEP = 'pipeline/scripts/thu-duoi-moc-symlink.test.mjs', LIB = 'pipeline/lib/thu-duoi-moc.mjs', LUOT = 100, LUONG = 4;
const moi = fs.readFileSync(path.join(GOC, TEP), 'utf8'), lib = fs.readFileSync(path.join(GOC, LIB), 'utf8');
const cu = execFileSync('git', ['show', `${GOC_SHA}:${TEP}`], { cwd: GOC, encoding: 'utf8' });
const tam = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'ht91-')));
process.on('exit', () => fs.rmSync(tam, { recursive: true, force: true }));
let hong = 0, dem = 0;
const xet = (dung, loi) => { console.log(`${dung ? 'ok  ' : 'FAIL'} ${loi}`); if (!dung) hong++; };
const DUNG = path.join(tam, 'dong-ho-dung.mjs');
fs.writeFileSync(DUNG, 'Date.now = () => 1797000000000;\n');
/** Dựng cây con đủ để tệp test chạy với mã cho trước. */
function cay(test, ma = lib) {
  const g = path.join(tam, `cay-${++dem}`);
  for (const [f, chu] of [[TEP, test], [LIB, ma]]) { fs.mkdirSync(path.dirname(path.join(g, f)), { recursive: true }); fs.writeFileSync(path.join(g, f), chu); }
  return g;
}
/** Chạy tệp test một lượt; mọi lượt của một cây dùng chung thư mục tạm, như hai lượt chấm trên cùng máy. */
const mot = (g, dungGio) => new Promise((xong) => {
  const t = path.join(g, 'tmp'); fs.mkdirSync(t, { recursive: true });
  execFile(process.execPath, [...(dungGio ? ['--import', DUNG] : []), '--test-reporter=tap', path.join(g, TEP)], { cwd: g, encoding: 'utf8', env: { PATH: process.env.PATH, HOME: t, TMPDIR: t } },
    (loi, ra) => xong({ ma: loi ? loi.code ?? 128 : 0, ra, ca: [...ra.matchAll(/^(not ok|ok) \d+ - (.*)$/gm)].map((m) => [m[2], m[1] === 'ok']) }));
});
async function lap(g, dungGio) {
  let i = 0; const kq = [];
  await Promise.all(Array.from({ length: LUONG }, async () => { while (i < LUOT) { i++; kq.push(await mot(g, dungGio)); } }));
  return kq;
}
const doCua = (kq) => kq.filter((r) => r.ma !== 0);
const conLai = (g) => fs.readdirSync(path.join(g, 'tmp'));

async function E1() {
  const gm = cay(moi), gc = cay(cu), gt = cay(moi);
  const dung = await lap(gm, true), that = await lap(gt, false), truoc = await lap(gc, true);
  xet(dung.length === LUOT && !doCua(dung).length && dung.every((r) => r.ca.length === 3), `bản mới, đồng hồ đứng yên, ${LUONG} luồng: ${doCua(dung).length}/${LUOT} lượt đỏ, mỗi lượt đủ 3 ca`);
  xet(that.length === LUOT && !doCua(that).length && that.every((r) => r.ca.length === 3), `bản mới, đồng hồ thật, ${LUONG} luồng: ${doCua(that).length}/${LUOT} lượt đỏ, mỗi lượt đủ 3 ca`);
  xet(!conLai(gm).length && !conLai(gt).length, `bản mới không để lại thư mục tạm nào: còn ${conLai(gm).length + conLai(gt).length}`);
  const ls = doCua(truoc);
  xet(ls.length > 0 && ls.some((r) => /ENOENT/.test(r.ra) && /mocsym-goc/.test(r.ra)), `chiều đỏ, bản cũ, đồng hồ đứng yên, ${LUONG} luồng: ${ls.length}/${LUOT} lượt đỏ, lỗi ENOENT ở mocsym-goc`);
  const mot1 = await mot(cay(cu), true);
  xet(mot1.ma === 0, 'đối chứng: bản cũ chạy một mình với cùng đồng hồ đứng yên thì xanh');
}
const CA = ['SYMLINK', 'ĐƯỜNG THẬT', 'KHÔNG im lặng'];
async function E2() {
  const PHA = [
    ['không chuẩn hoá đường symlink', 'realpathSync(process.argv[1]) === fileURLToPath', 'process.argv[1] === fileURLToPath', [false, true, false]],
    ['giữ id đầu thay vì id cuối', 'daCo.slice(-toiDa)', 'daCo.slice(0, toiDa)', [false, false, true]],
    ['cắt lệch trần một id', 'daCo.slice(-toiDa)', 'daCo.slice(-toiDa - 1)', [false, false, true]],
    ['không cắt được thì im lặng', 'console.log(JSON.stringify(kq ?? { daCat: false, lyDo: "doc-loi" }))', 'if (kq) console.log(JSON.stringify(kq))', [true, true, false]],
  ];
  const nen = await mot(cay(moi));
  xet(nen.ma === 0 && nen.ca.length === 3 && CA.every((c, i) => nen.ca[i][0].includes(c)), `mã lành: ba ca xanh (${nen.ca.length})`);
  for (const [ten, a, b, mong] of PHA) {
    const ma = lib.split(a).length === 2 ? lib.replace(a, b) : null;
    if (!ma) { xet(false, `mã hỏng «${ten}»: không thấy đúng một chỗ để phá`); continue; }
    const r = await mot(cay(moi, ma)), rc = await mot(cay(cu, ma));
    const co = r.ca.map((c) => c[1]);
    xet(r.ma !== 0 && JSON.stringify(co) === JSON.stringify(mong), `mã hỏng «${ten}»: ca ${co.map((x, i) => (x ? '' : i + 1)).filter(Boolean).join(', ')} đỏ`);
    xet(JSON.stringify(rc.ca) === JSON.stringify(r.ca), `mã hỏng «${ten}»: bản cũ chạy một mình cho cùng kết quả từng ca`);
  }
}
/** Phép thay của hàng này, áp lên bản cũ phải ra đúng bản mới. */
const thay = (s) => s.replace(/join\(tmpdir\(\), "(mocsym-goc\d?-)", String\(Date\.now\(\)\)\)/g, 'mkdtempSync(join(tmpdir(), "$1"))').replace('  mkdirSync(goc, { recursive: true });\n', '').replace('mkdtempSync, mkdirSync, writeFileSync', 'mkdtempSync, writeFileSync');
const GIO = String.raw`(?:Date\.now\(\)|new Date\(\)|performance\.now\(\)|process\.hrtime)`;
const RIENG = /mkdtemp|Math\.random|randomUUID|randomBytes|randomInt|process\.pid/;
/** Dòng đặt đường trong thư mục tạm bằng giờ (thẳng, hay qua một biến gán từ giờ) mà không có phần nào riêng cho lượt chạy. */
function chiTheoGio(s) {
  const bien = [...s.matchAll(new RegExp(String.raw`(?:const|let|var)\s+(\w+)\s*=\s*([^;\n]*${GIO}[^;\n]*)`, 'g'))].filter((m) => !RIENG.test(m[2]) && !/tmpdir\(\)|\/tmp\//.test(m[2])).map((m) => m[1]);
  const theo = new RegExp(`${GIO}${bien.length ? String.raw`|\b(?:${bien.join('|')})\b` : ''}`);
  return s.split('\n').some((d) => /\bjoin\(|\$\{|\+/.test(d) && /tmpdir\(\)|["'`]\/tmp\//.test(d) && theo.test(d.replace(/^\s*(?:const|let|var)\s+\w+/, '')) && !RIENG.test(d));
}
async function E3() {
  const so = (cu.match(/Date\.now\(\)/g) ?? []).length;
  xet(so === 3 && thay(cu) === moi, `bản mới bằng bản cũ sau đúng ${so} chỗ thay tên thư mục tạm và bỏ một lệnh dựng thư mục thừa; mọi câu kiểm giữ nguyên`);
  xet(thay(cu) !== moi.replace('200, "mốc sau cắt còn đúng trần"', '201, "mốc sau cắt còn đúng trần"'), 'chiều đỏ: nới một câu kiểm trong bản mới thì bị nêu');
  const tep = execFileSync('git', ['ls-files', '--', 'pipeline', 'scripts', 'app/tests', 'agent/tests', 'data-api'], { cwd: GOC, encoding: 'utf8', maxBuffer: 1 << 28 }).split('\n').filter((f) => /\.i?test\.(m?[jt]sx?)$/.test(f));
  const con = tep.filter((f) => chiTheoGio(fs.readFileSync(path.join(GOC, f), 'utf8')));
  xet(tep.length > 300 && !con.length, `${tep.length} tệp test ngoài collector: ${con.length} tệp còn đặt tên thư mục tạm chỉ theo giờ ${con.join(', ')}`);
  const CAY = [['bản cũ của tệp này', cu], ['giờ gán vào biến rồi mới ghép tên', 'const t = Date.now();\nconst g = join(tmpdir(), `x-${t}`);'], ['new Date().getTime()', 'const g = join(tmpdir(), "x" + new Date().getTime());']];
  for (const [ten, chu] of CAY) xet(chiTheoGio(chu), `chiều đỏ: phép quét nêu ${ten}`);
  xet(!chiTheoGio('const g = mkdtempSync(join(tmpdir(), "x-"));\nconst t = Date.now();'), 'đối chứng: mkdtempSync cạnh một phép đo giờ thì không bị nêu');
}
const E = { E1, E2, E3 }[process.argv[2]];
if (!E) { console.error('dùng: do.mjs E1|E2|E3'); process.exit(2); }
await E();
process.exitCode = hong ? 1 : 0;
