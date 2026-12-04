// do-duoi-600 (đo đuôi dài của bước 600) — E1–E7 của _acceptance/do-duoi-600/evals.yaml.
// Chạy trên cụm trống dùng một lần (không chạm cụm thật):
//   bash db/db-thu.sh oneinvest_suite_do600 --chay-trong node --test --test-concurrency=1 pipeline/scripts/do-duoi-600.test.mjs
// Bước chạy như cloud-sync chạy nó: tiến trình con, stdout và stderr đổ chung một tệp (plist cloud-sync đổ cả hai vào
// cloud-sync.log), nên thứ tự dòng là thứ tự thời gian. DO_600_SCRIPT trỏ bản sao của bước (chỉ probe đỏ E8 đặt).
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { closeSync, mkdtempSync, openSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import pg from "pg";

import { bocDo, chayLamTuoi } from "../refresh-data-flow.mjs";

const DB_URL = process.env.DATABASE_URL ?? "";
const GOC = join(import.meta.dirname, "../..");
const SCRIPT = process.env.DO_600_SCRIPT ?? join(GOC, "pipeline/refresh-data-flow.mjs");
const TEP_600 = join(GOC, "pipeline/sql/600_data_flow.sql");
const SQL_600 = readFileSync(TEP_600, "utf8");
const TMP = mkdtempSync(join(tmpdir(), "do-600-"));
const KHOA = "SELECT /* hang-so-600 */ pg_advisory_xact_lock(hashtext('s03-moc-ngay'))";

const KHUON_DO =
  /^DO 600 nhanh_bai (\d+(?:\.\d+)?) than_sql (\d+(?:\.\d+)?) con_lai (\d+(?:\.\d+)?) tong (\d+(?:\.\d+)?) mau (\d+) mau_khoa (\d+) chup ([01])$/;

const coDb = /\/oneinvest_suite_[a-z0-9_]+$/.test(DB_URL);
const t = (ten, fn) => test(ten, { skip: coDb ? false : "cần DB thử oneinvest_suite_<bộ> (db/db-thu.sh)" }, fn);

async function voi(fn) {
  const c = new pg.Client({ connectionString: DB_URL });
  await c.connect();
  try {
    return await fn(c);
  } finally {
    await c.end();
  }
}

const ngu = (ms) => new Promise((r) => setTimeout(r, ms));

/** Chạy bước như cloud-sync: stdout+stderr chung một tệp. Trả mã thoát, các dòng, mốc giờ. */
async function chay(env = {}, tepSql = TEP_600) {
  const tep = join(TMP, `ra-${process.hrtime.bigint()}.log`);
  const fd = openSync(tep, "w");
  const t0 = performance.now();
  const p = spawn(process.execPath, [SCRIPT, tepSql], {
    stdio: ["ignore", fd, fd],
    env: { ...process.env, DATABASE_URL: DB_URL, ...env },
  });
  const ma = await new Promise((r) => p.on("close", (code) => r(code)));
  closeSync(fd);
  const ra = readFileSync(tep, "utf8");
  return { ma, ra, dong: ra.split("\n").filter(Boolean), giay: (performance.now() - t0) / 1000 };
}

/** Đọc dòng DO tổng; thiếu thì đỏ với thông điệp ghim. */
function docDo(lan) {
  const cac = lan.dong.filter((d) => d.startsWith("DO 600 nhanh_bai"));
  assert.ok(cac.length > 0, `thiếu dòng DO 600\n${lan.ra}`);
  assert.equal(cac.length, 1, `nhiều hơn một dòng DO 600\n${lan.ra}`);
  const m = KHUON_DO.exec(cac[0]);
  assert.ok(m, `dòng DO 600 sai khuôn: ${cac[0]}`);
  const [nhanh, than, conLai, tong] = m.slice(1, 5).map(Number);
  return { nhanh, than, conLai, tong, mau: +m[5], mauKhoa: +m[6], chup: +m[7], dong: cac[0] };
}

const giayXong = (lan) => {
  const d = lan.dong.find((x) => x.includes(" xong trong "));
  assert.ok(d, `thiếu dòng «xong trong»\n${lan.ra}`);
  return Number(/xong trong (\d+(?:\.\d+)?) giây/.exec(d)[1]);
};
const dongLoiDo = (lan) => lan.dong.filter((d) => d.startsWith("DO 600 loi-do"));
const dongChup = (lan) => lan.dong.filter((d) => d.startsWith("DO 600 CHUP "));

/** Phiên khác giữ khoá s03-moc-ngay `ms` mili giây; `kieu` = active (pg_sleep) hoặc idle (BEGIN rồi chờ phía Node). */
async function giuKhoa(kieu, ms) {
  const c = new pg.Client({ connectionString: DB_URL });
  await c.connect();
  const pid = (await c.query("SELECT pg_backend_pid() AS p")).rows[0].p;
  let xong;
  if (kieu === "active") {
    // khoá xact của một câu trần sống tới hết câu — pg_sleep giữ nó; phiên ở «active»
    const cau = c.query(`${KHOA}, pg_sleep(${ms / 1000})`);
    await ngu(300); // để câu kịp lấy khoá
    xong = cau.then(() => c.end());
  } else {
    await c.query("BEGIN");
    await c.query(KHOA);
    xong = ngu(ms).then(async () => {
      await c.query("COMMIT");
      await c.end();
    });
  }
  return { pid, xong };
}

/** Bộ ghi lời gọi: bọc query, ghi (văn bản, tham số) rồi chuyển nguyên. */
function ghiLoiGoi(c) {
  const day = [];
  const goc = c.query;
  c.query = function (...args) {
    const text = typeof args[0] === "string" ? args[0] : args[0]?.text;
    const values = typeof args[0] === "string" ? args[1] : args[0]?.values;
    day.push({ text, values: values === undefined ? undefined : JSON.parse(JSON.stringify(values)) });
    return goc.apply(this, args);
  };
  return day;
}

/** So hai dãy lời gọi; trả null khi giống hệt, không thì thông điệp «dãy lời gọi lệch ở lời gọi <n>». */
export function soDay(a, b) {
  const n = Math.max(a.length, b.length);
  for (let i = 0; i < n; i++) {
    try {
      assert.deepEqual(a[i], b[i]);
    } catch {
      return `dãy lời gọi lệch ở lời gọi ${i + 1}`;
    }
  }
  return null;
}

/** Câu cuối không rỗng của tệp 600 (bỏ dòng chú thích). */
const cauCuoi600 = () =>
  SQL_600.split("\n")
    .map((d) => d.trim())
    .filter((d) => d && !d.startsWith("--"))
    .at(-1);

/** Kiểm thân 600 nằm trọn một lời gọi dài; trả null khi đạt, không thì thông điệp ghim. */
export function kiemThan(day) {
  const dai = day.filter((x) => (x.text ?? "").length > 2000);
  const cuoi = cauCuoi600();
  if (dai.length !== 1 || !dai[0].text.includes("s03-moc-ngay") || !dai[0].text.includes(cuoi)) {
    return "thân 600 không nằm trọn một lời gọi";
  }
  return null;
}

let raAc1 = null;
let raAc4a = null;

t("DD-AC-1: một dòng DO 600, đúng khuôn, là dòng cuối, tong khớp «xong trong»", async () => {
  const lan = await chay();
  assert.equal(lan.ma, 0, lan.ra);
  const d = docDo(lan);
  for (const x of [d.nhanh, d.than, d.conLai, d.tong]) assert.ok(x >= 0, d.dong);
  assert.ok(Math.abs(d.tong - giayXong(lan)) <= 0.5, `tong lệch «xong trong»: ${d.dong}`);
  assert.ok(d.than > 0, `than_sql phải > 0: ${d.dong}`);
  assert.equal(lan.dong.at(-1), d.dong, "dòng DO 600 tổng phải là dòng cuối tiến trình in");
  raAc1 = lan.ra;
});

t("DD-AC-1b: cấy 2 s vào napNhanhBai thì cột nhanh_bai tăng, hai cột kia giữ", async () => {
  const goc = docDo(await chay());
  const cay = docDo(await chay({ DO_600_TRE_NAP_MS: "2000" }));
  assert.ok(cay.nhanh - goc.nhanh >= 1.9, `giờ nạp không rơi vào nhanh_bai: ${goc.dong} → ${cay.dong}`);
  assert.ok(Math.abs(cay.than - goc.than) <= 0.5, `than_sql lệch: ${goc.dong} → ${cay.dong}`);
  assert.ok(Math.abs(cay.conLai - goc.conLai) <= 0.5, `con_lai lệch: ${goc.dong} → ${cay.dong}`);
});

t("DD-AC-2a: bộ bọc không đổi dãy lời gọi hay kết quả; thân 600 là một lời gọi dài nhất", async () => {
  const khongDo = await voi(async (c) => {
    const day = ghiLoiGoi(c);
    return { day, ra: await chayLamTuoi(c, SQL_600) };
  });
  const coDo = await voi(async (c) => {
    const day = ghiLoiGoi(c);
    const ghi = bocDo(c);
    return { day, ra: await chayLamTuoi(c, SQL_600), ghi };
  });
  assert.equal(soDay(khongDo.day, coDo.day), null, "dãy lời gọi có đo khác dãy không đo");
  assert.deepEqual(coDo.ra, khongDo.ra);
  assert.equal(kiemThan(coDo.day), null);
  const daiNhat = Math.max(...coDo.day.map((x) => (x.text ?? "").length));
  assert.equal(coDo.ghi.dai, daiNhat, "bộ bọc không chọn lời gọi dài nhất làm than_sql");
  assert.ok(coDo.ghi.giay > 0);
  // đối chứng đỏ: một bộ bọc giả đổi tham số lời gọi 3 → phép so nêu đúng vị trí
  const lech = coDo.day.map((x, i) => (i === 2 ? { ...x, values: ["khac"] } : x));
  assert.equal(soDay(khongDo.day, lech), "dãy lời gọi lệch ở lời gọi 3");
  // đối chứng đỏ: client tách thân làm hai lời gọi
  const than = coDo.day.find((x) => (x.text ?? "").length > 2000).text;
  const tach = [
    ...coDo.day.filter((x) => x.text !== than),
    { text: than.slice(0, than.length / 2) },
    { text: than.slice(than.length / 2) },
  ];
  assert.equal(kiemThan(tach), "thân 600 không nằm trọn một lời gọi");
});

t("DD-AC-2b: facts của data_flow_snapshot giống nhau giữa lượt có đo và lượt tắt đo", async () => {
  const docFacts = () =>
    voi(async (c) => (await c.query("SELECT time_window, facts FROM data_flow_snapshot ORDER BY time_window")).rows);
  assert.equal((await chay({ DO_600_TAT: "1" })).ma, 0);
  const tat = await docFacts();
  const lan = await chay();
  assert.equal(lan.ma, 0);
  const coDo = await docFacts();
  assert.ok(tat.length > 0, "600 không ghi data_flow_snapshot");
  assert.deepEqual(coDo, tat);
  // đối chứng: DO_600_TAT=1 thì không có dòng DO
  const tatLai = await chay({ DO_600_TAT: "1" });
  assert.equal(tatLai.dong.filter((d) => d.startsWith("DO 600")).length, 0);
});

t("DD-AC-3a: kết nối phụ không nối được → bước vẫn xanh, một dòng loi-do", async () => {
  const lan = await chay({ DO_600_URL_PHU: "postgres://x:x@127.0.0.1:1/x" });
  assert.equal(lan.ma, 0, lan.ra);
  giayXong(lan);
  assert.equal(dongLoiDo(lan).length, 1, lan.ra);
  docDo(lan);
});

t("DD-AC-3b: thân SQL lỗi thật → mã 1 như trước, dòng DO 600 vẫn in cuối", async () => {
  const tep = join(TMP, "hong.sql");
  writeFileSync(tep, "SELEC 1;");
  const lan = await chay({}, tep);
  assert.equal(lan.ma, 1, lan.ra);
  const d = docDo(lan);
  assert.equal(lan.dong.at(-1), d.dong);
  assert.ok(lan.dong.some((x) => x.includes(" lỗi: ")), lan.ra);
});

t("DD-AC-3c: câu lấy mẫu ném lỗi → thoát 0, một dòng loi-do", async () => {
  const k = await giuKhoa("active", 1500);
  const lan = await chay({ DO_600_CAU_MAU: "SELEC hong $1", DO_600_NHIP_MS: "200" });
  await k.xong;
  assert.equal(lan.ma, 0, lan.ra);
  giayXong(lan);
  assert.equal(dongLoiDo(lan).length, 1, lan.ra);
});

t("DD-AC-3d: kết nối phụ bị cắt giữa lượt → thoát 0, một dòng loi-do", async () => {
  const k = await giuKhoa("active", 4000);
  const lanP = chay({ DO_600_NHIP_MS: "200" });
  await ngu(1500);
  await voi((c) => c.query("SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE application_name = 'do-600'"));
  const lan = await lanP;
  await k.xong;
  assert.equal(lan.ma, 0, lan.ra);
  giayXong(lan);
  assert.equal(dongLoiDo(lan).length, 1, lan.ra);
});

for (const kieu of ["active", "idle"]) {
  t(`DD-AC-4${kieu === "active" ? "a" : "b"}: vượt ngưỡng → chụp được phiên giữ khoá (${kieu})`, async () => {
    const k = await giuKhoa(kieu, 8000);
    const lan = await chay({ DO_600_NGUONG_GIAY: "3", DO_600_NHIP_MS: "500" });
    await k.xong;
    assert.equal(lan.ma, 0, lan.ra);
    const d = docDo(lan);
    assert.equal(d.chup, 1, d.dong);
    assert.ok(d.mauKhoa >= 1, d.dong);
    const chup = dongChup(lan);
    assert.ok(chup.length >= 1 && chup.length <= 30, lan.ra);
    const cuaChu = chup.filter((x) => x.split(" ")[4] === String(k.pid));
    assert.ok(cuaChu.length === 1, `không có dòng CHUP của pid giữ khoá ${k.pid}\n${lan.ra}`);
    assert.ok(cuaChu[0].includes("hang-so-600"), `dòng CHUP không in nguyên đầu câu: ${cuaChu[0]}`);
    assert.ok(lan.dong.some((x) => /^DO 600 TAI \d/.test(x)), lan.ra);
    assert.equal(lan.dong.at(-1), d.dong);
    if (kieu === "active") raAc4a = lan.ra;
  });
}

t("DD-AC-5: dưới ngưỡng → không chụp, thoát ≤ 2 s sau «xong trong», không còn phiên do-600", async () => {
  // đo mốc giờ dòng «xong trong» trên ống stdout
  const t0 = performance.now();
  let tXong = null;
  let ra = "";
  const p = spawn(process.execPath, [SCRIPT, TEP_600], { env: { ...process.env, DATABASE_URL: DB_URL } });
  p.stdout.on("data", (b) => {
    ra += b;
    if (tXong == null && ra.includes(" xong trong ")) tXong = performance.now();
  });
  p.stderr.on("data", (b) => (ra += b));
  const ma = await new Promise((r) => p.on("close", r));
  const tHet = performance.now();
  assert.equal(ma, 0, ra);
  assert.ok(tXong != null, ra);
  assert.ok((tHet - tXong) / 1000 <= 2, `thoát chậm ${((tHet - tXong) / 1000).toFixed(2)} s sau «xong trong»`);
  const d = docDo({ ra, dong: ra.split("\n").filter(Boolean) });
  assert.equal(d.chup, 0);
  assert.equal(d.mauKhoa, 0);
  assert.equal(ra.split("\n").filter((x) => x.startsWith("DO 600 CHUP ")).length, 0);
  const con = await voi(async (c) => (await c.query("SELECT count(*)::int AS n FROM pg_stat_activity WHERE application_name = 'do-600'")).rows[0].n);
  assert.equal(con, 0);
  assert.ok((tHet - t0) / 1000 > 0);
});

t("DD-AC-6: đo rẻ — trung vị có đo ≤ trung vị tắt đo + max(1 s, 5 %)", async () => {
  const co = [];
  const tat = [];
  for (let i = 0; i < 3; i++) {
    co.push(docDo(await chay()).tong);
    const l = await chay({ DO_600_TAT: "1" });
    tat.push(giayXong(l));
  }
  const tv = (xs) => [...xs].sort((a, b) => a - b)[1];
  console.log(`DD-AC-6 có đo ${co.join(" ")} · tắt đo ${tat.join(" ")}`);
  assert.ok(tv(co) <= tv(tat) + Math.max(1, tv(tat) * 0.05), `đo tốn: ${tv(co)} so ${tv(tat)}`);
});

t("DD-AC-7: hai lệnh ở mục Đường đo ghép dòng DO với JOB STEP và in bảng", async () => {
  assert.ok(raAc1 && raAc4a, "cần đầu ra của DD-AC-1 và DD-AC-4a (chạy cả tệp)");
  const contract = readFileSync(join(GOC, "_acceptance/do-duoi-600/contract.md"), "utf8");
  const khoi = contract.slice(contract.indexOf("## Đường đo"));
  const lenh = /```bash\n([\s\S]*?)```/.exec(khoi)[1].trim().split("\n");
  assert.equal(lenh.length, 2, "khối bash của Đường đo phải có đúng hai lệnh");
  // dòng JOB STEP rút từ job_step_ghi thật
  const jobStep = (giay) =>
    spawnSync("bash", ["-c", `source "${GOC}/scripts/lib/job-step.sh"; job_step_ghi cloud-sync refresh-data-flow 0 ${giay} 2>&1`], {
      encoding: "utf8",
    }).stdout;
  const d1 = docDo({ ra: raAc1, dong: raAc1.split("\n").filter(Boolean) });
  const d4 = docDo({ ra: raAc4a, dong: raAc4a.split("\n").filter(Boolean) });
  const log = join(TMP, "cloud-sync.log");
  writeFileSync(log, raAc1 + jobStep(11) + raAc4a + jobStep(44));
  const chayLenh = (l, tep) => spawnSync("bash", ["-c", l], { encoding: "utf8", env: { ...process.env, LOG: tep } }).stdout.trim();
  assert.equal(chayLenh(lenh[0], log), "2");
  const bang = chayLenh(lenh[1], log).split("\n");
  const mong = (giay, d) => `${giay} ${d.nhanh.toFixed(2)} ${d.than.toFixed(2)} ${d.conLai.toFixed(2)} ${d.mauKhoa}`;
  assert.deepEqual(bang, [mong(11, d1), mong(44, d4)]);
  // đối chứng đỏ: bỏ dòng JOB STEP của lượt chup 1
  const logThieu = join(TMP, "cloud-sync-thieu.log");
  writeFileSync(logThieu, raAc1 + jobStep(11) + raAc4a);
  assert.equal(chayLenh(lenh[0], logThieu), "1");
});
