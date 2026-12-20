// E3 · AC-3: lệnh kiểm trong config và evals.yaml chỉ đổi đường kit (thay đúng một chuỗi), không đổi nghĩa.
import fs from 'node:fs';
import path from 'node:path';
import { GOC, DUONG_CU, DUONG_MOI, ok, fail, ketThuc, mergeBase, docTaiCommit, docTep, git } from './lib.mjs';

const SLUG = 'nang-kit-delivery-loop-3-9-0';
const AC7 = ['bat-dieu-phoi-cap-du-an', 'lo-trinh-2310'];
const CU = 'marketplaces/acceptance-gate-kit';

// Lõi thuần: thay chuỗi trên bản nền phải ra bản nhánh, bỏ các dòng khoá ht65_* chỉ có ở nhánh.
// Trả {doi: số dòng nền chứa chuỗi cũ, loi: [] mở bằng nhãn doi-nghia / sot}.
export function soThayChuoi(nen, nhanh, boDong = () => false) {
  const loi = [];
  const a = nen.split('\n').map(l => l.split(DUONG_CU).join(DUONG_MOI));
  const b = nhanh.split('\n').filter(l => !boDong(l));
  b.forEach((l, i) => { if (l.includes(CU)) loi.push(`sot: còn chuỗi cũ ở dòng ${i + 1}`); });
  const n = Math.max(a.length, b.length);
  for (let i = 0; i < n; i++) if (a[i] !== b[i]) { loi.push(`doi-nghia: dòng ${i + 1} khác ngoài đường`); break; }
  return { doi: nen.split('\n').filter(l => l.includes(DUONG_CU)).length, loi };
}
const laKhoaHt65 = l => /^\s+ht65_[a-z_]+:/.test(l);

const base = mergeBase();
const nenCfg = docTaiCommit(base, '_acceptance/config.yaml');
const nhanhCfg = docTep('_acceptance/config.yaml');

// 1. Không còn chuỗi cũ ở config và evals.yaml của hồ sơ khác.
let con = nhanhCfg.split('\n').filter(l => l.includes(CU)).length;
for (const d of fs.readdirSync(path.join(GOC, '_acceptance'))) {
  const f = path.join(GOC, '_acceptance', d, 'evals.yaml');
  if (d === SLUG || !fs.existsSync(f)) continue;
  con += fs.readFileSync(f, 'utf8').split('\n').filter(l => l.includes(CU)).length;
}
if (con === 0) ok('AC-3', `0 dòng còn ${CU}`); else fail('AC-3', `${con} dòng còn ${CU}`);

// 2. Mỗi evals.yaml của hồ sơ khác mà nhánh chạm: chỉ đổi đường, có dòng sổ revisit trỏ HT65.
const cham = git(['diff', '--name-only', base, 'HEAD', '--', '_acceptance/*/evals.yaml']).split('\n').filter(Boolean)
  .concat(git(['diff', '--name-only', '--', '_acceptance/*/evals.yaml']).split('\n').filter(Boolean));
for (const f of [...new Set(cham)]) {
  const hs = f.split('/')[1];
  if (hs === SLUG || AC7.includes(hs)) continue;
  const r = soThayChuoi(docTaiCommit(base, f) || '', docTep(f));
  if (r.loi.length) fail('AC-3', `${hs}/evals.yaml: ${r.loi.join('; ')}`); else ok('AC-3', `${hs}/evals.yaml chỉ đổi đường`);
  const so = fs.existsSync(path.join(GOC, '_acceptance', hs, 'decisions.jsonl')) ? docTep(`_acceptance/${hs}/decisions.jsonl`) : '';
  if (so.split('\n').some(l => l.includes('"revisit"') && l.includes(SLUG))) ok('AC-3', `${hs} có dòng sổ revisit trỏ ${SLUG}`);
  else fail('AC-3', `${hs} thiếu dòng sổ revisit trỏ ${SLUG}`);
}

// 3. Phép thử thay chuỗi trên config.
const r = soThayChuoi(nenCfg, nhanhCfg, laKhoaHt65);
if (r.loi.length) fail('AC-3', `config.yaml: ${r.loi.join('; ')}`);
else ok('AC-3', `thay chuỗi trên nền ${base.slice(0, 12)} = bản nhánh (ngoài khoá ht65_*): ${r.doi} dòng đổi`);

// Chiều đỏ: cùng hàm trên bản sao chữ.
const dongs = nhanhCfg.split('\n');
const iGate = dongs.findIndex(l => l.includes(DUONG_MOI) && /design_gate/.test(l));
const pha = {
  'doi-nghia': [dongs.map((l, i) => i === iGate ? l.replace('design-gate.mjs', 'design-gate2.mjs') : l).join('\n'), 'doi-nghia'],
  'sot': [dongs.map((l, i) => i === iGate ? l.split(DUONG_MOI).join(DUONG_CU) : l).join('\n'), 'sot'],
};
for (const [ten, [chu, nhan]] of Object.entries(pha)) {
  const l = soThayChuoi(nenCfg, chu, laKhoaHt65).loi.find(x => x.startsWith(nhan));
  if (l) ok('AC-3', `bản phá ${ten} đỏ: ${l.replace(/^[a-z-]+: /, '')}`); else fail('AC-3', `bản phá ${ten} không đỏ`);
}
ketThuc();
