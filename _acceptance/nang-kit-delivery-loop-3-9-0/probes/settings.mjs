// E1 · AC-1: .claude/settings.json khai chợ delivery-loop, bật sáu gói mới, tắt đích danh sáu gói cũ; phần còn lại trùng nền.
import { ok, fail, ketThuc, mergeBase, docTaiCommit, docTep, chuyenKho } from './lib.mjs';

const MOI = ['acceptance-gate', 'feature-loop', 'diagram-design', 'dispatch', 'roadmap', 'knowledge'];
const CU = ['acceptance-gate', 'feature-loop', 'diagram-design', 'dieu-phoi', 'road-map', 'tri-thuc'];
const GIU = ['$schema', 'permissions', 'hooks'];

// Lõi thuần: trả danh sách lỗi (mỗi lỗi mở bằng nhãn ghim) của bản settings `cur` so với bản nền `nen`.
export function kiemSettings(cur, nen) {
  const loi = [];
  const ekm = cur.extraKnownMarketplaces || {}, ep = cur.enabledPlugins || {};
  const thieuMoi = MOI.filter(p => ep[`${p}@delivery-loop`] !== true);
  if (!ekm['delivery-loop'] || thieuMoi.length) loi.push(`K1: chợ delivery-loop ${ekm['delivery-loop'] ? 'có' : 'vắng'}, gói chưa bật: ${thieuMoi.join(', ') || '—'}`);
  const chuaTat = CU.filter(p => ep[`${p}@acceptance-gate-kit`] !== false);
  if (chuaTat.length) loi.push(`K2: chưa tắt đích danh: ${chuaTat.join(', ')}`);
  if (ekm['acceptance-gate-kit']) loi.push('chợ cũ còn khai trong extraKnownMarketplaces');
  for (const k of GIU) if (JSON.stringify(cur[k]) !== JSON.stringify(nen[k])) loi.push(`khác nền ở ${k}`);
  const thua = Object.keys(cur).filter(k => !GIU.includes(k) && !['extraKnownMarketplaces', 'enabledPlugins'].includes(k));
  if (thua.length) loi.push(`khoá lạ ngoài nền: ${thua.join(', ')}`);
  return loi;
}

const base = mergeBase();
const cur = JSON.parse(docTep('.claude/settings.json'));
const nen = JSON.parse(docTaiCommit(base, '.claude/settings.json'));

const ck = chuyenKho([]);
for (const k of ['K1', 'K2', 'K3']) {
  const dong = ck.out.split('\n').find(l => l.startsWith(`${k}:`)) || '';
  if (dong.startsWith(`${k}: ĐẠT`)) ok('AC-1', `${k} đạt`); else fail('AC-1', `${k} chưa đạt: ${dong.slice(0, 160) || 'không có dòng'}`);
}
const loi = kiemSettings(cur, nen);
if (loi.some(l => l.startsWith('chợ cũ'))) fail('AC-1', 'chợ acceptance-gate-kit còn trong extraKnownMarketplaces');
else ok('AC-1', 'chợ acceptance-gate-kit không còn trong extraKnownMarketplaces');
const khacNen = loi.filter(l => l.startsWith('khác nền') || l.startsWith('khoá lạ'));
if (khacNen.length) fail('AC-1', khacNen.join('; ')); else ok('AC-1', `$schema/permissions/hooks trùng nền ${base.slice(0, 12)}`);
const conLai = loi.filter(l => !khacNen.includes(l) && !l.startsWith('chợ cũ'));
if (conLai.length) fail('AC-1', conLai.join('; '));

// Chiều đỏ: cùng hàm trên bản sao trong bộ nhớ.
const sao = () => JSON.parse(JSON.stringify(cur));
const pha = {
  'k1': [s => { s.enabledPlugins['feature-loop@delivery-loop'] = false; }, 'K1'],
  'k2': [s => { delete s.enabledPlugins['dieu-phoi@acceptance-gate-kit']; }, 'K2'],
  'quyen': [s => { s.permissions.allow = [...(s.permissions.allow || []), 'Bash(echo ht65-pha)']; }, 'khác nền ở permissions'],
  'cho-cu': [s => { s.extraKnownMarketplaces['acceptance-gate-kit'] = { source: { source: 'github', repo: 'phanlemanh/acceptance-gate-kit' } }; }, 'chợ cũ còn khai'],
};
for (const [ten, [doi, nhan]] of Object.entries(pha)) {
  const s = sao(); doi(s);
  const l = kiemSettings(s, nen).find(x => x.startsWith(nhan));
  if (l) ok('AC-1', `bản phá ${ten} đỏ: ${l}`); else fail('AC-1', `bản phá ${ten} không đỏ (chờ «${nhan}»)`);
}
ketThuc();
