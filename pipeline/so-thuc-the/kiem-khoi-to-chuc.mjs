#!/usr/bin/env node
// kiem-khoi-to-chuc.mjs — hai lệnh kiểm ranh giới của hàng BT2 «sổ thực thể». Chỉ đọc.
//   --context   CONTEXT.md so với merge-base của origin/main: mọi dòng đổi là dòng thêm, liền một khối mới `**Tổ chức**:`
//               có dòng Code, dòng RESO chứa BuilderName, dòng _Avoid_ và chuỗi builder_name (AC-8).
//   --pham-vi   tệp đổi từ merge-base nằm trong danh sách cho phép của AC-10; không migration, không tệp kiểu hay mã sinh.
// So trên các commit (`<merge-base>..HEAD`), không trên cây làm việc. Mã thoát: 0 đạt · 1 lệch · 2 không chạy được git.
// Hàm thuần `kiemKhoiToChuc`, `kiemPhamVi` cho test chạy trên chuỗi diff và danh sách tệp.
import { execFileSync } from 'node:child_process';
import { realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { GOC } from './lib.mjs';

// Danh sách cho phép của AC-10, cộng LO-TRINH.html: trang lộ trình máy vẽ lại ở bước duyệt Cổng Phạm vi, cùng lớp với
// PRODUCT-MAP.md (sổ quyết định của hồ sơ ghi vì sao).
export const CHO_PHEP = [
  /^pipeline\/so-thuc-the\//,
  /^CONTEXT\.md$/,
  /^pipeline\/test-nua\.json$/,
  /^pipeline\/package\.json$/,
  /^_acceptance\/config\.yaml$/,
  /^_acceptance\/so-thuc-the\//,
  /^docs\//,
  /^PRODUCT-MAP\.md$/,
  /^LO-TRINH\.html$/,
];

/** Dòng thêm (số dòng mới, chữ) và số dòng xoá của một diff `-U0`. */
export function docDiff(diff) {
  const them = [];
  let xoa = 0;
  let so = 0;
  for (const d of diff.split('\n')) {
    const h = d.match(/^@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@/);
    if (h) { so = Number(h[1]); continue; }
    if (/^(diff |index |--- |\+\+\+ |\\ )/.test(d)) continue;
    if (d.startsWith('+')) them.push({ so: so++, chu: d.slice(1) });
    else if (d.startsWith('-')) xoa++;
  }
  return { them, xoa };
}

/** Kiểm diff `-U0` của CONTEXT.md; trả dòng lệch. */
export function kiemKhoiToChuc(diff) {
  const { them, xoa } = docDiff(diff);
  const loi = [];
  if (xoa) loi.push(`có dòng bị xoá hay sửa (${xoa} dòng)`);
  const nhan = them.filter((d) => /^\*\*Tổ chức\*\*:/.test(d.chu));
  if (nhan.length !== 1) loi.push(`khối Tổ chức thêm ${nhan.length} lần`);
  const khoi = [];
  if (nhan.length === 1) {
    const dau = them.indexOf(nhan[0]);
    for (let i = dau; i < them.length && them[i].chu.trim() !== '' && them[i].so === nhan[0].so + (i - dau); i++) khoi.push(them[i]);
    const chu = khoi.map((d) => d.chu);
    if (!chu.some((c) => c.startsWith('- Code:'))) loi.push('thiếu dòng Code');
    if (!chu.some((c) => c.includes('RESO:') && /(^|[^A-Za-z0-9_])BuilderName([^A-Za-z0-9_]|$)/.test(c))) loi.push('thiếu dòng RESO có BuilderName');
    if (!chu.some((c) => c.startsWith('_Avoid_'))) loi.push('thiếu _Avoid_');
    if (!chu.some((c) => c.includes('builder_name'))) loi.push('thiếu builder_name');
  }
  for (const d of them) {
    if (d.chu.trim() !== '' && !khoi.includes(d)) loi.push(`dòng thêm ngoài khối Tổ chức (dòng ${d.so}): ${d.chu.slice(0, 60)}`);
  }
  return loi;
}

/** Kiểm danh sách tệp đổi; trả dòng lệch. */
export function kiemPhamVi(tep) {
  const loi = [];
  for (const f of tep) {
    if (!CHO_PHEP.some((r) => r.test(f))) loi.push(`tệp ngoài phạm vi: ${f}`);
    if (/\.generated\./.test(f) || /\.d\.ts$/.test(f)) loi.push(`tệp kiểu hay mã sinh: ${f}`);
  }
  return loi;
}

function git(...a) {
  return execFileSync('git', ['-C', GOC, ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
}

// Lối vào so theo realpath: gọi qua symlink (~/dev/one-invest) vẫn chạy (pipeline/scripts/entrypoint-symlink.test.mjs).
if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const che = process.argv[2];
  if (che !== '--context' && che !== '--pham-vi') {
    console.error('kiem-khoi-to-chuc: dùng --context hoặc --pham-vi');
    process.exit(2);
  }
  let goc;
  try {
    goc = git('merge-base', 'HEAD', 'origin/main').trim();
  } catch (e) {
    console.error(`kiem-khoi-to-chuc: không tìm được merge-base với origin/main (${String(e.stderr ?? e.message).trim()})`);
    process.exit(2);
  }
  let loi;
  let bao;
  if (che === '--context') {
    const diff = git('diff', '-U0', goc, 'HEAD', '--', 'CONTEXT.md');
    loi = kiemKhoiToChuc(diff);
    bao = `CONTEXT.md chỉ thêm khối «Tổ chức» (${docDiff(diff).them.length} dòng thêm, 0 dòng xoá)`;
  } else {
    const tep = git('diff', '--name-only', goc, 'HEAD').split('\n').filter(Boolean);
    loi = kiemPhamVi(tep);
    bao = `${tep.length} tệp đổi đều trong phạm vi, 0 migration, 0 tệp kiểu hay mã sinh`;
  }
  for (const l of loi) console.error(`kiem-khoi-to-chuc: ${l}`);
  console.log(loi.length ? `kiem-khoi-to-chuc: ${loi.length} lệch` : `kiem-khoi-to-chuc: ${bao}`);
  process.exit(loi.length ? 1 : 0);
}
