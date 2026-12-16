// kiem.test.mjs — hàng BT2 «sổ thực thể» (hồ sơ _acceptance/so-thuc-the, AC-1…AC-8, AC-10).
// Mọi ca cấy sai chạy trên bản sao của CHÍNH sổ thật (một lỗi mỗi ca), cùng fixture với ca đối chứng dương; thông điệp ghim
// nguyên văn tên thực thể và tên quan hệ. Ca có DB chạy trên DB lượt mà db/db-thu.sh trỏ sẵn (DATABASE_URL); job pipeline của CI không đặt DATABASE_URL
// nên trong CI ca có DB dùng DB của CI dựng từ migration ở localhost:5433 (cùng mặc định với scripts/ci-db-init.mjs); ngoài CI
// mà thiếu URL thì ca có DB bỏ qua có lời, không đỏ.
//   bash db/db-thu.sh oneinvest_suite_so_thuc_the --chay-trong node --test --test-concurrency=1 pipeline/so-thuc-the/kiem.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import YAML from 'yaml';
import { GOC, LOI, SO_THAT, TRUONG_BAT_BUOC, dbDuocPhep, docNhan, docSo } from './lib.mjs';
import { kiemKhoiToChuc, kiemPhamVi } from './kiem-khoi-to-chuc.mjs';

const KIEM = join(dirname(fileURLToPath(import.meta.url)), 'kiem.mjs');
const THU = mkdtempSync(join(tmpdir(), 'so-thuc-the-'));
test.after(() => rmSync(THU, { recursive: true, force: true }));

let soTep = 0;
/** Bản sao của sổ thật, sửa đúng một chỗ, ghi ra tệp tạm. */
function banSao(sua) {
  const so = structuredClone(docSo(SO_THAT));
  sua(so);
  const tep = join(THU, `so-${++soTep}.yaml`);
  writeFileSync(tep, YAML.stringify(so));
  return tep;
}
const muc = (so, id) => so.find((m) => m.id === id);
const qh = (so, id, ten) => muc(so, id).quan_he.find((q) => q.ten === ten);
// Biến môi trường là đường chính; CI (job dựng DB từ migration, không đặt DATABASE_URL) dùng địa chỉ dịch vụ PostGIS của job.
const DB_URL = process.env.DATABASE_URL || (process.env.CI === 'true' ? 'postgres://oneinvest:oneinvest@localhost:5433/oneinvest' : '');
const ENV_DB = DB_URL ? { ...process.env, DATABASE_URL: DB_URL } : process.env;
const DB = { skip: DB_URL ? false : 'thiếu DATABASE_URL — chạy qua db/db-thu.sh oneinvest_suite_<bộ> --chay-trong' };
function chay(args, env = ENV_DB) {
  const r = spawnSync(process.execPath, [KIEM, ...args], { env, encoding: 'utf8' });
  return { ma: r.status, out: r.stdout, err: r.stderr };
}
function do1(r, chuoi) {
  assert.equal(r.ma, 1, `mã ${r.ma}, chờ 1\n${r.out}${r.err}`);
  assert.ok(r.err.includes(chuoi), `thiếu «${chuoi}» trong:\n${r.err}`);
}
const dongCuoi = (out) => out.trimEnd().split('\n').at(-1);

// ---------- AC-1: sổ thật, đối chứng dương ----------

test('AC-1 sổ thật trên DB lượt: mã 0, đúng 12 thực thể lõi, dòng tổng kết 0 lệch', DB, () => {
  const r = chay([]);
  assert.equal(r.ma, 0, r.err);
  assert.match(dongCuoi(r.out), /^so-thuc-the: 12 thực thể có định nghĩa máy đọc · (\d+) quan hệ \(2 chỉ kiểm tới bảng\) · 0 lệch$/);
  assert.ok(Number(dongCuoi(r.out).match(/· (\d+) quan hệ/)[1]) >= 12);
  const ids = r.out.match(/^so-thuc-the: thực thể: (.+)$/m)[1].split(', ');
  assert.deepEqual([...ids].sort(), [...LOI].sort());
});

test('AC-1 bản sao không sửa của sổ thật (fixture của mọi ca cấy sai) cũng mã 0', DB, () => {
  const r = chay(['--so', banSao(() => {})]);
  assert.equal(r.ma, 0, r.err);
});

test('AC-1 chiều đỏ: bỏ mục can → mã 1 «can: thiếu thực thể lõi», dòng tổng kết đếm 11', DB, () => {
  const r = chay(['--so', banSao((so) => so.splice(so.findIndex((m) => m.id === 'can'), 1))]);
  do1(r, 'so-thuc-the: can: thiếu thực thể lõi');
  assert.match(dongCuoi(r.out), /^so-thuc-the: 11 thực thể có định nghĩa máy đọc · /);
});

// ---------- AC-2: khuôn mục ----------

// Danh sách trường viết trước theo hợp đồng AC-2; bảng TRUONG_BAT_BUOC của lib phải phủ đủ.
const TRUONG_HOP_DONG = ['thuat_ngu', 'dinh_nghia', 'giu', 'giu.kieu', 'giu.bang', 'giu.khoa', 'giu.ly_do', 'quan_he', 'reso',
  'ly_do_reso', 'adr'];
const CACH = { vang: (o, k) => { delete o[k]; }, rong: (o, k) => { o[k] = ''; } };
const MA_TRAN = TRUONG_BAT_BUOC.flatMap((t) => Object.keys(CACH).map((cach) => ({ ...t, cach })));
let daChayMaTran = 0;

test('AC-2 ma trận trường bắt buộc phủ đủ hợp đồng, mỗi trường × {vắng, rỗng}', () => {
  for (const t of TRUONG_HOP_DONG) assert.ok(TRUONG_BAT_BUOC.some((x) => x.truong === t), `ma trận thiếu trường ${t}`);
  assert.equal(MA_TRAN.length, TRUONG_BAT_BUOC.length * 2);
});

for (const { truong, thuc_the, cach } of MA_TRAN) {
  test(`AC-2/${truong}/${cach}: ${thuc_the} → mã 1 «${thuc_the}: thiếu ${truong}»`, () => {
    const tep = banSao((so) => {
      const m = muc(so, thuc_the);
      const duong = truong.split('.');
      const cha = duong.length === 2 ? m[duong[0]] : m;
      assert.ok(duong.at(-1) in cha, `sổ thật không có ${truong} ở ${thuc_the} — fixture sai`);
      CACH[cach](cha, duong.at(-1));
    });
    do1(chay(['--chi-tinh', '--so', tep]), `so-thuc-the: ${thuc_the}: thiếu ${truong}`);
    daChayMaTran++;
  });
}

test('AC-2 số ca ma trận đã chạy bằng số ô', () => assert.equal(daChayMaTran, MA_TRAN.length));

test('AC-2 kiểu nơi giữ ngoài danh sách → «toa: kiểu bang_khac không cho phép»', () => {
  do1(chay(['--chi-tinh', '--so', banSao((so) => { muc(so, 'toa').giu.kieu = 'bang_khac'; })]),
    'so-thuc-the: toa: kiểu bang_khac không cho phép');
});

test('AC-2 kiểu quan hệ ngoài danh sách → «can.thuoc_toa: kiểu khoa_la không cho phép»', () => {
  do1(chay(['--chi-tinh', '--so', banSao((so) => { qh(so, 'can', 'thuoc_toa').kieu = 'khoa_la'; })]),
    'so-thuc-the: can.thuoc_toa: kiểu khoa_la không cho phép');
});

test('AC-2 id lặp → «tin: id trùng»', () => {
  do1(chay(['--chi-tinh', '--so', banSao((so) => { so.push(structuredClone(muc(so, 'tin'))); })]), 'so-thuc-the: tin: id trùng');
});

test('AC-2 sổ hỏng (không phải danh sách) → mã 2 «không đọc được sổ», không ngăn xếp', () => {
  const tep = join(THU, 'hong.yaml');
  writeFileSync(tep, 'khong: [la danh sach\n');
  const r = chay(['--chi-tinh', '--so', tep]);
  assert.equal(r.ma, 2, r.err);
  assert.match(r.err, /so-thuc-the: không đọc được sổ: /);
  assert.doesNotMatch(r.err, /\n\s+at /);
});

// ---------- AC-3: tham chiếu tới DB ----------

const CA_AC3 = [
  ['bảng của toa không có', (so) => { muc(so, 'toa').giu.bang = 'buildings_khong_co'; },
    'so-thuc-the: toa: bảng buildings_khong_co không có trong DB'],
  ['cột khoá của can không có', (so) => { muc(so, 'can').giu.khoa = 'unit_khoa_sai'; },
    'so-thuc-the: can: cột units.unit_khoa_sai không có'],
  ['khoá của tin là cột có mà không phải khoá', (so) => { muc(so, 'tin').giu.khoa = 'area_id'; },
    'so-thuc-the: tin: sale_offer_records.area_id không phải PRIMARY KEY hay UNIQUE'],
  ['unique index một phần (WHERE) không tính là khoá', (so) => { muc(so, 'khu_vuc').giu.khoa = 'admin_code'; },
    'so-thuc-the: khu_vuc: areas.admin_code không phải PRIMARY KEY hay UNIQUE'],
  ['giá trị lọc của du_an ngoài CHECK', (so) => { muc(so, 'du_an').giu.loc.gia_tri = 'khong_co'; },
    'so-thuc-the: du_an: giá trị lọc khong_co không có trong CHECK của asset_nodes.node_type'],
  ['view của tin không có', (so) => { muc(so, 'tin').giu.view = 'sale_offers_khong_co'; },
    'so-thuc-the: tin: view sale_offers_khong_co không có trong DB'],
  ['tài liệu của snapshot không có', (so) => { muc(so, 'snapshot').giu.tai_lieu = 'collector/docs/KHONG-CO.md'; },
    'so-thuc-the: snapshot: tài liệu collector/docs/KHONG-CO.md không có'],
  ['khoá của snapshot không có trong tài liệu', (so) => { muc(so, 'snapshot').giu.khoa = 'maKhongCo'; },
    'so-thuc-the: snapshot: khoá maKhongCo không có trong collector/docs/DATA-CONTRACT.md'],
];
for (const [ten, sua, chuoi] of CA_AC3) {
  test(`AC-3/${ten} → mã 1`, DB, () => { do1(chay(['--so', banSao(sua)]), chuoi); });
}

// ---------- AC-4: quan hệ ----------

const CA_AC4 = [
  ['khoá ngoại trỏ sai đích (căn «thuộc» dự án)', (so) => { qh(so, 'can', 'thuoc_toa').den = 'du_an'; },
    'so-thuc-the: can.thuoc_toa: units.building_key không có khoá ngoại tới asset_nodes.id'],
  ['đích không có trong sổ', (so) => { qh(so, 'can', 'thuoc_toa').den = 'thuc_the_khong_co'; },
    'so-thuc-the: can.thuoc_toa: đích thuc_the_khong_co không có trong sổ'],
  ['cột qua không có', (so) => { qh(so, 'can', 'thuoc_toa').qua = 'units.cot_khong_co'; },
    'so-thuc-the: can.thuoc_toa: cột units.cot_khong_co không có'],
  ['cột mảng khai là khoá ngoại', (so) => { qh(so, 'du_an', 'phu_khu_vuc').kieu = 'khoa_ngoai'; },
    'so-thuc-the: du_an.phu_khu_vuc: asset_nodes.area_ids không có khoá ngoại tới areas.id'],
  ['quan hệ mảng trên cột không phải mảng', (so) => { qh(so, 'can', 'thuoc_toa').kieu = 'mang_khoa'; },
    'so-thuc-the: can.thuoc_toa: units.building_key không phải cột mảng'],
];
for (const [ten, sua, chuoi] of CA_AC4) {
  test(`AC-4/${ten} → mã 1`, DB, () => { do1(chay(['--so', banSao(sua)]), chuoi); });
}

test('AC-4 khoá ngoại tới đúng bảng mà khác cột khoá của đích → mã 1 (bảng thử trong DB lượt)', DB, async () => {
  const bang = `so_thuc_the_thu_${process.pid}`;
  const c = new pg.Client({ connectionString: DB_URL });
  await c.connect();
  try {
    await c.query(`CREATE TABLE ${bang} (ref_upi text REFERENCES buildings(upi), ref_key text REFERENCES buildings(building_key))`);
    const them = (ten, cot) => (so) => muc(so, 'can').quan_he.push({ ten, den: 'toa', kieu: 'khoa_ngoai', qua: `${bang}.${cot}` });
    // Đối chứng dương cùng bảng thử: cột trỏ đúng khoá của đích → mã 0.
    assert.equal(chay(['--so', banSao(them('thu_dung_cot', 'ref_key'))]).ma, 0);
    do1(chay(['--so', banSao(them('thu_khac_cot', 'ref_upi'))]),
      `so-thuc-the: can.thu_khac_cot: ${bang}.ref_upi không có khoá ngoại tới buildings.building_key`);
  } finally {
    await c.query(`DROP TABLE IF EXISTS ${bang}`);
    await c.end();
  }
});

test('AC-4 giới hạn ghim (Known limits): toà «thuộc» dự án thay phân khu vẫn mã 0, đếm trong «chỉ kiểm tới bảng»', DB, () => {
  const r = chay(['--so', banSao((so) => { qh(so, 'toa', 'thuoc_vung').den = 'du_an'; })]);
  assert.equal(r.ma, 0, r.err);
  assert.match(dongCuoi(r.out), /\(2 chỉ kiểm tới bảng\) · 0 lệch$/);
});

// ---------- AC-5: tham chiếu văn bản (CONTEXT.md, RESO, ADR, trục phát biểu) ----------

const CA_AC5 = [
  ['thuật ngữ không có', (so) => { muc(so, 'toa').thuat_ngu = 'Toà cao ốc'; },
    'so-thuc-the: toa: thuật ngữ «Toà cao ốc» không có trong CONTEXT.md'],
  ['RESO lệch khối thuật ngữ', (so) => { muc(so, 'can').reso = 'Office'; },
    'so-thuc-the: can: RESO Office không có trong dòng RESO của «Căn»'],
  ['RESO là chuỗi con, không nguyên từ', (so) => { muc(so, 'can').reso = 'Property'; },
    'so-thuc-the: can: RESO Property không có trong dòng RESO của «Căn»'],
  ['ADR không có tệp', (so) => { muc(so, 'anh').adr.push('ADR-0099'); },
    'so-thuc-the: anh: ADR-0099 không có tệp trong docs/adr'],
  ['trường phát biểu ngoài trục', (so) => { qh(so, 'to_chuc', 'phat_trien').qua = 'khong_co_truong'; },
    'so-thuc-the: to_chuc.phat_trien: trường khong_co_truong không có trong trục assertion_field'],
];
for (const [ten, sua, chuoi] of CA_AC5) {
  test(`AC-5/${ten} → mã 1 với --chi-tinh`, () => do1(chay(['--chi-tinh', '--so', banSao(sua)]), chuoi));
  test(`AC-5/${ten} → mã 1 trên DB lượt`, DB, () => { do1(chay(['--so', banSao(sua)]), chuoi); });
}

test('AC-5 bộ đọc nhãn lấy đủ mọi dòng **…**: của CONTEXT.md (đếm độc lập)', () => {
  const van = readFileSync(join(GOC, 'CONTEXT.md'), 'utf8');
  const doc = docNhan(van);
  // Đếm riêng không dùng biểu thức của lib: phần đầu dòng tới «**:», cắt theo «**», lấy các đoạn lẻ trừ dấu nối « / ».
  const demRieng = new Set();
  for (const l of van.split(/\r?\n/)) {
    if (!l.startsWith('**') || l.indexOf('**:') < 3) continue;
    const dau = l.slice(0, l.indexOf('**:') + 2).split('**');
    for (let k = 1; k < dau.length; k += 2) demRieng.add(dau[k]);
  }
  assert.deepEqual([...doc.keys()].sort(), [...demRieng].sort());
  assert.ok(doc.has('Tổ chức') && doc.has('Tòa nhà') && doc.has('Bật lại nguồn') && doc.size > 100);
});

// ---------- AC-6: rào DB ----------

const envKhong = (...bo) => Object.fromEntries(Object.entries(process.env).filter(([k]) => !bo.includes(k)));
// DB chết có chủ ý (cổng 1): không cần tài khoản, lời nối luôn bị từ chối.
const URL_DONG = 'postgres://127.0.0.1:1/oneinvest_suite_dong';

test('AC-6 DB không nối được → mã 2 «không kiểm được DB», không có «0 lệch»', () => {
  const r = chay([], { ...process.env, DATABASE_URL: URL_DONG });
  assert.equal(r.ma, 2, r.out + r.err);
  assert.match(r.err, /không kiểm được DB/);
  assert.doesNotMatch(r.out, /0 lệch/);
});

test('AC-6 DATABASE_URL vắng (PGHOST, PGDATABASE cũng vắng) → mã 2 «thiếu DATABASE_URL», không rơi về DB mặc định', () => {
  const r = chay([], envKhong('DATABASE_URL', 'PGHOST', 'PGDATABASE', 'PGPORT', 'PGUSER'));
  assert.equal(r.ma, 2, r.out + r.err);
  assert.match(r.err, /so-thuc-the: thiếu DATABASE_URL — không kiểm được DB/);
  assert.doesNotMatch(r.out, /0 lệch/);
});

test('AC-6 DB nối được mà tên bị rào (ngoài CI) → mã 2 «từ chối DB oneinvest_may_thu_thu…»', DB, async () => {
  const ten = `oneinvest_may_thu_thu_${process.pid}`;
  const c = new pg.Client({ connectionString: DB_URL });
  await c.connect();
  try {
    await c.query(`DROP DATABASE IF EXISTS ${ten}`);
    await c.query(`CREATE DATABASE ${ten}`);
    const url = new URL(DB_URL);
    url.pathname = `/${ten}`;
    const r = chay([], { ...envKhong('CI'), DATABASE_URL: url.toString() });
    assert.equal(r.ma, 2, r.out + r.err);
    assert.match(r.err, new RegExp(`so-thuc-the: từ chối DB ${ten}`));
    assert.doesNotMatch(r.out, /0 lệch/);
  } finally {
    await c.query(`DROP DATABASE IF EXISTS ${ten} WITH (FORCE)`);
    await c.end();
  }
});

test('AC-6 rào theo tên: DB chung, bản chép máy thu bị từ chối ngoài CI; DB thử và CI được nhận', () => {
  assert.equal(dbDuocPhep('oneinvest', undefined), false);
  assert.equal(dbDuocPhep('oneinvest_may_thu', undefined), false);
  assert.equal(dbDuocPhep('oneinvest_suite_', undefined), false);
  assert.equal(dbDuocPhep('oneinvest_suite_so_thuc_the', undefined), true);
  assert.equal(dbDuocPhep('oneinvest', 'true'), true);
});

test('AC-6 --chi-tinh với DB không nối được → mã 0, in «chưa kiểm DB»', () => {
  const r = chay(['--chi-tinh'], { ...process.env, DATABASE_URL: URL_DONG });
  assert.equal(r.ma, 0, r.err);
  assert.match(dongCuoi(r.out), /· 0 lệch · chưa kiểm DB$/);
});

test('AC-6 đối chứng dương: DB lượt (oneinvest_suite_* hay CI) → mã 0', DB, () => {
  assert.equal(chay([]).ma, 0);
});

// ---------- AC-8: khối «Tổ chức» trong CONTEXT.md (hàm thuần trên diff dựng từ CONTEXT.md thật) ----------

/** Diff -U0 tương đương lần thêm khối «Tổ chức» của hàng, dựng từ CONTEXT.md đang có (không phụ thuộc nhánh chính). */
function diffKhoi() {
  const dong = readFileSync(join(GOC, 'CONTEXT.md'), 'utf8').split('\n');
  const i = dong.findIndex((l) => l.startsWith('**Tổ chức**:'));
  assert.ok(i >= 0, 'CONTEXT.md chưa có khối «Tổ chức»');
  let j = i;
  while (dong[j + 1].trim() !== '') j++;
  const khoi = dong.slice(i, j + 1);
  return { i, khoi, diff: `@@ -${i},0 +${i + 1},${khoi.length + 1} @@\n${khoi.map((l) => `+${l}`).join('\n')}\n+\n` };
}

test('AC-8 khối «Tổ chức» của CONTEXT.md đạt: chỉ thêm, liền một khối, đủ Code, RESO BuilderName, _Avoid_, builder_name', () => {
  assert.deepEqual(kiemKhoiToChuc(diffKhoi().diff), []);
});

test('AC-8 chiều đỏ: khối thiếu _Avoid_ → «thiếu _Avoid_»', () => {
  const { diff } = diffKhoi();
  assert.ok(kiemKhoiToChuc(diff.split('\n').filter((l) => !l.startsWith('+_Avoid_')).join('\n')).includes('thiếu _Avoid_'));
});

test('AC-8 chiều đỏ: dòng RESO mất BuilderName → «thiếu dòng RESO có BuilderName»', () => {
  const { diff } = diffKhoi();
  const mat = diff.split('\n').map((l) => (l.includes('RESO:') ? l.replaceAll('BuilderName', 'Builder') : l)).join('\n');
  assert.notEqual(mat, diff);
  assert.ok(kiemKhoiToChuc(mat).includes('thiếu dòng RESO có BuilderName'));
});

test('AC-8 chiều đỏ: thêm một dòng vào khối «Danh bạ người» → «dòng thêm ngoài khối Tổ chức»', () => {
  const { i, diff } = diffKhoi();
  const loi = kiemKhoiToChuc(`@@ -${i - 3},0 +${i - 2},1 @@\n+- Ghi chú: thêm vào khối Danh bạ người\n${diff}`);
  assert.ok(loi.some((l) => l.startsWith('dòng thêm ngoài khối Tổ chức')), loi.join('\n'));
});

test('AC-8 chiều đỏ: xoá một dòng → «có dòng bị xoá hay sửa»', () => {
  const loi = kiemKhoiToChuc(`@@ -10,1 +9,0 @@\n-dòng cũ\n${diffKhoi().diff}`);
  assert.ok(loi.some((l) => l.startsWith('có dòng bị xoá hay sửa')), loi.join('\n'));
});

test('AC-8 chiều đỏ: hai khối, không khối → «khối Tổ chức thêm 2 lần», «… 0 lần»', () => {
  const { diff } = diffKhoi();
  const hai = diff + diff.replace(/^@@ -(\d+),0 \+(\d+),/, (_, a, b) => `@@ -${Number(a) + 50},0 +${Number(b) + 60},`);
  assert.ok(kiemKhoiToChuc(hai).includes('khối Tổ chức thêm 2 lần'));
  assert.ok(kiemKhoiToChuc('').includes('khối Tổ chức thêm 0 lần'));
});

// ---------- AC-10: phạm vi tệp (hàm thuần trên danh sách tệp của nhánh) ----------

// Tên tệp của ca thuần: ca chỉ so tên với CHO_PHEP, không đọc tệp nào. Viết thành một khối chữ nhiều dòng vì bộ quét vùng
// phủ của bộ pipeline (S4V-AC-5) tính mọi chuỗi một dòng là đường trong kho thành tệp bộ này nạp, trong khi các tên ngoài
// pipeline/ ở đây chỉ là dữ liệu của ca.
const TEP_NHANH = `
  CONTEXT.md LO-TRINH.html PRODUCT-MAP.md _acceptance/config.yaml _acceptance/so-thuc-the/contract.md
  docs/superpowers/plans/2026-12-16-so-thuc-the.md docs/superpowers/specs/2026-12-16-so-thuc-the-design.md
  pipeline/package.json pipeline/so-thuc-the/kiem.mjs pipeline/so-thuc-the/so-thuc-the.yaml pipeline/test-nua.json
`.trim().split(/\s+/);

test('AC-10 danh sách tệp của nhánh đạt', () => assert.deepEqual(kiemPhamVi(TEP_NHANH), []));

test('AC-10 chiều đỏ: migration mới → «tệp ngoài phạm vi: db/migrations/173_x.sql»', () => {
  assert.ok(kiemPhamVi([...TEP_NHANH, 'db/migrations/173_x.sql']).includes('tệp ngoài phạm vi: db/migrations/173_x.sql'));
});

test('AC-10 chiều đỏ: mã sinh từ sổ, kể cả trong vùng của hàng → đỏ nêu tệp', () => {
  const loi = kiemPhamVi([...TEP_NHANH, 'app/src/lib/so-thuc-the.generated.ts', 'pipeline/so-thuc-the/kieu.d.ts']);
  assert.ok(loi.includes('tệp ngoài phạm vi: app/src/lib/so-thuc-the.generated.ts'));
  assert.ok(loi.includes('tệp kiểu hay mã sinh: app/src/lib/so-thuc-the.generated.ts'));
  assert.ok(loi.includes('tệp kiểu hay mã sinh: pipeline/so-thuc-the/kieu.d.ts'));
});
