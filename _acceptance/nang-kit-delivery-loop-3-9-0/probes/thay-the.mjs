// E7 · AC-7: hai hồ sơ hứa chợ cũ — bat-dieu-phoi-cap-du-an E1–E4 thay bởi HT65#AC-1; lo-trinh-2310 giữ evals.yaml, chỉ thêm dòng sổ.
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { GOC, ok, fail, ketThuc, mergeBase, docTaiCommit, docTep } from './lib.mjs';

const SLUG = 'nang-kit-delivery-loop-3-9-0';
const BDP = 'bat-dieu-phoi-cap-du-an', LT = 'lo-trinh-2310';
const TRO = `${SLUG}#AC-1`, BON = ['E1', 'E2', 'E3', 'E4'];
const DESIGN = 'docs/superpowers/specs/2026-12-20-nang-kit-delivery-loop-3-9-0-design.md';
const { parseEvals } = createRequire(import.meta.url)(path.join(GOC, 'lib/eval-yaml.cjs'));
const bo = s => String(s ?? '').replace(/\s+#.*$/, '').trim().replace(/^["']|["']$/g, '');

// Lõi thuần.
export function kiemThay(evalsText) {
  const ds = parseEvals(evalsText, ['status', 'superseded_by']);
  return BON.filter(id => { const e = ds.find(x => x.id === id); return !e || bo(e.status) !== 'not-run' || bo(e.superseded_by) !== TRO; });
}
export const kiemThe = design => BON.filter(id => !design.includes(`${BDP}/${id}`));
export const loTrinhTrung = (nen, nhanh) => nen === nhanh;
// Dòng đỏ của lo_trinh_static chỉ được là «răng phủ» rc=0, phủ đủ mã, đỏ vì cảnh báo (không có «lỗi:») — hai dòng đã đỏ ở merge-base.
const RANG_PHU_CANH_BAO = /^FAIL răng phủ (\S+): rc=0, phủ (\d+) mã, phạm vi \2 mã, cần \2; cảnh báo:/;
export function doMoi(out) {
  return out.split('\n').filter(l => l.startsWith('FAIL') && !(RANG_PHU_CANH_BAO.test(l) && !/(^|; )lỗi:/.test(l)));
}

const bdpEvals = docTep(`_acceptance/${BDP}/evals.yaml`);
const thieu = kiemThay(bdpEvals);
for (const id of BON) {
  if (thieu.includes(id)) fail('AC-7', `${BDP}/${id} chưa khai not-run + superseded_by ${TRO}`);
  else ok('AC-7', `${BDP}/${id} not-run, superseded_by ${TRO}`);
}
const design = docTep(DESIGN);
const thieuThe = kiemThe(design);
if (thieuThe.length) fail('AC-7', `design doc thiếu thẻ: ${thieuThe.map(i => `${BDP}/${i}`).join(', ')}`);
else ok('AC-7', `design doc nêu đủ bốn thẻ ${BDP}/E1…E4`);

const base = mergeBase();
const ltNen = docTaiCommit(base, `_acceptance/${LT}/evals.yaml`), ltNhanh = docTep(`_acceptance/${LT}/evals.yaml`);
if (loTrinhTrung(ltNen, ltNhanh)) ok('AC-7', `${LT}/evals.yaml trùng merge-base ${base.slice(0, 12)}`);
else fail('AC-7', `${LT}/evals.yaml khác merge-base`);

const r = spawnSync('bash', ['scripts/check-lo-trinh.sh', 'static'], { cwd: GOC, encoding: 'utf8', timeout: 600000 });
const out = (r.stdout || '') + (r.stderr || '');
const s1 = out.split('\n').find(l => l.includes('settings.json:')) || '';
if (s1.startsWith('ok')) ok('AC-7', `lo_trinh_static bước 1: ${s1.slice(5)}`); else fail('AC-7', `lo_trinh_static bước 1: ${s1 || 'không có dòng'}`);
const moi = doMoi(out);
const cu = out.split('\n').filter(l => l.startsWith('FAIL') && !moi.includes(l));
if (moi.length) fail('AC-7', `lo_trinh_static có dòng đỏ ngoài hai dòng răng phủ đã đỏ ở merge-base: ${moi.map(l => l.slice(0, 160)).join(' | ')}`);
else ok('AC-7', `lo_trinh_static thoát ${r.status}: không dòng đỏ mới; ${cu.length} dòng răng phủ đỏ vì cảnh báo, đã đỏ ở merge-base ${base.slice(0, 12)} (${cu.map(l => l.match(RANG_PHU_CANH_BAO)[1]).join(', ') || '—'})`);

for (const hs of [BDP, LT]) {
  const so = docTep(`_acceptance/${hs}/decisions.jsonl`);
  if (so.split('\n').some(l => l.includes('"revisit"') && l.includes(SLUG))) ok('AC-7', `${hs} có dòng sổ revisit trỏ ${SLUG}`);
  else fail('AC-7', `${hs} thiếu dòng sổ revisit trỏ ${SLUG}`);
}

// Chiều đỏ: cùng hàm trên bản sao trong bộ nhớ.
const boTro = bdpEvals.split('\n').filter((l, i, a) => !(l.includes('superseded_by') && a.slice(0, i).reverse().find(x => /- id:/.test(x))?.includes('E4'))).join('\n');
if (kiemThay(boTro).includes('E4')) ok('AC-7', 'bản phá thieu-tro đỏ: E4'); else fail('AC-7', 'bản phá thieu-tro không đỏ');
if (kiemThe(design.split(`${BDP}/E4`).join('')).includes('E4')) ok('AC-7', 'bản phá thieu-the đỏ: E4'); else fail('AC-7', 'bản phá thieu-the không đỏ');
if (!loTrinhTrung(ltNen, ltNhanh + '# ht65-pha\n')) ok('AC-7', 'bản phá lo-trinh-sua đỏ'); else fail('AC-7', 'bản phá lo-trinh-sua không đỏ');
const doGia = 'FAIL bản chép khác kit: scripts/lo-trinh.mjs';
if (doMoi(out + '\n' + doGia).includes(doGia)) ok('AC-7', 'bản phá do-moi đỏ: bản chép khác kit'); else fail('AC-7', 'bản phá do-moi không đỏ');
ketThuc();
