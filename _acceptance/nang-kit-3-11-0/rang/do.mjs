// HT79 nâng kit 3.11.0 — phép đo. Dùng: node _acceptance/nang-kit-3-11-0/rang/do.mjs E1|E2|E3|E4|E5
// Chỉ đọc cây kho; bản phá dựng trong thư mục tạm. Thoát 0 đạt · 1 đỏ · 2 thiếu tiền đề (không in «ok» thay).
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const HERE = path.dirname(new URL(import.meta.url).pathname);
const GOC = execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();
const NEN = '619e2029c0702043d16e689b6f46f8332a2d6d20'; // main ngay trước HT79, còn bản chép 3.10.0
const MOI = '3.11.0', CU = '3.10.0';
const git = (...a) => execFileSync('git', a, { cwd: GOC, encoding: 'utf8', maxBuffer: 1 << 28 });
const doc = (p) => fs.readFileSync(path.join(GOC, p), 'utf8');
let hong = 0;
const ok = (m) => console.log(`ok   ${m}`), fail = (m) => { hong++; console.log(`FAIL ${m}`); };
const xet = (dat, m) => (dat ? ok(m) : fail(m));
const phaPhaiDo = (loi, nhan) => xet(loi.some((l) => l.includes(nhan)), `bản phá phải đỏ, nêu «${nhan}»: ${loi[0] ?? 'KHÔNG đỏ'}`);
const thieu = (m) => { console.log(`thiếu tiền đề: ${m}`); process.exit(2); };
const tam = () => fs.mkdtempSync(path.join(os.tmpdir(), 'ht79-'));

// E1: ghim v3.11.0 và chỉ ghim đổi.
function loiGhim(moi, nen) {
  const a = JSON.parse(moi), b = JSON.parse(nen), loi = [];
  const ref = a.extraKnownMarketplaces?.['delivery-loop']?.source?.ref;
  if (ref !== `v${MOI}`) loi.push(`ref là ${ref}`);
  for (const o of [a, b]) if (o.extraKnownMarketplaces?.['delivery-loop']?.source) delete o.extraKnownMarketplaces['delivery-loop'].source.ref;
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) if (JSON.stringify(a[k]) !== JSON.stringify(b[k])) loi.push(`khác nền ở ${k}`);
  return loi;
}
function E1() {
  const moi = doc('.claude/settings.json'), nen = git('show', `${NEN}:.claude/settings.json`);
  const l = loiGhim(moi, nen); xet(!l.length, `settings.json ghim v${MOI}, phần còn lại trùng nền ${l.join(' · ')}`);
  phaPhaiDo(loiGhim(nen, nen), `ref là v${CU}`);
  const p = JSON.parse(moi); p.permissions = {}; phaPhaiDo(loiGhim(JSON.stringify(p), nen), 'khác nền ở permissions');
}

// E2: tệp chép CI trùng băm git của thẻ v3.11.0.
const dsTep = () => fs.readFileSync(path.join(HERE, 'tep-v3.11.0.txt'), 'utf8').split('\n').filter((l) => l && !l.startsWith('#')).map((l) => l.split(' '));
function loiChep(goc) {
  return dsTep().flatMap(([bam, tep]) => {
    const f = path.join(goc, tep);
    if (!fs.existsSync(f)) return [`thiếu ${tep}`];
    return execFileSync('git', ['hash-object', '--no-filters', f], { encoding: 'utf8' }).trim() === bam ? [] : [`lệch ${tep}`];
  });
}
function E2() {
  const n = dsTep().length, l = loiChep(GOC);
  xet(n === 34 && !l.length, `${n - l.length}/34 tệp chép CI trùng thẻ v${MOI} ${l.join(' · ')}`);
  const t = tam();
  try {
    for (const [, tep] of dsTep()) { fs.mkdirSync(path.dirname(path.join(t, tep)), { recursive: true }); fs.copyFileSync(path.join(GOC, tep), path.join(t, tep)); }
    fs.writeFileSync(path.join(t, 'scripts/pre-merge-check.sh'), git('show', `${NEN}:scripts/pre-merge-check.sh`));
    phaPhaiDo(loiChep(t), 'lệch scripts/pre-merge-check.sh');
    fs.rmSync(path.join(t, 'lib/khoa-mac-dinh.cjs')); phaPhaiDo(loiChep(t), 'thiếu lib/khoa-mac-dinh.cjs');
  } finally { fs.rmSync(t, { recursive: true, force: true }); }
}

// E3: lưới 3.10.0 (ở nền) và lưới của nhánh, chạy trên cùng cây, in cùng dòng.
function dungBanChep(ref, dich) {
  fs.mkdirSync(dich, { recursive: true });
  const tar = execFileSync('git', ['archive', ref, 'scripts', 'lib', 'skills'], { cwd: GOC, maxBuffer: 1 << 28 });
  execFileSync('tar', ['-x', '-C', dich], { input: tar });
  return path.join(dich, 'scripts/pre-merge-check.sh');
}
const chayLuoi = (sh, them = []) => new Promise((xong) => {
  const c = spawn('bash', [sh, GOC, '--base', NEN, ...them], { cwd: GOC, stdio: ['ignore', 'pipe', 'pipe'] }); let o = '', e = '';
  c.stdout.on('data', (d) => { o += d; }); c.stderr.on('data', (d) => { e += d; });
  c.on('close', (ma) => xong({ ma, dong: (o + e).trim().split('\n') }));
});
async function E3() {
  const t = tam();
  try {
    const pha = dungBanChep('HEAD', path.join(t, 'pha')); fs.rmSync(path.join(t, 'pha/lib/khoa-mac-dinh.cjs'), { force: true });
    const [cu, moi, hu] = await Promise.all([
      chayLuoi(dungBanChep(NEN, path.join(t, 'cu'))), chayLuoi(path.join(GOC, 'scripts/pre-merge-check.sh')), chayLuoi(pha, ['--slug', 'db-tu-len-sau-khoi-dong'])]);
    const lech = moi.dong.filter((d) => !cu.dong.includes(d)).concat(cu.dong.filter((d) => !moi.dong.includes(d)));
    xet(cu.dong.length > 500 && cu.dong.length === moi.dong.length && cu.ma === moi.ma && !lech.length, `lưới ${CU} và lưới của nhánh cùng mã ${cu.ma}/${moi.ma}, ${cu.dong.length}/${moi.dong.length} dòng, lệch ${lech.length} ${lech.slice(0, 3).join(' | ')}`);
    phaPhaiDo(hu.dong.filter((d) => d.startsWith('NOTE [config]')), 'thiếu lib/khoa-mac-dinh.cjs');
  } finally { fs.rmSync(t, { recursive: true, force: true }); }
}

// E4: nhánh không đụng cấu hình chấm, workflow hay hồ sơ khác.
const CAM = [/^_acceptance\/config\.yaml$/, /^\.github\/workflows\//, /^_acceptance\/(?!nang-kit-3-11-0\/)[^/]+\//];
const loiVung = (ds) => ds.filter((f) => CAM.some((r) => r.test(f))).map((f) => `chạm ${f}`);
function E4() {
  const mb = git('merge-base', 'HEAD', 'origin/main').trim();
  const ds = git('-c', 'core.quotepath=off', 'diff', '--name-only', mb).split('\n').filter(Boolean), l = loiVung(ds);
  xet(ds.length > 0 && !l.length, `${ds.length} tệp đổi, không tệp nào là config.yaml, workflow hay hồ sơ khác ${l.join(' · ')}`);
  phaPhaiDo(loiVung([...ds, '_acceptance/config.yaml']), 'chạm _acceptance/config.yaml');
  phaPhaiDo(loiVung([...ds, '_acceptance/nang-kit-delivery-loop-3-9-0/evals.yaml']), 'chạm _acceptance/nang-kit-delivery-loop-3-9-0/evals.yaml');
}

// E5: script trỏ đúng bản mới và chạy được trên bản mới.
const loiSo = (ds) => ds.flatMap(([f, t]) => t.split('\n').flatMap((d, i) => (/delivery-loop\/[\w-]+\/3\.10\.0|KIT_VER="3\.10\.0"/.test(d) ? [`${f}:${i + 1} còn ${CU}`] : [])));
function E5() {
  const ag = path.join(os.homedir(), '.claude/plugins/cache/delivery-loop/acceptance-gate', MOI);
  if (!fs.existsSync(path.join(ag, 'lib/khoa-mac-dinh.cjs'))) thieu(`máy này chưa có acceptance-gate ${MOI} ở ${ag}`);
  const ds = git('ls-files', 'scripts', '.claude').split('\n').filter((f) => /\.(sh|m?js|cjs|json)$/.test(f)).map((f) => [f, doc(f)]);
  const l = loiSo(ds); xet(!l.length, `${ds.length} tệp dưới scripts/ và .claude/: không đường gói nào còn ${CU} ${l.join(' · ')}`);
  phaPhaiDo(loiSo([['scripts/check-lo-trinh.sh', git('show', `${NEN}:scripts/check-lo-trinh.sh`)]]), `còn ${CU}`);
  const t = spawnSync('node', ['--test', '--test-reporter=tap', 'scripts/don-hex-tho.test.mjs', 'scripts/design-floor-vung.test.mjs', 'scripts/design-floor/reuse-plan.test.mjs'], { cwd: GOC, encoding: 'utf8' });
  const so = (k) => Number(t.stdout.match(new RegExp(`^# ${k} (\\d+)`, 'm'))?.[1] ?? -1);
  xet(t.status === 0 && so('fail') === 0 && so('skipped') === 0 && so('pass') > 0, `ba tệp test chạy với gói ${MOI}: ${so('pass')} đạt, ${so('fail')} đỏ, ${so('skipped')} bỏ`);
  const tinh = (sh) => spawnSync('bash', [sh, 'static'], { cwd: GOC, encoding: 'utf8', env: { ...process.env, AG: ag } }).stdout.split('\n').filter((d) => d.startsWith('FAIL')).map((d) => d.split(':')[0]);
  const f = tinh('scripts/check-lo-trinh.sh'), la = f.filter((d) => !/^FAIL răng phủ /.test(d));
  xet(!la.length, `check-lo-trinh static: không dòng đỏ nào ngoài răng phủ vốn đỏ sẵn (${f.length} dòng) ${la.join(' · ')}`);
}

const E = { E1, E2, E3, E4, E5 }[process.argv[2]];
if (!E) { console.log('Dùng: do.mjs E1|E2|E3|E4|E5'); process.exit(2); }
await E(); process.exit(hong ? 1 : 0);
