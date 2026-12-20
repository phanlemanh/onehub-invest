// E8 · AC-8: lưới trước-gộp bản 3.10.0 không báo vi phạm ngoài hồ sơ của chính vòng; bản đồ khớp.
import { spawnSync } from 'node:child_process';
import { GOC, ok, fail, ketThuc } from './lib.mjs';

const SLUG = 'nang-kit-delivery-loop-3-9-0';
// Ba loại dòng «của chính vòng» (lúc chấm hồ sơ chưa ký): HT65 chưa ký hay verdict chưa PASS; hai hồ sơ PR sửa evals.yaml
// (can-cung cũ vì evals.yaml đổi đường, bat-dieu-phoi cũ vì evals.yaml khai thay thế) — làn ghim lại sau chữ ký gỡ cả hai.
const CHINH_VONG = [
  [new RegExp(`^VIOLATION \\[${SLUG}\\]: .*(status|chữ ký|chưa ký|signoff|signed|verdict|arm cổng)`, 'i'), 'HT65 chưa ký'],
  [/^VIOLATION \[can-cung-tieu-chi-gom-tin-suy-ra\]: .*stale/i, 'can-cung cũ vì evals.yaml đổi đường'],
  [/^VIOLATION \[bat-dieu-phoi-cap-du-an\]: .*(stale|ho-so-thay-chua-ky)/i, 'bat-dieu-phoi cũ vì evals.yaml khai thay thế'],
];
// Lõi thuần: tách dòng VIOLATION thành {chinh:[[dòng,nhãn]], khac:[dòng]}.
export function locLuoi(out) {
  const chinh = [], khac = [];
  for (const l of out.split('\n').filter(x => x.startsWith('VIOLATION'))) {
    const m = CHINH_VONG.find(([re]) => re.test(l));
    if (m) chinh.push([l, m[1]]); else khac.push(l);
  }
  return { chinh, khac };
}

const r = spawnSync('bash', ['scripts/pre-merge-check.sh', '.', '--base', 'origin/main'], { cwd: GOC, encoding: 'utf8', timeout: 1800000, maxBuffer: 64 << 20 });
const out = (r.stdout || '') + (r.stderr || '');
const { chinh, khac } = locLuoi(out);
for (const [l, nhan] of chinh) console.log(`     của chính vòng (${nhan}): ${l.slice(0, 200)}`);
if (khac.length) fail('AC-8', `lưới: ${khac.length} VIOLATION ngoài hồ sơ của chính vòng: ${khac.map(l => l.slice(0, 200)).join(' | ')}`);
else ok('AC-8', `lưới: 0 VIOLATION ngoài hồ sơ của chính vòng (${chinh.length} dòng của chính vòng; thoát ${r.status})`);

const pm = spawnSync('node', ['scripts/product-map.mjs', '--root', '.', '--check'], { cwd: GOC, encoding: 'utf8', timeout: 600000 });
const pmOut = (pm.stdout || '') + (pm.stderr || '');
if (pm.status === 0 && pmOut.includes('PRODUCT-MAP.md khớp') && pmOut.includes('LO-TRINH.html khớp')) ok('AC-8', 'bản đồ khớp');
else fail('AC-8', `product-map --check thoát ${pm.status}: ${pmOut.trim().slice(0, 200)}`);

// Chiều đỏ: cùng hàm lọc trên chuỗi mẫu.
const a = locLuoi('VIOLATION [hs-khac]: evidence is stale');
if (a.khac.length === 1 && a.khac[0].includes('[hs-khac]')) ok('AC-8', 'bản phá vi-pham-khac đỏ: hs-khac'); else fail('AC-8', 'bản phá vi-pham-khac không đỏ');
const b = locLuoi(`VIOLATION [${SLUG}]: eval E3 exit 1 không khớp kỳ vọng`);
if (b.khac.length === 1) ok('AC-8', 'bản phá chinh-vong-khac đỏ'); else fail('AC-8', 'bản phá chinh-vong-khac không đỏ');
ketThuc();
