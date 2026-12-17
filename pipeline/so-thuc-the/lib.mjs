// lib.mjs — hàm thuần của lệnh kiểm sổ thực thể (hàng BT2 «sổ thực thể»).
// Sổ (`so-thuc-the.yaml`) chỉ được KIỂM: đối chiếu với DB dựng từ migration, CONTEXT.md, docs/adr và trục
// `assertion_field` của pipeline/mappings.yaml. Không sinh kiểu, migration hay tài liệu (luật 11).
// Mỗi hàm kiểm trả mảng dòng lệch dạng `<id thực thể>[.<quan hệ>]: <điều sai>`; vỏ `kiem.mjs` thêm tiền tố.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import YAML from 'yaml';

export const GOC = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const SO_THAT = join(dirname(fileURLToPath(import.meta.url)), 'so-thuc-the.yaml');

// Mười hai thực thể lõi của câu giao BT2. Thiếu một cái là đỏ; thêm thực thể ngoài danh sách không cần sửa hằng này.
export const LOI = ['nguon', 'snapshot', 'tin', 'can', 'toa', 'phan_khu', 'du_an', 'khu_vuc', 'nguoi', 'to_chuc', 'anh', 'phat_bieu'];
export const KIEU_GIU = ['bang', 'tep', 'phat_bieu'];
export const KIEU_QUAN_HE = ['khoa_ngoai', 'ma_nguon', 'khoa_van_ban', 'mang_khoa', 'phat_bieu', 'tep'];
// Kiểu quan hệ đi qua một cột DB (`qua` = bảng.cột) — phần DB kiểm cột có mặt.
const KIEU_QUA_COT = ['khoa_ngoai', 'ma_nguon', 'khoa_van_ban', 'mang_khoa'];

// Bảng trường bắt buộc, viết trước cho ma trận cấy sai của test (AC-2): mỗi dòng là một trường, thực thể của sổ thật
// có trường ấy, và điều kiện khi trường chỉ bắt buộc với một kiểu nơi giữ. Bộ kiểm dưới viết tay, không đọc bảng này.
export const TRUONG_BAT_BUOC = [
  { truong: 'thuat_ngu', thuc_the: 'toa' },
  { truong: 'dinh_nghia', thuc_the: 'toa' },
  { truong: 'giu', thuc_the: 'toa' },
  { truong: 'giu.kieu', thuc_the: 'toa' },
  { truong: 'giu.bang', thuc_the: 'toa', khi: 'giu.kieu = bang' },
  { truong: 'giu.khoa', thuc_the: 'toa', khi: 'giu.kieu ≠ phat_bieu' },
  { truong: 'giu.tai_lieu', thuc_the: 'snapshot', khi: 'giu.kieu = tep' },
  { truong: 'giu.truong', thuc_the: 'to_chuc', khi: 'giu.kieu = phat_bieu' },
  { truong: 'giu.ly_do', thuc_the: 'to_chuc', khi: 'giu.kieu = phat_bieu (không có khoá thì nói vì sao)' },
  { truong: 'quan_he', thuc_the: 'toa' },
  { truong: 'reso', thuc_the: 'toa' },
  { truong: 'ly_do_reso', thuc_the: 'snapshot', khi: 'reso: null' },
  { truong: 'adr', thuc_the: 'toa' },
];

export class LoiSo extends Error {}

/** Đọc sổ YAML; ném LoiSo khi tệp vắng, YAML hỏng hay không phải danh sách mục. */
export function docSo(tep) {
  let van;
  try {
    van = readFileSync(tep, 'utf8');
  } catch (e) {
    throw new LoiSo(`không đọc được tệp ${tep}: ${e.code ?? e.message}`);
  }
  let so;
  try {
    so = YAML.parse(van);
  } catch (e) {
    throw new LoiSo(`YAML hỏng ở ${tep}: ${e.message.split('\n')[0]}`);
  }
  if (!Array.isArray(so) || so.some((m) => !m || typeof m !== 'object' || Array.isArray(m))) {
    throw new LoiSo(`${tep} phải là một danh sách mục`);
  }
  return so;
}

const rong = (v) => v === undefined || v === null || (typeof v === 'string' && v.trim() === '');
const chuoi = (v) => typeof v === 'string' && v.trim() !== '';

// Dòng mở khối thuật ngữ: một hay nhiều nhãn in đậm nối bằng « / », rồi dấu hai chấm (`**A**:`, `**A** / **B**:`).
const DONG_NHAN = /^(\*\*[^*]+\*\*(?:\s*\/\s*\*\*[^*]+\*\*)*):/;

/** Nhãn in đậm của CONTEXT.md → khối thuật ngữ (từ dòng nhãn tới dòng trống kế). Nhãn lặp giữ khối đầu. */
export function docNhan(van) {
  const dong = van.split(/\r?\n/);
  const nhan = new Map();
  for (let i = 0; i < dong.length; i++) {
    const m = dong[i].match(DONG_NHAN);
    if (!m) continue;
    let j = i;
    while (j + 1 < dong.length && dong[j + 1].trim() !== '' && !DONG_NHAN.test(dong[j + 1])) j++;
    const khoi = dong.slice(i, j + 1).join('\n');
    for (const [, ten] of m[1].matchAll(/\*\*([^*]+)\*\*/g)) if (!nhan.has(ten)) nhan.set(ten, khoi);
  }
  return nhan;
}

/** Phần sau `RESO:` trên dòng đầu tiên của khối có nó; null khi khối không có dòng RESO. */
export function dongReso(khoi) {
  for (const d of khoi.split('\n')) {
    const i = d.indexOf('RESO:');
    if (i >= 0) return d.slice(i + 'RESO:'.length).trim();
  }
  return null;
}

/** So nguyên từ: `ten` khớp khi không đứng kề chữ, số hay gạch dưới (Property không khớp UniversalPropertySubId). */
export function coNguyenTu(dong, ten) {
  const thoat = ten.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(^|[^A-Za-z0-9_])${thoat}([^A-Za-z0-9_]|$)`).test(dong);
}

/** Mã trường của trục `enums.assertion_field` trong pipeline/mappings.yaml. */
export function docTrucPhatBieu(goc = GOC) {
  const m = YAML.parse(readFileSync(join(goc, 'pipeline', 'mappings.yaml'), 'utf8'));
  const gt = m?.enums?.assertion_field?.values;
  if (!Array.isArray(gt) || gt.length === 0) throw new LoiSo('pipeline/mappings.yaml không có trục enums.assertion_field');
  return new Set(gt.map((v) => v.code));
}

const tenQuanHe = (id, q, i) => `${id}.${chuoi(q?.ten) ? q.ten : `quan_he[${i}]`}`;

/** Đếm mọi quan hệ khai trong sổ. */
export const demQuanHe = (so) => so.reduce((n, m) => n + (Array.isArray(m.quan_he) ? m.quan_he.length : 0), 0);

/** Quan hệ khoá ngoại tới thực thể giữ chung bảng có lọc (dự án, phân khu): DB chỉ kiểm được tới bảng (Known limits). */
export function demChiToiBang(so) {
  const theoId = new Map(so.map((m) => [m.id, m]));
  let n = 0;
  for (const m of so) for (const q of Array.isArray(m.quan_he) ? m.quan_he : []) {
    if (q?.kieu === 'khoa_ngoai' && theoId.get(q.den)?.giu?.loc) n++;
  }
  return n;
}

/**
 * Phần không cần DB: khuôn mục, id, thực thể lõi, thuật ngữ, RESO, ADR, đích quan hệ, trường phát biểu, tài liệu tệp.
 * @param {object[]} so  sổ đã đọc
 * @param {{goc?: string, context?: string}} [tuy]  goc = gốc kho; context = chữ CONTEXT.md (mặc định đọc từ gốc)
 * @returns {string[]} dòng lệch
 */
export function kiemTinh(so, tuy = {}) {
  const goc = tuy.goc ?? GOC;
  const nhan = docNhan(tuy.context ?? readFileSync(join(goc, 'CONTEXT.md'), 'utf8'));
  const truc = docTrucPhatBieu(goc);
  const tepAdr = readdirSync(join(goc, 'docs', 'adr'));
  const loi = [];

  const ids = so.map((m) => m.id);
  const daBaoTrung = new Set();
  so.forEach((m, i) => {
    if (!chuoi(m.id)) { loi.push(`mục[${i}]: thiếu id`); return; }
    if (!/^[a-z][a-z0-9_]*$/.test(m.id)) loi.push(`${m.id}: id phải là chữ thường ASCII, số, gạch dưới`);
    if (ids.indexOf(m.id) !== i && !daBaoTrung.has(m.id)) { loi.push(`${m.id}: id trùng`); daBaoTrung.add(m.id); }
  });
  for (const id of LOI) if (!ids.includes(id)) loi.push(`${id}: thiếu thực thể lõi`);
  const coId = new Set(ids.filter(chuoi));
  const theoId = new Map(so.filter((m) => chuoi(m.id)).map((m) => [m.id, m]));

  for (const m of so) {
    if (!chuoi(m.id)) continue;
    const id = m.id;
    const thieu = (t) => loi.push(`${id}: thiếu ${t}`);

    // Thuật ngữ và RESO — sổ trỏ nhãn của CONTEXT.md, không chép nghĩa.
    if (!chuoi(m.thuat_ngu)) thieu('thuat_ngu');
    else if (!nhan.has(m.thuat_ngu)) loi.push(`${id}: thuật ngữ «${m.thuat_ngu}» không có trong CONTEXT.md`);
    if (!chuoi(m.dinh_nghia)) thieu('dinh_nghia');

    if (!('reso' in m) || (m.reso !== null && !chuoi(m.reso))) thieu('reso');
    else if (m.reso === null) {
      if (!chuoi(m.ly_do_reso)) thieu('ly_do_reso');
    } else if (chuoi(m.thuat_ngu) && nhan.has(m.thuat_ngu)) {
      const dong = dongReso(nhan.get(m.thuat_ngu));
      if (dong === null) loi.push(`${id}: khối «${m.thuat_ngu}» không có dòng RESO`);
      else if (!coNguyenTu(dong, m.reso)) loi.push(`${id}: RESO ${m.reso} không có trong dòng RESO của «${m.thuat_ngu}»`);
    }

    // ADR căn cứ — mỗi mã trỏ một tệp docs/adr/<số>-*.md.
    if (!Array.isArray(m.adr) || m.adr.length === 0 || m.adr.some(rong)) thieu('adr');
    else for (const a of m.adr) {
      const so4 = String(a).match(/^ADR-(\d{4})$/)?.[1];
      if (!so4 || !tepAdr.some((t) => t.startsWith(`${so4}-`) && t.endsWith('.md'))) loi.push(`${id}: ${a} không có tệp trong docs/adr`);
    }

    // Nơi giữ.
    const g = m.giu;
    if (!g || typeof g !== 'object' || Array.isArray(g)) thieu('giu');
    else if (!chuoi(g.kieu)) thieu('giu.kieu');
    else if (!KIEU_GIU.includes(g.kieu)) loi.push(`${id}: kiểu ${g.kieu} không cho phép`);
    else if (g.kieu === 'bang') {
      if (!chuoi(g.bang)) thieu('giu.bang');
      if (!chuoi(g.khoa)) thieu('giu.khoa');
      if (g.loc !== undefined && g.loc !== null && (!chuoi(g.loc?.cot) || !chuoi(g.loc?.gia_tri))) thieu('giu.loc.cot hay giu.loc.gia_tri');
    } else if (g.kieu === 'tep') {
      if (!chuoi(g.tai_lieu)) thieu('giu.tai_lieu');
      if (!chuoi(g.khoa)) thieu('giu.khoa');
      if (chuoi(g.tai_lieu)) {
        const duong = join(goc, g.tai_lieu);
        if (!existsSync(duong)) loi.push(`${id}: tài liệu ${g.tai_lieu} không có`);
        else if (chuoi(g.khoa) && !readFileSync(duong, 'utf8').includes(g.khoa)) loi.push(`${id}: khoá ${g.khoa} không có trong ${g.tai_lieu}`);
      }
    } else {
      // phat_bieu: chưa có khoá riêng — phải nói vì sao, và trường phải nằm trong trục assertion_field.
      if (!chuoi(g.truong)) thieu('giu.truong');
      else if (!truc.has(g.truong)) loi.push(`${id}: trường ${g.truong} không có trong trục assertion_field`);
      if (!chuoi(g.ly_do)) thieu('giu.ly_do');
    }

    // Quan hệ — khai ở phía «nhiều»; danh sách rỗng hợp lệ (nguồn là gốc, không trỏ đi đâu).
    if (!Array.isArray(m.quan_he)) { thieu('quan_he'); continue; }
    const tenDaCo = new Set();
    m.quan_he.forEach((q, i) => {
      const ten = tenQuanHe(id, q, i);
      if (!q || typeof q !== 'object') { loi.push(`${ten}: quan hệ phải là một mục`); return; }
      for (const t of ['ten', 'den', 'kieu', 'qua']) if (!chuoi(q[t])) loi.push(`${ten}: thiếu ${t}`);
      if (chuoi(q.ten)) {
        if (tenDaCo.has(q.ten)) loi.push(`${ten}: tên quan hệ trùng`);
        tenDaCo.add(q.ten);
      }
      if (chuoi(q.den) && !coId.has(q.den)) loi.push(`${ten}: đích ${q.den} không có trong sổ`);
      if (!chuoi(q.kieu)) return;
      if (!KIEU_QUAN_HE.includes(q.kieu)) { loi.push(`${ten}: kiểu ${q.kieu} không cho phép`); return; }
      if (!chuoi(q.qua)) return;
      if (q.kieu === 'phat_bieu') {
        if (!truc.has(q.qua)) loi.push(`${ten}: trường ${q.qua} không có trong trục assertion_field`);
      } else if (q.kieu === 'tep') {
        if (g?.kieu !== 'tep') loi.push(`${ten}: quan hệ tệp chỉ khai được trên thực thể giữ ở tệp`);
        else if (chuoi(g.tai_lieu) && existsSync(join(goc, g.tai_lieu))
          && !readFileSync(join(goc, g.tai_lieu), 'utf8').includes(`"${q.qua}"`)) {
          loi.push(`${ten}: trường ${q.qua} không có trong ${g.tai_lieu}`);
        }
      } else {
        if (!/^[a-z_][a-z0-9_]*\.[a-z_][a-z0-9_]*$/.test(q.qua)) loi.push(`${ten}: qua ${q.qua} phải là bảng.cột`);
        if (q.kieu === 'khoa_ngoai' && chuoi(q.den) && coId.has(q.den) && theoId.get(q.den)?.giu?.kieu !== 'bang') {
          loi.push(`${ten}: đích ${q.den} không giữ ở bảng, không khai được khoá ngoại`);
        }
      }
    });
  }
  return loi;
}

/** Đọc danh mục lược đồ `public` một lần (chỉ đọc). */
export async function docLuocDo(client) {
  const bang = new Map(); // tên → relkind
  for (const r of (await client.query(`
      SELECT c.relname, c.relkind FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public' AND c.relkind IN ('r', 'p', 'v', 'm')`)).rows) bang.set(r.relname, r.relkind);
  const cot = new Map(); // bảng.cột → data_type
  for (const r of (await client.query(`
      SELECT table_name, column_name, data_type FROM information_schema.columns WHERE table_schema = 'public'`)).rows) {
    cot.set(`${r.table_name}.${r.column_name}`, r.data_type);
  }
  // Khoá một cột: PRIMARY KEY, UNIQUE, hay unique index không vị từ, không biểu thức.
  const khoa = new Set();
  for (const r of (await client.query(`
      SELECT cl.relname AS bang, a.attname AS cot
      FROM pg_constraint c JOIN pg_class cl ON cl.oid = c.conrelid JOIN pg_namespace n ON n.oid = cl.relnamespace
      JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = c.conkey[1]
      WHERE n.nspname = 'public' AND c.contype IN ('p', 'u') AND cardinality(c.conkey) = 1
      UNION
      SELECT cl.relname, a.attname
      FROM pg_index i JOIN pg_class cl ON cl.oid = i.indrelid JOIN pg_namespace n ON n.oid = cl.relnamespace
      JOIN pg_attribute a ON a.attrelid = i.indrelid AND a.attnum = i.indkey[0]
      WHERE n.nspname = 'public' AND i.indisunique AND i.indnatts = 1 AND i.indpred IS NULL AND i.indexprs IS NULL`)).rows) {
    khoa.add(`${r.bang}.${r.cot}`);
  }
  // Khoá ngoại một cột: bảng.cột → [bảng đích.cột đích].
  const khoaNgoai = new Map();
  for (const r of (await client.query(`
      SELECT cl.relname AS bang, a.attname AS cot, cf.relname AS den_bang, af.attname AS den_cot
      FROM pg_constraint c JOIN pg_class cl ON cl.oid = c.conrelid JOIN pg_namespace n ON n.oid = cl.relnamespace
      JOIN pg_class cf ON cf.oid = c.confrelid
      JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = c.conkey[1]
      JOIN pg_attribute af ON af.attrelid = c.confrelid AND af.attnum = c.confkey[1]
      WHERE n.nspname = 'public' AND c.contype = 'f' AND cardinality(c.conkey) = 1`)).rows) {
    const k = `${r.bang}.${r.cot}`;
    if (!khoaNgoai.has(k)) khoaNgoai.set(k, []);
    khoaNgoai.get(k).push(`${r.den_bang}.${r.den_cot}`);
  }
  // Định nghĩa CHECK theo cột.
  const kiemTra = new Map();
  for (const r of (await client.query(`
      SELECT cl.relname AS bang, a.attname AS cot, pg_get_constraintdef(c.oid) AS dn
      FROM pg_constraint c JOIN pg_class cl ON cl.oid = c.conrelid JOIN pg_namespace n ON n.oid = cl.relnamespace
      JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = ANY (c.conkey)
      WHERE n.nspname = 'public' AND c.contype = 'c'`)).rows) {
    const k = `${r.bang}.${r.cot}`;
    if (!kiemTra.has(k)) kiemTra.set(k, []);
    kiemTra.get(k).push(r.dn);
  }
  return { bang, cot, khoa, khoaNgoai, kiemTra };
}

const laBang = (ld, b) => ld.bang.get(b) === 'r' || ld.bang.get(b) === 'p';

/**
 * Phần DB: bảng, view, cột khoá là PRIMARY KEY hay UNIQUE, giá trị lọc trong CHECK, cột `qua` có, khoá ngoại từ đúng cột tới
 * bảng giữ và khoá của thực thể đích, cột mảng. Chỉ đọc. Mục hay quan hệ sai khuôn đã bị phần tĩnh bắt thì bỏ qua ở đây.
 * @returns {Promise<string[]>} dòng lệch
 */
export async function kiemDb(so, client) {
  const ld = await docLuocDo(client);
  const loi = [];
  const theoId = new Map(so.filter((m) => chuoi(m.id)).map((m) => [m.id, m]));

  for (const m of so) {
    if (!chuoi(m.id)) continue;
    const id = m.id;
    const g = m.giu;
    if (g?.kieu === 'bang' && chuoi(g.bang)) {
      if (!laBang(ld, g.bang)) loi.push(`${id}: bảng ${g.bang} không có trong DB`);
      else {
        if (chuoi(g.khoa)) {
          if (!ld.cot.has(`${g.bang}.${g.khoa}`)) loi.push(`${id}: cột ${g.bang}.${g.khoa} không có`);
          else if (!ld.khoa.has(`${g.bang}.${g.khoa}`)) loi.push(`${id}: ${g.bang}.${g.khoa} không phải PRIMARY KEY hay UNIQUE`);
        }
        if (chuoi(g.loc?.cot) && chuoi(g.loc?.gia_tri)) {
          const k = `${g.bang}.${g.loc.cot}`;
          if (!ld.cot.has(k)) loi.push(`${id}: cột ${k} không có`);
          else if (!(ld.kiemTra.get(k) ?? []).some((dn) => dn.includes(`'${g.loc.gia_tri}'`))) {
            loi.push(`${id}: giá trị lọc ${g.loc.gia_tri} không có trong CHECK của ${k}`);
          }
        }
      }
      if (chuoi(g.view) && ld.bang.get(g.view) !== 'v') loi.push(`${id}: view ${g.view} không có trong DB`);
    }

    for (const [i, q] of (Array.isArray(m.quan_he) ? m.quan_he : []).entries()) {
      if (!q || !KIEU_QUA_COT.includes(q.kieu) || !/^[a-z_][a-z0-9_]*\.[a-z_][a-z0-9_]*$/.test(q.qua ?? '')) continue;
      const ten = tenQuanHe(id, q, i);
      const [b] = q.qua.split('.');
      if (!ld.bang.has(b)) { loi.push(`${ten}: bảng ${b} không có trong DB`); continue; }
      if (!ld.cot.has(q.qua)) { loi.push(`${ten}: cột ${q.qua} không có`); continue; }
      if (q.kieu === 'mang_khoa' && ld.cot.get(q.qua) !== 'ARRAY') loi.push(`${ten}: ${q.qua} không phải cột mảng`);
      if (q.kieu === 'khoa_ngoai') {
        const dich = theoId.get(q.den);
        if (dich?.giu?.kieu !== 'bang' || !chuoi(dich.giu.bang) || !chuoi(dich.giu.khoa)) continue; // phần tĩnh đã báo
        const can = `${dich.giu.bang}.${dich.giu.khoa}`;
        if (!(ld.khoaNgoai.get(q.qua) ?? []).includes(can)) loi.push(`${ten}: ${q.qua} không có khoá ngoại tới ${can}`);
      }
    }
  }
  return loi;
}

/** Rào DB: chỉ DB thử của lượt `oneinvest_suite_*`, hay mọi tên khi chạy trong CI (CI dựng DB từ migration). */
export const dbDuocPhep = (ten, ci) => ci === 'true' || /^oneinvest_suite_[a-z0-9_]+$/.test(ten ?? '');
