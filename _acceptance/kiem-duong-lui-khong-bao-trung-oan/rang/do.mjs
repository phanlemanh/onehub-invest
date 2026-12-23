// Phép đo của HT81 kiểm đường lùi không báo trùng oan. E3, E4 dùng docker giả, không chạm DB; E1, E2 chạy trên bản chép DB máy thu của
// riêng lượt (db/db-thu.sh … --chay).
//   node _acceptance/kiem-duong-lui-khong-bao-trung-oan/rang/do.mjs E1|E2|E3|E4
import { execFile, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
const GOC = path.resolve(import.meta.dirname, '../../..'), HO = path.dirname(import.meta.dirname);
const MOC = JSON.parse(fs.readFileSync(path.join(HO, 'rang/moc.json'), 'utf8'));
const DA37 = 'danh-ba-s16-thang-cau-truc';
/** hồ sơ → script kiểm đường lùi của nó. */
const SCRIPT = {
  [DA37]: `_acceptance/${DA37}/lui/dau-van-tay.sh`,
  'nap-s16-vao-danh-ba': '_acceptance/nap-s16-vao-danh-ba/lui/dau-van-tay.sh',
  'nap-s09-toa-tang-vao-danh-ba': '_acceptance/nap-s09-toa-tang-vao-danh-ba/ap-may-thu/dau-van-tay.sh',
  'nap-s09-can-cao-tang-vao-danh-ba': '_acceptance/nap-s09-can-cao-tang-vao-danh-ba/ap-may-thu/dau-van-tay.sh',
};
let hong = 0;
const xet = (dung, loi) => { console.log(`${dung ? 'ok  ' : 'FAIL'} ${loi}`); if (!dung) hong++; };
const doc = (f) => fs.readFileSync(path.join(GOC, f), 'utf8');
const banCu = (f) => execFileSync('git', ['show', `${MOC.goc}:${f}`], { cwd: GOC, encoding: 'utf8' });
const tam = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'ht81-')));
process.on('exit', () => fs.rmSync(tam, { recursive: true, force: true }));
const chay = (lenh, doiSo, env = {}) => new Promise((xong) => execFile(lenh, doiSo, { cwd: GOC, encoding: 'utf8', maxBuffer: 1 << 26, env: { ...process.env, ...env } },
  (loi, ra, err) => xong({ ma: loi ? (typeof loi.code === 'number' ? loi.code : 128) : 0, ra, err })));
/** Chạy tối đa n việc cùng lúc, giữ thứ tự kết quả. */
const song = async (n, viec) => { const kq = []; let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < viec.length) { const k = i++; kq[k] = await viec[k](); } })); return kq; };
const dongCua = (ra) => ra.split('\n').filter(Boolean).map((d) => { const m = d.match(/^((?:# du )?\S+) ?(.*)$/); return [m[1], m[2]]; });

// ---------- docker giả ----------
const GIA = path.join(tam, 'bin');
fs.mkdirSync(GIA);
/** Lượt gọi thứ HONG_I hỏng theo HONG_KIEU: ma (thoát 1, không ra gì) · do (thoát 1, ra dở) · rong (thoát 0, không ra gì). */
fs.writeFileSync(path.join(GIA, 'docker'), `#!/bin/bash
i=0; [ -f "$GIA_SO" ] && i=$(<"$GIA_SO"); echo $((i+1)) > "$GIA_SO"
case "$*" in *pg_dump*) c=pg_dump;; *) c="\${@: -1}";; esac
[ -n "$GIA_GHI" ] && printf '%s\\n' "$c" >> "$GIA_GHI"
case "$c" in pg_dump) r=$'-- dau\\nCREATE TABLE a (x int);\\nCREATE TABLE b (y int);';; *to_regclass*) r="\${GIA_CO:-t}";;
  *string_agg*) r="7 0123456789abcdef0123456789abcdef";; *) r=5;; esac
if [ "$i" = "$HONG_I" ]; then case "$HONG_KIEU" in ma) echo "ERROR:  out of memory" >&2; exit 1;; do) echo "\${r%????}"; echo "ERROR:  mat ket noi" >&2; exit 1;; rong) exit 0;; esac; fi
echo "$r"
`, { mode: 0o755 });
let dem = 0;
const moiTruong = (them = {}) => ({ PATH: `${GIA}:${process.env.PATH}`, GIA_SO: path.join(tam, `so-${++dem}`), GIA_GHI: '', HONG_I: '', HONG_KIEU: '', ...them });
const ghiTep = (ten, chu) => { const d = path.join(tam, `v${++dem}`); fs.mkdirSync(d); const p = path.join(d, ten); fs.writeFileSync(p, chu); return p; };
/** Mọi câu script gọi trong một lượt sạch. */
async function cacCau(tep) { const ghi = path.join(tam, `ghi-${++dem}`); const r = await chay('bash', [tep, 'gia'], moiTruong({ GIA_GHI: ghi })); return { ...r, cau: fs.readFileSync(ghi, 'utf8').trim().split('\n') }; }
const tenPhan = (cau) => cau === 'pg_dump' ? 'luoc_do' : cau.match(/to_regclass\('public\.(\w+)'\)/)?.[1] ?? (/->> 'nghi'/.test(cau) ? 'nut_nghi' : /dao_at/.test(cau) ? 'luat_dao' : cau.match(/FROM (\w+) x$/)?.[1]);
/** Lệnh so chép nguyên văn từ hồ sơ áp. Biến đường dẫn trỏ vào thư mục `d` chứa script, HOME trỏ vào thư mục tạm. */
function lenhSo(ho) {
  const l = doc(`_acceptance/${ho}/ap-may-thu.md`).split('\n').filter((d) => /^bash \S*dau-van-tay\.sh.*\| *diff /.test(d));
  if (l.length !== 1) throw new Error(`${ho}: đòi đúng một lệnh so trong ap-may-thu.md, thấy ${l.length}`);
  return l[0].replaceAll('<G>', 'thu');
}
async function so(ho, tep, truoc, env) {
  const nha = path.join(tam, `nha-${++dem}`), kho = path.join(nha, 'onehub-backups/db'); fs.mkdirSync(kho, { recursive: true });
  const lenh = lenhSo(ho), luu = lenh.match(/van-tay-truoc-[\w-]+\.txt/)[0]; fs.writeFileSync(path.join(kho, luu), truoc);
  return chay('bash', ['-c', lenh], moiTruong({ HOME: nha, L: path.dirname(tep), A: path.dirname(tep), H: kho, ...env }));
}
/** Cho hỏng lần lượt từng câu theo ba kiểu; trả các chỗ script không báo hỏng đúng cách. */
async function thuHong(ho, tep, chi = null) {
  const sach = await cacCau(tep), viec = [];
  if (sach.ma || !sach.ra) throw new Error(`${ho}: lượt sạch hỏng, mã ${sach.ma} ${sach.err}`);
  sach.cau.forEach((cau, i) => { if (!chi || chi(cau)) for (const kieu of ['ma', 'do', 'rong']) viec.push(async () => {
    const env = { HONG_I: String(i), HONG_KIEU: kieu }, r = await chay('bash', [tep, 'gia'], moiTruong(env)), s = await so(ho, tep, r.ra, env), ten = tenPhan(cau);
    const loi = [r.ma === 0 && 'thoát 0', !r.err.includes(`HỎNG ở ${ten},`) && 'không nêu phần hỏng', !s.ra.trim() && 'so ra trùng'].filter(Boolean);
    return loi.length ? `${ten} (${kieu}): ${loi.join(', ')}` : '';
  }); });
  return { cau: sach.cau.length, thu: viec.length, loi: (await song(8, viec)).filter(Boolean) };
}

async function E3() {
  for (const [ho, tep] of Object.entries(SCRIPT)) {
    const p = path.join(GOC, tep), sach = await cacCau(p), khop = await so(ho, p, sach.ra, {});
    xet(sach.ma === 0 && khop.ra === '' && khop.err === '', `${ho}: mọi câu chạy được thì lệnh so trong hồ sơ áp không in gì ${khop.ra}${khop.err}`);
    const k = await thuHong(ho, p);
    xet(!k.loi.length && k.cau > 10, `${ho}: ${k.cau} câu × 3 kiểu hỏng = ${k.thu} ca, ca nào cũng thoát khác 0, nêu phần hỏng, so ra lệch ${k.loi.slice(0, 5).join(' · ')}`);
    const cu = await thuHong(ho, ghiTep('dau-van-tay.sh', banCu(tep)), (c) => /FROM field_assertions x$/.test(c));
    xet(cu.thu === 3 && cu.loi.length === 3 && cu.loi.every((l) => /so ra trùng/.test(l)), `chiều đỏ, ${ho}: bản cũ hỏng câu băm field_assertions mà so ra trùng (${cu.loi.length}/3)`);
  }
  const chu = doc(SCRIPT[DA37]), pha = chu.replace('echo "HONG $1', 'echo "# du HONG $1');
  const k = await thuHong(DA37, ghiTep('dau-van-tay.sh', pha), (c) => c === 'pg_dump');
  xet(pha !== chu && k.loi.length === 3 && k.loi.every((l) => l.endsWith(': so ra trùng')), `chiều đỏ: dòng báo hỏng mở đầu «# du» bị bộ lọc của hồ sơ bỏ mất thì bị nêu (${k.loi.length}/3)`);
}

async function E4() {
  const ten = (r) => dongCua(r.ra).map(([t]) => t).join(' ');
  for (const [ho, tep] of Object.entries(SCRIPT)) {
    const cu = await cacCau(ghiTep('dau-van-tay.sh', banCu(tep))), moi = await cacCau(path.join(GOC, tep));
    xet(cu.ma === 0 && moi.ma === 0 && dongCua(moi.ra).length >= 9 && moi.ra === cu.ra, `${ho}: cùng dữ liệu thì bản mới in y bản cũ: ${ten(moi)}`);
    const vang = await chay('bash', [path.join(GOC, tep), 'gia'], moiTruong({ GIA_CO: 'f' }));
    const d = dongCua(vang.ra).filter(([t]) => t !== 'luoc_do' && !t.startsWith('# du'));
    xet(vang.ma === 0 && d.length >= 7 && d.every(([, v]) => v === 'vang'), `${ho}: DB trả lời không có bảng thì in «vang», ${d.length} dòng`);
    const chu = doc(tep);
    for (const [nhan, pha] of [['bỏ một bảng', chu.replace(' units', '')], ['đảo hai bảng', chu.replace('buildings stacks', 'stacks buildings')]]) {
      const r = await cacCau(ghiTep('dau-van-tay.sh', pha)); xet(pha !== chu && r.ma === 0 && ten(r) !== ten(cu), `chiều đỏ, ${ho}: ${nhan} thì bị nêu`);
    }
  }
}

// ---------- bản chép DB máy thu ----------
const TRAN = 2 ** 30 - 1; // một chuỗi Postgres tối đa 1 GiB trừ 1 byte
async function moDb() {
  const url = process.env.DATABASE_URL ?? '', db = url && new URL(url).pathname.slice(1);
  if (!/^oneinvest_suite_ht81\w*_\d+$/.test(db)) { console.error(`từ chối: DB «${db}» không phải DB của lượt (db/db-thu.sh oneinvest_suite_ht81… --chay)`); process.exit(2); }
  const c = new (createRequire(path.join(GOC, 'pipeline/package.json'))('pg').Client)({ connectionString: url }); await c.connect();
  return { c, db, mot: async (s, p) => Object.values((await c.query(s, p)).rows[0])[0] };
}

async function E1() {
  const { c, db, mot } = await moDb();
  try {
    const chuFa = Number(await mot('SELECT sum(octet_length(x::text) + 1) FROM field_assertions x'));
    xet(chuFa > TRAN, `bản chép đủ mới: field_assertions ${(chuFa / 2 ** 30).toFixed(3)} GiB chữ, quá mức 1 GiB`);
    const ds = Object.entries(SCRIPT), kq = await song(4, ds.flatMap(([, tep]) => [() => chay('bash', [path.join(GOC, tep), db]), () => chay('bash', [ghiTep('dau-van-tay.sh', banCu(tep)), db])]));
    const soDong = {};
    for (const [i, [ho]] of ds.entries()) {
      const moi = kq[2 * i], cu = Object.fromEntries(dongCua(kq[2 * i + 1].ra)), loi = [], d = dongCua(moi.ra);
      for (const [t, v] of d) {
        if (t === 'luoc_do') { if (!/^[0-9a-f]{32}$/.test(v) || v !== cu[t]) loi.push(`${t} khác bản cũ`); continue; }
        if (t.startsWith('# du')) { if (!/^\d+$/.test(v) || v !== cu[t]) loi.push(`${t} khác bản cũ`); continue; }
        soDong[t] ??= (await mot('SELECT to_regclass($1) IS NULL', [`public.${t}`])) ? 'vang' : String(await mot(`SELECT count(*) FROM ${t}`));
        const n = soDong[t];
        if (n === 'vang' ? v !== 'vang' : n === '0' ? v !== '0 -' : !new RegExp(`^${n} [0-9a-f]{32}$`).test(v)) loi.push(`${t}: «${v}», đếm riêng ${n}`);
        if (t !== 'field_assertions' && n !== 'vang' && cu[t]?.split(' ')[0] !== n) loi.push(`${t}: bản cũ đếm «${cu[t]}»`);
      }
      xet(moi.ma === 0 && d.length >= 9 && !loi.length, `${ho}: mã ${moi.ma}, ${d.length} dòng, số dòng và lược đồ khớp ${loi.join(' · ')} ${moi.err.trim()}`);
      xet(cu.field_assertions === '', `chiều đỏ, ${ho}: bản cũ để trống dòng field_assertions, mã ${kq[2 * i + 1].ma}`);
    }
  } finally { await c.end(); }
}

async function E2() {
  const { c, db, mot } = await moDb(), ds = Object.entries(SCRIPT), cu = ghiTep('dau-van-tay.sh', banCu(SCRIPT['nap-s16-vao-danh-ba']));
  /** Script nối bằng phiên riêng nên thay đổi phải COMMIT; replica bỏ qua trigger chặn sửa mà không đổi lược đồ. */
  const doi = async (sql, p) => { await c.query('BEGIN'); try { await c.query('SET LOCAL session_replication_role = replica'); const r = await c.query(sql, p); if (r.rowCount !== 1) throw new Error(`đòi đổi đúng một dòng, được ${r.rowCount}`); await c.query('COMMIT'); } catch (e) { await c.query('ROLLBACK'); throw e; } };
  const chup = async (caCu) => { const r = await song(5, [...ds.map(([, tep]) => () => chay('bash', [path.join(GOC, tep), db])), ...(caCu ? [() => chay('bash', [cu, db])] : [])]);
    r.slice(0, 4).forEach((x, i) => { if (x.ma) throw new Error(`${ds[i][0]}: mã ${x.ma} ${x.err}`); }); return r.map((x) => dongCua(x.ra)); };
  const lech = (a, b) => a.length !== b.length ? ['khác số dòng'] : a.filter(([t, v], i) => b[i][0] !== t || b[i][1] !== v).map(([t]) => t);
  const soat = (nhan, a, b, mong) => ds.forEach(([ho], i) => { const l = lech(a[i], b[i]).join(' '); xet(l === mong(ho), `${ho}: ${nhan} thì lệch «${l || 'không'}»`); });
  const FA = () => 'field_assertions', KHONG = () => '';
  try {
    const id = await mot('SELECT id FROM field_assertions WHERE retracted_at IS NULL ORDER BY id DESC LIMIT 1');
    const cot = (await c.query(`SELECT column_name FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'field_assertions' AND is_generated = 'NEVER' ORDER BY ordinal_position`)).rows.map((r) => `"${r.column_name}"`).join(', ');
    await c.query('CREATE TEMP TABLE giu AS SELECT * FROM field_assertions WHERE id = $1', [id]);
    const goc = await chup(true);
    await doi('DELETE FROM field_assertions WHERE id = $1', [id]); const bot = await chup(true);
    await doi(`INSERT INTO field_assertions (${cot}) SELECT ${cot} FROM giu`); const tra = await chup(true);
    await doi(`UPDATE field_assertions SET run_id = coalesce(run_id, '') || '-ht81' WHERE id = $1`, [id]); const o = await chup(true);
    await doi('UPDATE field_assertions f SET run_id = g.run_id FROM giu g WHERE f.id = g.id'); const tra2 = await chup(false);
    await doi(`UPDATE field_assertions SET retracted_at = now(), retract_reason = 'thu HT81' WHERE id = $1`, [id]); const rut = await chup(false);
    soat('bớt một dòng', goc, bot, FA); soat('thêm một dòng', bot, tra, FA); soat('trả dòng ấy về', goc, tra, KHONG);
    soat('đổi một ô', tra, o, FA); soat('trả ô ấy về', goc, tra2, KHONG);
    soat('chỉ đổi hai cột rút', tra2, rut, (ho) => (ho === DA37 ? '' : 'field_assertions'));
    xet(['bớt', 'thêm', 'đổi ô'].every((_, k) => !lech([goc, bot, tra][k][4], [bot, tra, o][k][4]).length), 'chiều đỏ: bản cũ báo trùng ở cả ba phép đổi');
  } finally { await c.end(); }
}

const E = { E1, E2, E3, E4 }[process.argv[2]];
if (!E) { console.error('dùng: do.mjs E1|E2|E3|E4 (E5–E8 đo phần sửa HT80, viết sau khi HT80 vào main)'); process.exit(2); }
await E();
process.exit(hong ? 1 : 0);
