// Thư viện chung cho probe của HT65 nâng kit Delivery Loop 3.10.0 (hồ sơ nang-kit-delivery-loop-3-9-0).
// Mỗi probe in dòng `ok   HT65-AC-n …` hay `FAIL HT65-AC-n …`; thoát 0 khi không FAIL, 1 khi có, 2 khi thiếu tiền đề.
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const GOC = execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();
export const KIT_VER = '3.10.0';
export const AGK = process.env.AGK || path.join(os.homedir(), '.claude/plugins/cache/delivery-loop/acceptance-gate', KIT_VER);
export const CK = process.env.CK || path.join(os.homedir(), '.claude/plugins/marketplaces/delivery-loop/migration/chuyen-kho/chuyen-kho.mjs');
export const DUONG_CU = 'marketplaces/acceptance-gate-kit/feature-loop/';
export const DUONG_MOI = 'marketplaces/delivery-loop/plugins/feature-loop/';

let soFail = 0;
export function ok(ac, msg) { console.log(`ok   HT65-${ac} ${msg}`); }
export function fail(ac, msg) { soFail++; console.log(`FAIL HT65-${ac} ${msg}`); }
export function thieuTienDe(msg) { console.log(`thiếu tiền đề: ${msg}`); process.exit(2); }
export function ketThuc() { process.exit(soFail ? 1 : 0); }

export function git(args, opts = {}) {
  return execFileSync('git', args, { cwd: GOC, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, ...opts });
}
// Gốc so sánh: merge-base với nhánh chính (HT65_BASE ghi đè khi cần).
export function mergeBase() {
  if (process.env.HT65_BASE) return process.env.HT65_BASE;
  return git(['merge-base', 'HEAD', 'origin/main']).trim();
}
export function docTaiCommit(sha, rel) {
  const r = spawnSync('git', ['show', `${sha}:${rel}`], { cwd: GOC, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  return r.status === 0 ? r.stdout : null;
}
export function docTep(rel) { return fs.readFileSync(path.join(GOC, rel), 'utf8'); }

export function chuyenKho(args = []) {
  if (!fs.existsSync(CK)) thieuTienDe(`không có ${CK} — chưa cài chợ delivery-loop trên máy này (bước 5)`);
  const r = spawnSync(process.execPath, [CK, '--kho', GOC, ...args], { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 });
  return { code: r.status, out: (r.stdout || '') + (r.stderr || '') };
}

// Danh sách chép CI: khối INIT-CI-COPY-LIST của acceptance-gate; nhãn [only-if-declared: …] giữ lại để probe bỏ.
export function danhSachChep(ag = AGK) {
  const f = path.join(ag, 'commands/acceptance-init.md');
  if (!fs.existsSync(f)) thieuTienDe(`không có gói acceptance-gate ${KIT_VER} ở ${ag} (bước 5)`);
  const t = fs.readFileSync(f, 'utf8');
  const a = t.indexOf('<<<INIT-CI-COPY-LIST'), b = t.indexOf('INIT-CI-COPY-LIST>>>');
  if (a < 0 || b < 0) thieuTienDe('khối INIT-CI-COPY-LIST vắng');
  const ds = [];
  for (const dong of t.slice(a, b).split('\n').slice(1)) {
    const m = dong.match(/\$\{CLAUDE_PLUGIN_ROOT\}\/(\S+?)`?\s*(?:→|->)\s*`?([^\s`]+)`?/);
    if (!m) continue;
    const nguon = m[1].replace(/`$/, '');
    const tep = m[2].endsWith('/') ? m[2] + path.basename(nguon) : m[2];
    const nhan = (dong.match(/\[only-if-declared:\s*([^\]]+)\]/) || [])[1] || null;
    ds.push({ tep, nguon, nhan });
  }
  return ds;
}

// Khoá config có dòng nền chứa đường kit cũ (dạng executors.<nhóm>.<khoá>).
export function khoaDoiDuong(base = mergeBase()) {
  const nen = docTaiCommit(base, '_acceptance/config.yaml') || '';
  const khoa = []; const chong = [];
  for (const dong of nen.split('\n')) {
    const m = dong.match(/^(\s*)([A-Za-z0-9_.-]+):/);
    if (m) {
      const sau = m[1].length;
      while (chong.length && chong[chong.length - 1].sau >= sau) chong.pop();
      chong.push({ sau, ten: m[2] });
    }
    if (dong.includes('marketplaces/acceptance-gate-kit') && m) khoa.push(chong.map(x => x.ten).join('.'));
  }
  return [...new Set(khoa)];
}
