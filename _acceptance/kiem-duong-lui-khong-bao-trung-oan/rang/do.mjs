// Phép đo của HT81 kiểm đường lùi không báo trùng oan. E3–E5 dùng docker giả, E6 chỉ đọc mã; E1, E2, E7 chạy trên bản chép DB máy thu
// của riêng lượt (db/db-thu.sh … --chay). Bốn script cũ đọc ở commit gốc (moc.json), không đọc bản trong cây.
//   node _acceptance/kiem-duong-lui-khong-bao-trung-oan/rang/do.mjs E1|…|E7
import { execFile, execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
const GOC = path.resolve(import.meta.dirname, '../../..'), HO = path.dirname(import.meta.dirname), CHUNG = path.join(GOC, 'scripts/dau-van-tay-db.sh');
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
let dem = 0;
const ghiTep = (ten, chu) => { const d = path.join(tam, `v${++dem}`); fs.mkdirSync(d); const p = path.join(d, ten); fs.writeFileSync(p, chu); return p; };
const tepCu = (ho) => ghiTep('dau-van-tay.sh', banCu(SCRIPT[ho]));

// ---------- docker giả ----------
const GIA = path.join(tam, 'bin'), DB_GIA = 'oneinvest_gia';
fs.mkdirSync(GIA);
/** Ghi mọi lời gọi. Lời gọi thứ HONG_I hỏng theo HONG_KIEU: ma (thoát 1, không ra gì) · do (thoát 1, ra dở) · rong (thoát 0, không ra gì). */
fs.writeFileSync(path.join(GIA, 'docker'), `#!/bin/bash
i=0; [ -f "$GIA_SO" ] && i=$(<"$GIA_SO"); echo $((i+1)) > "$GIA_SO"
[ -n "$GIA_GHI" ] && printf '%s\\n' "\${*//$'\\n'/ }" >> "$GIA_GHI"
case "$*" in *pg_dump*) r=$'-- dau\\nCREATE TABLE a (x int);\\nCREATE TABLE b (y int);';; *thieu_cot*) r="\${GIA_CO:-co}";; *to_regclass*) r=t;;
  *string_agg*) r="7 0123456789abcdef0123456789abcdef";; *) r=5;; esac
if [ "$i" = "$HONG_I" ]; then case "$HONG_KIEU" in ma) echo "ERROR:  out of memory" >&2; exit 1;; do) echo "\${r%????}"; echo "ERROR:  mat ket noi" >&2; exit 1;; rong) exit 0;; esac; fi
echo "$r"
`, { mode: 0o755 });
/** Mặc định chạy ở UTF-8 như cửa sổ Terminal: bash ở đó nuốt byte của chữ có dấu vào tên biến đứng liền trước. */
const moiTruong = (them = {}) => ({ LC_ALL: 'en_US.UTF-8', PATH: `${GIA}:${process.env.PATH}`, GIA_SO: path.join(tam, `so-${++dem}`), GIA_GHI: '', HONG_I: '', HONG_KIEU: '', GIA_CO: '', ...them });
/** Chạy script một lượt sạch, kèm mọi lời gọi docker của nó. */
async function cacCau(tep, doiSo = [DB_GIA]) { const ghi = path.join(tam, `ghi-${++dem}`); const r = await chay('bash', [tep, ...doiSo], moiTruong({ GIA_GHI: ghi })); return { ...r, cau: fs.existsSync(ghi) ? fs.readFileSync(ghi, 'utf8').trim().split('\n') : [] }; }
const laBam = (cau) => /string_agg/.test(cau);
const tenPhan = (cau) => cau.includes('pg_dump') ? 'luoc_do' : cau.match(/to_regclass\('public\.(\w+)'\)/)?.[1] ?? cau.match(/FROM public\.(\w+) x\) t$/)?.[1] ?? cau.match(/FROM (\w+) x$/)?.[1] ?? (/->> 'nghi'/.test(cau) ? 'nut_nghi' : /dao_at/.test(cau) ? 'luat_dao' : '?');
/** Tham số của script chung cho một hồ sơ, rút từ chính lượt chạy của script cũ: bảng, thứ tự, cột bỏ, bảng được phép vắng. */
async function doiSoCua(ho) {
  const { ma, cau } = await cacCau(tepCu(ho)), bam = cau.filter(laBam);
  if (ma || bam.length < 7) throw new Error(`${ho}: script cũ mã ${ma}, ${bam.length} câu băm`);
  const vang = cau.filter((c) => c.includes('to_regclass')).map(tenPhan);
  return [...bam.map((c) => { const cot = [...c.matchAll(/ - '(\w+)'/g)].map((m) => m[1]); return tenPhan(c) + (cot.length ? `:bo=${cot.join()}` : ''); }), ...(vang.length ? [`--co-the-vang=${vang}`] : [])];
}
/** Hai cách người ta so: ống có pipefail và lệnh gõ tay không pipefail. Trả các cách mà diff không in gì. */
async function soRaTrung(tep, doiSo, luu, env) {
  const f = ghiTep('truoc.txt', luu);
  const kq = await Promise.all(['set -o pipefail; ', ''].map((dau) => chay('bash', ['-c', `${dau}S=$1 L=$2; shift 2; bash "$S" "$@" | diff "$L" -`, 'so', tep, f, ...doiSo], moiTruong(env))));
  return ['có pipefail', 'không pipefail'].filter((_, i) => !kq[i].ra.trim());
}
/** Một ca hỏng: chạy hai lần cùng kiểu hỏng rồi so. Trả lời chê, rỗng là script báo hỏng đúng cách. */
async function caHong(tep, doiSo, ten, env) {
  const r = await chay('bash', [tep, ...doiSo], moiTruong(env)), trung = await soRaTrung(tep, doiSo, r.ra, env);
  return [r.ma === 0 && 'thoát 0', !r.err.includes(`HỎNG ở ${ten}`) && 'không nêu phần hỏng', trung.length && `so ra trùng (${trung.join(', ')})`].filter(Boolean).join(', ');
}
/** Cho hỏng lần lượt từng câu của lượt sạch theo ba kiểu. */
async function thuHong(tep, doiSo, chi = () => true) {
  const sach = await cacCau(tep, doiSo), viec = [];
  if (sach.ma || !sach.ra) throw new Error(`lượt sạch hỏng, mã ${sach.ma} ${sach.err}`);
  sach.cau.forEach((cau, i) => { if (chi(cau)) for (const kieu of ['ma', 'do', 'rong']) viec.push(async () => { const l = await caHong(tep, doiSo, tenPhan(cau), { HONG_I: String(i), HONG_KIEU: kieu }); return l && `${tenPhan(cau)} (${kieu}): ${l}`; }); });
  return { cau: sach.cau.length, thu: viec.length, loi: (await song(8, viec)).filter(Boolean) };
}
const KHAI_SAI = [['thiếu tên DB', [], 'khai'], ['không có bảng nào', [DB_GIA], 'khai'], ['tên bảng có ký tự lạ', [DB_GIA, "units';x"], 'khai'],
  ['tên bảng đúng khuôn mà DB không có', [DB_GIA, 'unitz'], 'unitz', { GIA_CO: 'vang' }], ['cột không có trong bảng', [DB_GIA, 'units:bo=khong_co'], 'units', { GIA_CO: 'thieu_cot' }]];
const thuKhaiSai = async (tep, them = {}) => (await song(5, KHAI_SAI.map(([nhan, doiSo, ten, env]) => async () => { const l = await caHong(tep, doiSo, ten, { ...them, ...env }); return l && `${nhan}: ${l}`; }))).filter(Boolean);
const thieuChiDoc = (cau) => cau.filter((c) => !/^exec .*-e PGOPTIONS=-c default_transaction_read_only=on one-invest-db /.test(c)).length;

async function E3() {
  // Mọi loại dòng: bảng thường, bảng bỏ cột, bảng được phép vắng; hợp danh sách của bốn hồ sơ.
  const ds = [DB_GIA, ...new Map((await Promise.all(Object.keys(SCRIPT).map(doiSoCua))).flat().filter((a) => !a.startsWith('--')).map((a) => [a.split(':')[0], a])).values(), '--co-the-vang=units'];
  const sach = await cacCau(CHUNG, ds), trung = await soRaTrung(CHUNG, ds, sach.ra);
  xet(sach.ma === 0 && trung.length === 2, `mọi câu chạy được thì hai lượt so ra trùng ở cả hai cách so, ${dongCua(sach.ra).length} dòng`);
  xet(sach.cau.length === 2 * (ds.length - 2) + 1 && !thieuChiDoc(sach.cau), `${sach.cau.length} lời gọi docker đều mang cờ chỉ đọc`);
  const k = await thuHong(CHUNG, ds);
  xet(!k.loi.length && k.cau === sach.cau.length, `${k.cau} câu × 3 kiểu hỏng = ${k.thu} ca, ca nào cũng thoát khác 0, nêu phần hỏng, so ra lệch ${k.loi.slice(0, 5).join(' · ')}`);
  const ks = await thuKhaiSai(CHUNG); xet(!ks.length, `${KHAI_SAI.length} kiểu khai sai cũng vậy ${ks.join(' · ')}`);
  const vang = await chay('bash', [CHUNG, DB_GIA, 'units', '--co-the-vang=units'], moiTruong({ GIA_CO: 'vang' }));
  xet(vang.ma === 0 && /^units vang$/m.test(vang.ra), 'bảng khai được phép vắng mà vắng thì in «vang», mã 0');
  for (const ho of Object.keys(SCRIPT)) {
    const cu = await thuHong(tepCu(ho), [DB_GIA], (c) => laBam(c) && tenPhan(c) === 'field_assertions');
    xet(cu.thu === 3 && cu.loi.length === 3 && cu.loi.every((l) => /thoát 0, .*so ra trùng \(có pipefail, không pipefail\)/.test(l)), `chiều đỏ, script cũ của ${ho}: hỏng câu băm field_assertions mà thoát 0 và so ra trùng (${cu.loi.length}/3)`);
  }
  const kc = await thuKhaiSai(CHUNG, { LC_ALL: 'C' }); xet(!kc.length, `các kiểu khai sai ấy ở LC_ALL=C cũng vậy ${kc.join(' · ')}`);
  const chu = fs.readFileSync(CHUNG, 'utf8'), pha = (a, b) => { const m = chu.replace(a, b); if (m === chu) throw new Error(`bản phá không khớp «${a}»`); return ghiTep('dau-van-tay-db.sh', m); };
  const im = pha('trap ket EXIT\n', ''), l1 = await thuKhaiSai(im); xet(l1.length === KHAI_SAI.length && l1.every((l) => l.includes('so ra trùng')), `chiều đỏ: bản chỉ báo lỗi ở stderr bị nêu ở cả ${l1.length} ca khai sai`);
  const l3 = await thuKhaiSai(pha('export LC_ALL=C', '')); xet(l3.length > 0 && l3.every((l) => l.includes('không nêu phần hỏng')), `chiều đỏ: bản không ghim LC_ALL bị nêu ở ${l3.length} ca khai sai`);
  const l2 = await cacCau(pha(' -e "PGOPTIONS=-c default_transaction_read_only=on"', ''), ds); xet(l2.ma === 0 && thieuChiDoc(l2.cau) === l2.cau.length, `chiều đỏ: bản bỏ cờ chỉ đọc bị nêu ở ${thieuChiDoc(l2.cau)} lời gọi`);
}

async function E4() {
  const ten = (r) => dongCua(r.ra).map(([t]) => t).filter((t) => !t.startsWith('# du')).join(' ');
  for (const ho of Object.keys(SCRIPT)) {
    const ds = await doiSoCua(ho), cu = await cacCau(tepCu(ho)), moi = await cacCau(CHUNG, [DB_GIA, ...ds]), bang = ds.filter((a) => !a.startsWith('--')), con = ds.slice(bang.length);
    const giong = (r) => r.ma === 0 && ten(r) === ten(cu);
    xet(cu.ma === 0 && giong(moi) && bang.length >= 7, `${ho}: cùng tên dòng, cùng thứ tự với script cũ: ${ten(moi)}`);
    const du = dongCua(cu.ra).filter(([t]) => t.startsWith('# du')).length; xet(du === (ho === DA37 ? 2 : 0) && !moi.ra.includes('# du'), `${ho}: ${du} dòng «# du» chỉ có ở script cũ`);
    const bo = await cacCau(CHUNG, [DB_GIA, ...bang.slice(1)]), dao = await cacCau(CHUNG, [DB_GIA, bang[1], bang[0], ...bang.slice(2), ...con]);
    xet(bo.ma === 0 && dao.ma === 0 && !giong(bo) && !giong(dao), `chiều đỏ, ${ho}: bỏ một bảng hay đảo hai bảng thì bị nêu`);
  }
}

const SO_CU = Object.keys(SCRIPT), HT80 = 'bam-tung-dong-bang-lon', NAY = 'kiem-duong-lui-khong-bao-trung-oan';
async function E5() {
  const lenh = [...doc('docs/ops/runtime-map.md').matchAll(/```bash\n([\s\S]*?)```/g)].map((m) => m[1]).filter((k) => k.includes('scripts/dau-van-tay-db.sh'));
  xet(lenh.length === 1, `runtime-map.md có ${lenh.length} khối lệnh gọi script chung`);
  const dong = (lenh[0] ?? '').split('\n').filter((d) => /^(mkdir|bash) /.test(d)), nha = path.join(tam, `nha-${++dem}`); fs.mkdirSync(nha);
  const kq = []; for (const d of dong) kq.push(await chay('bash', ['-c', d], moiTruong({ HOME: nha })));
  const luu = fs.existsSync(path.join(nha, 'onehub-backups/db')) ? fs.readdirSync(path.join(nha, 'onehub-backups/db')).map((f) => fs.readFileSync(path.join(nha, 'onehub-backups/db', f), 'utf8')) : [];
  xet(kq.length >= 3 && kq.every((r) => r.ma === 0 && !r.err) && luu.length === 1 && dongCua(luu[0]).length >= 3 && !luu[0].includes('HONG') && kq.at(-1).ra === '', `lệnh mẫu chạy được: ${kq.length} dòng, chụp ${dongCua(luu[0] ?? '').length} dòng, so lại không in gì ${kq.map((r) => r.err).join('')}`);
  const so = Object.fromEntries([...SO_CU, HT80].map((ho) => [ho, doc(`_acceptance/${ho}/decisions.jsonl`)]));
  const thieu = (s) => Object.entries(s).filter(([ho, chu]) => { const d = chu.trim().split('\n').flatMap((l) => { try { const x = JSON.parse(l); return [`${x.decision} ${x.why}`]; } catch { return []; } });
    return !d.some((c) => (ho === HT80 ? c.includes(NAY) : c.includes('scripts/dau-van-tay-db.sh') && c.includes('1 GiB'))); }).map(([ho]) => ho);
  xet(!thieu(so).length, `sổ của ${SO_CU.length} hồ sơ cũ nêu script chung và mức 1 GiB, sổ HT80 trỏ hồ sơ này ${thieu(so).join(', ')}`);
  const bo = Object.keys(so).filter((ho) => thieu({ ...so, [ho]: so[ho].split('\n').filter((l) => !/dau-van-tay-db\.sh|kiem-duong-lui-khong-bao-trung-oan/.test(l)).join('\n') }).join() === ho);
  xet(bo.length === 5, `chiều đỏ: bỏ dòng ở một sổ thì đúng sổ ấy bị nêu (${bo.length}/5)`);
}

// ---------- phép quét «ghép trọn chữ của mọi dòng trong bảng thành một chuỗi», thay phép quét của HT80 (một biểu thức chạy từng dòng) ----------
// Cắt tệp thành đoạn SQL, tìm bí danh của bảng trong đoạn, rồi tìm chỗ ép cả dòng thành chữ mà không băm ngay.
const BANG = '(?:"?\\w+"?\\.)?(?:"?\\w+"?|"?\\$\\{[^}]*\\}"?|"?\\$\\w+"?)';
const KHOA = '(?:FROM|WHERE|GROUP|ORDER|UNION|JOIN|ON|LEFT|AS|SELECT|LIMIT|CROSS|INNER|FILTER|THEN|END|AND|OR|IS|LATERAL|HAVING|RETURNING)\\b';
const BI_DANH = [`\\b(?:FROM|JOIN)\\s+(?:"?\\w+"?\\.)?"?(\\w+)`, `\\b(?:FROM|JOIN)\\s+${BANG}\\s+(?:AS\\s+)?(?!${KHOA})(\\w+)`, `\\)\\s*(?:AS\\s+)?(?!${KHOA})([a-z_]\\w*)`].map((s) => new RegExp(s, 'gi'));
const CA_DONG = /\b(?:to_jsonb|row_to_json|to_json)\(\s*(\w+)(?:\.\*)?\s*\)(?:\s*-\s*'[^']*')*[\s)]*::\s*text\b|\(\s*(\w+)\.\*\s*\)\s*::\s*text\b|(?<![\w.'"$])(\w+)\s*::\s*text\b/gi;
/** Chỗ ghép trọn dòng: [{dong, doan}], dong đếm từ 1. Không tính chỗ băm ngay từng dòng và chỗ chỉ dùng để xếp thứ tự. */
function choGhep(chu) {
  const kq = [];
  for (const m of chu.matchAll(/[^`;]+/g)) {
    const k = m[0]; if (!/\b(string_agg|array_agg)\s*\(/i.test(k)) continue;
    const bi = new Set(BI_DANH.flatMap((re) => [...k.matchAll(re)].map((a) => a[1])));
    for (const r of k.matchAll(CA_DONG)) {
      if (!bi.has(r[1] ?? r[2] ?? r[3])) continue;
      const truoc = k.slice(0, r.index).replace(/[\s(]+$/, '').replace(/\brow$/i, '').replace(/[\s(]+$/, '');
      if (/\b(md5|hashtext|sha256|convert_to)$/i.test(truoc) || /ORDER BY$/i.test(truoc)) continue;
      kq.push({ dong: chu.slice(0, m.index + r.index).split('\n').length, doan: r[0] });
    }
  }
  return kq;
}
/** Mọi tệp mã trong kho còn chỗ ghép trọn dòng. */
const quetKho = () => execFileSync('git', ['ls-files', '--', 'agent', 'app', 'pipeline', 'scripts', 'data-api', 'collector', 'tools', 'db'], { cwd: GOC, encoding: 'utf8', maxBuffer: 1 << 28 })
  .split('\n').filter((f) => /\.(m?[jt]sx?|cjs|sh|sql)$/.test(f)).filter((f) => choGhep(doc(f)).length);

/** Phép quét của HT80, chép nguyên từ tệp của nó. */
const TRON80 = () => { const m = doc(`_acceptance/${HT80}/rang/do.mjs`).match(/^const TRON = \/(.+)\/;$/m); return new RegExp(m[1]); };
async function E6() {
  const thay = (c) => choGhep(c).length > 0, re80 = TRON80(), thay80 = (c) => c.split('\n').some((l) => re80.test(l));
  const DO = {
    'truy vấn con': "`SELECT md5(string_agg(x, '|' ORDER BY x)) FROM (SELECT t::text AS x FROM units t) s`",
    'nhiều dòng': "`SELECT md5(string_agg(\n   t::text,\n '|' ORDER BY t.id))\n FROM units t`",
    'bí danh 1 chữ': "`SELECT string_agg(x::text, '|') FROM units x`", 'bí danh 3 chữ': "`SELECT string_agg(can::text, '|') FROM units can`", 'bí danh 6 chữ': "`SELECT string_agg(can_ho::text, '|') FROM ${bang} AS can_ho`",
    'không bí danh': '"SELECT string_agg(units::text, \'|\') FROM units"',
    to_jsonb: "`SELECT string_agg((to_jsonb(r) - 'run_id' - 'computed_at')::text, ',') FROM units r`", row_to_json: "`SELECT string_agg(row_to_json(r)::text, ',') FROM units r`", '(t.*)::text': "`SELECT string_agg((t.*)::text, ',') FROM public.units t`",
    'ORDER BY không có dấu phẩy trước': "`SELECT md5(array_to_string(array_agg(t::text ORDER BY t::text), '|')) FROM units t`",
    'UNION ALL': "`SELECT md5(string_agg(x, '|')) FROM (SELECT md5(a::text) AS x FROM stacks a UNION ALL SELECT b::text FROM units b) s`",
  };
  const LANH = {
    'băm từng dòng': "`SELECT md5(string_agg(md5(t::text), '|' ORDER BY md5(t::text))) FROM units t`", 'băm từng dòng, xếp theo cả dòng': "`SELECT string_agg(md5(t::text), '|' ORDER BY t::text) FROM units t`",
    'băm từng dòng trong truy vấn con': "`SELECT md5(string_agg(h, '|' ORDER BY h)) FROM (SELECT md5((to_jsonb(x) - 'a')::text) AS h FROM units x) t`", 'băm row(e.*)': "`SELECT string_agg(x, '|') FROM (SELECT md5(row(e.*)::text) AS x FROM units e) t`",
    'ghép cột có tên': "`SELECT string_agg(u.id || ':' || coalesce(u.area_m2::text, '-'), ',') FROM units u`", 'script chung của HT81': doc('scripts/dau-van-tay-db.sh'),
  };
  for (const [f, cot] of [['pipeline/tests/thuoc-tinh-can-s16.itest.mjs', 'evidence::text'], ['pipeline/tests/toa-quy-uoc-nhom.itest.mjs', 'evidence::text'], ['scripts/check-supabase-lock.sh', 'defaclacl::text']]) {
    const l = doc(f).split('\n').filter((d) => d.includes(`string_agg(${cot}`)); if (l.length !== 1) throw new Error(`${f}: đòi một dòng ${cot}, thấy ${l.length}`);
    LANH[`${cot} của ${path.basename(f)}`] = l[0];
  }
  const sot = Object.keys(DO).filter((k) => !thay(DO[k])), oan = Object.keys(LANH).filter((k) => thay(LANH[k]));
  xet(!sot.length, `${Object.keys(DO).length} dạng băm trọn dòng đều bị quét thấy ${sot.join(', ')}`); xet(!oan.length, `${Object.keys(LANH).length} dạng lành đều không ${oan.join(', ')}`);
  const kho = quetKho(), cu = execFileSync('git', ['ls-files', '--', 'agent', 'app', 'pipeline', 'scripts', 'data-api', 'collector', 'tools', 'db'], { cwd: GOC, encoding: 'utf8', maxBuffer: 1 << 28 }).split('\n').filter((f) => /\.(m?[jt]sx?|cjs|sh|sql)$/.test(f) && thay80(doc(f)));
  const mat = cu.filter((f) => !kho.includes(f)), them = kho.filter((f) => !cu.includes(f));
  xet(cu.length > 20 && !mat.length && them.includes('pipeline/tests/noi-du-an-s06-quyet.itest.mjs'), `kho thật: thấy ${kho.length} tệp, đủ ${cu.length} tệp HT80 thấy, thêm ${them.join(', ')} ${mat.map((f) => `SÓT ${f}`).join(' ')}`);
  const sot80 = Object.keys(DO).filter((k) => !thay80(DO[k])); xet(sot80.length >= 4, `chiều đỏ: biểu thức của HT80 sót ${sot80.length} dạng: ${sot80.join(', ')}`);
}

// ---------- bản chép DB máy thu ----------
const TRAN = 2 ** 30 - 1; // một chuỗi Postgres tối đa 1 GiB trừ 1 byte
const gib = (b) => `${(b / 2 ** 30).toFixed(3)} GiB`;
async function noi() {
  const url = process.env.DATABASE_URL ?? '', db = url && new URL(url).pathname.slice(1);
  if (!/^oneinvest_suite_ht81\w*_\d+$/.test(db)) { console.error(`từ chối: DB «${db}» không phải DB của lượt (db/db-thu.sh oneinvest_suite_ht81… --chay)`); process.exit(2); }
  const c = new (createRequire(path.join(GOC, 'pipeline/package.json'))('pg').Client)({ connectionString: url }); await c.connect();
  return { c, db, mot: async (s, p) => Object.values((await c.query(s, p)).rows[0])[0] };
}

async function E1() {
  const { c, db, mot } = await noi();
  try {
    const chuFa = Number(await mot('SELECT sum(octet_length(x::text) + 1) FROM field_assertions x'));
    xet(chuFa > TRAN, `bản chép đủ mới: field_assertions ${gib(chuFa)} chữ, quá mức 1 GiB`);
    const ds = await Promise.all(Object.keys(SCRIPT).map(async (ho) => [ho, await doiSoCua(ho)]));
    const kq = await song(4, ds.flatMap(([ho, a]) => [() => chay('bash', [CHUNG, db, ...a]), () => chay('bash', [tepCu(ho), db])])), soDong = {};
    for (const [i, [ho, a]] of ds.entries()) {
      const moi = kq[2 * i], cu = Object.fromEntries(dongCua(kq[2 * i + 1].ra)), loi = [], d = dongCua(moi.ra), duocVang = (a.at(-1).match(/^--co-the-vang=(.*)$/)?.[1] ?? '').split(',');
      for (const [t, v] of d) {
        if (t === 'luoc_do') { if (!/^[0-9a-f]{32}$/.test(v) || v !== cu[t]) loi.push(`${t} khác bản cũ`); continue; }
        soDong[t] ??= (await mot('SELECT to_regclass($1) IS NULL', [`public.${t}`])) ? 'vang' : String(await mot(`SELECT count(*) FROM ${t}`));
        const n = soDong[t];
        if (n === 'vang' ? v !== 'vang' || !duocVang.includes(t) : n === '0' ? v !== '0 -' : !new RegExp(`^${n} [0-9a-f]{32}$`).test(v)) loi.push(`${t}: «${v}», đếm riêng ${n}`);
        if (t !== 'field_assertions' && cu[t]?.split(' ')[0] !== n) loi.push(`${t}: bản cũ đếm «${cu[t]}»`);
      }
      xet(moi.ma === 0 && d.length === a.filter((x) => !x.startsWith('--')).length + 1 && !loi.length, `${ho}: mã ${moi.ma}, ${d.length} dòng, số dòng và lược đồ khớp ${loi.join(' · ')} ${moi.err.trim()}`);
      xet(cu.field_assertions === '' && kq[2 * i + 1].ma === 0, `chiều đỏ, ${ho}: bản cũ để trống dòng field_assertions mà thoát ${kq[2 * i + 1].ma}`);
    }
    for (const [nhan, a, ten] of [['tên bảng gõ sai', 'unitz', 'unitz'], ['cột gõ sai', 'units:bo=khong_co', 'units']]) { const r = await chay('bash', [CHUNG, db, a]); xet(r.ma !== 0 && r.err.includes(`HỎNG ở ${ten} (`), `chiều đỏ trên DB thật: ${nhan} thì mã ${r.ma}, ${r.err.trim()}`); }
  } finally { await c.end(); }
}

async function E2() {
  const { c, db, mot } = await noi(), S16 = 'nap-s16-vao-danh-ba', cu = tepCu(S16), a16 = await doiSoCua(S16), a37 = await doiSoCua(DA37);
  if (!a37.includes('field_assertions:bo=retracted_at,retract_reason')) throw new Error(`tham số của ${DA37}: ${a37}`);
  /** Script nối bằng phiên riêng nên thay đổi phải COMMIT; replica bỏ qua trigger chặn sửa mà không đổi lược đồ. */
  const doi = async (sql, p) => { await c.query('BEGIN'); try { await c.query('SET LOCAL session_replication_role = replica'); const r = await c.query(sql, p); if (r.rowCount !== 1) throw new Error(`đòi đổi đúng một dòng, được ${r.rowCount}`); await c.query('COMMIT'); } catch (e) { await c.query('ROLLBACK'); throw e; } };
  /** [bản băm mọi cột, bản bỏ hai cột rút, script cũ] */
  const chup = async (caCu) => { const r = await Promise.all([chay('bash', [CHUNG, db, ...a16]), chay('bash', [CHUNG, db, ...a37]), ...(caCu ? [chay('bash', [cu, db])] : [])]);
    r.slice(0, 2).forEach((x) => { if (x.ma) throw new Error(`script chung mã ${x.ma} ${x.err}`); }); return r.map((x) => dongCua(x.ra)); };
  const lech = (a, b) => a.length !== b.length ? ['khác số dòng'] : a.filter(([t, v], i) => b[i][0] !== t || b[i][1] !== v).map(([t]) => t);
  const soat = (nhan, a, b, mong) => ['băm mọi cột', 'bỏ hai cột rút'].forEach((k, i) => { const l = lech(a[i], b[i]).join(' '); xet(l === mong[i], `${nhan}, ${k}: lệch «${l || 'không'}» trong ${a[i].length} dòng`); });
  const FA = ['field_assertions', 'field_assertions'], KHONG = ['', ''];
  try {
    const id = await mot('SELECT id FROM field_assertions WHERE retracted_at IS NULL ORDER BY id DESC LIMIT 1');
    const cot = (await c.query(`SELECT column_name FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'field_assertions' AND is_generated = 'NEVER' ORDER BY ordinal_position`)).rows.map((r) => `"${r.column_name}"`).join(', ');
    await c.query('CREATE TEMP TABLE giu AS SELECT * FROM field_assertions WHERE id = $1', [id]);
    const goc = await chup(true);
    await doi('DELETE FROM field_assertions WHERE id = $1', [id]); const bot = await chup(true);
    await doi(`INSERT INTO field_assertions (${cot}) OVERRIDING SYSTEM VALUE SELECT ${cot} FROM giu`); const tra = await chup(true);
    await doi(`UPDATE field_assertions SET run_id = coalesce(run_id, '') || '-ht81' WHERE id = $1`, [id]); const o = await chup(true);
    await doi('UPDATE field_assertions f SET run_id = g.run_id FROM giu g WHERE f.id = g.id'); const tra2 = await chup(false);
    await doi(`UPDATE field_assertions SET retracted_at = now(), retract_reason = 'thu HT81' WHERE id = $1`, [id]); const rut = await chup(false);
    soat('bớt một dòng', goc, bot, FA); soat('thêm một dòng', bot, tra, FA); soat('trả dòng ấy về', goc, tra, KHONG);
    soat('đổi một ô', tra, o, FA); soat('trả ô ấy về', goc, tra2, KHONG); soat('chỉ đổi hai cột rút', tra2, rut, ['field_assertions', '']);
    const doiCu = [lech(goc[2], bot[2]), lech(bot[2], tra[2]), lech(tra[2], o[2])]; xet(goc[2].length > 7 && doiCu.every((l) => !l.length), `chiều đỏ: script cũ báo trùng ở cả ba phép đổi (${doiCu.filter((l) => !l.length).length}/3)`);
  } finally { await c.end(); }
}

// ---------- E7: cỡ mọi bảng mà tệp băm trọn dòng nhắc tới ----------
const RIENG = 'nạp dữ liệu mẫu vào lược đồ hay DB riêng của ca, bảng thật chỉ góp lược đồ';
/** tệp → bảng quá ngưỡng → [lý do không băm trọn nó, dấu của các dòng nhắc bảng và mọi dòng băm]. Dòng nào trong đó đổi thì phải đọc lại rồi ghi dấu mới. */
const LY_DO = {
  'app/tests/the-duyet-du-can-cu.test.tsx': { field_assertions: [RIENG, 'f30b2cde4b6e'], stg_chotot_ads: [RIENG, '75526b692c81'] },
  'app/tests/the-duyet-hien-nguoi-dang.test.tsx': { stg_chotot_ads: [RIENG, '0beb612cc4f9'] },
  'pipeline/scripts/bi-danh-viet-tat-phan-khu.itest.mjs': { field_assertions: ['chỉ băm asset_nodes; bảng này được ghi một phát biểu mẫu', 'a239cb9ad8da'] },
  'pipeline/scripts/dien-tich-suy-ra-db.sh': { field_assertions: ['chỉ đếm và lấy mã tin; băm offer_price_rank, sale_offer_records và hai bảng dải diện tích', 'abd3cc159e60'] },
  'pipeline/scripts/gan-sdt-s06.test.mjs': { field_assertions: [RIENG, '6b4b8d80bbb4'], stg_chotot_ads: [RIENG, 'dd9c3238f2f5'] },
  'pipeline/scripts/kho-thuoc-tinh-du-an.test.mjs': { field_assertions: ['DB riêng dựng từ migration, chỉ có dữ liệu mẫu', 'b63000b48e2b'] },
  'pipeline/scripts/noi-du-an-nguon-that.mjs': { field_assertions: ['băm từng dòng, chỉ phát biểu của Building; chỗ ghép trọn dòng chỉ chạy trên view nối dự án', '73dfb2f29ae6'] },
  'pipeline/scripts/s03-len-cong.itest.mjs': { field_assertions: ['chỉ đếm và nối theo tin; băm bảng số tổng hợp và collection_units', '15291bb624bb'], stg_chotot_ads: ['chỉ ghi một tin mẫu; băm bảng số tổng hợp và collection_units', '349c6dc115d4'] },
  'pipeline/scripts/so-ghep-s06.test.mjs': { field_assertions: [RIENG, '7d0daf9d9944'], stg_chotot_ads: [RIENG, 'b0493a6dcee3'] },
  'pipeline/tests/ghep-tin-truc-can-131.itest.mjs': { field_assertions: ['chỉ ghi và rút phát biểu mẫu; băm view offer_building', '3552c993de56'] },
  'pipeline/tests/noi-du-an-s06-quyet.itest.mjs': { stg_chotot_ads: ['bảng mẫu trong lược đồ da7_fx; băm bốn bảng danh bạ và nối dự án', '32cfa7f39221'] },
  'pipeline/tests/thuoc-tinh-can-nguon-kho.itest.mjs': { field_assertions: ['DB trống dựng từ migration (db-thu.sh --chay-trong), chỉ có dữ liệu mẫu', 'e639ab992fad'], stg_s10_stock: ['DB trống dựng từ migration (db-thu.sh --chay-trong), chỉ có dữ liệu mẫu', 'ca50e0017d6b'] },
  'pipeline/tests/toa-quy-uoc-nhom.itest.mjs': { field_assertions: ['lọc còn phát biểu của vài bài trước khi ghép', 'c6e1db0ad2fa'] },
  'pipeline/tests/tong-hop-nguoi.itest.mjs': { field_assertions: [RIENG, '4d1cf5c011b2'], stg_chotot_ads: [RIENG, '24f0ca8a53ed'] },
  'scripts/check-freshness.test.mjs': { stg_chotot_ads: ['bảng mẫu trong lược đồ riêng; chỉ băm source_registry', 'eb18015a7ac8'] },
  'scripts/so-nguon-kho.test.mjs': { stg_s10_stock: ['chỉ là tên bảng trong sổ nguồn; chỉ băm source_registry', 'a93c2d1a7cbd'] },
};
const CHU_THICH = /^\s*(\/\/|\*|\/\*|--|#(?!!))/;
const RONG = () => [...doc('db/db-thu.sh').matchAll(/--exclude-table-data=(\w+)/g)].map((m) => m[1]);
/** Nội dung mảng hằng TEN trong tệp f, đi theo phần trải (...X) và import tương đối. */
function mang(f, ten, sau = 0) {
  if (!fs.existsSync(path.join(GOC, f))) f = f.replace(/\.js$/, '.ts'); // import .js của tệp TypeScript
  const chu = doc(f), m = chu.match(new RegExp(`\\bconst ${ten}\\b[^=]*= (?:Object\\.freeze\\()?\\[([\\s\\S]*?)\\n?\\]`));
  if (m) return m[1].split('\n').filter((l) => !CHU_THICH.test(l)).map((l) => l.replace(/\/\/.*$/, '')).join('\n') + [...m[1].matchAll(/\.\.\.(\w+)/g)].map((x) => mang(f, x[1], sau + 1)).join('\n');
  const n = sau < 4 && chu.match(new RegExp(`import \\{[^}]*\\b${ten}\\b[^}]*\\} from ["'](\\.[^"']+)["']`)); if (!n) return '';
  return mang(path.join(path.dirname(f), n[1]), ten, sau + 1);
}
/** Danh sách bảng mà tệp đọc từ tệp khác: hằng import, hay sync.X của sync-cloud.mjs nạp lúc chạy. */
const dsNgoai = (f, chu) => [...chu.matchAll(/import \{([^}]*)\} from ["'](\.[^"']+)["']/g)].flatMap((m) => m[1].split(',').map((t) => t.trim()).filter((t) => /^[A-Z][A-Z_]+$/.test(t)).map((t) => mang(path.join(path.dirname(f), m[2]), t)))
  .concat(/sync-cloud\.mjs/.test(chu) ? [...new Set([...chu.matchAll(/\bsync\.([A-Z][A-Z_]+)\b/g)].map((m) => m[1]))].map((t) => mang('pipeline/sync-cloud.mjs', t)) : []).join('\n');
/** Bảng và view có tên trong mã của tệp → các dòng nhắc nó. */
function bangCua(f, chu, ten) {
  const dong = chu.split('\n').filter((l) => !CHU_THICH.test(l)), ngoai = dsNgoai(f, chu), kq = {}, coTen = new Set(ten);
  const them = (l, chuDong) => { for (const w of new Set(l.match(/\w+/g) ?? [])) if (coTen.has(w)) (kq[w] ??= []).push(chuDong); };
  dong.forEach((l) => them(l, l.trim())); them(ngoai, 'danh sách ngoài'); return kq;
}
function dau(chu, dongBang) { const l = chu.split('\n'); return createHash('sha256').update([...dongBang, '--', ...new Set(choGhep(chu).map((c) => l[c.dong - 1].trim()))].join('\n')).digest('hex').slice(0, 12); }
const quaNguong = (b) => b > 0.8 * TRAN;
/** Lời chê của một tệp: bảng quá ngưỡng hay bảng để rỗng trên bản chép mà không có lý do còn hiệu lực. */
function xetTep(f, chu, co, rong) {
  const bang = bangCua(f, chu, Object.keys(co));
  return Object.entries(bang).flatMap(([b, dong]) => { if (!quaNguong(Math.max(...co[b])) && !rong.includes(b)) return []; const l = LY_DO[f]?.[b], d = dau(chu, dong); return l?.[1] === d ? [] : [`${b}${rong.includes(b) ? ' (rỗng trên bản chép)' : ` ${gib(Math.max(...co[b]))}`}: ${l ? 'lý do hết hiệu lực' : 'chưa có lý do'}, dấu ${d}`]; });
}
async function E7() {
  const { c } = await noi(), tep = quetKho();
  const { rows } = await c.query(`SELECT relname AS t FROM pg_class WHERE relnamespace = 'public'::regnamespace AND relkind IN ('r', 'p', 'v', 'm') AND NOT EXISTS (SELECT 1 FROM pg_depend d WHERE d.objid = pg_class.oid AND d.deptype = 'e')`);
  // View đọc bảng để rỗng cũng cho cỡ sai, nên tính như bảng rỗng.
  const rong = (await c.query(`WITH RECURSIVE r(oid) AS (SELECT oid FROM pg_class WHERE relnamespace = 'public'::regnamespace AND relname = ANY ($1) UNION
    SELECT w.ev_class FROM r JOIN pg_depend d ON d.refobjid = r.oid AND d.classid = 'pg_rewrite'::regclass JOIN pg_rewrite w ON w.oid = d.objid) SELECT relname AS t FROM r JOIN pg_class USING (oid)`, [RONG()])).rows.map((r) => r.t);
  const ten = rows.map((r) => r.t), chu = Object.fromEntries(tep.map((f) => [f, doc(f)])), can = new Set([...tep.flatMap((f) => Object.keys(bangCua(f, chu[f], ten))), 'field_assertions', 'stg_calendar']), hang = [...can], co = {}, loiDo = [];
  await Promise.all([1, 2, 3, 4].map(async () => { const x = (await noi()).c; try { await x.query('SET default_transaction_read_only = on'); for (let b; (b = hang.shift());) {
    try { const r = (await x.query(`SELECT coalesce(sum(octet_length(t::text)::bigint + 1), 0) AS a, coalesce(sum(octet_length(to_jsonb(t)::text)::bigint + 1), 0) AS b FROM public."${b}" t`)).rows[0]; co[b] = [Number(r.a), Number(r.b)]; } catch (e) { loiDo.push(`${b}: ${e.message}`); } } } finally { await x.end(); } }));
  await c.end();
  xet(!loiDo.length && Object.keys(co).length === can.size, `đo cỡ ${can.size} bảng và view mà ${tep.length} tệp nhắc tới, hai dạng chữ và jsonb ${loiDo.join(' · ')}`);
  console.log(Object.entries(co).sort((a, b) => Math.max(...b[1]) - Math.max(...a[1])).slice(0, 15).map(([b, [x, y]]) => `     ${b}: chữ ${gib(x)}, jsonb ${gib(y)}`).join('\n'));
  const cs = bangCua('pipeline/scripts/check-cloud-sync.mjs', chu['pipeline/scripts/check-cloud-sync.mjs'], ten), fill = [...mang('pipeline/sync-cloud.mjs', 'FILL').matchAll(/"(\w+)"/g)].map((m) => m[1]).filter((b) => ten.includes(b)), dt = bangCua('pipeline/scripts/dien-tich-suy-ra-db.sh', chu['pipeline/scripts/dien-tich-suy-ra-db.sh'], ten);
  const BAY = ['listings', 'sellers', 'registry_buildings', 'offer_area_band', 'offer_registry_link', 'project_public_profiles', 'party_aliases'];
  xet(fill.length > 25 && fill.every((b) => cs[b]) && dt.project_area_band && dt.offer_inferred_price_range, `bảng lấy từ mã: check-cloud-sync đủ ${fill.length} bảng của FILL; dien-tich-suy-ra-db có hai bảng gọi qua biến`);
  xet(BAY.every((b) => cs[b] && co[b]), `bảy view từng chưa đo: ${BAY.map((b) => `${b} ${gib(Math.max(...(co[b] ?? [NaN])))}`).join(', ')}`);
  const loi = tep.flatMap((f) => xetTep(f, chu[f], co, rong).map((l) => `${f} — ${l}`)); xet(!loi.length, `mọi bảng quá 80% của 1 GiB hay để rỗng (${rong.join(', ')}) đều có lý do còn hiệu lực ${loi.map((l) => `\n     ${l}`).join('')}`);
  const thua = Object.entries(LY_DO).flatMap(([f, d]) => Object.keys(d).filter((b) => !chu[f] || !bangCua(f, chu[f], ten)[b]).map((b) => `${f} ${b}`)); xet(!thua.length, `không lý do nào thừa ${thua.join(' · ')}`);
  const pha = (nhan, f, a, b, bang) => { const m = chu[f].replace(a, b), l = xetTep(f, m, co, rong); xet(m !== chu[f] && l.some((x) => x.startsWith(bang)), `chiều đỏ, ${nhan}: ${l.join(' · ').slice(0, 160)}`); };
  pha('thêm field_assertions vào tệp chưa nhắc nó', 'agent/tests/vlm-anh-s03-db.itest.ts', 'const BANG_GIU = [', 'const BANG_GIU = ["field_assertions", ', 'field_assertions');
  pha('thêm field_assertions vào vòng băm của tệp đã có lý do', 'pipeline/scripts/dien-tich-suy-ra-db.sh', 'for bang in project_area_band', 'for bang in field_assertions project_area_band', 'field_assertions');
  pha('thêm bảng để rỗng trên bản chép', 'agent/tests/vlm-anh-s03-db.itest.ts', 'const BANG_GIU = [', 'const BANG_GIU = ["stg_calendar", ', 'stg_calendar');
  pha('thêm một vòng băm qua mảng BANG có sẵn', 'pipeline/tests/tong-hop-nguoi.itest.mjs', '// ---- AC-7 (E7) ----', "for (const b of BANG) await q(c, `SELECT md5(string_agg(t::text, '|')) FROM ${b} t`);", 'field_assertions');
  xet(!quaNguong(0.79 * TRAN) && quaNguong(0.81 * TRAN), 'ngưỡng: cỡ giả 79% thì qua, 81% thì đỏ');
}

const E = { E1, E2, E3, E4, E5, E6, E7 }[process.argv[2]];
if (!E) { console.error('dùng: do.mjs E1|E2|E3|E4|E5|E6|E7'); process.exit(2); }
await E();
process.exit(hong ? 1 : 0);
