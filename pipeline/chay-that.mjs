// chay-that.mjs — suite pipeline_that (hồ sơ db-thu-tach-khoi-cum-that AC-3): chạy ĐÚNG các ca pipeline của
// scripts/ci-bo-qua.json (ca cần dữ liệu thật), không ca nào khác, trên DB mà db-thu.sh --chay trỏ sẵn (bản chép dữ liệu thật).
// Mỗi ca một --test-name-pattern khớp nguyên tên; chỉ nạp các tệp có ca trong danh sách. Mục lệch (tệp vắng, tên ca không còn,
// ca bị cấm) → thoát 2 gọi tên mục, không bỏ qua lặng.
//
// Chia phần (hồ sơ pipeline-that-chia-phan, HT72): trên máy phát triển, khi DATABASE_URL là DB lượt do db-thu.sh dựng cho bộ này
// (biến DB_THU_DB), ca chạy theo hàng đợi trên tối đa ba thợ, mỗi thợ một DB lượt riêng. Đơn vị: mỗi ca nặng (CA_NANG) một đơn vị,
// ca còn lại gộp theo tệp; nặng trước. Thợ phụ mở lần lượt bằng `db-thu.sh oneinvest_suite_pipeline_that_p<i> --chay … --giu-db`,
// chỉ khi cụm còn dưới TRAN_DB DB pipeline_that và đĩa máy ảo trừ một bản còn ít nhất SAN_GB. Máy thu, CI hay DB khác: một thợ,
// đúng lời gọi node --test như trước. Mọi đường đều đối chiếu tên ca: ca không có dòng kết quả, hay tự bỏ qua, là đỏ.
//   node chay-that.mjs              chạy
//   node chay-that.mjs --liet       in tệp và mẫu tên, không chạy
//   node chay-that.mjs --danh-sach <json> --goc <thư mục>   (chỉ để test) danh sách và gốc khác
//   node chay-that.mjs --giu-db <pid>        (nội bộ) in URL của DB lượt rồi đứng giữ nó tới khi tiến trình <pid> mất
//   node chay-that.mjs --canh <pid> -- <lệnh…>   (nội bộ) chạy lệnh trong nhóm tiến trình riêng, giết cả nhóm khi <pid> mất
//   node chay-that.mjs --so-tho | --liet-don-vi   (chỉ để test) in số thợ sẽ dùng, hoặc các đơn vị, rồi thoát
// Biến chỉ để test: CHAY_THAT_NODE (node chạy ca), CHAY_THAT_SO_THO (số thợ tối đa, 1–4), CHAY_THAT_KHOA (khoá mở thợ),
// CHAY_THAT_CA_NANG (mảng JSON thay CA_NANG cho kho giả).
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { constants } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DANH_SACH, loiDanhSach } from '../scripts/lib/ci-can-du-lieu.mjs';
import { VAI_PHAT_TRIEN, vaiMay } from '../scripts/lib/vai-may.mjs';

const THIS = fileURLToPath(import.meta.url);
const pipe = dirname(THIS);
const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
/** Chờ stdout xả hết: stdout là ống thì ghi bất đồng bộ, process.exit ngay sẽ cắt mất tên ca đỏ và dòng tổng. */
const xaRa = () => new Promise((r) => process.stdout.write('', () => r()));
const conSong = (pid) => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
const maTin = (sig) => 128 + (constants.signals[sig] ?? 1);

// Ca nặng, xếp theo giờ đo trên M5 (design doc, mục «Số đo trên M5»): chín ca chiếm 99,7% giờ của bộ.
const CA_NANG_THAT = [
  'DO1-AC-6 chuyển bậc trên DB: lập mốc, bảy loại đổi, đổi khoá, một dòng mỗi đơn vị, chạy lại 0 dòng',
  'SLT-DC-7, SLT-DC-9: tắt rồi bật suy loại, rồi tắt lại — cùng một transaction',
  'AC-8 thước dư lượng bắt được tin giả',
  'AC-5 lượt sạch và lượt toàn thử',
  'AC-6 bait gap tính lại',
  'AC-4 rút offer giả qua đối soát',
  'DO1-AC-9 detail các dòng do1-* qua bộ ghi không mang chữ bài, trích, người đăng, labeler, tên nguồn; số đi qua writer',
  'AC-9 stg không đổi',
  'SLT-DC-10 lát s03-loai-tin: lần một thêm n, lần hai cùng seed thêm 0, --thu thêm 0',
];
export const CA_NANG = process.env.CHAY_THAT_CA_NANG ? JSON.parse(process.env.CHAY_THAT_CA_NANG) : CA_NANG_THAT;
const TRAN_THO = 3;
const TRAN_DB = 4; // mỗi lúc một lượt chia ba cạnh một lượt một phần — đúng cảnh đã đo 21/12
const SAN_GB = 25;
const MAU_DB = '^oneinvest_suite_pipeline_that_(p[0-9]+_)?[0-9]+$';

/** Thợ phụ: db-thu.sh đã dựng DB và trỏ DATABASE_URL. In URL cho mẹ, giữ tới khi mẹ mất hay nhận tín hiệu; db-thu xoá DB khi lệnh dừng. */
function giuDb() {
  const me = Number(arg('--giu-db'));
  if (!process.env.DATABASE_URL || !(me > 0)) { console.error('chay-that --giu-db: thiếu DATABASE_URL hoặc pid mẹ'); process.exit(2); }
  process.stdout.write(`chay-that-giu-db ${process.env.DB_THU_DB ?? ''} ${process.env.DATABASE_URL}\n`);
  for (const s of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(s, () => process.exit(0));
  setInterval(() => { if (!conSong(me)) process.exit(0); }, 500);
}

/** Một đơn vị: lệnh chạy trong nhóm tiến trình riêng (node --test và tiến trình con của nó); mẹ mất thì giết cả nhóm. */
function canh() {
  const me = Number(arg('--canh'));
  const lenh = process.argv.slice(process.argv.indexOf('--') + 1);
  const c = spawn(lenh[0], lenh.slice(1), { stdio: 'inherit', detached: true });
  const nhom = (s) => { try { process.kill(-c.pid, s); } catch { /* nhóm đã hết */ } };
  c.on('error', (e) => { console.error(`chay-that --canh: ${e.message}`); process.exit(1); });
  // node --test bị giết thì tệp test con của nó còn sống và giữ DB của thợ: dọn cả nhóm rồi mới báo xong.
  c.on('exit', (code, sig) => { nhom('SIGKILL'); process.exit(code ?? maTin(sig)); });
  for (const [s, ma] of [['SIGTERM', 143], ['SIGINT', 130]]) {
    process.on(s, () => { nhom('SIGTERM'); setTimeout(() => { nhom('SIGKILL'); process.exit(ma); }, 5000).unref(); });
  }
  setInterval(() => { if (!conSong(me)) { nhom('SIGKILL'); process.exit(137); } }, 500);
}

async function chinh() {
  const goc = resolve(arg('--goc') ?? join(pipe, '..'));
  const ds = JSON.parse(readFileSync(arg('--danh-sach') ?? DANH_SACH, 'utf8')).pipeline ?? [];
  const loi = loiDanhSach(ds, goc);
  if (loi.length) {
    for (const l of loi) console.error(`chay-that: mục lệch của ci-bo-qua.json — ${l}`);
    process.exit(2);
  }
  if (!ds.length) { console.error('chay-that: danh sách ca pipeline rỗng'); process.exit(2); }
  // HT33: máy phát triển (vai đọc từ ~/.config/onehub/hai-may.env, KHÔNG từ CI) bỏ qua có tên các ca chỉ máy thu chạy được
  // (mục mang `may_thu`); máy thu — kể cả khi không đọc được vai — chạy đủ. Dòng báo đi stderr để --liet giữ khuôn cũ.
  const vai = vaiMay();
  const bo = vai === VAI_PHAT_TRIEN ? ds.filter((m) => m.may_thu) : [];
  const chay = ds.filter((m) => !bo.includes(m));
  if (bo.length) {
    console.error(`chay-that: vai ${vai} — bỏ qua ${bo.length} ca chỉ máy thu`);
    for (const m of bo) console.error(`chay-that: bỏ qua (chỉ máy thu) — ${m.tep} — ${m.ca} — ${m.may_thu}`);
  } else console.error(`chay-that: vai ${vai} — chạy đủ ${ds.length} ca`);
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const mauTen = (ca) => `--test-name-pattern=^${esc(ca)}$`;
  const mau = chay.map((m) => mauTen(m.ca));
  const tep = [...new Set(chay.map((m) => join(goc, m.tep)))];
  if (process.argv.includes('--liet')) {
    console.log(tep.map((t) => relative(goc, t)).join('\n'));
    console.log(chay.map((m) => m.ca).join('\n'));
    process.exit(0);
  }
  // Ca nặng phải còn trong danh sách: tên sai thì đơn vị rỗng và ca nặng chạy gộp với ca nhẹ mà không ai biết. Soát trên danh sách
  // thật (mọi máy, cả đường một thợ, để tên trôi lộ sớm); danh sách giả của test chỉ soát khi test tự khai CHAY_THAT_CA_NANG.
  const tenDs = new Set(ds.map((m) => m.ca));
  const soatNang = !arg('--danh-sach') || !!process.env.CHAY_THAT_CA_NANG;
  const lac = soatNang ? CA_NANG.filter((t) => !tenDs.has(t)) : [];
  if (lac.length) {
    for (const t of lac) console.error(`chay-that: ca nặng «${t}» không còn trong danh sách ci-bo-qua.json`);
    process.exit(2);
  }
  const NODE = process.env.CHAY_THAT_NODE || process.execPath;
  const [soTho, vi] = quyetSoTho(vai);
  console.error(`chay-that: tối đa ${soTho} thợ — ${vi}`);
  if (process.argv.includes('--so-tho')) { console.log(soTho); process.exit(0); }
  if (process.argv.includes('--liet-don-vi')) { console.log(JSON.stringify(chiaDonVi(chay))); process.exit(0); }
  const t0 = Date.now();
  if (soTho === 1) {
    // Đúng lời gọi trước hồ sơ; đầu ra chép qua nguyên văn, giữ lại để đối chiếu tên ca.
    const kq = await chayLenh(NODE, ['--test', '--test-concurrency=1', ...mau, ...tep], { cwd: pipe, env: process.env }, true);
    const xet = doiChieu(kq.out, chay.map((m) => m.ca));
    const doThem = [...xet.thieu, ...xet.boQua];
    for (const t of xet.thieu) console.log(`chay-that: ca không có kết quả: ${t}`);
    for (const t of xet.boQua) console.log(`chay-that: ca bị bỏ qua: ${t}`);
    if (doThem.length) {
      for (const t of doThem) console.log(`✖ ${t} (0ms)`);
      console.log(`chay-that: ĐỎ — ${doThem.length} ca không được kiểm`);
    }
    await xaRa();
    process.exit(kq.ma !== 0 ? kq.ma : doThem.length ? 1 : 0);
  }
  await nhieuTho({ goc, chay, mauTen, NODE, soTho, t0 });
}

/** Số thợ tối đa và lý do. Chỉ DB lượt pipeline_that do db-thu.sh dựng trên cụm :5433 của máy phát triển mới được chia. */
function quyetSoTho(vai) {
  if (vai !== VAI_PHAT_TRIEN) return [1, `vai ${vai}`];
  const db = process.env.DB_THU_DB ?? '';
  let u;
  try { u = new URL(process.env.DATABASE_URL ?? ''); } catch { return [1, 'DATABASE_URL không đặt hoặc sai dạng']; }
  const ten = decodeURIComponent(u.pathname.replace(/^\//, ''));
  const cum = (u.hostname === 'localhost' || u.hostname === '127.0.0.1') && u.port === '5433';
  if (!cum || !db || ten !== db || !/^oneinvest_suite_pipeline_that_[0-9]+$/.test(ten)) {
    return [1, `DATABASE_URL không phải DB lượt pipeline_that do db-thu.sh dựng (${u.host}/${ten})`];
  }
  const n = Number(process.env.CHAY_THAT_SO_THO ?? TRAN_THO);
  return [Number.isInteger(n) && n >= 1 && n <= 4 ? n : TRAN_THO, `vai ${vai}, DB lượt ${ten}`];
}

/** Chạy lệnh, gom stdout + stderr theo thứ tự tới; `chep` thì in ra ngay. */
function chayLenh(cmd, args, opt, chep = false) {
  return new Promise((ok) => {
    const c = spawn(cmd, args, { ...opt, stdio: ['ignore', 'pipe', 'pipe'] });
    const phan = [];
    c.stdout.on('data', (b) => { phan.push(b); if (chep) process.stdout.write(b); });
    c.stderr.on('data', (b) => { phan.push(b); if (chep) process.stderr.write(b); });
    c.on('error', (e) => phan.push(Buffer.from(`chay-that: không chạy được ${cmd}: ${e.message}\n`)));
    c.on('close', (code, sig) => ok({ ma: code ?? maTin(sig), tin: sig, out: Buffer.concat(phan).toString('utf8'), con: c }));
    opt.onSpawn?.(c);
  });
}

/** Dòng kết quả của từng tên ca trong đầu ra spec của node --test. */
function doiChieu(out, ten) {
  const thieu = [], boQua = [], hong = [];
  for (const t of ten) {
    const e = t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const dong = [...out.matchAll(new RegExp(`^\\s*(✔|✖|﹣) ${e} \\((\\d[\\d.]*)m?s\\)(.*)$`, 'gm'))];
    if (!dong.length) thieu.push(t);
    else if (dong.some((m) => m[1] === '﹣' || /# SKIP/.test(m[3]))) boQua.push(t);
    else if (dong.some((m) => m[1] === '✖')) hong.push([t, dong.find((m) => m[1] === '✖')[2]]);
  }
  return { thieu, boQua, hong };
}

const KHOA_TONG = ['tests', 'suites', 'pass', 'fail', 'cancelled', 'skipped', 'todo'];
function demTong(out) {
  const d = {};
  for (const m of out.matchAll(/^ℹ (\w+) (\d+)/gm)) if (KHOA_TONG.includes(m[1])) d[m[1]] = (d[m[1]] ?? 0) + Number(m[2]);
  return d;
}

function docker(args) {
  return new Promise((ok) => {
    const c = spawn('docker', args, { stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '';
    c.stdout.on('data', (b) => { out += b; });
    c.on('error', () => ok({ ma: 127, out: '' }));
    c.on('close', (code) => ok({ ma: code ?? 1, out }));
  });
}
const PSQL = ['exec', '-i', '-e', 'PGPASSWORD=oneinvest', 'one-invest-db', 'psql', '-U', 'oneinvest', '-h', 'localhost', '-q', '-At', '-d', 'postgres', '-c'];

/** Có mở thêm một thợ được không: null là được, chuỗi là lý do không. */
async function xetCho(db) {
  const q = `SELECT /* chay-that-dem */ count(*) FILTER (WHERE datname ~ '${MAU_DB}'), coalesce(max(ceil(pg_database_size(datname) / 1073741824.0)) FILTER (WHERE datname = '${db}'), 0) FROM pg_database`;
  const r = await docker([...PSQL, q]);
  const m = r.out.trim().match(/^(\d+)\|(\d+)/);
  if (r.ma !== 0 || !m) return `không đếm được DB trên cụm (mã ${r.ma})`;
  const [song, co] = [Number(m[1]), Number(m[2])];
  if (song >= TRAN_DB) return `cụm đã có ${song} DB pipeline_that đang sống (trần ${TRAN_DB})`;
  const d = await docker(['exec', '-i', '-e', 'PGPASSWORD=oneinvest', 'one-invest-db', 'df', '-BG', '--output=avail', '/var/lib/postgresql']);
  const con = Number(d.out.trim().split('\n').pop().replace(/\D/g, ''));
  if (d.ma !== 0 || !Number.isFinite(con) || !/\d/.test(d.out)) return `không đọc được chỗ trống đĩa máy ảo (mã ${d.ma})`;
  if (con - co < SAN_GB) return `đĩa máy ảo còn ${con} GB, thêm một bản ${co} GB thì dưới ${SAN_GB} GB`;
  return null;
}

/** Khoá mở thợ: hai lượt cùng đếm thấy chỗ trống thì không cùng dựng. Chủ khoá chết thì khoá được dọn. */
async function layKhoa(duong) {
  for (let cho = 0; cho < 900; cho += 2) {
    try { mkdirSync(duong); writeFileSync(join(duong, 'pid'), String(process.pid)); return true; } catch { /* có chủ */ }
    let chu = 0;
    try { chu = Number(readFileSync(join(duong, 'pid'), 'utf8')); } catch { /* chủ chưa ghi pid */ }
    if (chu && !conSong(chu)) { rmSync(duong, { recursive: true, force: true }); continue; }
    await new Promise((r) => setTimeout(r, 2000));
  }
  return false;
}

/** Đơn vị: ca nặng mỗi ca một đơn vị theo thứ tự CA_NANG, ca còn lại gộp theo tệp theo thứ tự xuất hiện. */
function chiaDonVi(chay) {
  const donVi = [];
  for (const t of CA_NANG) { const m = chay.find((x) => x.ca === t); if (m) donVi.push({ nhan: t, tep: m.tep, ca: [t] }); }
  for (const m of chay) {
    if (CA_NANG.includes(m.ca)) continue;
    let u = donVi.find((x) => x.nhan === m.tep);
    if (!u) donVi.push(u = { nhan: m.tep, tep: m.tep, ca: [] });
    u.ca.push(m.ca);
  }
  donVi.forEach((u, i) => { u.so = i + 1; });
  return donVi;
}

async function nhieuTho({ goc, chay, mauTen, NODE, soTho, t0 }) {
  const donVi = chiaDonVi(chay);
  const hang = [...donVi];
  const ketQua = [];
  const dangChay = new Set(); // tiến trình --canh đang chạy
  const thoPhu = []; // { i, con, db, url, xong }
  let dung = false;

  const tat = (ma) => {
    if (dung) return;
    dung = true;
    for (const c of dangChay) { try { c.kill('SIGTERM'); } catch { /* đã hết */ } }
    for (const t of thoPhu) { try { t.con.kill('SIGTERM'); } catch { /* đã hết */ } }
    // Chờ thợ phụ xoá DB (db-thu dropdb --force) rồi mới thoát, có hạn.
    Promise.race([Promise.all(thoPhu.map((t) => t.xong)), new Promise((r) => setTimeout(r, 12000))])
      .then(() => Promise.race([xaRa(), new Promise((r) => setTimeout(r, 2000))])).then(() => process.exit(ma));
  };
  process.on('SIGTERM', () => tat(143));
  process.on('SIGINT', () => tat(130));

  const chayDonVi = async (tho, u) => {
    const t1 = Date.now();
    const kq = await chayLenh(process.execPath, [THIS, '--canh', String(process.pid), '--', NODE, '--test', '--test-concurrency=1',
      ...u.ca.map(mauTen), join(goc, u.tep)], {
      cwd: pipe,
      env: { ...process.env, DATABASE_URL: tho.url, TEST_DATABASE_URL_ADMIN: tho.url, DB_THU_DB: tho.db },
      onSpawn: (c) => dangChay.add(c),
    });
    dangChay.delete(kq.con);
    const giay = Math.round((Date.now() - t1) / 1000);
    const xet = doiChieu(kq.out, u.ca);
    // Dòng tổng của đơn vị đổi tiền tố: bên đọc cũ tìm `ℹ fail`, một đơn vị xanh không được che đơn vị đỏ.
    const than = kq.out.replace(/^ℹ (\w+) /gm, '  [đơn vị] $1 ');
    process.stdout.write(`── thợ ${tho.i} · đơn vị ${u.so}/${donVi.length} «${u.nhan}» (${u.tep}) · ${giay} s · mã ${kq.ma}\n${than}${than.endsWith('\n') ? '' : '\n'}`);
    ketQua.push({ u, tho: tho.i, giay, ma: kq.ma, tin: kq.tin, xet, dem: demTong(kq.out) });
  };
  const thoChay = async (tho) => {
    while (hang.length && !dung) await chayDonVi(tho, hang.shift());
  };

  const viec = [thoChay({ i: 1, url: process.env.DATABASE_URL, db: process.env.DB_THU_DB })];
  // Thợ phụ mở lần lượt: phép soát đĩa của db-thu.sh và của bộ này thấy bản vừa dựng.
  const moTho = async () => {
    const khoa = process.env.CHAY_THAT_KHOA || '/tmp/onehub-chay-that-tho.lock';
    for (let i = 2; i <= soTho && hang.length && !dung; i++) {
      if (!(await layKhoa(khoa))) { console.error(`chay-that: bớt thợ — chờ khoá mở thợ quá 15 phút, chạy với ${i - 1} thợ`); return; }
      let lyDo = null, tho = null;
      try {
        lyDo = await xetCho(process.env.DB_THU_DB);
        if (dung) return; // lệnh dừng tới lúc đang chờ khoá hay đếm DB: không dựng thêm DB mà không ai dừng
        if (!lyDo) {
          const env = { ...process.env };
          for (const k of ['DATABASE_URL', 'TEST_DATABASE_URL_ADMIN', 'DB_THU_DB']) delete env[k];
          const con = spawn('bash', [join(pipe, '..', 'db', 'db-thu.sh'), `oneinvest_suite_pipeline_that_p${i}`, '--chay',
            process.execPath, THIS, '--giu-db', String(process.pid)], { cwd: pipe, env, stdio: ['ignore', 'pipe', 'pipe'] });
          let out = '';
          const xong = new Promise((r) => con.on('close', (code, sig) => r(code ?? maTin(sig))));
          const t = { i, con, xong };
          thoPhu.push(t);
          const san = await new Promise((ok) => {
            const nghe = (b) => {
              out += b;
              const m = out.match(/^chay-that-giu-db (\S+) (\S+)$/m);
              if (m) { t.db = m[1]; t.url = m[2]; ok(true); }
            };
            con.stdout.on('data', nghe);
            con.stderr.on('data', (b) => { out += b; });
            xong.then(() => ok(false));
            setTimeout(() => ok(false), 900_000).unref();
          });
          if (san) tho = t;
          else {
            try { con.kill('SIGTERM'); } catch { /* đã hết */ }
            const cuoi = out.trim().split('\n').slice(-3).join(' | ');
            lyDo = `dựng DB thợ ${i} hỏng (${cuoi || 'không có đầu ra'})`;
          }
        }
      } finally { rmSync(khoa, { recursive: true, force: true }); }
      if (lyDo) { console.error(`chay-that: bớt thợ — ${lyDo}; chạy với ${i - 1} thợ`); return; }
      console.error(`chay-that: thợ ${i} sẵn sàng trên ${tho.db}`);
      viec.push(thoChay(tho));
    }
  };
  await moTho();
  await Promise.all(viec);
  for (const t of thoPhu) { try { t.con.kill('SIGTERM'); } catch { /* đã hết */ } }
  await Promise.race([Promise.all(thoPhu.map((t) => t.xong)), new Promise((r) => setTimeout(r, 60_000))]);
  if (dung) return;

  // Tổng: ca đỏ, ca không có kết quả, ca bỏ qua, đơn vị bị giết.
  const tong = Object.fromEntries(KHOA_TONG.map((k) => [k, 0]));
  const loi = [], doTen = [];
  for (const k of ketQua) {
    for (const [kk, v] of Object.entries(k.dem)) tong[kk] += v;
    if (k.tin || k.ma >= 128) loi.push(`đơn vị «${k.u.nhan}» bị giết (${k.tin ?? `mã ${k.ma}`})`);
    else if (k.ma !== 0 && !k.xet.hong.length) loi.push(`đơn vị «${k.u.nhan}» thoát mã ${k.ma}`);
    for (const t of k.xet.thieu) { loi.push(`ca không có kết quả: ${t}`); doTen.push([t, '0']); }
    for (const t of k.xet.boQua) { loi.push(`ca bị bỏ qua: ${t}`); doTen.push([t, '0']); }
    for (const h of k.xet.hong) doTen.push(h);
  }
  const chuaChay = donVi.filter((u) => !ketQua.some((k) => k.u === u));
  for (const u of chuaChay) for (const t of u.ca) { loi.push(`ca không có kết quả: ${t}`); doTen.push([t, '0']); }
  tong.fail += loi.filter((l) => l.startsWith('ca không có kết quả')).length;
  const thoDung = new Set(ketQua.map((k) => k.tho)).size;
  console.log(`── tổng ${donVi.length} đơn vị trên ${thoDung} thợ · ${Math.round((Date.now() - t0) / 1000)} s`);
  for (const l of loi) console.log(`chay-that: ${l}`);
  for (const [t, ms] of doTen) console.log(`✖ ${t} (${ms}ms)`);
  for (const k of KHOA_TONG) console.log(`ℹ ${k} ${tong[k]}`);
  console.log(`ℹ duration_ms ${Date.now() - t0}`);
  const do_ = doTen.length > 0 || loi.length > 0 || ketQua.some((k) => k.ma !== 0);
  await xaRa();
  process.exit(do_ ? 1 : 0);
}

// Chọn chế độ ở cuối tệp: mọi hằng ở trên đã khởi tạo.
if (process.argv.includes('--giu-db')) giuDb();
else if (process.argv.includes('--canh')) canh();
else await chinh();
