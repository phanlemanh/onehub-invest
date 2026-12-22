// HT79 nâng kit 3.11.0 — phép đo. Dùng: node _acceptance/nang-kit-3-11-0/rang/do.mjs E1|E2|E3|E4|E5|E6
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
  const mb = git('merge-base', 'HEAD', 'origin/main').trim();
  const moi = doc('.claude/settings.json'), nen = git('show', `${NEN}:.claude/settings.json`);
  const l = loiGhim(moi, git('show', `${mb}:.claude/settings.json`)); xet(!l.length, `settings.json ghim v${MOI}, phần còn lại trùng main ${mb.slice(0, 9)} ${l.join(' · ')}`);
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
  const kit = path.join(os.homedir(), 'dev/delivery-loop'), the = spawnSync('git', ['-C', kit, 'rev-parse', '-q', '--verify', `v${MOI}^{commit}`], { encoding: 'utf8' });
  if (the.status === 0) {
    const g = (s) => execFileSync('git', ['-C', kit, ...s], { encoding: 'utf8', maxBuffer: 1 << 26 });
    const khac = dsTep().filter(([bam, tep]) => g(['rev-parse', `v${MOI}:plugins/acceptance-gate/${tep}`]).trim() !== bam).map(([, tep]) => tep);
    const khoi = g(['show', `v${MOI}:plugins/acceptance-gate/commands/acceptance-init.md`]).split('<<<INIT-CI-COPY-LIST')[1].split('INIT-CI-COPY-LIST>>>')[0];
    const doi = khoi.split('\n').filter((d) => !d.includes('tin_hieu')).flatMap((d) => d.match(/PLUGIN_ROOT\}\/([^\s`]+)/)?.[1] ?? []), sot = doi.filter((f) => !dsTep().some(([, tep]) => tep === f));
    xet(doi.length > 20 && !khac.length && !sot.length, `bảng băm trùng kho kit ở thẻ ${the.stdout.trim().slice(0, 9)}, phủ đủ ${doi.length} tệp của danh sách chép ${[...khac, ...sot].join(' · ')}`);
  } else console.log('     máy này không có kho kit ở thẻ v3.11.0 — không đối chiếu được bảng băm với thẻ');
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
    const bam = (g) => ['scripts/pre-merge-check.sh', 'lib/do-san-tren-nen.cjs', 'scripts/so-khoa.cjs'].map((f) => execFileSync('git', ['hash-object', '--no-filters', path.join(g, f)], { encoding: 'utf8' }).slice(0, 8));
    const bc = bam(path.join(t, 'cu')), bm = bam(GOC);
    xet(bc.every((b, i) => b !== bm[i]) && !fs.existsSync(path.join(t, 'cu/lib/khoa-mac-dinh.cjs')), `hai lưới chạy hai lớp chép khác nhau: ${bc.join(' ')} và ${bm.join(' ')}`);
    const soDong = (x, y) => y.filter((d) => !x.includes(d)).concat(x.filter((d) => !y.includes(d)));
    const lech = soDong(cu.dong, moi.dong);
    phaPhaiDo(soDong(cu.dong, moi.dong.map((d, i) => (i === 100 ? d + ' [SUA]' : d))), '[SUA]');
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
const SAN = ['FAIL răng phủ pham-vi-phan-loai-2310.md', 'FAIL răng phủ pham-vi-cam-mau-2310.md'];
function loiTinh(ra) { // đòi bằng chứng dương: có dòng ok, có dòng kết; không chỉ «không thấy FAIL»
  const d = ra.trim().split('\n'), n = d.filter((x) => x.startsWith('ok ')).length, loi = d.filter((x) => x.startsWith('FAIL')).map((x) => x.split(':')[0]).filter((x) => !SAN.includes(x));
  if (!/^LO-TRINH STATIC (PASS|FAIL)$/.test(d.at(-1))) loi.push('không có dòng kết LO-TRINH STATIC');
  if (n < 6) loi.push(`chỉ ${n} dòng ok, đòi từ 6`);
  return loi;
}
const tap = (cwd, ...tep) => spawnSync('node', ['--test', '--test-reporter=tap', ...tep], { cwd, encoding: 'utf8' });
const caCua = (cwd) => tap(cwd, 'scripts/design-floor/gen-registry.test.mjs').stdout.split('\n').map((d) => d.match(/^\s*((?:not )?ok) \d+ - (.*)$/)).filter((m) => m && !m[2].endsWith('.test.mjs')).map((m) => `${m[1]} ${m[2]}`);
const khacCa = (a, b) => [...a.filter((x) => !b.includes(x)), ...b.filter((x) => !a.includes(x))];
function E5() {
  const ag = path.join(os.homedir(), '.claude/plugins/cache/delivery-loop/acceptance-gate', MOI);
  if (!fs.existsSync(path.join(ag, 'lib/khoa-mac-dinh.cjs'))) thieu(`máy này chưa có acceptance-gate ${MOI} ở ${ag}`);
  const ds = git('ls-files', 'scripts', '.claude').split('\n').filter((f) => /\.(sh|m?js|cjs|json)$/.test(f)).map((f) => [f, doc(f)]);
  const l = loiSo(ds); xet(!l.length, `${ds.length} tệp dưới scripts/ và .claude/: không đường gói nào còn ${CU} ${l.join(' · ')}`);
  for (const f of ['scripts/check-lo-trinh.sh', 'scripts/don-hex-tho.test.mjs', 'scripts/design-floor/test-helpers.mjs']) phaPhaiDo(loiSo([[f, git('show', `${NEN}:${f}`)]]), `${f}:`);
  const ba = ['scripts/don-hex-tho.test.mjs', 'scripts/design-floor-vung.test.mjs', 'scripts/design-floor/reuse-plan.test.mjs'], r = tap(GOC, ...ba);
  const so = (o, k) => Number(o.stdout.match(new RegExp(`^# ${k} (\\d+)`, 'm'))?.[1] ?? -1);
  xet(r.status === 0 && so(r, 'fail') === 0 && so(r, 'skipped') === 0 && so(r, 'pass') > 0, `ba tệp test chạy với gói ${MOI}: ${so(r, 'pass')} đạt, ${so(r, 'fail')} đỏ, ${so(r, 'skipped')} bỏ`);
  const vang = spawnSync('node', ['--test', '--test-reporter=tap', ...ba], { cwd: GOC, encoding: 'utf8', env: { ...process.env, ACCEPTANCE_GATE_KIT: '/khong/co/goi' } });
  xet(so(vang, 'fail') + so(vang, 'skipped') > 0, `đối chứng: trỏ gói không có thì ba tệp ấy đỏ hay bỏ ca: ${so(vang, 'fail')} đỏ, ${so(vang, 'skipped')} bỏ`);
  const t = tam();
  try {
    const tinh = (sh) => spawnSync('bash', [sh, 'static'], { cwd: GOC, encoding: 'utf8', env: { ...process.env, AG: ag } }).stdout, ra = tinh('scripts/check-lo-trinh.sh'), la = loiTinh(ra);
    xet(!la.length, `check-lo-trinh static chạy tới dòng kết, không dòng đỏ nào ngoài hai dòng răng phủ vốn đỏ sẵn ${la.join(' · ')}`);
    fs.writeFileSync(path.join(t, 'chet.sh'), 'exit 2\n'); phaPhaiDo(loiTinh(tinh(path.join(t, 'chet.sh'))), 'không có dòng kết');
    phaPhaiDo(loiTinh(ra.replace(/^ok .*$/m, 'FAIL dòng lạ: x')), 'FAIL dòng lạ');
    // gen-registry.test.mjs không đọc gói kit, nên so hai CÂY: nền (helper trỏ 3.10.0) và nhánh (helper trỏ 3.11.0).
    execFileSync('tar', ['-x', '-C', t], { input: execFileSync('git', ['archive', NEN, 'scripts', '.claude', 'app/src', 'app/package.json', 'docs/plan'], { cwd: GOC, maxBuffer: 1 << 28 }) });
    const a = caCua(t), b = caCua(GOC), k = khacCa(a, b), dem = (x) => `${x.filter((c) => c.startsWith('ok')).length} đạt ${x.filter((c) => c.startsWith('not')).length} đỏ`;
    xet(a.length > 0 && !k.length, `gen-registry: cây nền (${CU}) ${dem(a)}, cây nhánh (${MOI}) ${dem(b)}, cùng từng ca ${k.join(' · ')}`);
    fs.writeFileSync(path.join(t, 'scripts/design-floor/gen-registry.mjs'), git('show', `${NEN}:scripts/design-floor/gen-registry.mjs`).replace('process.exitCode = main(', 'process.exitCode = 0 * main('));
    phaPhaiDo(khacCa(caCua(t), b), 'M2-AC-6');
  } finally { fs.rmSync(t, { recursive: true, force: true }); }
}

// E6: công cụ nâng và lùi, diễn trong thư mục cấu hình tạm. `claude` là bản giả: chép gói từ bộ đệm thật và ghi sổ cài đủ các trường
// mà lệnh thật ghi (lastUpdated, gitCommitSha). Đồng hồ đứng yên (mọi lượt cùng một giây). Lượt diễn với `claude` thật ghi ở
// docs/plan/nang-kit-3-11-0.md.
function E6() {
  const that = path.join(os.homedir(), '.claude/plugins/cache/delivery-loop'), GOI = ['acceptance-gate', 'feature-loop', 'dispatch', 'roadmap', 'knowledge'], LA = '3.12.0';
  for (const v of [CU, MOI]) for (const g of GOI) if (!fs.existsSync(path.join(that, g, v))) thieu(`máy này chưa có ${g} ${v}`);
  const t = tam();
  try {
    const C = path.join(t, 'cfg'), dem = path.join(C, 'plugins/cache/delivery-loop'), kho = path.join(t, 'kho'), wt = path.join(kho, '.claude/worktrees/a'), bin = path.join(t, 'bin'), so = path.join(C, 'plugins/installed_plugins.json'), cho = path.join(C, 'plugins/marketplaces/delivery-loop');
    for (const d of [wt, bin, dem, path.join(t, 'kho-khac'), path.join(t, 'kho-kit')]) fs.mkdirSync(d, { recursive: true });
    execFileSync('git', ['init', '-q', kho]);
    const datCho = (v) => { for (const g of GOI) { fs.mkdirSync(path.join(cho, 'plugins', g, '.claude-plugin'), { recursive: true }); fs.writeFileSync(path.join(cho, 'plugins', g, '.claude-plugin/plugin.json'), JSON.stringify({ name: g, version: v })); } };
    datCho(CU);
    const plugins = {}, e = (g, v, scope, projectPath) => ({ scope, ...(projectPath ? { projectPath } : {}), installPath: path.join(dem, g, v), version: v, installedAt: '2026-12-17T03:19:33.553Z', lastUpdated: `cu-${v}`, gitCommitSha: `sha-${v}`, entryDeclarations: { strict: true, relativeSource: `./plugins/${g}` } });
    for (const g of GOI) {
      fs.cpSync(path.join(that, g, CU), path.join(dem, g, CU), { recursive: true });
      plugins[`${g}@delivery-loop`] = [e(g, CU, 'user'), e(g, CU, 'project', wt), e(g, CU, 'project', path.join(t, 'kho-khac'))];
    }
    // Như Mac mini từ 16:58 ngày 22/12: một kho khác đã ở 3.11.0 trước khi nâng.
    fs.cpSync(path.join(that, 'dispatch', MOI), path.join(dem, 'dispatch', MOI), { recursive: true });
    plugins['dispatch@delivery-loop'].push(e('dispatch', MOI, 'local', path.join(t, 'kho-kit')));
    fs.writeFileSync(so, JSON.stringify({ version: 2, plugins }));
    fs.writeFileSync(path.join(bin, 'claude'), `#!/usr/bin/env node
const fs=require('fs'),p=require('path');const a=process.argv.slice(2),V=process.env.HT79_CHO||'${MOI}',VC=process.env.HT79_CAI||V;
if(a[1]==='marketplace'){for(const g of ${JSON.stringify(GOI)})fs.writeFileSync(p.join(${JSON.stringify(cho)},'plugins',g,'.claude-plugin/plugin.json'),JSON.stringify({name:g,version:V}));process.exit(0)}
if(process.env.HT79_HONG===a[2])process.exit(1);
const [g]=a[2].split('@'),s=${JSON.stringify(so)},d=JSON.parse(fs.readFileSync(s)),dich=p.join(${JSON.stringify(dem)},g,VC);
if(!fs.existsSync(dich))fs.cpSync(p.join(${JSON.stringify(that)},g,'${MOI}'),dich,{recursive:true});
for(const e of d.plugins[a[2]])if(e.scope===a[4]&&(e.scope==='user'||fs.realpathSync(e.projectPath)===process.cwd()))Object.assign(e,{version:VC,installPath:dich,lastUpdated:'moi',gitCommitSha:'sha-'+VC});
fs.writeFileSync(s,JSON.stringify(d));`, { mode: 0o755 });
    // `time` giả nạp trước công cụ: đồng hồ đứng ở một giây.
    fs.mkdirSync(path.join(t, 'gio')); fs.writeFileSync(path.join(t, 'gio/sitecustomize.py'), 'import time\ntime.time = lambda: 1797942604.0\n');
    const chay = (them, ...a) => { const r = spawnSync('python3', [path.join(HERE, '../may/kit-may.py'), ...a], { encoding: 'utf8', env: { ...process.env, CLAUDE_CONFIG_DIR: C, HT79_KHO: kho, PYTHONPATH: path.join(t, 'gio'), PATH: `${bin}:${process.env.PATH}`, ...them } }); return { ma: r.status, ra: (r.stdout + r.stderr).trim() }; };
    const doi = (nhan, r, ma, chu) => xet(r.ma === ma && r.ra.includes(chu), `${nhan}: thoát ${r.ma}, «${r.ra.split('\n').at(-1).slice(0, 130)}»`);
    const docSo = () => JSON.parse(fs.readFileSync(so, 'utf8')), chuoi = (d) => JSON.stringify(d), banTrongDem = () => GOI.flatMap((g) => fs.readdirSync(path.join(dem, g)).filter((v) => v !== CU).map((v) => `${g}/${v}`));
    const goc = docSo();
    doi('nâng khi chưa sao lưu thì dừng', chay({}, 'nang'), 1, 'chưa sao lưu');
    doi('sao lưu', chay({}, 'sao-luu'), 0, 'ĐẠT sao lưu');
    doi(`chợ đã lên ${LA} thì dừng`, chay({ HT79_CHO: LA }, 'nang'), 1, `chợ đang ở ${LA}, không phải ${MOI} — chưa cài gói nào`);
    xet(chuoi(docSo()) === chuoi(goc) && banTrongDem().join() === `dispatch/${MOI}`, `lúc ấy sổ cài và bộ đệm chưa đổi: ${banTrongDem().join()}`);
    doi(`lệnh cài ra bản ${LA} dù chợ ở ${MOI} thì dừng ở gói đầu`, chay({ HT79_CAI: LA }, 'nang'), 1, `ra bản ${LA}`);
    doi(`lùi gỡ được cả bản ${LA}`, chay({}, 'lui'), 0, `ở ${CU}`);
    // Sau lùi, mọi bản ghi như trước khi nâng, trừ kho đã ở 3.11.0 từ trước: nó về 3.10.0, không còn dấu của 3.11.0.
    const mong = structuredClone(goc), kk = mong.plugins['dispatch@delivery-loop'][3]; kk.version = CU; kk.installPath = path.join(dem, 'dispatch', CU); delete kk.gitCommitSha;
    xet(chuoi(docSo()) === chuoi(mong) && !banTrongDem().length, `sau lùi sổ cài trùng từng trường với sổ trước khi nâng, bộ đệm chỉ còn ${CU} ${banTrongDem().join()}`);
    doi('nâng hỏng giữa chừng thì dừng', chay({ HT79_HONG: 'dispatch@delivery-loop' }, 'nang'), 1, 'dispatch ở');
    doi('máy lẫn hai bản thì kiểm đỏ', chay({}, 'kiem', MOI), 1, 'chưa đúng bản');
    doi('chạy lại thì nâng nốt', chay({}, 'nang'), 0, `ở ${MOI}`);
    const kh = docSo().plugins['dispatch@delivery-loop'][2]; xet(kh.version === CU, `kho khác không bị nâng: ${kh.version}`);
    doi('lùi lần hai trong cùng một giây', chay({}, 'lui'), 0, `ở ${CU}`);
    xet(chuoi(docSo()) === chuoi(mong) && !banTrongDem().length, `sau lùi lần hai sổ cài vẫn trùng, bộ đệm chỉ còn ${CU} ${banTrongDem().join()}`);
    chay({}, 'nang'); fs.rmSync(path.join(dem, 'roadmap', CU), { recursive: true }); fs.renameSync(path.join(dem, 'dispatch', MOI), path.join(t, 'dut'));
    doi('lùi sau khi đứt giữa chừng và mất một bản cũ', chay({}, 'lui'), 0, `ở ${CU}`);
    // Lùi một máy đã có bản ghi 3.11.0 lúc sao lưu: lệnh phải gọi tên kho bị kéo theo.
    const s2 = docSo(); s2.plugins['dispatch@delivery-loop'][3] = goc.plugins['dispatch@delivery-loop'][3]; fs.writeFileSync(so, JSON.stringify(s2)); fs.cpSync(path.join(that, 'dispatch', MOI), path.join(dem, 'dispatch', MOI), { recursive: true });
    const keo = chay({}, 'lui'); xet(keo.ma === 0 && /kéo theo.*kho-kit/.test(keo.ra), `lùi in tên kho bị kéo theo: ${keo.ra.split('\n').find((d) => d.includes('kéo theo'))?.slice(-60) ?? 'KHÔNG in'}`);
  } finally { fs.rmSync(t, { recursive: true, force: true }); }
}

const E = { E1, E2, E3, E4, E5, E6 }[process.argv[2]];
if (!E) { console.log('Dùng: do.mjs E1|…|E6'); process.exit(2); }
await E(); process.exit(hong ? 1 : 0);
