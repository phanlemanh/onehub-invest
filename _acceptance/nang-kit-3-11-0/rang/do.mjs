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
const tam = () => fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'ht79-')));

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
// `printf … | grep -q` khớp sớm thì grep đóng ống, bash than «Broken pipe» ra stderr tuỳ lúc máy bận. Lưới không bật pipefail nên phán quyết
// không đổi, và hai bản có cùng câu ấy. Chỉ bỏ đúng dòng này.
const NHIEU = /^\S*pre-merge-check\.sh: line \d+: printf: write error: Broken pipe$/;
const chayLuoi = (sh, them = []) => new Promise((xong) => {
  const c = spawn('bash', [sh, GOC, '--base', NEN, ...them], { cwd: GOC, stdio: ['ignore', 'pipe', 'pipe'] }); let o = '', e = '';
  c.stdout.on('data', (d) => { o += d; }); c.stderr.on('data', (d) => { e += d; });
  c.on('close', (ma) => { const tat = (o + e).trim().split('\n'), dong = tat.filter((d) => !NHIEU.test(d)); xong({ ma, dong, nhieu: tat.length - dong.length }); });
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
    const la = ['/t/scripts/pre-merge-check.sh: line 9: printf: write error: No space left on device', '/t/scripts/pre-merge-check.sh: line 9: x: command not found', 'VIOLATION [a]: Broken pipe'];
    xet(la.every((d) => !NHIEU.test(d)), `chỉ bỏ dòng «Broken pipe» của printf (${cu.nhieu}/${moi.nhieu} dòng); lỗi khác của lưới vẫn được so`);
    phaPhaiDo(hu.dong.filter((d) => d.startsWith('NOTE [config]')), 'thiếu lib/khoa-mac-dinh.cjs');
  } finally { fs.rmSync(t, { recursive: true, force: true }); }
}

// E4: nhánh không đụng cấu hình chấm, workflow hay hồ sơ khác.
const CAM = [/^_acceptance\/config\.yaml$/, /^\.github\/workflows\//, /^_acceptance\/(?!nang-kit-3-11-0\/)[^/]+\//];
const loiVung = (ds) => ds.filter((f) => CAM.some((r) => r.test(f))).map((f) => `chạm ${f}`);
function E4() {
  const mb = git('merge-base', 'HEAD', 'origin/main').trim();
  const ds = [...git('-c', 'core.quotepath=off', 'diff', '--name-only', '--no-renames', mb).split('\n'), ...git('-c', 'core.quotepath=off', 'ls-files', '--others', '--exclude-standard').split('\n')].filter(Boolean), l = loiVung(ds);
  xet(ds.length > 0 && !l.length, `${ds.length} tệp đổi, không tệp nào là config.yaml, workflow hay hồ sơ khác ${l.join(' · ')}`);
  phaPhaiDo(loiVung([...ds, '_acceptance/config.yaml']), 'chạm _acceptance/config.yaml');
  phaPhaiDo(loiVung([...ds, '_acceptance/nang-kit-delivery-loop-3-9-0/evals.yaml']), 'chạm _acceptance/nang-kit-delivery-loop-3-9-0/evals.yaml');
}

// E5: script trỏ đúng bản mới và chạy được trên bản mới.
const loiSo = (ds) => ds.flatMap(([f, t]) => t.split('\n').flatMap((d, i) => (/delivery-loop\/[\w-]+\/3\.10\.0|KIT_VER="3\.10\.0"/.test(d) ? [`${f}:${i + 1} còn ${CU}`] : [])));
// Hai dòng đỏ sẵn trên main: răng phủ chạy được (rc=0, đủ mã), đỏ chỉ vì có cảnh báo. Tha đúng lý do ấy, không tha theo tên dòng.
const SAN = ['FAIL răng phủ pham-vi-phan-loai-2310.md: rc=0, phủ 37 mã, phạm vi 37 mã, cần 37; cảnh báo', 'FAIL răng phủ pham-vi-cam-mau-2310.md: rc=0, phủ 14 mã, phạm vi 14 mã, cần 14; cảnh báo'];
function loiTinh(ra) { // đòi bằng chứng dương: có dòng ok, có dòng kết; không chỉ «không thấy FAIL»
  const d = ra.trim().split('\n'), n = d.filter((x) => x.startsWith('ok ')).length, loi = d.filter((x) => x.startsWith('FAIL') && !SAN.some((s) => x.startsWith(s)));
  if (!/^LO-TRINH STATIC (PASS|FAIL)$/.test(d.at(-1))) loi.push('không có dòng kết LO-TRINH STATIC');
  if (n < 6) loi.push(`chỉ ${n} dòng ok, đòi từ 6`);
  return loi;
}
const chayNen = (lenh, a, o) => new Promise((xong) => { let stdout = ''; const c = spawn(lenh, a, { ...o, stdio: ['ignore', 'pipe', 'ignore'] }); c.stdout.setEncoding('utf8').on('data', (d) => { stdout += d; }); c.on('close', (status) => xong({ status, stdout })); });
const tap = (cwd, ...tep) => chayNen('node', ['--test', '--test-reporter=tap', ...tep], { cwd });
const caCua = async (cwd) => (await tap(cwd, 'scripts/design-floor/gen-registry.test.mjs')).stdout.split('\n').map((d) => d.match(/^\s*((?:not )?ok) \d+ - (.*)$/)).filter((m) => m && !m[2].endsWith('.test.mjs')).map((m) => `${m[1]} ${m[2]}`);
const khacCa = (a, b) => [...a.filter((x) => !b.includes(x)), ...b.filter((x) => !a.includes(x))];
async function E5() {
  const ag = path.join(os.homedir(), '.claude/plugins/cache/delivery-loop/acceptance-gate', MOI);
  if (!fs.existsSync(path.join(ag, 'lib/khoa-mac-dinh.cjs'))) thieu(`máy này chưa có acceptance-gate ${MOI} ở ${ag}`);
  const ds = git('ls-files', 'scripts', '.claude').split('\n').filter((f) => /\.(sh|m?js|cjs|json)$/.test(f)).map((f) => [f, doc(f)]);
  const l = loiSo(ds); xet(!l.length, `${ds.length} tệp dưới scripts/ và .claude/: không đường gói nào còn ${CU} ${l.join(' · ')}`);
  for (const f of ['scripts/check-lo-trinh.sh', 'scripts/don-hex-tho.test.mjs', 'scripts/design-floor/test-helpers.mjs']) phaPhaiDo(loiSo([[f, git('show', `${NEN}:${f}`)]]), `${f}:`);
  const ba = ['scripts/don-hex-tho.test.mjs', 'scripts/design-floor-vung.test.mjs', 'scripts/design-floor/reuse-plan.test.mjs'];
  const so = (o, k) => Number(o.stdout.match(new RegExp(`^# ${k} (\\d+)`, 'm'))?.[1] ?? -1), ke = (o) => `${so(o, 'pass')} đạt, ${so(o, 'fail')} đỏ, ${so(o, 'skipped')} bỏ`;
  const t = tam();
  try {
    // Chép thật, không liên kết: script của kit so đường của chính nó với đường được gọi, gọi qua liên kết thì im lặng không chạy.
    const CHO_KIT = path.join(os.homedir(), '.claude/plugins/marketplaces/delivery-loop'), chepKhoi = (a, b) => { fs.mkdirSync(path.dirname(b), { recursive: true }); execFileSync('cp', ['-R', ...(process.platform === 'darwin' ? ['-c'] : []), a, b]); };
    // Nhà tạm có đúng MỘT bản gói: script nào trỏ bản khác, viết kiểu gì, cũng không tìm thấy gói. Không đặt biến trỏ gói thay cho script.
    const nha = (v) => { const h = path.join(t, `nha-${v}`); for (const g of GOI) { const d = path.join(h, '.claude/plugins/cache/delivery-loop', g); chepKhoi(path.join(KHO_KIT, g, v), path.join(d, v)); } chepKhoi(path.join(CHO_KIT, 'plugins'), path.join(h, '.claude/plugins/marketplaces/delivery-loop/plugins')); const e = { ...process.env, HOME: h }; delete e.ACCEPTANCE_GATE_KIT; delete e.DESIGN_FLOOR_UI; delete e.AG; return e; };
    const envMoi = nha(MOI), envCu = nha(CU), chayBa = (env) => chayNen('node', ['--test', '--test-reporter=tap', ...ba], { cwd: GOC, env });
    const tinh = async (sh, env = envMoi) => (await chayNen('bash', [sh, 'static'], { cwd: GOC, env })).stdout;
    fs.writeFileSync(path.join(t, 'chet.sh'), 'exit 2\n');
    const [r, x, ra, raCu, raChet] = await Promise.all([chayBa(envMoi), chayBa(envCu), tinh('scripts/check-lo-trinh.sh'), tinh('scripts/check-lo-trinh.sh', envCu), tinh(path.join(t, 'chet.sh'))]);
    xet(r.status === 0 && so(r, 'fail') === 0 && so(r, 'skipped') === 0 && so(r, 'pass') > 0, `ba tệp test ở nhà chỉ có gói ${MOI}: ${ke(r)}`);
    xet(so(x, 'fail') + so(x, 'skipped') > 0, `đối chứng, nhà chỉ có gói ${CU}: ${ke(x)}`);
    const la = loiTinh(ra);
    xet(!la.length, `check-lo-trinh static ở nhà chỉ có gói ${MOI}: chạy tới dòng kết, đỏ đúng hai dòng răng phủ vốn đỏ sẵn vì cảnh báo ${la.join(' · ')}`);
    phaPhaiDo(loiTinh(raCu), 'FAIL');
    phaPhaiDo(loiTinh(ra.replace('rc=0, phủ 37 mã', 'rc=1, phủ 0 mã')), 'rc=1, phủ 0 mã');
    phaPhaiDo(loiTinh(raChet), 'không có dòng kết');
    phaPhaiDo(loiTinh(ra.replace(/^ok .*$/m, 'FAIL dòng lạ: x')), 'FAIL dòng lạ');
    // gen-registry.test.mjs không đọc gói kit, nên so hai CÂY: nền (helper trỏ 3.10.0) và nhánh (helper trỏ 3.11.0).
    execFileSync('tar', ['-x', '-C', t], { input: execFileSync('git', ['archive', NEN, 'scripts', '.claude', 'app/src', 'app/package.json', 'docs/plan'], { cwd: GOC, maxBuffer: 1 << 28 }) });
    const [a, b] = await Promise.all([caCua(t), caCua(GOC)]), k = khacCa(a, b), dem = (x) => `${x.filter((c) => c.startsWith('ok')).length} đạt ${x.filter((c) => c.startsWith('not')).length} đỏ`;
    xet(a.length > 0 && !k.length, `gen-registry: cây nền (${CU}) ${dem(a)}, cây nhánh (${MOI}) ${dem(b)}, cùng từng ca ${k.join(' · ')}`);
    fs.writeFileSync(path.join(t, 'scripts/design-floor/gen-registry.mjs'), git('show', `${NEN}:scripts/design-floor/gen-registry.mjs`).replace('process.exitCode = main(', 'process.exitCode = 0 * main('));
    phaPhaiDo(khacCa(await caCua(t), b), 'M2-AC-6');
  } finally { fs.rmSync(t, { recursive: true, force: true }); }
}

// E6: công cụ nâng và lùi, diễn trong thư mục cấu hình tạm. `claude` là bản giả: chép gói từ bộ đệm thật và ghi sổ cài đủ các trường
// mà lệnh thật ghi. Đồng hồ đứng yên (mọi lượt cùng một giây). Phép đo tự đọc sổ và so byte bộ đệm, không tin câu ĐẠT của công cụ.
// Lượt diễn với `claude` thật ghi ở docs/plan/nang-kit-3-11-0.md.
const GOI = ['acceptance-gate', 'feature-loop', 'dispatch', 'roadmap', 'knowledge'], LA = '3.12.0', XUA = '3.9.0', DAU = ['.in_use', '.orphaned_at'];
const KHO_KIT = path.join(os.homedir(), '.claude/plugins/cache/delivery-loop');
const cay = (g, t = '') => !fs.existsSync(path.join(g, t)) ? '' : fs.readdirSync(path.join(g, t), { withFileTypes: true }).filter((x) => !DAU.includes(x.name)).sort((a, b) => (a.name < b.name ? -1 : 1)).map((x) => (x.isDirectory() ? cay(g, path.join(t, x.name)) : `${path.join(t, x.name)}\0${fs.readFileSync(path.join(g, t, x.name), 'base64')}\n`)).join('');
const GOC_CAY = {}; const cayThat = (g, v) => (GOC_CAY[`${g}/${v}`] ??= cay(path.join(KHO_KIT, g, v)));
// Chợ giả là kho git như chợ thật: một nguồn có hai thẻ, mỗi máy tạm một bản clone. Dựng một lần cho cả lượt.
let NGUON_CHO; const gitO = (o, ...a) => execFileSync('git', ['-C', o, '-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'core.hooksPath=/dev/null', ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
const nguonCho = () => { if (NGUON_CHO) return NGUON_CHO; const n = tam(); execFileSync('git', ['init', '-q', '-b', 'main', n]);
  for (const v of [CU, MOI]) { fs.rmSync(path.join(n, 'plugins'), { recursive: true, force: true }); for (const g of GOI) fs.cpSync(path.join(KHO_KIT, g, v), path.join(n, 'plugins', g), { recursive: true, filter: (f) => !DAU.includes(path.basename(f)) }); gitO(n, 'add', '-Af'); gitO(n, 'commit', '-qm', v); gitO(n, 'tag', `v${v}`); }
  return (NGUON_CHO = n); };
// Bản công cụ Mạnh ký 23/12: hai lỗi của máy thật phải đỏ ở bản này.
const BAN_KY = '612c173eecd57b6362a57595707845e642280944'; const banKy = (t) => { const f = path.join(t, 'kit-may-da-ky.py'); fs.writeFileSync(f, git('show', `${BAN_KY}:_acceptance/nang-kit-3-11-0/may/kit-may.py`)); return f; };
function may(ten, { ghi, coSan = [] } = {}) { // dựng một máy tạm đang ở 3.10.0
  const t = tam(), C = path.join(t, 'cfg'), dem = path.join(C, 'plugins/cache/delivery-loop'), kho = path.join(t, 'kho'), wt = path.join(kho, '.claude/worktrees/a'), bin = path.join(t, 'bin'), so = path.join(C, 'plugins/installed_plugins.json'), cho = path.join(C, 'plugins/marketplaces/delivery-loop/plugins'), luu = path.join(C, 'sao-luu-ht79');
  for (const d of [path.join(wt, '.claude'), bin, dem, path.join(t, 'gio'), path.join(t, 'kho-khac'), path.join(t, 'kho-kit')]) fs.mkdirSync(d, { recursive: true });
  const chep = (a, b) => { fs.mkdirSync(path.dirname(b), { recursive: true }); fs.cpSync(a, b, { recursive: true, filter: (f) => !DAU.includes(path.basename(f)) }); };
  fs.writeFileSync(path.join(wt, '.claude/settings.json'), '{}\n'); execFileSync('git', ['init', '-q', kho]); execFileSync('git', ['-C', kho, 'add', '-A']);
  const e = (g, v, scope, projectPath) => ({ scope, ...(projectPath ? { projectPath } : {}), installPath: path.join(dem, g, v), version: v, installedAt: '2026-12-17T03:19:33.553Z', lastUpdated: `cu-${v}`, gitCommitSha: `sha-${v}`, entryDeclarations: { strict: true, relativeSource: `./plugins/${g}` } });
  const plugins = {};
  for (const g of GOI) { chep(path.join(KHO_KIT, g, CU), path.join(dem, g, CU)); plugins[`${g}@delivery-loop`] = [e(g, CU, 'user'), e(g, CU, 'project', wt), e(g, CU, 'project', path.join(t, 'kho-khac'))]; }
  execFileSync('git', ['clone', '-q', '--depth', '1', '--branch', `v${CU}`, `file://${nguonCho()}`, path.dirname(cho)], { stdio: 'ignore' });
  for (const [g, v] of coSan) chep(path.join(KHO_KIT, g, v), path.join(dem, g, v));
  ghi?.({ plugins, e, t, wt, kho, dem });
  fs.writeFileSync(so, JSON.stringify({ version: 2, plugins }));
  // Lệnh giả giữ hai tính của lệnh thật: lấy số bản của chợ lúc ấy, và thư mục bản ấy đã có trong bộ đệm thì không chép lại.
  fs.writeFileSync(path.join(bin, 'claude'), `#!/usr/bin/env node
const fs=require('fs'),p=require('path');const a=process.argv.slice(2),V=process.env.HT79_CHO||'${MOI}',GOI=${JSON.stringify(GOI)},loc=(f)=>!${JSON.stringify(DAU)}.includes(p.basename(f));
if(a[1]==='marketplace'){const x=(...b)=>require('child_process').execFileSync('git',['-C',p.dirname(${JSON.stringify(cho)}),...b],{stdio:'ignore'});x('fetch','-q','--depth','1','origin',process.env.HT79_THE||'main');x('checkout','-qf','FETCH_HEAD');if(V!=='${MOI}')for(const g of GOI)fs.writeFileSync(p.join(${JSON.stringify(cho)},g,'.claude-plugin/plugin.json'),JSON.stringify({name:g,version:V}));process.exit(0)}
if(process.env.HT79_HONG===a[2])process.exit(1);
const doiCho=()=>{for(const x of [['fetch','-q','--depth','1','origin','v${CU}'],['checkout','-qf','FETCH_HEAD']])require('child_process').execFileSync('git',['-C',p.dirname(${JSON.stringify(cho)}),...x],{stdio:'ignore'})};
if(process.env.HT79_DOI_TRUOC===a[2]){doiCho();process.exit(0)} // phiên ở worktree ghim v3.10.0 mở đúng lúc này: chợ về v3.10.0, lệnh cài không có gì để nâng
const [g]=a[2].split('@'),VC=process.env.HT79_CAI||JSON.parse(fs.readFileSync(p.join(${JSON.stringify(cho)},g,'.claude-plugin/plugin.json'))).version,s=${JSON.stringify(so)},d=JSON.parse(fs.readFileSync(s)),dich=p.join(${JSON.stringify(dem)},g,VC);
if(!fs.existsSync(dich))fs.cpSync(p.join(${JSON.stringify(cho)},g),dich,{recursive:true});
const thuc=(e)=>e.projectPath&&fs.existsSync(e.projectPath)&&fs.realpathSync(e.projectPath),goc=process.cwd().split('/.claude/worktrees/')[0],cho2=d.plugins[a[2]].some((e)=>e.scope==='project'&&a[4]==='project'&&thuc(e)===goc)?goc:process.cwd(); // lệnh thật: đứng trong worktree mà gốc kho có bản ghi thì nâng bản ghi của gốc
for(const e of d.plugins[a[2]])if(e.scope===a[4]&&(e.scope==='user'||thuc(e)===cho2))Object.assign(e,{version:VC,installPath:dich,lastUpdated:'moi',gitCommitSha:'sha-'+VC});
if(process.env.HT79_SUA&&a[4]==='project')fs.writeFileSync('.claude/settings.json','{"doi":1}');
fs.writeFileSync(s,JSON.stringify(d));if(process.env.HT79_DOI_SAU===a[2]+' '+a[4])doiCho();`, { mode: 0o755 });
  fs.writeFileSync(path.join(t, 'gio/sitecustomize.py'), 'import time\ntime.time = lambda: 1797942604.0\n');
  const chay = ({ HT79_CONG_CU, ...them }, ...a) => { const r = spawnSync('python3', [HT79_CONG_CU ?? path.join(HERE, '../may/kit-may.py'), ...a], { encoding: 'utf8', env: { ...process.env, CLAUDE_CONFIG_DIR: C, HT79_KHO: kho, PYTHONPATH: path.join(t, 'gio'), PATH: `${bin}:${process.env.PATH}`, ...them } }); return { ma: r.status, ra: (r.stdout + r.stderr).trim() }; };
  const docSo = () => JSON.parse(fs.readFileSync(so, 'utf8')).plugins, ghiSo = (f) => { const p = docSo(); f(p); fs.writeFileSync(so, JSON.stringify({ version: 2, plugins: p })); };
  const m = { t, C, dem, kho, wt, so, cho, luu, chay, docSo, ghiSo, chep, goc: docSo(), e,
    xem: (nhan, r, ma, chu, ...them) => { const thieuChu = [].concat(chu).filter((c) => !r.ra.includes(c)), l = [...(r.ma === ma ? [] : [`thoát ${r.ma}, đòi ${ma}`]), ...thieuChu.map((c) => `không in «${c}»`), ...them.flat().filter(Boolean)]; xet(!l.length, `${ten} · ${nhan} ${l.length ? `— ${l.join(' · ')} — cuối: ${r.ra.split('\n').at(-1).slice(0, 160)}` : ''}`); },
    // Như app: phiên mở ở worktree ghim thẻ khác thì chợ của cả máy theo thẻ ấy; ở kho chưa ghim thì theo đầu nhánh `main` của kho kit. Đã thấy với claude thật ngày 23/12.
    phienMo: (the) => { gitO(path.dirname(cho), 'fetch', '-q', '--depth', '1', 'origin', the); gitO(path.dirname(cho), 'checkout', '-qf', 'FETCH_HEAD'); m.napLai(); },
    // Như app: sổ cài đổi thì mọi phiên đang mở nạp lại gói, và phiên lấy bản của CHỢ về bộ đệm.
    napLai: () => { for (const g of GOI) { const v = JSON.parse(fs.readFileSync(path.join(cho, g, '.claude-plugin/plugin.json'), 'utf8')).version; if (!fs.existsSync(path.join(dem, g, v))) chep(path.join(cho, g), path.join(dem, g, v)); } },
    // Mọi bản ghi, kể cả lúc nâng đứt giữa chừng, phải trỏ gói thật đúng bản nó khai.
    goiThat: () => GOI.flatMap((g) => docSo()[`${g}@delivery-loop`].filter((x) => cay(x.installPath) !== cayThat(g, x.version)).map((x) => `${g} ${x.scope} trỏ gói không đúng ${x.version}`)),
    // Trạng thái máy, đọc từ sổ và bộ đệm: mảng rỗng là đúng.
    dungMoi: (tru = () => false, nen = m.goc) => GOI.flatMap((g) => [...docSo()[`${g}@delivery-loop`].flatMap((x, i) => { const cu = nen[`${g}@delivery-loop`][i], minh = x.scope === 'user' || `${x.projectPath}/`.startsWith(`${kho}/`); if (tru(x)) return []; return minh ? (x.version === MOI && x.installPath === path.join(dem, g, MOI) ? [] : [`${g} ${x.scope} ở ${x.version}`]) : JSON.stringify(x) === JSON.stringify(cu) ? [] : [`${g} của kho khác bị đổi`]; }), ...(cay(path.join(dem, g, MOI)) === cayThat(g, MOI) ? [] : [`bộ đệm ${g}/${MOI} khác gói thật`])]),
    dungCu: (mong = m.goc) => GOI.flatMap((g) => [...(JSON.stringify(docSo()[`${g}@delivery-loop`]) === JSON.stringify(mong[`${g}@delivery-loop`]) ? [] : [`sổ của ${g} khác lúc trước khi nâng`]), ...fs.readdirSync(path.join(dem, g)).filter((v) => ![CU, XUA].includes(v)).map((v) => `bộ đệm còn ${g}/${v}`), ...(cay(path.join(dem, g, CU)) === cayThat(g, CU) ? [] : [`bộ đệm ${g}/${CU} khác gói thật`])]) };
  return m;
}
function E6() {
  for (const v of [XUA, CU, MOI]) for (const g of GOI) if (!fs.existsSync(path.join(KHO_KIT, g, v))) thieu(`máy này chưa có ${g} ${v}`);
  const ds = [], dung = (ten, o) => { const m = may(ten, o); ds.push(m.t); return m; };
  try {
    { // Một vòng trọn: đủ mọi loại bản ghi, có kho khác đã ở 3.11.0 như Mac mini từ 16:58 ngày 22/12.
      const m = dung('trọn vòng', { coSan: [['dispatch', MOI], ['roadmap', XUA]], ghi: ({ plugins, e, t, wt, kho }) => {
        plugins['dispatch@delivery-loop'].push(e('dispatch', MOI, 'local', path.join(t, 'kho-kit')));
        plugins['knowledge@delivery-loop'].push(e('knowledge', CU, 'local', wt));
        plugins['roadmap@delivery-loop'][1] = e('roadmap', XUA, 'project', wt);
        plugins['roadmap@delivery-loop'].push(e('roadmap', CU, 'project', path.join(kho, '.claude/worktrees/da-go')));
      } });
      const mat = (x) => x.projectPath?.endsWith('/da-go');
      m.xem('nâng khi chưa sao lưu thì dừng', m.chay({}, 'nang'), 1, 'chưa sao lưu', m.dungCu().filter((x) => !x.includes('dispatch/3.11.0')));
      m.xem('sao lưu', m.chay({}, 'sao-luu'), 0, 'ĐẠT sao lưu', GOI.filter((g) => cay(path.join(m.luu, g)) !== cayThat(g, CU)).map((g) => `bản sao lưu ${g} khác gói thật`));
      m.xem(`chợ đã lên ${LA} thì dừng, máy chưa đổi`, m.chay({ HT79_CHO: LA }, 'nang'), 1, `chợ đang ở ${LA}, không phải ${MOI} — lượt này chưa cài gói nào`, m.dungCu().filter((x) => !x.includes('dispatch/3.11.0')));
      m.xem('nâng hỏng ở dispatch thì dừng, nêu tên', m.chay({ HT79_HONG: 'dispatch@delivery-loop' }, 'nang'), 1, ['dispatch ở cấp user', 'chạy lại lệnh này']);
      m.xem('chạy lại thì nâng nốt: mọi bản ghi cấp user, project, local của kho ở 3.11.0; kho khác nguyên', m.chay({ HT79_SUA: '1' }, 'nang'), 0, [`ở ${MOI}`, `bỏ qua, thư mục đã mất: ${path.join(m.kho, '.claude/worktrees/da-go')}`, `XEM LẠI: settings.json bị đổi ở ${m.wt}`], m.dungMoi(mat));
      m.xem('sao lưu lần hai sau khi nâng không ghi đè', m.chay({}, 'sao-luu'), 0, 'không ghi đè', JSON.stringify(JSON.parse(fs.readFileSync(path.join(m.luu, 'installed_plugins.json'))).plugins) === JSON.stringify(m.goc) ? '' : 'sổ trong bản sao lưu bị ghi đè');
      for (const g of GOI) fs.writeFileSync(path.join(m.dem, g, CU, '.orphaned_at'), '1');
      const mong = structuredClone(m.goc), kk = mong['dispatch@delivery-loop'][3]; kk.version = CU; kk.installPath = path.join(m.dem, 'dispatch', CU); delete kk.gitCommitSha;
      m.xem('lùi: sổ trùng từng trường với lúc trước khi nâng, kho đã ở 3.11.0 từ trước về 3.10.0 và bị nêu tên', m.chay({}, 'lui'), 0, [`ở ${CU}`, `kéo theo (trước khi nâng không ở ${CU}): ${path.join(m.t, 'kho-kit')}`], m.dungCu(mong),
        GOI.filter((g) => fs.existsSync(path.join(m.dem, g, CU, '.orphaned_at'))).map((g) => `${g} còn dấu mồ côi`), GOI.filter((g) => !fs.readdirSync(m.luu).some((d) => d.startsWith(`bo-${g}-${MOI}`) && cay(path.join(m.luu, d)) === cayThat(g, MOI))).map((g) => `bản ${MOI} của ${g} không được giữ lại`));
      m.xem('nâng lại', m.chay({}, 'nang'), 0, `ở ${MOI}`, m.dungMoi(mat, mong));
      m.xem('lùi lần hai trong cùng một giây', m.chay({}, 'lui'), 0, `ở ${CU}`, m.dungCu(mong));
    }
    { // Hai lỗi của Mac mini ngày 23/12: gốc kho cũng có bản ghi; và lùi mà chợ còn ở 3.11.0.
      const coGoc = { ghi: ({ plugins, e, kho }) => { fs.mkdirSync(path.join(kho, '.claude/worktrees/b')+'/.claude', { recursive: true }); for (const g of GOI) { plugins[`${g}@delivery-loop`].splice(1, 0, e(g, CU, 'project', kho)); plugins[`${g}@delivery-loop`].push(e(g, CU, 'project', path.join(kho, '.claude/worktrees/b'))); } } };
      const m = dung('gốc kho có bản ghi', coGoc); m.chay({}, 'sao-luu');
      m.xem('nâng: bản ghi của worktree theo bản ghi gốc kho', m.chay({}, 'nang'), 0, [...GOI.flatMap((g) => ['a', 'b'].map((w) => `theo gốc kho: ${g} ở ${path.join(m.kho, '.claude/worktrees', w)}`)), `ở ${MOI}`], m.dungMoi()); m.napLai();
      m.xem('lùi: chợ về theo, phiên đang mở nạp lại cũng không đưa 3.11.0 về', m.chay({}, 'lui'), 0, `ở ${CU}`, (m.napLai(), m.dungCu()), m.chay({}, 'kiem', CU).ma ? 'kiểm sau khi nạp lại không đạt' : '');
      for (const [noi, the] of [['worktree còn ghim v3.11.0', `v${MOI}`], ['kho chưa ghim bản, chợ theo đầu nhánh', 'main']]) {
        m.xem(`lùi xong, phiên mở ở ${noi} đưa 3.11.0 về: kiểm đỏ, nêu đủ năm gói`, (m.phienMo(the), m.chay({}, 'kiem', CU)), 1, GOI.map((g) => `bộ dò chọn ${g} ${MOI}`));
        m.xem('chạy lại lệnh lùi thì sạch', m.chay({}, 'lui'), 0, `ở ${CU}`, m.dungCu());
      }
      m.xem('phiên mở ở nơi ghim v3.10.0: chợ giữ 3.10.0, 3.11.0 không về', (m.phienMo(`v${CU}`), m.chay({}, 'kiem', CU)), 0, `ở ${CU}`, m.dungCu());
      m.xem('nâng lại mà đứt ở dispatch: bản ghi nào cũng trỏ gói thật', m.chay({ HT79_HONG: 'dispatch@delivery-loop' }, 'nang'), 1, 'dispatch ở cấp user', m.goiThat());
      m.xem('nâng lại từ chợ đã lùi', m.chay({}, 'nang'), 0, `ở ${MOI}`, m.dungMoi());
      fs.rmSync(path.join(m.t, 'x'), { recursive: true, force: true }); const nguon = gitO(path.dirname(m.cho), 'remote', 'get-url', 'origin').trim(), so = fs.readFileSync(m.so, 'utf8'); gitO(path.dirname(m.cho), 'remote', 'set-url', 'origin', path.join(m.t, 'khong-co')); gitO(path.dirname(m.cho), 'tag', '-d', `v${CU}`);
      m.xem('lùi khi mất mạng: dừng, chưa đổi gì', m.chay({}, 'lui'), 1, 'chưa đưa được chợ về', fs.readFileSync(m.so, 'utf8') === so ? '' : 'sổ đã đổi', m.dungMoi()); gitO(path.dirname(m.cho), 'remote', 'set-url', 'origin', nguon);
      const k = dung('bản đã ký phải đỏ', coGoc), cu = { HT79_CONG_CU: banKy(k.t) }; k.chay(cu, 'sao-luu');
      k.xem('nâng dừng ở worktree', k.chay(cu, 'nang'), 1, `acceptance-gate ở ${k.wt} ra bản ${CU}, không phải ${MOI}`);
      k.xem('lùi in ĐẠT', k.chay(cu, 'lui'), 0, `ở ${CU}`); k.napLai();
      k.xem('rồi phiên nạp lại thì 3.11.0 về, kiểm đỏ', k.chay(cu, 'kiem', CU), 1, `bộ dò chọn acceptance-gate ${MOI}`);
    }
    { // Phiên khác ghi sổ cài đúng lúc công cụ đang đọc rồi ghi: chèn vào tiến trình của công cụ, ngay quanh lần ghi đầu của nó.
      const chen = (m, luc) => fs.writeFileSync(path.join(m.t, 'gio/sitecustomize.py'), `import time, json, os
time.time = lambda: 1797942604.0
SO, xong, that_dump, that_replace = ${JSON.stringify(m.so)}, [], json.dump, os.replace
def dump(d, f, **k):
    if ${luc === 'truoc' ? 'True' : 'False'} and f.name.startswith(SO + '.tam') and not xong:
        xong.append(1); s = json.load(open(SO)); s['plugins']['phien-khac@cho-khac'] = [{'scope': 'user', 'version': '1.0.0'}]; that_dump(s, open(SO, 'w'))
    that_dump(d, f, **k)
def replace(a, b):
    cu = open(b).read() if b == SO else None; that_replace(a, b)
    if ${luc === 'sau' ? 'True' : 'False'} and b == SO and not xong: xong.append(1); open(SO, 'w').write(cu)
json.dump, os.replace = dump, replace
`);
      const coGoc = { ghi: ({ plugins, e, kho }) => { for (const g of GOI) plugins[`${g}@delivery-loop`].splice(1, 0, e(g, CU, 'project', kho)); } };
      const a = dung('sổ bị ghi xen', coGoc); a.chay({}, 'sao-luu'); chen(a, 'truoc');
      a.xem('phiên khác ghi giữa lúc đọc và lúc ghi: giữ cả hai', a.chay({}, 'nang'), 0, `ở ${MOI}`, a.dungMoi(), a.docSo()['phien-khac@cho-khac'] ? '' : 'mất bản ghi của phiên khác');
      const b = dung('sổ bị đè lại', coGoc); b.chay({}, 'sao-luu'); chen(b, 'sau');
      b.xem('phiên khác đè sổ cũ ngay sau lúc ghi: không in ĐẠT, nêu đúng chỗ, bảo chạy lại', b.chay({}, 'nang'), 1, `acceptance-gate ở ${b.wt} còn ở bản ${CU}: phiên khác vừa đổi chợ hay sổ cài — chạy lại`);
      a.ghiSo((p) => { delete p['phien-khac@cho-khac']; });
      a.xem('lúc lùi cũng giữ cả hai', a.chay({}, 'lui'), 0, `ở ${CU}`, a.dungCu(), a.docSo()['phien-khac@cho-khac'] ? '' : 'mất bản ghi của phiên khác');
      chen(b, 'thoi'); b.chay({}, 'nang'); chen(b, 'sau');
      b.xem('bị đè ngay sau lúc lùi: không in ĐẠT, nêu đúng chỗ', b.chay({}, 'lui'), 1, `acceptance-gate ở cấp user là ${MOI}`); chen(b, 'thoi');
      b.xem('chạy lại lệnh lùi thì xong', b.chay({}, 'lui'), 0, `ở ${CU}`, b.dungCu());
    }
    { // Phiên khác mở ở worktree ghim v3.10.0 trong lúc nâng: chợ của cả máy bị kéo về 3.10.0.
      const m = dung('chợ bị đổi giữa chừng'); m.chay({}, 'sao-luu');
      m.xem('lệnh cập nhật chợ chỉ ra v3.10.0 vì chợ bị ghim, rồi chợ bị kéo về ngay sau gói cuối: vẫn nâng, đúng byte 3.11.0', m.chay({ HT79_THE: `v${CU}`, HT79_DOI_SAU: 'knowledge@delivery-loop project' }, 'nang'), 0, `ở ${MOI}`, m.dungMoi());
      const n = dung('chợ bị đổi trước một gói'); n.chay({}, 'sao-luu');
      n.xem('dừng, bảo chạy lại chứ không bảo lùi', n.chay({ HT79_DOI_TRUOC: 'dispatch@delivery-loop' }, 'nang'), 1, `dispatch ở cấp user còn ở bản ${CU}: phiên khác vừa đổi chợ hay sổ cài — chạy lại`);
      n.xem('chạy lại thì nâng nốt', n.chay({}, 'nang'), 0, `ở ${MOI}`, n.dungMoi());
      fs.cpSync(path.join(n.dem, 'roadmap', CU), path.join(n.dem, 'roadmap', MOI), { recursive: true });
      n.xem('thư mục 3.11.0 chứa mã 3.10.0 thì kiểm đỏ', n.chay({}, 'kiem', MOI), 1, `thư mục roadmap/${MOI} chứa bản ${CU}`);
    }
    { // Lệnh cài ra bản lạ dù chợ ở 3.11.0.
      const m = dung('bản lạ'); m.chay({}, 'sao-luu');
      m.xem(`lệnh cài ra ${LA} thì dừng ở gói đầu`, m.chay({ HT79_CAI: LA }, 'nang'), 1, `acceptance-gate ở cấp user ra bản ${LA}`, fs.existsSync(path.join(m.dem, 'feature-loop', LA)) ? 'đã cài sang gói thứ hai' : '');
      m.xem(`lùi gỡ được cả ${LA}`, m.chay({}, 'lui'), 0, `ở ${CU}`, m.dungCu());
    }
    { // Thư mục 3.11.0 chép dở có sẵn: lệnh cài coi là đã có.
      const m = dung('chép dở', { coSan: [['acceptance-gate', MOI]] }); m.chay({}, 'sao-luu'); fs.rmSync(path.join(m.dem, 'acceptance-gate', MOI, 'lib'), { recursive: true });
      m.xem('nâng đặt lại gói chép dở từ chợ', m.chay({}, 'nang'), 0, ['đặt lại từ chợ: acceptance-gate', `ở ${MOI}`], m.dungMoi());
      fs.rmSync(path.join(m.dem, 'dispatch', MOI), { recursive: true });
      m.xem('sổ ghi 3.11.0 mà thư mục mất: nâng lại thì có lại', m.chay({}, 'nang'), 0, 'đặt lại từ chợ: dispatch', m.dungMoi());
    }
    { // Lượt nâng bị ngắt đúng lúc chép gói: để lại thư mục 3.11.0.tam-… mà bộ dò coi là bản cao nhất.
      const m = dung('ngắt lúc chép'), dut = () => m.chep(path.join(KHO_KIT, 'dispatch', MOI, 'scripts'), path.join(m.dem, 'dispatch', `${MOI}.tam-99`, 'scripts')); m.chay({}, 'sao-luu'); dut();
      m.xem('có thư mục chép dở thì kiểm đỏ', m.chay({}, 'kiem', CU), 1, `bộ dò chọn dispatch ${MOI}.tam-99`);
      m.xem('lùi dọn được thư mục chép dở', m.chay({}, 'lui'), 0, `ở ${CU}`, m.dungCu()); dut();
      m.xem('nâng cũng dọn được', m.chay({}, 'nang'), 0, `ở ${MOI}`, m.dungMoi(), fs.existsSync(path.join(m.dem, 'dispatch', `${MOI}.tam-99`)) ? 'còn thư mục chép dở' : '');
    }
    { // Bản ghi cũ hơn 3.10.0 mà chợ bị kéo về 3.10.0 giữa chừng: lệnh cài ra 3.10.0, chưa phải bản lạ.
      const m = dung('bản ghi 3.9.0', { coSan: [['roadmap', XUA]], ghi: ({ plugins, e, wt }) => { plugins['roadmap@delivery-loop'][1] = e('roadmap', XUA, 'project', wt); } }); m.chay({}, 'sao-luu');
      m.xem('bảo chạy lại chứ không bảo lùi', m.chay({ HT79_DOI_SAU: 'roadmap@delivery-loop user' }, 'nang'), 1, `roadmap ở ${m.wt} còn ở bản ${CU}: phiên khác vừa đổi chợ hay sổ cài — chạy lại`);
      m.xem('chạy lại thì nâng nốt', m.chay({}, 'nang'), 0, `ở ${MOI}`, m.dungMoi());
    }
    { // Bản 3.10.0 hỏng lúc lùi, rồi cả hai bản cùng hỏng.
      const m = dung('bản cũ hỏng'); m.chay({}, 'sao-luu'); m.xem('nâng', m.chay({}, 'nang'), 0, `ở ${MOI}`, m.dungMoi());
      fs.rmSync(path.join(m.dem, 'roadmap', CU), { recursive: true }); fs.appendFileSync(path.join(m.dem, 'knowledge', CU, '.claude-plugin/plugin.json'), ' '); fs.renameSync(path.join(m.dem, 'dispatch', MOI), path.join(m.t, 'dut'));
      m.xem('lùi khi một bản cũ mất, một bản cũ bị sửa, một bản mới đã dời', m.chay({}, 'lui'), 0, `ở ${CU}`, m.dungCu());
      m.chay({}, 'nang'); fs.rmSync(path.join(m.luu, 'acceptance-gate/lib'), { recursive: true });
      m.xem('bản sao lưu hỏng mà bản trong bộ đệm lành: vẫn lùi, không thay bản lành', m.chay({}, 'lui'), 0, `ở ${CU}`, m.dungCu());
      m.chay({}, 'nang'); fs.rmSync(path.join(m.dem, 'acceptance-gate', CU, 'lib'), { recursive: true }); const truoc = fs.readFileSync(m.so, 'utf8');
      m.xem('cả hai cùng hỏng: dừng, chưa đổi gì', m.chay({}, 'lui'), 1, 'cùng hỏng ở: acceptance-gate — chưa đổi gì', fs.readFileSync(m.so, 'utf8') === truoc ? '' : 'sổ đã đổi', m.dungMoi());
      m.xem('sao lưu lại lúc ấy thì báo lệch', m.chay({}, 'sao-luu'), 1, 'bản sao lưu lệch bộ đệm: acceptance-gate');
    }
    { // Mỗi vế của lệnh kiểm: hỏng đúng một thứ, đòi đúng câu của nó.
      const m = dung('kiểm'), kiem = (nhan, pha, chu) => { const giu = fs.readFileSync(m.so); const hoan = pha(); m.xem(nhan, m.chay({}, 'kiem', CU), 1, [chu, ': 1 chỗ']); hoan?.(); fs.writeFileSync(m.so, giu); };
      m.xem('máy nguyên thì đạt', m.chay({}, 'kiem', CU), 0, `ở ${CU}`);
      kiem('một bản ghi khác bản', () => m.ghiSo((p) => { p['knowledge@delivery-loop'][1].version = XUA; }), `knowledge ở ${m.wt} là ${XUA}`);
      kiem('một bản ghi trỏ chỗ không có', () => m.ghiSo((p) => { p['roadmap@delivery-loop'][0].installPath += '-mat'; }), 'roadmap ở cấp user trỏ thư mục không có');
      kiem('bộ dò chọn bản khác', () => { m.chep(path.join(KHO_KIT, 'dispatch', MOI), path.join(m.dem, 'dispatch', MOI)); return () => fs.rmSync(path.join(m.dem, 'dispatch', MOI), { recursive: true }); }, `bộ dò chọn dispatch ${MOI}`);
      kiem('thư mục bản cao hơn rỗng cũng bị bộ dò chọn', () => { fs.mkdirSync(path.join(m.dem, 'dispatch', MOI)); return () => fs.rmdirSync(path.join(m.dem, 'dispatch', MOI)); }, `bộ dò chọn dispatch ${MOI}`);
      m.ghiSo((p) => { p['roadmap@delivery-loop'][2].installPath += '-mat'; });
      m.xem('kho khác trỏ chỗ không có thì chỉ cảnh báo', m.chay({}, 'kiem', CU), 0, 'cảnh báo, không sửa: roadmap ở');
    }
  } finally { if (NGUON_CHO) ds.push(NGUON_CHO); for (const t of ds) fs.rmSync(t, { recursive: true, force: true }); }
}

const E = { E1, E2, E3, E4, E5, E6 }[process.argv[2]];
if (!E) { console.log('Dùng: do.mjs E1|…|E6'); process.exit(2); }
await E(); process.exit(hong ? 1 : 0);
