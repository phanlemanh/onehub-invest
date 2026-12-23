// Phép đo của HT80 băm từng dòng khi so bảng lớn. E3 không cần DB; E2 chạy trong cụm dùng một lần (--chay-trong);
// E1, E4 đọc bản chép DB máy thu của riêng lượt (db/db-thu.sh … --chay).
//   node _acceptance/bam-tung-dong-bang-lon/rang/do.mjs E1|E2|E3|E4
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
const GOC = path.resolve(import.meta.dirname, '../../..');
export const TEP = ['agent/tests/cham-bong-bo-sung-tin.test.ts', 'agent/tests/nhan-bac-s03-db.itest.ts', 'pipeline/tests/the-dia-chi-nhom.itest.mjs'];
let hong = 0;
const xet = (dung, loi) => { console.log(`${dung ? 'ok  ' : 'FAIL'} ${loi}`); if (!dung) hong++; };
const git = (...a) => execFileSync('git', a, { cwd: GOC, encoding: 'utf8', maxBuffer: 1 << 28 });
const doc = (f) => readFileSync(path.join(GOC, f), 'utf8');
/** Khuôn cũ: ghép trọn chữ của mọi dòng rồi mới băm. Khuôn mới: băm từng dòng, ghép các băm. */
const CU = /string_agg\((\w+)::text, '\|' ORDER BY \1::text\)/g, MOI = /string_agg\(md5\((\w+)::text\), '\|' ORDER BY md5\(\1::text\)\)/g;
const veMoi = (s) => s.replace(CU, "string_agg(md5($1::text), '|' ORDER BY md5($1::text))");
const veCu = (s) => s.replace(MOI, "string_agg($1::text, '|' ORDER BY $1::text)");
/** Câu băm chép từ chính tệp test (không gõ lại), tên bảng thay bằng `bang`. */
export function cauBam(chu, bang) {
  const cau = [...chu.matchAll(/["`](SELECT [^"`]*string_agg\(md5\([^"`]*FROM )\$\{\w+\} (\w+)["`]/g)].map((m) => `${m[1]}${bang} ${m[2]}`);
  if (cau.length !== 1) throw new Error(`đòi đúng một câu băm cả bảng, thấy ${cau.length}`);
  return cau[0];
}

async function E2() {
  const { Client } = createRequire(path.join(GOC, 'pipeline/package.json'))('pg');
  const c = new Client({ connectionString: process.env.DATABASE_URL }); await c.connect();
  try {
    if (!process.env.DB_THU_CONTAINER) throw new Error('E2 chỉ chạy trong cụm dùng một lần (db/db-thu.sh … --chay-trong)');
    await c.query(`CREATE TEMP TABLE nho (id int, field text, value text, note text)`);
    await c.query(`INSERT INTO nho SELECT i, 'f' || i % 7, 'v' || i, CASE WHEN i % 3 = 0 THEN NULL ELSE 'n' END FROM generate_series(1, 1000) i UNION ALL SELECT 5000, 'lap', 'lap', NULL FROM generate_series(1, 2)`);
    // Bảng có chữ vượt trần 1 GB của một chuỗi Postgres: 1,1 triệu dòng, mỗi dòng 1.000 ký tự. Tạo từ generate_series, không ghi đĩa trọn chữ.
    await c.query(`CREATE TEMP VIEW lon AS SELECT i AS id, repeat(chr(65 + i % 26), 1000) AS value FROM generate_series(1, 1100000) i`);
    const chay = async (cau) => Object.values((await c.query(cau)).rows[0])[0];
    for (const f of TEP) {
      const chu = doc(f), cau = cauBam(chu, 'nho'), doi = async (sql) => { await c.query('BEGIN'); try { await c.query(sql); return await chay(cau); } finally { await c.query('ROLLBACK'); } };
      const goc = await chay(cau);
      const kq = {
        'một ô đổi': await doi(`UPDATE nho SET value = 'khac' WHERE id = 500`),
        'một ô thành NULL': await doi(`UPDATE nho SET note = NULL WHERE id = 500`),
        'thêm một dòng': await doi(`INSERT INTO nho VALUES (2000, 'f', 'v', 'n')`),
        'mất một trong hai dòng trùng nhau': await doi(`DELETE FROM nho WHERE ctid = (SELECT min(ctid) FROM nho WHERE field = 'lap')`),
        'hai dòng đổi giá trị cho nhau': await doi(`UPDATE nho SET value = CASE id WHEN 11 THEN 'v12' ELSE 'v11' END WHERE id IN (11, 12)`),
      };
      const im = Object.entries(kq).filter(([, h]) => h === goc).map(([k]) => k);
      xet(!im.length && goc.length >= 32, `${f}: năm thay đổi đều làm băm khác ${im.join(', ')}`);
      const xepLai = await doi(`CREATE TEMP TABLE tam ON COMMIT DROP AS SELECT * FROM nho; TRUNCATE nho; INSERT INTO nho SELECT * FROM tam ORDER BY md5(id::text)`);
      xet(xepLai === goc, `${f}: cùng dữ liệu, thứ tự dòng khác thì băm vẫn như cũ`);
    }
    const lon = cauBam(doc(TEP[0]), 'lon');
    const h = await chay(lon); xet(/[0-9a-f]{32}$/.test(h), `bảng 1,1 GB chữ: khuôn mới băm được`);
    const loi = await chay(veCu(lon)).then(() => 'KHÔNG lỗi', (e) => `${e.code} ${e.message}`);
    xet(loi.startsWith('54000'), `chiều đỏ, cùng bảng: khuôn cũ báo «${loi}»`);
  } finally { await c.end(); }
}

const TRAN = 2 ** 30 - 1; // một chuỗi Postgres tối đa 1 GiB trừ 1 byte
/** Câu ghép trọn chữ của cả dòng: t::text, to_jsonb(t)::text, row_to_json(t)::text, (t.*)::text. */
const TRON = /string_agg\(\s*\(*\s*(?:(?:to_jsonb|row_to_json)\(\s*\w+\s*\)(?:(?!,\s*(?:E?')).)*?::text|[a-z]{1,2}::text\s*,)|(?<!row)\(\w+\.\*\)::text/;
const quet = () => git('ls-files', '--', 'agent', 'app', 'pipeline', 'scripts', 'data-api', 'collector', 'tools', 'db').split('\n').filter((f) => /\.(m?[jt]sx?|cjs|sh|sql)$/.test(f) && doc(f).split('\n').some((l) => TRON.test(l)));
/** Chỗ còn băm trọn chữ của bảng trên DB có dữ liệu máy thu → bảng (nối + là ghép chung; jsonb: là băm dạng to_jsonb hay row_to_json). */
const CON_LAI = {
  'agent/tests/enrich-revert.test.ts': ['enrichment_proposals', 'sale_offers', 'ops_audit'],
  'agent/tests/vlm-anh-s03-db.itest.ts': ['sale_offer_records', 'sale_offers', 'properties', 'listing_records', 'stg_zalo_posts', 'media'],
  'app/tests/the-dia-chi-nhom-app.itest.tsx': ['group_address_cards'],
  'pipeline/do-mot-can-nha.test.mjs': ['sale_offer_records+offer_building+offer_unit+offer_project'],
  'pipeline/scripts/check-cloud-sync.mjs': ['jsonb:sale_offers', 'jsonb:properties', 'jsonb:registry_units', 'jsonb:registry_code_hashes', 'jsonb:offer_price_rank', 'jsonb:airdna_listings'],
  'pipeline/scripts/dien-tich-suy-ra-db.sh': ['jsonb:sale_offer_records', 'jsonb:offer_price_rank'],
  'pipeline/scripts/don-nhom-hai-lan.itest.mjs': ['jsonb:collection_units', 'jsonb:ops_audit'],
  'pipeline/scripts/phat-bieu-chung-bai.itest.mjs': ['properties'],
  'pipeline/scripts/s03-len-cong.itest.mjs': ['market_metrics', 'area_breakdowns', 'market_asset_stats', 'collection_units'],
  'pipeline/tests/ghep-tin-truc-can-131.itest.mjs': ['offer_building'],
  'pipeline/tests/tong-hop-nguoi.itest.mjs': ['jsonb:party_activity_stats', 'jsonb:party_activity_weeks'],
  'scripts/kiem-tin-rao-gan-khu-vuc.mjs': ['sale_offer_records', 'property_offers', 'property_candidates', 'review_queue', 'enrichment_proposals', 'areas'],
};
const NOI_DU_AN = 'chỉ băm nút, luật và bảng nối dự án, không băm bảng tin hay phát biểu';
/** Chỗ không phải đo, kèm lý do. */
const MIEN = {
  'agent/tests/gom-mu-s03-db.itest.ts': 'chạy trên DB trống dựng từ migration (gt4_db --chay-trong)',
  'agent/tests/judge-run.test.ts': 'tự tạo DB thử riêng',
  'app/tests/gom-mu-s03-the.test.tsx': 'DB riêng, dữ liệu mẫu',
  'app/tests/the-duyet-du-can-cu.test.tsx': 'lược đồ tạm',
  'app/tests/the-duyet-hien-nguoi-dang.test.tsx': 'lược đồ tạm',
  'pipeline/scripts/gan-sdt-s06.test.mjs': 'lược đồ riêng',
  'pipeline/scripts/so-ghep-s06.test.mjs': 'lược đồ riêng',
  'pipeline/scripts/kho-thuoc-tinh-du-an.test.mjs': 'tự dựng DB từ migration',
  'pipeline/scripts/bi-danh-viet-tat-phan-khu.itest.mjs': NOI_DU_AN,
  'pipeline/scripts/noi-du-an-nguon-that.mjs': NOI_DU_AN,
  'pipeline/scripts/noi-du-an-s08-luat.itest.mjs': NOI_DU_AN,
  'pipeline/scripts/noi-du-an-s08-that.mjs': NOI_DU_AN,
  'pipeline/scripts/noi-du-an-s09-luat.itest.mjs': NOI_DU_AN,
  'pipeline/scripts/phan-khu-s16-ma-can.itest.mjs': NOI_DU_AN,
  'pipeline/tests/noi-du-an-nguon.itest.mjs': NOI_DU_AN,
  'pipeline/scripts/do-nhom-hai-lan.mjs': 'một lát của bảng nhãn thẻ',
  'pipeline/tests/toa-quy-uoc-nhom.itest.mjs': 'lọc còn phát biểu của vài bài',
  'scripts/check-freshness.test.mjs': 'sổ nguồn, vài chục dòng',
  'scripts/so-nguon-kho.test.mjs': 'sổ nguồn, vài chục dòng',
};
const noi = async () => {
  if (!/\/oneinvest_suite_\w+/.test(process.env.DATABASE_URL ?? '')) throw new Error('chỉ chạy trên DB của riêng lượt (db/db-thu.sh … --chay)');
  const { Client } = createRequire(path.join(GOC, 'pipeline/package.json'))('pg');
  const c = new Client({ connectionString: process.env.DATABASE_URL }); await c.connect(); return c;
};
const co = async (c, b) => { const [, js, bang] = b.match(/^(jsonb:)?(\w+)$/); return Number((await c.query(`SELECT coalesce(sum(octet_length(${js ? 'to_jsonb(t)' : 't'}::text)::bigint + 1), 0) AS b FROM ${bang} t`)).rows[0].b); };
const gib = (b) => `${(b / 2 ** 30).toFixed(3)} GiB, ${(b / TRAN * 100).toFixed(1)}%`;

async function E1() {
  const c = await noi();
  try {
    const b = await co(c, 'field_assertions'); xet(b > TRAN, `bản chép đủ mới: field_assertions ${gib(b)} của trần`);
    for (const f of TEP) { const h = await c.query(cauBam(doc(f), 'field_assertions')).then((r) => Object.values(r.rows[0])[0], (e) => `${e.code} ${e.message}`); xet(/[0-9a-f]{32}$/.test(h) && !h.startsWith('54000'), `${f}: câu băm chạy trên field_assertions`); }
    const l = await c.query(veCu(cauBam(doc(TEP[0]), 'field_assertions'))).then(() => 'KHÔNG lỗi', (e) => `${e.code} ${e.message}`); xet(l.startsWith('54000'), `chiều đỏ, cùng bảng: khuôn cũ báo «${l}»`);
  } finally { await c.end(); }
  const r = spawnSync('node', ['--import', 'tsx', '--test', '--test-name-pattern', '^AC-5 ', 'tests/cham-bong-bo-sung-tin.test.ts'], { cwd: path.join(GOC, 'agent'), encoding: 'utf8', maxBuffer: 1 << 28 });
  const so = (k) => Number(r.stdout.match(new RegExp(`^ℹ ${k} (\\d+)$`, 'm'))?.[1]);
  xet(r.status === 0 && so('pass') === 1 && so('skipped') === 0 && /^✔ AC-5 /m.test(r.stdout), `ca AC-5 của cham-bong: mã ${r.status}, đạt ${so('pass')}, đỏ ${so('fail')}, bỏ ${so('skipped')}`);
  if (r.status) console.log(r.stdout.slice(-3000));
}

async function E4() {
  const thieu = (ds) => ds.filter((f) => !(f in CON_LAI) && !(f in MIEN)), thay = quet();
  const l = thieu(thay), cu = [...Object.keys(CON_LAI), ...Object.keys(MIEN)].filter((f) => !thay.includes(f));
  xet(thay.length > 20 && !l.length && !cu.length, `quét mã thấy ${thay.length} tệp còn băm trọn dòng, tệp nào cũng có cỡ hoặc lý do ${[...l.map((f) => `CHƯA XÉT ${f}`), ...cu.map((f) => `ĐÃ CŨ ${f}`)].join(' · ')}`);
  xet(TRON.test(veCu(cauBam(doc(TEP[0]), 'x'))) && !TRON.test(cauBam(doc(TEP[0]), 'x')) && thieu(['agent/tests/moi.test.ts']).length === 1, 'chiều đỏ: khuôn cũ bị quét thấy, khuôn mới thì không; tệp lạ bị nêu');
  const bang = [...new Set([...Object.values(CON_LAI).flat().flatMap((g) => g.split('+')), 'field_assertions'])], coBang = {}, hang = [...bang];
  await Promise.all([1, 2, 3].map(async () => { const c = await noi(); try { for (let b; (b = hang.shift());) coBang[b] = await co(c, b); } finally { await c.end(); } }));
  const tong = (g) => g.split('+').reduce((s, b) => s + coBang[b], 0), dat = (g) => tong(g) <= 0.8 * TRAN;
  for (const [f, ds] of Object.entries(CON_LAI)) { const to = ds.reduce((a, b) => (tong(b) > tong(a) ? b : a)); xet(ds.every(dat), `${f}: lớn nhất ${to} ${gib(tong(to))}`); }
  xet(!dat('field_assertions'), `chiều đỏ: field_assertions ${gib(coBang.field_assertions)} thì bị nêu`);
}

function E3() {
  const nen = git('merge-base', 'HEAD', 'origin/main').trim();
  const NGOAI = /^(_acceptance\/bam-tung-dong-bang-lon\/|docs\/plan\/lo-trinh\.json$|PRODUCT-MAP\.md$|LO-TRINH\.html$)/;
  const doi = [...git('diff', '--name-only', '--no-renames', nen).split('\n'), ...git('ls-files', '--others', '--exclude-standard').split('\n')].filter((f) => f && !NGOAI.test(f)).sort();
  xet(doi.join() === [...TEP].sort().join(), `cả kho đổi đúng ${TEP.length} tệp ngoài hồ sơ và lộ trình: ${doi.join(' · ')}`);
  /** Tệp mới phải bằng tệp nền sau đúng một phép thay khuôn băm. */
  const lech = (f, moi) => { const cu = git('show', `${nen}:${f}`); return veMoi(cu) === moi && cu !== moi ? '' : f; };
  const l = TEP.map((f) => lech(f, doc(f))).filter(Boolean); xet(!l.length, `mỗi tệp bằng bản nền sau đúng phép thay khuôn băm, không chữ nào khác đổi ${l.join(' · ')}`);
  const pha = doc(TEP[0]).replace('assert.deepEqual(lech(truoc, sau), []', 'assert.ok(lech(truoc, sau)');
  xet(pha !== doc(TEP[0]) && lech(TEP[0], pha) === TEP[0], 'chiều đỏ: nới một phép so trong test thì bị nêu');
}

const E = { E1, E2, E3, E4 }[process.argv[2]];
if (!E) { console.error('dùng: do.mjs E1|E2|E3|E4'); process.exit(2); }
await E();
process.exit(hong ? 1 : 0);
