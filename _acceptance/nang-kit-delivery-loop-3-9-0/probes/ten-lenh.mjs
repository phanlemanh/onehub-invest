// E6 · AC-6: tên lệnh Delivery Loop trong tài liệu sống; chỗ K5 còn lại chỉ nằm trong danh sách lịch sử giữ nguyên chữ.
import fs from 'node:fs';
import path from 'node:path';
import { GOC, ok, fail, ketThuc, docTep, chuyenKho } from './lib.mjs';

const DS = '_acceptance/nang-kit-delivery-loop-3-9-0/lich-su-giu-nguyen.txt';
const LENH_CU = /(?<![A-Za-z0-9_-])(acceptance-gate:cat-luot|tri-thuc:[a-z]|road-map:[a-z]|dieu-phoi:[a-z])/;

// Khoảng dòng §3 của ROADMAP: từ tiêu đề '## 3.' tới trước '## 4.'.
export function khoangMuc3(roadmap) {
  const d = roadmap.split('\n');
  const a = d.findIndex(l => l.startsWith('## 3.')) + 1, b = d.findIndex(l => l.startsWith('## 4.')) + 1;
  return [a, b];
}
// Một chỗ `tệp:dòng` có thuộc tập lịch sử đã khai ở dòng sổ d-20261220T010549Z-6 không.
export function trongTapLichSu(cho, muc3) {
  const i = cho.lastIndexOf(':'), tep = cho.slice(0, i), dong = Number(cho.slice(i + 1));
  if (tep.startsWith('docs/research/') || tep === 'docs/plan/nang-kit-2-34-0.md' || tep.startsWith('docs/plan/dot/dot0-cam-mau/')) return true;
  return tep === 'docs/ROADMAP.md' && dong > muc3[0] && dong < muc3[1];
}
// Rút các chỗ K5 (tệp:dòng) từ dòng K5 của chuyen-kho.
export function choK5(out) {
  const dong = out.split('\n').find(l => l.startsWith('K5:')) || '';
  if (dong.startsWith('K5: ĐẠT')) return [];
  return [...new Set([...dong.matchAll(/([\w./-]+:\d+) [\w-]+:[\w-]+ →/g)].map(m => m[1]))];
}
// Lõi: trả danh sách lỗi (nhãn ngoai-ds / ngoai-tap-lich-su).
export function kiem(cho, ds, muc3) {
  const loi = [];
  for (const c of cho) if (!ds.includes(c)) loi.push(`ngoai-ds: ${c}`);
  for (const c of ds) if (!trongTapLichSu(c, muc3)) loi.push(`ngoai-tap-lich-su: ${c}`);
  return loi;
}

const muc3 = khoangMuc3(docTep('docs/ROADMAP.md'));
const ds = fs.existsSync(path.join(GOC, DS)) ? docTep(DS).split('\n').map(s => s.trim()).filter(Boolean) : [];
const ck = chuyenKho([]);
const cho = choK5(ck.out);
const loi = kiem(cho, ds, muc3);
const ngoaiDs = loi.filter(l => l.startsWith('ngoai-ds'));
if (ngoaiDs.length) fail('AC-6', `K5 còn ${ngoaiDs.length} chỗ ngoài danh sách: ${ngoaiDs.map(l => l.slice(10)).join(', ')}`);
else ok('AC-6', `K5 còn ${cho.length} chỗ, cả ${cho.length} nằm trong danh sách lịch sử`);
const ngoaiTap = loi.filter(l => l.startsWith('ngoai-tap'));
if (ngoaiTap.length) fail('AC-6', `danh sách có chỗ ngoài tập lịch sử: ${ngoaiTap.map(l => l.slice(19)).join(', ')}`);
else ok('AC-6', `danh sách lịch sử nằm trọn trong tập đã khai (${ds.length} dòng; ROADMAP §3 = dòng ${muc3[0]}–${muc3[1] - 1})`);

// Ba tệp sống: AGENTS.md trọn tệp, ROADMAP §0 (trước '## 1.'), ghi_chu đầu lo-trinh.json.
const rm = docTep('docs/ROADMAP.md').split('\n');
const muc0 = rm.slice(0, rm.findIndex(l => l.startsWith('## 1.'))).join('\n');
const song = { 'AGENTS.md': docTep('AGENTS.md'), 'ROADMAP §0': muc0, 'lo-trinh.json ghi_chu': JSON.parse(docTep('docs/plan/lo-trinh.json')).ghi_chu || '' };
const con = Object.entries(song).filter(([, chu]) => LENH_CU.test(chu)).map(([t, chu]) => `${t} (${chu.match(LENH_CU)[1]})`);
if (con.length) fail('AC-6', `còn tên lệnh cũ: ${con.join(', ')}`); else ok('AC-6', 'AGENTS.md, ROADMAP §0, lo-trinh.json ghi_chu dùng tên mới');

// Chiều đỏ: cùng hàm.
const gia = 'docs/plan/gia-ht65.md:1';
const l1 = kiem([...cho, gia], ds, muc3).find(l => l === `ngoai-ds: ${gia}`);
if (l1) ok('AC-6', `bản phá ngoai-ds đỏ: ${gia}`); else fail('AC-6', 'bản phá ngoai-ds không đỏ');
const l2 = kiem(cho, [...ds, 'AGENTS.md:8'], muc3).find(l => l === 'ngoai-tap-lich-su: AGENTS.md:8');
if (l2) ok('AC-6', 'bản phá ngoai-tap-lich-su đỏ: AGENTS.md:8'); else fail('AC-6', 'bản phá ngoai-tap-lich-su không đỏ');
ketThuc();
