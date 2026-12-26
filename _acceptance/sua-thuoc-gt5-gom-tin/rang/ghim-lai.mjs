// HT89 (AC-4): ghim lại GT5 chỉ được đổi dòng verified_commit, nối mục «### Re-pin» vào cuối báo cáo, và nối dòng repin/repin-do vào run-log.
// Chữ ký, phán quyết và mọi kết quả cũ phải giữ từng byte. Dùng: node ghim-lai.mjs <mã gốc> <mã sau>
import { execFileSync } from 'node:child_process';
const G = '_acceptance/khoa-gom-hai-tang', BC = `${G}/evidence-report.md`, SO = `${G}/run-log.jsonl`;
const PIN = /^verified_commit: [0-9a-f]{40}$/m;
const doc = (ma, tep) => execFileSync('git', ['show', `${ma}:${tep}`], { encoding: 'utf8', maxBuffer: 1 << 28 });

export function xetBaoCao(cu, moi) {
  if (!PIN.test(cu) || !PIN.test(moi)) return 'không thấy dòng verified_commit đủ 40 ký tự';
  const a = cu.replace(PIN, 'PIN'), b = moi.replace(PIN, 'PIN');
  if (!b.startsWith(a)) return 'phần cũ của báo cáo GT5 đã đổi';
  const la = b.slice(a.length).split('\n').filter((d) => d.trim() && !/^(### Re-pin lần \d+ — |run_id: |sha: [0-9a-f]{40} )/.test(d));
  if (la.length) return `báo cáo GT5 có dòng thêm ngoài mục Re-pin: ${la[0].slice(0, 80)}`;
  const doiPin = cu.match(PIN)[0] !== moi.match(PIN)[0], coMuc = /^### Re-pin/m.test(b.slice(a.length));
  return doiPin === coMuc ? '' : 'đổi verified_commit mà không có mục Re-pin, hoặc ngược lại';
}
export function xetSo(cu, moi) {
  if (!moi.startsWith(cu)) return 'dòng cũ của run-log GT5 đã đổi';
  for (const d of moi.slice(cu.length).split('\n').filter(Boolean)) {
    let k; try { k = JSON.parse(d).kind; } catch { k = 'không đọc được'; }
    if (k !== 'repin' && k !== 'repin-do') return `run-log GT5 có dòng thêm loại «${k}»`;
  }
  return '';
}

// Tự kiểm: lượt ghim lại thật ngày 19/12 phải qua; bảy cách làm sai phải bị bắt đúng câu.
const MAU = 'c7a203900b2e1c44fcbfec96d7bc2b31c8cbe9a4';
const [r0, r1, s0, s1] = [doc(`${MAU}^`, BC), doc(MAU, BC), doc(`${MAU}^`, SO), doc(MAU, SO)];
const doi = (s, x, y) => { const m = s.replace(x, y); if (m === s) { console.error(`TỰ KIỂM HỎNG: không cấy được ${x}`); process.exit(1); } return m; };
const ca = [
  ['ghim thật, báo cáo', xetBaoCao(r0, r1), ''], ['ghim thật, sổ', xetSo(s0, s1), ''],
  ['không đổi gì', xetBaoCao(r0, r0) + xetSo(s0, s0), ''],
  ['đổi chữ ký', xetBaoCao(r0, doi(r1, /^human_signoff: .*/m, 'human_signoff: X 2026-12-25')), 'phần cũ'],
  ['đổi phán quyết', xetBaoCao(r0, doi(r1, /^verdict: .*/m, 'verdict: REJECT')), 'phần cũ'],
  ['đổi một mã thoát cũ', xetBaoCao(r0, doi(r1, /exit_code: 0/, 'exit_code: 1')), 'phần cũ'],
  ['thêm câu ngoài mục Re-pin', xetBaoCao(r0, `${r1}\nGhi thêm một câu.\n`), 'ngoài mục Re-pin'],
  ['đổi mã ghim, thiếu mục', xetBaoCao(r0, doi(r0, PIN, `verified_commit: ${'a'.repeat(40)}`)), 'không có mục Re-pin'],
  ['sửa dòng sổ cũ', xetSo(s0, doi(s1, /"exit_code":0/, '"exit_code":1')), 'dòng cũ'],
  ['thêm dòng sổ loại khác', xetSo(s0, `${s1}{"kind":"finding"}\n`), 'loại «finding»'],
];
let hong = 0;
for (const [ten, ra, can] of ca) if (can ? !ra.includes(can) : ra) { hong++; console.log(`HỎNG ${ten}: «${ra}», cần «${can}»`); }
if (hong) { console.log(`TỰ KIỂM HỎNG: ${hong}/${ca.length} ca`); process.exit(1); }
console.log(`ghim-lai: tự kiểm ${ca.length}/${ca.length} ca`);

const [goc, sau] = process.argv.slice(2);
if (!goc || !sau) { console.error('thiếu mã gốc hay mã sau'); process.exit(2); }
const [b0, b1] = [doc(goc, BC), doc(sau, BC)];
const loi = xetBaoCao(b0, b1) || xetSo(doc(goc, SO), doc(sau, SO));
if (loi) { console.log(`NGOÀI PHẠM VI: ${loi}`); process.exit(1); }
console.log(b0 === b1 ? 'ghim-lai: báo cáo GT5 chưa ghim lại, không đổi dòng nào' : `ghim-lai: GT5 ghim lại đúng khuôn, ${b1.match(PIN)[0]}`);
