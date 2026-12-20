// E2 · AC-2: lớp chép CI trùng byte gói acceptance-gate 3.10.0 (bỏ tệp nhãn tin_hieu, kho không khai), cộng opportunity-template.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { GOC, AGK, KIT_VER, ok, fail, ketThuc, thieuTienDe, danhSachChep } from './lib.mjs';

const OPP = 'skills/acceptance/references/opportunity-template.md';

// Lõi thuần: so danh sách tệp giữa gói `ag` và kho `goc`; trả {trung:[], loi:[]} (lỗi mở bằng nhãn ghim lech/thieu/js-cu).
export function soChep(ag, goc, ds) {
  const trung = [], loi = [];
  for (const { tep, nguon } of ds) {
    const a = path.join(ag, nguon), b = path.join(goc, tep);
    if (!fs.existsSync(a)) { loi.push(`gói thiếu ${nguon}`); continue; }
    if (!fs.existsSync(b)) { loi.push(`thieu: thiếu ${tep}`); continue; }
    if (Buffer.compare(fs.readFileSync(a), fs.readFileSync(b)) !== 0) loi.push(`lech: lệch ${tep}`); else trung.push(tep);
  }
  if (fs.existsSync(path.join(goc, 'lib/out-of-contract.js'))) loi.push('js-cu: còn lib/out-of-contract.js');
  return { trung, loi };
}

if (!fs.existsSync(AGK)) thieuTienDe(`không có gói acceptance-gate ${KIT_VER} ở ${AGK} (bước 5)`);
const ds = [...danhSachChep().filter(x => x.nhan !== 'tin_hieu'), { tep: OPP, nguon: OPP }];
const { trung, loi } = soChep(AGK, GOC, ds);
for (const t of trung) console.log(`trung ${t}`);
if (loi.filter(l => !l.startsWith('js-cu')).length === 0) ok('AC-2', `${trung.length}/${ds.length} trùng byte ${KIT_VER}`);
else for (const l of loi.filter(x => !x.startsWith('js-cu'))) fail('AC-2', l);
if (loi.some(l => l.startsWith('js-cu'))) fail('AC-2', 'còn lib/out-of-contract.js'); else ok('AC-2', 'không có lib/out-of-contract.js');

// Chiều đỏ: thư mục tạm chép ba tệp liên quan, cùng hàm.
const tam = fs.mkdtempSync(path.join(os.tmpdir(), 'ht65-chep-'));
try {
  const ba = ds.filter(x => ['lib/evidence-core.cjs', 'scripts/so-khoa.cjs'].includes(x.tep));
  for (const { tep, nguon } of ba) { fs.mkdirSync(path.dirname(path.join(tam, tep)), { recursive: true }); fs.copyFileSync(path.join(AGK, nguon), path.join(tam, tep)); }
  const pha = {
    lech: [() => fs.appendFileSync(path.join(tam, 'lib/evidence-core.cjs'), ' '), 'lech'],
    thieu: [() => fs.rmSync(path.join(tam, 'scripts/so-khoa.cjs')), 'thieu'],
    'js-cu': [() => fs.writeFileSync(path.join(tam, 'lib/out-of-contract.js'), ''), 'js-cu'],
  };
  for (const [ten, [doi, nhan]] of Object.entries(pha)) {
    doi();
    const l = soChep(AGK, tam, ba).loi.find(x => x.startsWith(nhan));
    if (l) ok('AC-2', `bản phá ${ten} đỏ: ${l.replace(/^[a-z-]+: /, '')}`); else fail('AC-2', `bản phá ${ten} không đỏ`);
  }
} finally { fs.rmSync(tam, { recursive: true, force: true }); }
ketThuc();
