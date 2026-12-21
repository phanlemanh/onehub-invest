// E9 · AC-9: mục «Hồ sơ dùng đường kit cũ» — lệnh đo trong tài liệu, bảng, câu bước 6; đối chiếu một tập tính độc lập.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { GOC, ok, fail, ketThuc, mergeBase, docTaiCommit, docTep, khoaDoiDuong } from './lib.mjs';

const DOC = 'docs/plan/nang-kit-3-9-0.md';
const LY_DO = ['lệnh config đổi đường', 'script đổi đường', 'evals.yaml trỏ thẳng đường cũ'];
const SAU_SCRIPT = /check-lo-trinh\.sh|design-floor-vung\.test|don-hex-tho\.test|ui-standards\/acceptance|glossary\/acceptance|scripts\/design-floor\//;
const { parseEvals } = createRequire(import.meta.url)(path.join(GOC, 'lib/eval-yaml.cjs'));

// Rút mục, lệnh, bảng từ chữ tài liệu (thuần).
export function docMuc(doc) {
  const a = doc.indexOf('## Hồ sơ dùng đường kit cũ');
  if (a < 0) return null;
  const b = doc.indexOf('\n## ', a + 5);
  const muc = doc.slice(a, b < 0 ? undefined : b);
  const lenh = (muc.match(/```text\nLENH-DO-DUONG-CU\n([\s\S]*?)\n```/) || [])[1] || '';
  const bang = [...muc.matchAll(/^\| `([a-z0-9-]+)` \|(.*)\|\s*$/gm)].map(m => ({ slug: m[1], ly: m[2].trim() }));
  const cau = muc.replace(/\n/g, " ").split(/(?<=\.)\s/).some(c => c.includes('không ghim lại hàng loạt') && c.includes('lưới trước-gộp'));
  return { muc, lenh, bang, cau };
}
export function soTap(a, b) {
  const A = new Set(a), Bs = new Set(b);
  return { thieu: [...A].filter(x => !Bs.has(x)), thua: [...Bs].filter(x => !A.has(x)) };
}
// Khoá đầy đủ (có dấu chấm) của config mà dòng khớp re.
function khoaKhop(text, re) {
  const ra = []; const chong = [];
  for (const dong of text.split('\n')) {
    const m = dong.match(/^(\s*)([A-Za-z0-9_.-]+):/);
    if (!m) continue;
    while (chong.length && chong[chong.length - 1].sau >= m[1].length) chong.pop();
    chong.push({ sau: m[1].length, ten: m[2] });
    if (re.test(dong)) ra.push(chong.map(x => x.ten).join('.'));
  }
  return new Set(ra);
}

const base = mergeBase();
const doc = docTep(DOC);
const m = docMuc(doc);
if (!m) { fail('AC-9', `${DOC} không có mục «Hồ sơ dùng đường kit cũ»`); ketThuc(); }
if (!m.lenh) fail('AC-9', 'mục không có khối text mở bằng LENH-DO-DUONG-CU');
const r = spawnSync('bash', ['-c', m.lenh], { cwd: GOC, encoding: 'utf8', timeout: 300000 });
const tapLenh = (r.stdout || '').split('\n').map(s => s.trim()).filter(Boolean);
const tapBang = m.bang.map(x => x.slug);
const s1 = soTap(tapLenh, tapBang);
if (r.status === 0 && !s1.thieu.length && !s1.thua.length) ok('AC-9', `lệnh in ${tapLenh.length} hồ sơ, bảng ghi ${tapBang.length}, trùng tập`);
else fail('AC-9', `lệnh (thoát ${r.status}) in ${tapLenh.length}, bảng ${tapBang.length}; thiếu ở bảng: ${s1.thieu.join(', ') || '—'}; thừa ở bảng: ${s1.thua.join(', ') || '—'}`);
const khongLy = m.bang.filter(x => !x.ly || !x.ly.split(', ').every(l => LY_DO.includes(l)));
if (khongLy.length) fail('AC-9', `dòng bảng thiếu lý do hay lý do lạ: ${khongLy.map(x => x.slug).join(', ')}`); else ok('AC-9', 'mọi dòng bảng có lý do');
if (m.cau) ok('AC-9', 'mục nói bước 6 ghim khi lưới gọi tên'); else fail('AC-9', 'mục thiếu câu «không ghim lại hàng loạt … lưới trước-gộp»');

// Tập độc lập: khoá đầy đủ, đọc evals bằng bộ đọc của kit, status từ frontmatter.
const khoa = new Set([...khoaDoiDuong(base), ...khoaKhop(docTep('_acceptance/config.yaml'), SAU_SCRIPT)]);
const docLap = [];
for (const s of fs.readdirSync(path.join(GOC, '_acceptance')).sort()) {
  const c = path.join(GOC, '_acceptance', s, 'contract.md'), e = path.join(GOC, '_acceptance', s, 'evals.yaml');
  if (!fs.existsSync(c) || !fs.existsSync(e)) continue;
  const fm = fs.readFileSync(c, 'utf8').match(/^---\n([\s\S]*?)\n---/);
  const st = fm && (fm[1].match(/^status:\s*(\S+)/m) || [])[1];
  if (st !== 'signed-off' && st !== 'machine-cleared') continue;
  const dung = parseEvals(fs.readFileSync(e, 'utf8'), ['cmd']).some(x => { const k = String(x.cmd || '').trim().replace(/^config:/, ''); return khoa.has(k); });
  const nenCu = (docTaiCommit(base, `_acceptance/${s}/evals.yaml`) || '').includes('marketplaces/acceptance-gate-kit');
  if (dung || nenCu) docLap.push(s);
}
const s2 = soTap(docLap, tapBang);
if (!s2.thieu.length && !s2.thua.length) ok('AC-9', `tập độc lập ${docLap.length} hồ sơ = bảng (${khoa.size} khoá)`);
else fail('AC-9', `tập độc lập ${docLap.length} ≠ bảng ${tapBang.length}; thiếu ở bảng: ${s2.thieu.join(', ') || '—'}; thừa ở bảng: ${s2.thua.join(', ') || '—'}`);

// Chiều đỏ: cùng hàm trên bản sao chữ.
const bo = m.bang[0].slug;
const d1 = docMuc(doc.replace(new RegExp(`^\\| \`${bo}\` \\|.*\\n`, 'm'), ''));
const t1 = soTap(tapLenh, d1.bang.map(x => x.slug));
if (t1.thieu.includes(bo)) ok('AC-9', `bản phá thieu-dong đỏ: ${bo}`); else fail('AC-9', 'bản phá thieu-dong không đỏ');
const d2 = docMuc(doc.replace('| Hồ sơ | Lý do |\n|---|---|\n', '| Hồ sơ | Lý do |\n|---|---|\n| `ho-so-la-ht65` | script đổi đường |\n'));
if (soTap(tapLenh, d2.bang.map(x => x.slug)).thua.includes('ho-so-la-ht65')) ok('AC-9', 'bản phá thua-dong đỏ'); else fail('AC-9', 'bản phá thua-dong không đỏ');
const d3 = docMuc(doc.replace(/không ghim lại hàng loạt/g, 'không ghim'));
if (!d3.cau) ok('AC-9', 'bản phá thieu-cau-buoc-6 đỏ'); else fail('AC-9', 'bản phá thieu-cau-buoc-6 không đỏ');
ketThuc();
