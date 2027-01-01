// HT128 nâng kit 3.12.0: hồ sơ nào thành bằng chứng cũ vì các tệp của nhánh nâng. Chỉ đọc.
// Dùng (trong một worktree của kho): node _acceptance/nang-kit-3-12-0/rang/do-ho-so-cu.cjs <nhánh nâng> [nhánh mở …]
const { execFileSync } = require('child_process'); const path = require('path');
const git = (...a) => execFileSync('git', ['-c', 'core.quotepath=off', ...a], { encoding: 'utf8', maxBuffer: 1 << 28 });
const goc = git('rev-parse', '--show-toplevel').trim();
const core = require(path.join(goc, 'lib/evidence-core.cjs'));
const [nang, ...mo] = process.argv.slice(2);
const doi = git('diff', '--name-only', `origin/main...${nang}`).split('\n').filter(f => f && !f.startsWith('_acceptance/') && !f.startsWith('docs/') && !/^(PRODUCT-MAP\.md|LO-TRINH\.html)$/.test(f));
console.log('Tệp nâng đổi:', doi.join(', '));
const doc = (r, p) => { try { return execFileSync('git', ['show', `${r}:${p}`], { encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] }); } catch { return null; } };
const xet = (ref, slugs) => {
  const cay = core.dungCayPaths([...new Set([...git('ls-tree', '-r', '--name-only', '-z', ref).split('\0').filter(Boolean), ...doi])]);
  return slugs.map(s => {
    const ev = doc(ref, `_acceptance/${s}/evals.yaml`), bc = doc(ref, `_acceptance/${s}/evidence-report.md`), ct = doc(ref, `_acceptance/${s}/contract.md`);
    const r = core.staleByPaths(doi, ev, { cay });
    return { s, status: ((ct || '').match(/^status:\s*(\S+)/m) || [])[1] || '-', ghim: /^verified_commit:\s*[0-9a-f]{40}/m.test(bc || ''), r };
  });
};
const main = git('ls-tree', '-d', '--name-only', 'origin/main:_acceptance').split('\n').filter(Boolean);
const m = xet('origin/main', main).filter(x => x.ghim && ['signed-off', 'machine-cleared'].includes(x.status));
const cu = m.filter(x => x.r.kept.length);
console.log(`\nMAIN: ${m.length} hồ sơ đã đóng có ghim; thành cũ ${cu.length}: ${cu.filter(x => x.r.apply).length} vì paths khớp, ${cu.filter(x => !x.r.apply).length} vì bộ lọc không áp (cũ với mọi PR)`);
for (const x of cu.filter(x => x.r.apply)) console.log(`  ${x.s}  ← ${x.r.kept.join(', ')}`);
const ly = {}; for (const x of cu.filter(x => !x.r.apply)) { const k = x.r.reason.split(':')[0]; (ly[k] ||= []).push(x.s); }
for (const k in ly) console.log(`  [${k}] ${ly[k].length}`);
for (const b of mo) {
  const sl = [...new Set(git('diff', '--name-only', `origin/main...${b}`, '--', '_acceptance').split('\n').map(f => f.split('/')).filter(p => p.length > 2).map(p => p[1]))];
  console.log(`\n${b} @ ${git('rev-parse', '--short=9', b).trim()}`);
  for (const x of xet(b, sl)) console.log(`  ${x.s} (${x.status}, ${x.ghim ? 'có ghim' : 'chưa ghim'}): ${x.r.apply ? (x.r.kept.length ? 'CŨ ← ' + x.r.kept.join(', ') : 'không cũ') : 'CŨ — bộ lọc không áp: ' + x.r.reason}`);
}
