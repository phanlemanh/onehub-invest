// VH5 don-bao-dong-gia «job hỏng thì báo» — test thuần + đầu-cuối với launchctl GIẢ (trong bộ nhớ hay tệp sh) và `gh` GIẢ.
// Không gọi GitHub thật, không đọc launchd của máy, không chạm DB. Tên test mang tiền tố «VH5-AC-<n> » cho lệnh của evals.yaml.
// Sáu nhãn launchd mang tên nguồn thật chỉ có băm trong mã; test dựng nhãn giả `vh5-gia-<tên>` qua chỗ tiêm bangJob.
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { appendFileSync, chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, utimesSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

import { chayLuot } from "./canh-bao-day.mjs";
import { DONG_GIU, moiTruongCon, taoGoiLenh } from "./canh-bao-day/goi-lenh.mjs";
import { docGoiTinWf } from "./canh-bao-day/cai-xu-ly.mjs";
import { xet } from "./lib/canh-bao/dieu-kien.mjs";
import { docTinHieu } from "./lib/canh-bao/doc-nguon.mjs";
import { dongGoi } from "./lib/canh-bao/gui.mjs";
import { BANG_CLOUD } from "./lib/canh-bao/bang-cloud.mjs";
import { BANG_JOB, BUOC_MODEL, CHUA_BAT, TEN_CHAN_XOA, TEN_DOI_SOAT, TEN_JOB, TEN_NHANH_CHAM, TEN_TU_NHAT_KY, TIEN_TO, bamNhan, docLaunchctl, ketCuc } from "./lib/canh-bao/job.mjs";
import { catLuot, docKhoang, xetChu } from "./lib/canh-bao/nhat-ky-luot.mjs";
import { KHUON_DONG, RUNBOOK_JOB, soan } from "./lib/canh-bao/soan.mjs";
import { docEntries, soat } from "./lib/canh-bao/soat.mjs";
import { lapViec } from "./lib/canh-bao/so-viec.mjs";
import { xetJob } from "./lib/canh-bao/xet-job.mjs";
import { dongChan, lenhMo } from "../pipeline/lib/chan-xoa-cloud.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const FX = path.join(ROOT, "_acceptance/don-bao-dong-gia/fixtures");
const NK = path.join(FX, "nhat-ky");
const Z = (s) => new Date(s);
const PHUT = 60e3;
const docFx = (f) => readFileSync(path.join(NK, f), "utf8");
const tam = (tien) => mkdtempSync(path.join(os.tmpdir(), `vh5-${tien}-`));

// ---------------------------------------------------------------- launchctl giả
/** Năm dòng cấp một như `launchctl print` của máy thu. */
function lc({ state = "not running", runs = 0, ma = null, ly = null, sig = null } = {}) {
  return [
    `\tstate = ${state}`,
    `\truns = ${runs}`,
    ma !== null ? `\tlast exit code = ${ma}` : runs === 0 || (!ly && sig === null) ? "\tlast exit code = (never exited)" : null,
    ly ? `\tlast exit reason = ${ly}` : null,
    sig !== null ? `\tlast terminating signal = ${sig}` : null,
  ]
    .filter(Boolean)
    .join("\n");
}

/** Bảng thử: nhãn mang tên nguồn (chỉ có băm) thay bằng nhãn giả; nhật ký theo băm thay bằng `<tên>.log`. */
const nhanGia = (ten) => `vh5-gia-${ten}`;
const thayNhan = (j) =>
  j.nhan ? j : { ...j, nhan: nhanGia(j.ten), bamNhan: bamNhan(TIEN_TO + nhanGia(j.ten)), ...(j.nhatKy?.bam ? { nhatKy: { ten: `${j.ten}.log` } } : {}) };
const bangThu = (bang = BANG_JOB) => bang.map(thayNhan);
const chuaBatThu = () => CHUA_BAT.map(thayNhan);

/** Máy launchd giả trong bộ nhớ: mỗi nhãn một bản ghi {state, runs, ma, ly, sig}. */
function mayGia(bang = bangThu(), chuaBat = chuaBatThu()) {
  const may = new Map();
  for (const j of [...bang, ...chuaBat]) may.set(TIEN_TO + j.nhan, { runs: 0 });
  const o = { lietLoi: false, inLoi: new Set(), soInJob: 0, thuoc: () => ({ ma: 0, ra: "Đồng bộ cloud: ổn — giả\n", loi: "" }) };
  const goiLenh = {
    lietKe: () => (o.lietLoi ? null : [...may.keys()]),
    inJob: (n) => {
      o.soInJob++;
      return o.inLoi.has(n) || !may.has(n) ? null : lc(may.get(n));
    },
    thuoc: (x) => o.thuoc(x),
  };
  const nhanCua = (ten) => TIEN_TO + [...bang, ...chuaBat].find((j) => j.ten === ten).nhan;
  /** Một lượt xong: runs + 1 với mã (hay bị dừng). */
  const xong = (ten, ma, them = {}) => {
    const k = nhanCua(ten);
    const s = may.get(k);
    may.set(k, { runs: s.runs + 1, state: "not running", ma, ...them });
  };
  const dat = (ten, s) => may.set(nhanCua(ten), s);
  return { may, goiLenh, o, xong, dat, nhanCua };
}

/** Phiên thuần: xetJob + lapViec, trạng thái giữ giữa các lượt — đếm việc mở/nhắc/đóng theo khoá. */
function phien({ bang = bangThu(), chuaBat = chuaBatThu(), thuMucLog, cloudSyncLog, X = xetJob } = {}) {
  const st = { tt: null, dieuKien: {}, mo: [], nhac: [], dong: [], warn: [] };
  st.buoc = (goiLenh, bayGio) => {
    const dangMo = new Set(Object.keys(st.dieuKien));
    const j = X({ goiLenh, trangThai: st.tt, dangMo, bayGio, thuMucLog, cloudSyncLog, bang, chuaBat });
    const { viec, trangThaiMoi } = lapViec({ do: j.do, khongXet: j.khongXet, trangThaiCu: st.dieuKien, bayGio });
    st.tt = j.trangThaiMoi;
    st.dieuKien = trangThaiMoi;
    st.warn.push(...j.warn);
    for (const v of viec) st[v.viec].push(v);
    return { j, viec };
  };
  st.so = (viec, khoa) => st[viec].filter((v) => !khoa || v.khoa === khoa).length;
  return st;
}

/**
 * Chép scripts/lib/canh-bao (và goi-lenh.mjs) ra thư mục tạm, thay chuỗi trong một tệp (một cặp, hay mảng cặp), trả đường bản sửa.
 * Ném lỗi khi chuỗi không có — đột biến không áp được thì ca chiều đỏ vô nghĩa.
 */
function banDotBien(tep, cu, moi) {
  const d = tam("dot-bien");
  cpSync(path.join(ROOT, "scripts/lib/canh-bao"), path.join(d, "scripts/lib/canh-bao"), { recursive: true });
  mkdirSync(path.join(d, "scripts/canh-bao-day"), { recursive: true });
  cpSync(path.join(ROOT, "scripts/canh-bao-day/goi-lenh.mjs"), path.join(d, "scripts/canh-bao-day/goi-lenh.mjs"));
  const f = path.join(d, tep);
  let s = readFileSync(f, "utf8");
  for (const [a, b] of Array.isArray(cu) ? cu : [[cu, moi]]) {
    if (!s.includes(a)) throw new Error(`banDotBien: không thấy chuỗi cần thay trong ${tep}`);
    s = s.replace(a, b);
  }
  writeFileSync(f, s);
  return (rel) => pathToFileURL(path.join(d, rel)).href;
}

// ================================================================= AC-1 kết cục từ launchd
const MA_TRAN_E1 = [
  // [ô, xongCũ (undefined = lần đọc đầu), launchctl, kết cục mong đợi]
  ["mã 0 lượt mới", 4, { runs: 5, ma: 0 }, "xanh"],
  ["mã 1 lượt mới", 4, { runs: 5, ma: 1 }, "do"],
  ["mã 143 lượt mới", 4, { runs: 5, ma: 143 }, "do"],
  ["tín hiệu 9 lượt mới", 4, { runs: 5, sig: 9 }, "do"],
  ["bị hệ thống dừng (last exit reason, không mã)", 4, { runs: 5, ly: "OS_REASON_RUNNINGBOARD | memory limit" }, "do"],
  ["đang chạy với runs tăng", 5, { state: "running", runs: 6, ma: 0 }, null],
  ["runs tăng 3", 2, { runs: 5, ma: 1 }, "do"],
  ["runs không đổi", 5, { runs: 5, ma: 1 }, null],
  ["runs 5→0 và (never exited)", 5, { runs: 0 }, null],
  ["runs 0→1 mã 0 (hồi sau khởi động)", 0, { runs: 1, ma: 0 }, "xanh"],
  ["5→1 mã 1", 5, { runs: 1, ma: 1 }, "do"],
  ["5→1 mã 0", 5, { runs: 1, ma: 0 }, "xanh"],
  ["5→1 đang chạy", 5, { state: "running", runs: 1 }, null],
  ["lần đọc đầu mã 1", undefined, { runs: 3, ma: 1 }, "do"],
];

test("VH5-AC-1 thuần: ma trận kết cục một lượt từ hai lần đọc launchctl print", () => {
  for (const [o, cu, s, mong] of MA_TRAN_E1) {
    const d = docLaunchctl(lc(s));
    assert.notEqual(d, null, `${o}: đọc ra null`);
    assert.equal(ketCuc(cu, d, []), mong, `ô «${o}»`);
  }
  assert.equal(docLaunchctl("\tstate = not running\n\tlast exit code = 0"), null, "thiếu dòng runs → không đo được");
  assert.equal(docLaunchctl("\truns = 4\n\tlast exit code = 0"), null, "thiếu dòng state → không đo được");
  assert.equal(docLaunchctl("\tstate = not running\n\truns = 4"), null, "có lượt xong mà không mã, không lý do → không đo được");
  assert.equal(docLaunchctl(null), null, "launchctl lỗi → không đo được");
  assert.equal(docLaunchctl("\tstate = running\n\truns = 9\n\t\tstate = active\n\tlast exit code = 1: Operation not permitted").ma, 1, "mã kèm chữ");
  assert.equal(docLaunchctl("\tstate = not running\n\truns = 9\n\t\tstate = active\n\tlast exit code = 0").dangChay, false, "dòng lồng hai tab không là trạng thái job");
});

const CHUP = JSON.parse(readFileSync(path.join(FX, "launchctl-2112.json"), "utf8"));
test("VH5-AC-1 thuần: docLaunchctl đọc được cả 23 mục chụp từ máy thu 21/12", () => {
  const chup = CHUP;
  assert.equal(Object.keys(chup).length, 23);
  for (const [bam, chu] of Object.entries(chup)) {
    for (const l of chu.split("\n")) assert.match(l, DONG_GIU, `mục ${bam.slice(0, 8)}: dòng ngoài năm khuôn`);
    assert.notEqual(docLaunchctl(chu), null, `mục ${bam.slice(0, 8)} không đọc được`);
  }
  // Lúc chụp không job nào đỏ (20 mã 0, 3 chưa chạy). Dựng lượt đỏ ngay trên chữ thật: chỉ thay dòng mã thoát, và thay bằng dòng hệ thống dừng.
  const xanh = Object.values(chup).filter((c) => c.includes("\tlast exit code = 0"));
  assert.equal(xanh.length, 20);
  for (const chu of xanh) {
    const d = docLaunchctl(chu);
    assert.equal(ketCuc(d.xong - 1, d), "xanh");
    const d1 = docLaunchctl(chu.replace("\tlast exit code = 0", "\tlast exit code = 1"));
    assert.deepEqual([d1.ma, ketCuc(d1.xong - 1, d1)], [1, "do"]);
    const d2 = docLaunchctl(chu.replace("\tlast exit code = 0", "\tlast exit reason = OS_REASON_RUNNINGBOARD"));
    assert.deepEqual([d2.biDung, ketCuc(d2.xong - 1, d2)], [true, "do"]);
  }
});

test("VH5-AC-1 thuần: khuôn dựng ma trận trùng từng chữ với 23 mục chụp từ máy thu", () => {
  for (const [bam, chu] of Object.entries(CHUP)) {
    const so = (k) => chu.match(new RegExp(`^\\t${k} = (\\d+)$`, "m"))?.[1];
    const ma = so("last exit code");
    assert.equal(lc({ state: chu.match(/^\tstate = (.+)$/m)[1], runs: Number(so("runs")), ma: ma === undefined ? null : Number(ma) }), chu, `mục ${bam.slice(0, 8)}`);
  }
});

/** Hai lần đọc liền của S09 qua xetJob; trả độ dài chuỗi đỏ sau lần hai. */
function chuoiSau(X, dau, sau) {
  const m = mayGia();
  const p = phien({ X });
  m.dat("s09-danh-ba", dau);
  p.buoc(m.goiLenh, Z("2026-12-16T02:05:00Z"));
  m.dat("s09-danh-ba", sau);
  p.buoc(m.goiLenh, Z("2026-12-16T02:10:00Z"));
  return p.tt.job["s09-danh-ba"].lien;
}
const O_CHUOI = [
  // [ô, lần đọc đầu (đỏ 1, trừ ô đầu), lần đọc sau, độ dài chuỗi đỏ mong đợi]
  ["lần đọc đầu mã 1 → đỏ 1", { runs: 3, ma: 1 }, { runs: 3, ma: 1 }, 1],
  ["runs tăng 3 → một kết cục", { runs: 5, ma: 1 }, { runs: 8, ma: 1 }, 2],
  ["runs không đổi → giữ", { runs: 5, ma: 1 }, { runs: 5, ma: 1 }, 1],
  ["đang chạy với runs tăng → giữ", { runs: 5, ma: 1 }, { state: "running", runs: 6, ma: 1 }, 1],
  ["5→0 và (never exited) → giữ", { runs: 5, ma: 1 }, { runs: 0 }, 1],
  ["5→1 mã 1 → đỏ thêm 1", { runs: 5, ma: 1 }, { runs: 1, ma: 1 }, 2],
  ["5→1 mã 0 → hồi", { runs: 5, ma: 1 }, { runs: 1, ma: 0 }, 0],
  ["5→1 đang chạy → giữ", { runs: 5, ma: 1 }, { state: "running", runs: 1 }, 1],
];

test("VH5-AC-1 qua xetJob: độ dài chuỗi đỏ ở từng ô, không chỉ kết cục; mỗi vế một chiều đỏ", async () => {
  const sai = (X) => O_CHUOI.filter(([, a, b, mong]) => chuoiSau(X, a, b) !== mong).map(([o]) => o);
  assert.deepEqual(sai(xetJob), []);
  const XJ = "scripts/lib/canh-bao/xet-job.mjs";
  const ban = async (cu, moi) => (await import(banDotBien(XJ, cu, moi)(XJ))).xetJob;
  // Số lượt tụt thì bỏ chuỗi cũ; cộng theo số lượt thay vì một kết cục.
  assert.deepEqual(sai(await ban("st.xong = d.xong;", "if (d.xong < st.xong) st.lien = 0;\n    st.xong = d.xong;")), ["5→0 và (never exited) → giữ", "5→1 mã 1 → đỏ thêm 1", "5→1 đang chạy → giữ"]);
  const congDon = [["st.xong = d.xong;", "const xongTruoc = st.xong ?? d.xong;\n    st.xong = d.xong;"], ["st.lien = (st.lien ?? 0) + 1;", "st.lien = (st.lien ?? 0) + Math.max(1, d.xong - xongTruoc);"]];
  assert.deepEqual(sai(await ban(congDon)), ["runs tăng 3 → một kết cục"]);
});

/** Một job không đo được trong ba lượt khi issue của nó đang mở: số WARN mỗi lượt, có giữ khoá không, số lần đóng. */
function khongDoDuoc(X, hong) {
  const m = mayGia();
  hong(m);
  const p = phien({ X });
  p.dieuKien = { "job-fail:s09-danh-ba": { mo: true, moLuc: "2026-12-16T02:00:00.000Z", baoCuoi: "2026-12-16T02:00:00.000Z", hoiLien: 0, nguon: null } };
  const ra = [0, 1, 2].map((i) => p.buoc(m.goiLenh, Z(`2026-12-16T02:${String(5 + 5 * i).padStart(2, "0")}:00Z`)).j);
  return [ra.map((j) => j.warn.filter((w) => w.includes("«s09-danh-ba» không đo được")).length), ra.every((j) => j.khongXet.has("job-fail:s09-danh-ba")), p.so("dong")];
}

test("VH5-AC-1 nối: nhãn không có, print thoát 113, đầu ra thiếu dòng runs → đúng một WARN mỗi lượt, giữ issue; chiều đỏ: nhãn vắng thì im", async () => {
  const kieu = {
    "nhãn không có": (m) => m.may.delete(m.nhanCua("s09-danh-ba")),
    "print thoát 113": (m) => m.o.inLoi.add(m.nhanCua("s09-danh-ba")),
    "thiếu dòng runs": (m) => {
      const goc = m.goiLenh.inJob;
      m.goiLenh.inJob = (n) => (n === m.nhanCua("s09-danh-ba") ? goc(n).replace(/^\truns = .*\n/m, "") : goc(n));
    },
  };
  for (const [o, hong] of Object.entries(kieu)) assert.deepEqual(khongDoDuoc(xetJob, hong), [[1, 1, 1], true, 0], o);
  const XJ = "scripts/lib/canh-bao/xet-job.mjs";
  const { xetJob: X } = await import(banDotBien(XJ, "if (!d) {", "if (!d && nhan) {")(XJ));
  assert.notDeepEqual(khongDoDuoc(X, kieu["nhãn không có"]), [[1, 1, 1], true, 0]);
  assert.deepEqual(khongDoDuoc(X, kieu["print thoát 113"]), [[1, 1, 1], true, 0], "đột biến chỉ đụng ô nhãn vắng");
});

test("VH5-AC-1 thuần: chiều đỏ của lượt đỏ dựng trên chữ thật — không đọc dòng hệ thống dừng, hay coi mọi mã là 0", async () => {
  const chu = Object.values(CHUP).find((c) => c.includes("\tlast exit code = 0"));
  const doc = (J) => ["last exit code = 1", "last exit reason = OS_REASON_RUNNINGBOARD"].map((dong) => {
    const d = J.docLaunchctl(chu.replace("last exit code = 0", dong));
    return d && J.ketCuc(d.xong - 1, d);
  });
  assert.deepEqual(doc({ docLaunchctl, ketCuc }), ["do", "do"]);
  const M = "scripts/lib/canh-bao/job.mjs";
  assert.deepEqual(doc(await import(banDotBien(M, 'k["last exit reason"] !== undefined || ', "")(M))), ["do", null]);
  assert.deepEqual(doc(await import(banDotBien(M, "mm ? Number(mm[1]) : null", "mm ? 0 : null")(M))), ["xanh", "do"]);
});

test("VH5-AC-1 thuần: chiều đỏ — bỏ trừ lượt đang chạy, hay chỉ đặt lại mốc khi runs giảm", async () => {
  const url = banDotBien("scripts/lib/canh-bao/job.mjs", "Number(k.runs) - (dangChay ? 1 : 0)", "Number(k.runs)");
  const J = await import(url("scripts/lib/canh-bao/job.mjs"));
  const do1 = MA_TRAN_E1.filter(([, cu, s, mong]) => J.ketCuc(cu, J.docLaunchctl(lc(s)), []) !== mong).map(([o]) => o);
  assert.ok(do1.includes("đang chạy với runs tăng"), `đột biến không trừ lượt đang chạy phải làm đỏ ô «đang chạy với runs tăng»: ${do1}`);
  const url2 = banDotBien("scripts/lib/canh-bao/job.mjs", "doc.xong > xongCu || (doc.xong < xongCu && doc.xong > 0)", "doc.xong > xongCu");
  const J2 = await import(url2("scripts/lib/canh-bao/job.mjs"));
  const do2 = MA_TRAN_E1.filter(([, cu, s, mong]) => J2.ketCuc(cu, J2.docLaunchctl(lc(s)), []) !== mong).map(([o]) => o);
  assert.ok(do2.includes("5→1 mã 1") && do2.includes("5→1 mã 0"), `đột biến đặt lại mốc phải làm đỏ hai ô 5→1 có mã: ${do2}`);
});

test("VH5-AC-1 nối: launchctl lỗi hay lạ khuôn → WARN không đo được, issue đang mở giữ, s03 vẫn mở cùng lượt", async () => {
  // Thuần: lietKe null → một WARN, không gọi inJob, khoá đang mở vào khongXet.
  const m = mayGia();
  m.o.lietLoi = true;
  const p = phien();
  p.dieuKien = { "job-fail:s09-danh-ba": { mo: true, moLuc: "2026-12-16T02:00:00.000Z", baoCuoi: "2026-12-16T02:00:00.000Z", hoiLien: 0, nguon: null } };
  const { j } = p.buoc(m.goiLenh, Z("2026-12-16T02:05:00Z"));
  assert.equal(j.warn.filter((w) => /launchctl list không đo được/.test(w)).length, 1);
  assert.equal(m.o.soInJob, 0, "launchctl list hỏng thì không gọi print lần nào");
  assert.ok(j.khongXet.has("job-fail:s09-danh-ba"));
  assert.equal(p.so("dong"), 0, "không đo được thì không đóng");
  // Một nhãn print lỗi (thoát 113) → WARN nêu tên job, khoá vào khongXet.
  const m2 = mayGia();
  m2.o.inLoi.add(m2.nhanCua("s09-danh-ba"));
  const r2 = phien().buoc(m2.goiLenh, Z("2026-12-16T02:05:00Z")).j;
  assert.ok(r2.warn.some((w) => w.includes("«s09-danh-ba» không đo được")), r2.warn.join("\n"));
  assert.ok(r2.khongXet.has("job-fail:s09-danh-ba"));
  // Đầu-cuối: cùng lượt launchctl hỏng, kênh S03 đứt vẫn mở khoá s03.
  const h = hop();
  h.ghi("alerts", "2026-12-16T09:00:30+07:00 WARN S03-SỐNG [b]: x\n");
  const r = await h.chay({ bayGio: Z("2026-12-16T02:05:00Z"), goiLenh: m.goiLenh });
  assert.ok(r.dong.some((l) => /launchctl list không đo được/.test(l)), r.dong.join("\n"));
  assert.deepEqual(h.mo(), ["s03"], "s03 vẫn được xét và mở");
});

// ================================================================= AC-3 ngưỡng từng job
// Mỏ neo của mọi con số «bao nhiêu job» trong tệp này: gõ tay, không lấy từ mã. Thêm job thì sửa ba chỗ: BANG_JOB, bảng này, runbook.
const BANG_VIET_TAY = [
  // [nhãn (nhãn mang tên nguồn: tám chữ đầu của băm), tên, ngưỡng, mã không tính]
  ["cloud-sync", "cloud-sync", 2, []],
  ["s03-nap-15phut", "s03-nap-15phut", 3, []],
  ["thu-duoi-s06", "thu-duoi-s06", 6, []],
  ["ops-apply", "ops-apply", 6, []],
  ["băm 835624eb", "s03-nap-dem", 1, []],
  ["băm 168bce17", "s06-ngay", 1, []],
  ["băm fd666e77", "s02-ngay", 1, []],
  ["smoke", "smoke", 1, []],
  ["collector", "collector", 1, []],
  ["s08-danh-muc", "s08-danh-muc", 1, []],
  ["s09-danh-ba", "s09-danh-ba", 1, []],
  ["s10-bang-hang", "s10-bang-hang", 1, []],
  ["thu-so-s06", "thu-so-s06", 1, [2]],
  ["do-chi-tieu-thu", "do-chi-tieu-thu", 1, []],
  ["sao-luu-ssd", "sao-luu-ssd", 1, []],
  ["sao-luu-ssd-kiem", "sao-luu-ssd-kiem", 1, []],
  ["sao-luu-ssd-kiem-db", "sao-luu-ssd-kiem-db", 1, []],
  ["colima-tu-len", "colima-tu-len", 1, []],
  ["so-luot-chay", "so-luot-chay", 2, []],
];
/** Job gỡ khỏi máy thu sau các bản chụp 21/12 (HT93, 24/12): còn trong bản chụp, không còn ở bảng. [nhãn, tên, mã không tính] */
const DA_GO = [["s16-thuoc-tinh", "s16-thuoc-tinh", [40]]];
const SO_JOB = BANG_VIET_TAY.length;
/** Tên trong khoá và chữ issue: job đã bật + ba bước model + chặn xoá của đồng bộ cloud (HT85) + hai tên của lượt nhanh S03 (PL22). */
const SO_TEN = SO_JOB + 6;

test("VH5-AC-3 thuần: bảng job so từng dòng với bảng viết tay", () => {
  assert.equal(BANG_JOB.length, SO_JOB);
  BANG_VIET_TAY.forEach(([nhan, ten, nguong, boQua], i) => {
    const j = BANG_JOB[i];
    assert.deepEqual([j.nhan ?? `băm ${j.bamNhan.slice(0, 8)}`, j.ten, j.nguong, [...j.boQua]], [nhan, ten, nguong, boQua], `dòng ${i + 1} (${ten})`);
  });
});

/** Ca ngưỡng của một job: `soDo` lượt đỏ rồi (tuỳ) xanh; trả số việc mở. `so` dùng ngưỡng thay. */
function caNguong(xet1, j, soDo, { xanhSau = true, them = 0 } = {}) {
  const m = mayGia();
  const p = phien({ thuMucLog: tam("nk") });
  let t = Z("2026-12-10T00:00:00Z").getTime();
  const buoc = () => {
    t += 5 * PHUT;
    p.buoc(m.goiLenh, new Date(t));
  };
  buoc();
  for (let i = 0; i < soDo + them; i++) {
    m.xong(j.ten, 1);
    buoc();
  }
  if (xanhSau) {
    m.xong(j.ten, 0);
    buoc();
    buoc();
  }
  return p;
}

test("VH5-AC-3 ngưỡng: mỗi job chuỗi ngưỡng−1 rồi xanh → 0 mở; chuỗi = ngưỡng → 1 mở, thêm 3 lượt đỏ vẫn 1 (hai ca mỗi job)", () => {
  let soCa = 0;
  for (const j of bangThu()) {
    const k = `job-fail:${j.ten}`;
    assert.equal(caNguong(xet, j, j.nguong - 1).so("mo", k), 0, `${j.ten}: ${j.nguong - 1} lượt đỏ rồi xanh không được mở`);
    soCa++;
    const p = caNguong(xet, j, j.nguong, { xanhSau: false, them: 3 });
    assert.equal(p.so("mo", k), 1, `${j.ten}: bằng ngưỡng ${j.nguong} (+3) phải mở đúng 1`);
    assert.ok(p.mo[0].tinHieu.includes("LAUNCHD"));
    soCa++;
  }
  assert.equal(soCa, 2 * SO_JOB);
});

test("VH5-AC-3 mã không tính: thu-so-s06 mã 2 không đỏ, không hồi, ghi «trạng thái đã biết»", () => {
  for (const [ten, maBo] of [["thu-so-s06", 2]]) {
    const k = `job-fail:${ten}`;
    const m = mayGia();
    const p = phien();
    let t = Z("2026-12-10T00:00:00Z").getTime();
    const buoc = () => p.buoc(m.goiLenh, new Date((t += 5 * PHUT)));
    for (let i = 0; i < 5; i++) {
      m.xong(ten, maBo);
      buoc();
    }
    assert.equal(p.so("mo", k), 0, `${ten}: 5 lượt mã ${maBo} không mở`);
    assert.equal(p.warn.filter((w) => w === `canh-bao: ${ten} mã ${maBo} — trạng thái đã biết, không tính`).length, 5);
    m.xong(ten, 1);
    buoc();
    assert.equal(p.so("mo", k), 1, `${ten}: mã 1 mở`);
    m.xong(ten, maBo);
    buoc();
    buoc();
    buoc();
    assert.equal(p.so("dong", k), 0, `${ten}: mã ${maBo} không làm hồi`);
    m.xong(ten, 0);
    buoc();
    buoc();
    assert.equal(p.so("dong", k), 1, `${ten}: mã 0 đóng`);
  }
});

test("VH5-AC-3 hồi rồi đỏ lại → issue thứ hai", () => {
  const m = mayGia();
  const p = phien();
  let t = Z("2026-12-10T00:00:00Z").getTime();
  const buoc = () => p.buoc(m.goiLenh, new Date((t += 5 * PHUT)));
  m.xong("s10-bang-hang", 1);
  buoc();
  m.xong("s10-bang-hang", 0);
  buoc();
  buoc();
  m.xong("s10-bang-hang", 1);
  buoc();
  assert.deepEqual([p.so("mo", "job-fail:s10-bang-hang"), p.so("dong", "job-fail:s10-bang-hang")], [2, 1]);
});

test("VH5-AC-3 chiều đỏ: >= thành > → mọi ca «bằng ngưỡng» đỏ", async () => {
  const url = banDotBien("scripts/lib/canh-bao/xet-job.mjs", "st.lien >= j.nguong ||", "st.lien > j.nguong ||");
  const { xetJob: xetDB } = await import(url("scripts/lib/canh-bao/xet-job.mjs"));
  let doCa = 0;
  for (const j of bangThu()) {
    const m = mayGia();
    let tt = null;
    let dk = {};
    let mo = 0;
    let t = Z("2026-12-10T00:00:00Z").getTime();
    for (let i = 0; i < j.nguong; i++) {
      m.xong(j.ten, 1);
      const r = xetDB({ goiLenh: m.goiLenh, trangThai: tt, dangMo: new Set(Object.keys(dk)), bayGio: new Date((t += 5 * PHUT)), bang: bangThu(), chuaBat: chuaBatThu() });
      const v = lapViec({ do: r.do, khongXet: r.khongXet, trangThaiCu: dk, bayGio: new Date(t) });
      tt = r.trangThaiMoi;
      dk = v.trangThaiMoi;
      mo += v.viec.filter((x) => x.viec === "mo").length;
    }
    if (mo !== 1) doCa++;
  }
  assert.equal(doCa, SO_JOB, "đột biến phải làm đỏ mọi ca bằng ngưỡng");
});

// ================================================================= AC-4 danh sách có tên
test("VH5-AC-4 thuần: 23 nhãn chụp 21/12 — mỗi nhãn đúng một bảng, năm nhãn chưa bật có lý do", () => {
  const chup = JSON.parse(readFileSync(path.join(FX, "nhan-23.json"), "utf8"));
  assert.equal(chup.length, 23);
  const daGo = DA_GO.map(([n]) => bamNhan(TIEN_TO + n));
  for (const b of daGo) assert.ok(chup.includes(b), "nhãn khai đã gỡ phải có trong bản chụp");
  const nhan23 = chup.filter((b) => !daGo.includes(b));
  const bat = BANG_JOB.map((j) => j.bamNhan);
  const chua = CHUA_BAT.map((j) => j.bamNhan);
  assert.equal(new Set([...bat, ...chua]).size, bat.length + chua.length, "không nhãn nào ở hai bảng");
  assert.deepEqual([...bat, ...chua].filter((b) => nhan23.includes(b)).sort(), [...nhan23].sort(), "đủ mọi nhãn chụp còn lại trong hai bảng");
  // Nhãn cài sau bản chụp: đúng bằng các dòng của bảng viết tay mà bản chụp không có (dòng «băm …» đều thuộc bản chụp).
  const themTay = BANG_VIET_TAY.filter(([nhan]) => !nhan.startsWith("băm ")).map(([nhan]) => bamNhan(TIEN_TO + nhan)).filter((b) => !nhan23.includes(b));
  assert.deepEqual([...bat, ...chua].filter((b) => !nhan23.includes(b)).sort(), themTay.sort(), "nhãn ngoài bản chụp đúng bằng nhãn thêm tay");
  for (const b of daGo) assert.ok(![...bat, ...chua].includes(b), "nhãn đã gỡ không còn ở bảng nào");
  assert.equal(CHUA_BAT.length, 5);
  for (const j of CHUA_BAT) assert.ok(j.lyDo && j.lyDo.trim().length > 0, `${j.ten}: thiếu lý do`);
  assert.equal(TEN_JOB.length, SO_TEN);
});

test("VH5-AC-4 năm nhãn chưa bật đỏ 20 lượt → 0 mở; cloud-sync cùng chuỗi → 1; nhãn lạ → một WARN, 0 gói", async () => {
  for (const j of [...chuaBatThu(), bangThu().find((x) => x.ten === "cloud-sync")]) {
    const m = mayGia();
    const p = phien();
    let t = Z("2026-12-10T00:00:00Z").getTime();
    for (let i = 0; i < 20; i++) {
      m.xong(j.ten, 1);
      p.buoc(m.goiLenh, new Date((t += 5 * PHUT)));
    }
    assert.equal(p.so("mo"), j.ten === "cloud-sync" ? 1 : 0, `${j.ten}: số mở`);
  }
  const m = mayGia();
  m.may.set(`${TIEN_TO}job-la`, { runs: 4, ma: 1 });
  const p = phien();
  p.buoc(m.goiLenh, Z("2026-12-10T00:05:00Z"));
  p.buoc(m.goiLenh, Z("2026-12-10T00:10:00Z"));
  assert.equal(p.warn.filter((w) => w.includes("job-la")).length, 2, "mỗi lượt đúng một WARN nêu nhãn lạ");
  assert.equal(p.so("mo"), 0, "nhãn lạ không mở");
  // Qua chayLuot với gh giả: đúng một dòng WARN, 0 gói gửi.
  const h = hop();
  const r = await h.chay({ bayGio: Z("2026-12-10T00:05:00Z"), goiLenh: m.goiLenh });
  assert.equal(r.dong.filter((l) => l.startsWith("WARN") && l.includes("job-la")).length, 1, r.dong.join("\n"));
  assert.deepEqual(h.gui(), [], "nhãn lạ không gửi gói nào");
});

test("VH5-AC-4 chiều đỏ: thêm job nạp S05 vào bảng bật → ca năm nhãn chưa bật đỏ với tên nhãn", () => {
  const s05 = chuaBatThu().find((j) => j.ten === "nap-s05");
  const bang = [...bangThu(), { ...s05, nguong: 1, boQua: [] }];
  const m = mayGia(bang, chuaBatThu().filter((j) => j !== s05));
  const p = phien({ bang, chuaBat: chuaBatThu().filter((j) => j.ten !== "nap-s05") });
  m.xong("nap-s05", 1);
  p.buoc(m.goiLenh, Z("2026-12-10T00:05:00Z"));
  assert.equal(p.so("mo", "job-fail:nap-s05"), 1, "bản đột biến mở issue cho nạp S05 — ca năm nhãn chưa bật bắt được");
});

// ---------------------------------------------------------------- gh giả (sh, nhanh: lượt đầu-cuối chạy hàng nghìn lần)
const GH_SH = `#!/bin/sh
D="$FAKE_GH_DIR"
case "$1 $2" in
  "repo view") echo true; exit 0 ;;
  "issue list")
    printf '['; s=''
    [ -f "$D/mo.txt" ] && while IFS= read -r k; do printf '%s{"body":"canh-bao-khoa: %s\\\\n"}' "$s" "$k"; s=','; done < "$D/mo.txt"
    printf ']'; exit 0 ;;
  api\\ repos/*/dispatches)
    p=$(cat)
    v=$(printf '%s' "$p" | sed -n 's/.*"viec":"\\([a-z]*\\)".*/\\1/p')
    k=$(printf '%s' "$p" | sed -n 's/.*"khoa":"\\([^"]*\\)".*/\\1/p')
    printf '%s %s\\n' "$v" "$k" >> "$D/gui.log"
    printf '%s\\n' "$p" >> "$D/goi-tin.log"
    if [ "$v" = mo ]; then echo "$k" >> "$D/mo.txt"; fi
    if [ "$v" = dong ] && [ -f "$D/mo.txt" ]; then grep -vxF "$k" "$D/mo.txt" > "$D/mo.tam"; mv "$D/mo.tam" "$D/mo.txt"; fi
    exit 0 ;;
esac
echo "gh gia: lenh la $*" >&2; exit 9
`;
const ENTRIES = docEntries(ROOT);

/** Hộp đầu-cuối: gốc tạm, gh giả, nguồn VH1 tạm; `chay` gọi chayLuot thật với goiLenh truyền vào. */
function hop() {
  const d = tam("hop");
  const bin = path.join(d, "gh");
  writeFileSync(bin, GH_SH);
  chmodSync(bin, 0o755);
  const goc = path.join(d, "goc");
  const home = path.join(d, "home");
  const nk = path.join(goc, "pipeline/logs");
  mkdirSync(nk, { recursive: true });
  mkdirSync(path.join(home, ".openclaw/logs"), { recursive: true });
  const nguon = {
    heartbeat: path.join(home, ".openclaw/logs/oneinvest-s03-pipe.log"),
    alerts: path.join(nk, "s03-watchdog-alerts.log"),
    songState: path.join(nk, "s03-watchdog-song-state"),
    watchdog: path.join(nk, "s03-watchdog.log"),
    cloudSync: path.join(nk, "cloud-sync.log"),
    jobLogs: [path.join(nk, "s09-danh-ba.log")],
  };
  const ghi = (k, s) => writeFileSync(nguon[k] ?? path.join(nk, k), s);
  const noi = (k, s) => appendFileSync(nguon[k] ?? path.join(nk, k), s);
  const gui = () => (existsSync(path.join(d, "gui.log")) ? readFileSync(path.join(d, "gui.log"), "utf8").trim().split("\n").filter(Boolean).map((l) => l.split(" ")) : []);
  const dem = (viec, khoa) => gui().filter(([v, k]) => v === viec && (!khoa || k === khoa)).length;
  const chay = (o = {}) => {
    process.env.FAKE_GH_DIR = d;
    return chayLuot({ goc, home, nguon, ghBin: bin, trangThai: path.join(d, "trang-thai.json"), docAiCalls: null, entries: ENTRIES, bangJob: bangThu(), chuaBat: chuaBatThu(), thuMucLog: nk, ...o });
  };
  return { d, goc, nk, nguon, ghi, noi, gui, dem, mo: () => gui().filter(([v]) => v === "mo").map(([, k]) => k), chay, tepTT: path.join(d, "trang-thai.json") };
}

// ================================================================= AC-2 lượt lịch hỏng, lượt tay xanh
async function caS09() {
  const h = hop();
  const m = mayGia();
  const t0 = Z("2026-12-16T02:10:00Z").getTime();
  let n = 0;
  const chay = async () => h.chay({ bayGio: new Date(t0 + n++ * 5 * PHUT), goiLenh: m.goiLenh });
  await h.chay({ bayGio: new Date(t0 - 5 * PHUT), goiLenh: m.goiLenh }); // bộ đẩy thấy runs 0 trước, nên lượt đỏ là 0→1
  m.xong("s09-danh-ba", 1);
  // Lượt gõ tay ngay sau đó ghi mã 0 vào cùng nhật ký (khuôn dòng wrapper thật) — launchd không đếm lượt này.
  h.noi("s09-danh-ba.log", "[s09-danh-ba/vn] start\n2026-12-16T09:20:00+0700 [s09 wrapper] kết thúc lượt · mã 0\n");
  for (let i = 0; i < 2016; i++) {
    if (i === 2 * 288) m.dat("s09-danh-ba", { runs: 0 }); // ngày 3: máy khởi động lại, (never exited)
    await chay();
  }
  const truocHoi = { mo: h.dem("mo", "job-fail:s09-danh-ba"), nhac: h.dem("nhac", "job-fail:s09-danh-ba"), dong: h.dem("dong", "job-fail:s09-danh-ba") };
  m.dat("s09-danh-ba", { runs: 1, ma: 0 });
  await chay();
  const dongSauMot = h.dem("dong", "job-fail:s09-danh-ba");
  await chay();
  return { truocHoi, dongSauMot, dongSau: h.dem("dong", "job-fail:s09-danh-ba"), h };
}

test("VH5-AC-2 S09 theo lịch thoát 1, lượt tay xanh: 1 mở, 27 nhắc trong 7 ngày, chỉ đóng sau lượt launchd mã 0", async () => {
  const { truocHoi, dongSauMot, dongSau } = await caS09();
  assert.deepEqual(truocHoi, { mo: 1, nhac: 27, dong: 0 }, "7 ngày × 288 lượt có khởi động lại ngày 3");
  assert.deepEqual([dongSauMot, dongSau], [0, 1], "lượt launchd mã 0 → chưa đóng ở lượt đầu, đóng ở lượt thứ hai");
  // Đối chứng: cùng chuyện ấy qua bộ đọc nhật ký cũ của VH1 (docTinHieu → xet) — lượt tay ghi bước mã 0 là đóng sau hai lượt.
  const f = path.join(tam("vh1"), "s09-danh-ba.log");
  writeFileSync(f, "");
  let dk = {};
  let vach = { [f]: 0 };
  let t = Z("2026-12-16T02:10:00Z").getTime();
  const vh1 = async (them) => {
    appendFileSync(f, them);
    const n = await docTinHieu({ jobLogs: [f] }, { bayGio: new Date(t), vachNuoc: vach });
    vach = n.vachNuocMoi;
    const r = xet(n.tinHieu, new Date(t), { jobBat: ["s09-danh-ba"], dangMo: new Set(Object.keys(dk)) });
    const v = lapViec({ do: r.do, khongXet: r.khongXet, trangThaiCu: dk, bayGio: new Date(t) });
    dk = v.trangThaiMoi;
    t += 5 * PHUT;
    return v.viec.filter((x) => x.khoa === "job-fail:s09-danh-ba").map((x) => x.viec);
  };
  // Nhật ký S09 thật chỉ có dòng wrapper, không có dòng JOB: khối cũ không thấy gì, không mở. Muốn so cách đóng thì cho nó dòng JOB.
  const wrapper = (ma) => `2026-12-16T09:10:03+0700 [s09 wrapper] kết thúc lượt · mã ${ma}\n`;
  assert.deepEqual([...(await vh1(wrapper(1))), ...(await vh1(wrapper(0)))], [], "khối cũ mù với nhật ký S09 thật");
  assert.deepEqual(await vh1("JOB STEP [s09-danh-ba] bước thu mã 1 giây 3 nhanh 0\nJOB FAIL [s09-danh-ba] bước thu mã 1\n"), ["mo"]);
  const tay = "JOB STEP [s09-danh-ba] bước thu mã 0 giây 3 nhanh 0\n";
  assert.deepEqual([...(await vh1(tay)), ...(await vh1(tay)), ...(await vh1(""))], ["dong"], "bộ đọc cũ đóng khi lượt tay xanh — hai cách phân biệt được");
});

test("VH5-AC-2 chiều đỏ: coi (never exited) là hồi → đóng khi lịch chưa chạy lại", async () => {
  const url = banDotBien("scripts/lib/canh-bao/job.mjs", [
    ["if (!coMoi) return null;", "if (!coMoi && !(doc.xong < (xongCu ?? 0))) return null;"],
    ["if (doc.ma === null) return null;", 'if (doc.ma === null) return doc.xong < (xongCu ?? 0) ? "xanh" : null;'],
  ]);
  const { xetJob: xetDB } = await import(url("scripts/lib/canh-bao/xet-job.mjs"));
  // Cùng một phép khẳng định cho mã thật và bản đột biến: đỏ với «đóng khi lịch chưa chạy lại».
  const kiem = (X) => {
    const m = mayGia();
    const p = phien({ X });
    const t0 = Z("2026-12-16T02:10:00Z").getTime();
    m.xong("s09-danh-ba", 1);
    for (let i = 0; i < 2016; i++) {
      if (i === 2 * 288) m.dat("s09-danh-ba", { runs: 0 });
      p.buoc(m.goiLenh, new Date(t0 + i * 5 * PHUT));
    }
    assert.equal(p.so("mo", "job-fail:s09-danh-ba"), 1);
    assert.equal(p.so("dong", "job-fail:s09-danh-ba"), 0, "đóng khi lịch chưa chạy lại");
  };
  kiem(xetJob);
  assert.throws(() => kiem(xetDB), /đóng khi lịch chưa chạy lại/);
});

// ================================================================= AC-5 deadlock
test("VH5-AC-5 fixture nhật ký không bị .gitignore bỏ qua (tệp bị bỏ qua thì xanh ở máy này, đỏ ở bản checkout sạch)", (t) => {
  // --no-index: xét cả tệp đã được thêm ép (git add -f), vì lần sau thêm tệp mới sẽ sót.
  const boQua = (ds) => {
    const r = spawnSync("git", ["-C", ROOT, "check-ignore", "--no-index", "--", ...ds], { encoding: "utf8" });
    return r.status === 0 || r.status === 1 ? r.stdout.split("\n").filter(Boolean) : null;
  };
  const ds = readdirSync(FX, { recursive: true }).map((f) => path.join("_acceptance/don-bao-dong-gia/fixtures", f));
  assert.ok(ds.length >= 10, `chỉ thấy ${ds.length} mục`);
  const ra = boQua(ds);
  if (ra === null) return t.skip("không phải kho git (bản xuất bằng git archive)");
  assert.deepEqual(ra, []);
  assert.equal(boQua(["_acceptance/don-bao-dong-gia/fixtures/nhat-ky/a.log"]).length, 1, "chiều đỏ: đuôi .log bị bỏ qua");
});

function luotDich(ten, f) {
  // Trả [lượt trước, lượt đích, lượt sau] của fixture ba lượt theo đúng luật cắt của catLuot.
  const chu = docFx(f);
  const ds = [];
  let con = chu;
  while (con.trim()) {
    const c = catLuot(ten, con, false);
    ds.unshift(c.luot);
    con = con.slice(0, con.length - c.luot.length);
  }
  return ds;
}

const FX_DEADLOCK = [
  ["cloud-sync", "cloud-sync-deadlock-1112.txt"],
  ["s03-nap-15phut", "s03-nap-15phut-deadlock-1012.txt"],
  ["s03-nap-15phut", "s03-nap-15phut-deadlock-1212.txt"],
];

test("VH5-AC-5 thuần: deadlock nằm đúng lượt — cắt ở lượt đích, không ở lượt trước hay sau", () => {
  for (const [ten, f] of FX_DEADLOCK) {
    const [truoc, dich, sau] = luotDich(ten, f);
    assert.equal(xetChu(dich, { ma: 1, biDung: false, tron: true }).deadlock, true, `${f}: lượt đích có deadlock`);
    assert.equal(xetChu(truoc, { ma: 0, biDung: false, tron: true }).deadlock, false, `${f}: lượt trước không`);
    assert.equal(xetChu(sau, { ma: 0, biDung: false, tron: true }).deadlock, false, `${f}: lượt sau không`);
    // RF-4: lượt đích xong rồi phần đầu lượt đang chạy → deadlock về lượt đích; chiều ngược (deadlock ở lượt đã xong trước) → không.
    const dauSau = sau.split("\n").slice(0, 2).join("\n");
    const c = catLuot(ten, `${truoc}${dich}${dauSau}`, true);
    assert.equal(xetChu(c.luot, { ma: 1, biDung: false, tron: true }).deadlock, true, `${f}: đang chạy lượt kế, lượt xong là lượt đích`);
    const c2 = catLuot(ten, `${dich}${sau}`, false);
    assert.equal(xetChu(c2.luot, { ma: 1, biDung: false, tron: true }).deadlock, false, `${f}: deadlock ở lượt trước không về lượt này`);
  }
});

test("VH5-AC-5 thuần: docKhoang đọc từ vạch, đọc lại từ đầu khi tệp xoay vòng, cắt ở trần thì bỏ nửa dòng và báo không trọn", () => {
  const f = path.join(tam("kh"), "a.log");
  writeFileSync(f, "dòng một\ndòng hai\n");
  const a = docKhoang(f);
  assert.deepEqual([a.chu, a.tron], ["dòng một\ndòng hai\n", true], "không vạch, tệp nhỏ: đọc trọn");
  appendFileSync(f, "dòng ba\n");
  const b = docKhoang(f, a.den);
  assert.deepEqual([b.chu, b.tron, b.den], ["dòng ba\n", true, a.den + Buffer.byteLength("dòng ba\n")], "từ vạch");
  writeFileSync(f, "mới\n");
  assert.equal(docKhoang(f, b.den).chu, "mới\n", "tệp ngắn hơn vạch (xoay vòng) → đọc từ đầu");
  writeFileSync(f, "x".repeat(50) + "\nđuôi một\nđuôi hai\n");
  const c = docKhoang(f, 0, { tranByte: 20 }); // 20 byte cuối cắt giữa «đuôi một»
  assert.deepEqual([c.chu, c.tron], ["đuôi hai\n", false], "quá trần: bỏ nửa dòng đầu, không trọn");
  assert.equal(docKhoang(path.join(path.dirname(f), "khong-co.log")), null, "tệp vắng → null");
  // Không trọn thì không bao giờ là «chỉ model» (ô AC-6) — dù chữ có dấu model.
  assert.equal(xetChu(docFx("s03-nap-dem-chi-model-1511.txt") + KET_DEM, { ma: 1, biDung: false, tron: false }).chiModel, false);
});

/** Ghi nhật ký job từng lượt rồi cho launchd giả xong lượt ấy — chạy phiên thuần. */
function phienNhatKy({ X } = {}) {
  const nk = tam("nk");
  const m = mayGia();
  const p = phien({ thuMucLog: nk, X });
  let t = Z("2026-12-10T00:00:00Z").getTime();
  const tep = (ten) => path.join(nk, ten === "cloud-sync" ? "cloud-sync.log" : `${ten}.log`);
  const buoc = (n = 1) => {
    for (let i = 0; i < n; i++) p.buoc(m.goiLenh, new Date((t += 5 * PHUT)));
  };
  const luot = (ten, chu, ma, them = {}) => {
    appendFileSync(tep(ten), chu.endsWith("\n") ? chu : `${chu}\n`);
    m.xong(ten, ma, them);
    buoc();
  };
  buoc();
  return { nk, m, p, buoc, luot, tep, gio: () => t, datGio: (x) => (t = x) };
}

test("VH5-AC-5 ba job × một lượt đỏ có deadlock → mở ngay với DEADLOCK; bỏ dòng deadlock → không (trừ ngưỡng 1)", () => {
  const ca = [
    ["cloud-sync", luotDich("cloud-sync", "cloud-sync-deadlock-1112.txt")[1]],
    ["s03-nap-15phut", luotDich("s03-nap-15phut", "s03-nap-15phut-deadlock-1012.txt")[1]],
    // Lượt đêm thật 27/11 (đủ các dòng của lượt 00:00, refresh-bait-gap mã 1); 14 ngày không có đêm nào deadlock nên chỉ thêm dòng lỗi ấy,
    // đúng chỗ bước hỏng in nó: ngay trước dòng JOB STEP của bước.
    ["s03-nap-dem", docFx("s03-nap-dem-bait-gap-2711.txt").replace(/^(?=JOB STEP \[[^\]]+\] bước refresh-bait-gap mã 1 )/m, "deadlock detected\n")],
  ];
  for (const [ten, dich] of ca) {
    assert.equal(dich.split("deadlock detected\n").length, 2, `${ten}: đúng một dòng deadlock`);
    const k = `job-fail:${ten}`;
    const a = phienNhatKy();
    a.luot(ten, dich, 1);
    assert.equal(a.p.so("mo", k), 1, `${ten}: một lượt deadlock mở ngay`);
    assert.ok(a.p.mo[0].tinHieu.includes("DEADLOCK"), `${ten}: tín hiệu DEADLOCK`);
    const b = phienNhatKy();
    b.luot(ten, dich.replace("deadlock detected\n", ""), 1);
    const mong = ten === "s03-nap-dem" ? 1 : 0;
    assert.equal(b.p.so("mo", k), mong, `${ten}: bỏ dòng deadlock`);
    if (mong) assert.ok(!b.p.mo[0].tinHieu.includes("DEADLOCK"), "mở vì ngưỡng 1, không DEADLOCK");
    const c = phienNhatKy();
    c.luot(ten, dich, 0);
    assert.equal(c.p.so("mo", k), 0, `${ten}: lượt mã 0 có deadlock (tự thử lại) không mở`);
    const d = phienNhatKy();
    d.luot(ten, dich, 0);
    d.luot(ten, dich.replace("deadlock detected\n", ""), 1);
    assert.equal(d.p.so("mo", k), mong, `${ten}: deadlock ở lượt trước, lượt này đỏ không deadlock`);
    assert.ok(!d.p.mo.some((v) => v.tinHieu.includes("DEADLOCK")), `${ten}: deadlock của lượt trước không về lượt này`);
  }
});

test("VH5-AC-5 cloud-sync: deadlock ở bước đầu đứng trước dòng mở lượt vẫn thuộc lượt ấy, không về lượt trước", async () => {
  const truoc = luotCloud(Z("2026-12-11T03:00:00Z"));
  const dich = "error: deadlock detected\n    at Client._handleErrorMessage\nJOB STEP [cloud-sync] bước ha-bung-het-han mã 1 giây 1 nhanh 0\nJOB FAIL [cloud-sync] bước ha-bung-het-han mã 1\nJOB STEP [cloud-sync] bước sync-cloud mã 0 giây 300 nhanh 0\n";
  const sau = luotCloud(Z("2026-12-11T03:30:00Z"));
  const kiem = (N) => [
    N.catLuot("cloud-sync", `${truoc}${dich}`, false).luot === dich,
    N.catLuot("cloud-sync", `${truoc}${dich}${sau}`, true).luot === dich,
    N.catLuot("cloud-sync", `${truoc}${dich}`, true).luot === truoc, // lượt có deadlock còn đang chạy: chưa tính cho lượt đã xong
  ];
  assert.deepEqual(kiem({ catLuot }), [true, true, true]);
  const a = phienNhatKy();
  a.luot("cloud-sync", truoc, 0);
  a.luot("cloud-sync", dich, 1);
  assert.equal(a.p.so("mo", "job-fail:cloud-sync"), 1);
  assert.ok(a.p.mo[0].tinHieu.includes("DEADLOCK"));
  // Chiều đỏ: lượt bắt đầu ở chính dòng mở (cách cũ) → cả ba vế sai.
  const url = banDotBien("scripts/lib/canh-bao/nhat-ky-luot.mjs", "mo.push(chot)", "mo.push(d.dau)");
  assert.deepEqual(kiem(await import(url("scripts/lib/canh-bao/nhat-ky-luot.mjs"))), [false, false, false]);
});

test("VH5-AC-5 chiều đỏ: đọc cả đuôi nhật ký thay vì phần của lượt → ca «deadlock ở lượt trước» đỏ", async () => {
  const url = banDotBien("scripts/lib/canh-bao/nhat-ky-luot.mjs", 'if (ten === "cloud-sync") {', 'if (ten === "cloud-sync") { return { luot: chu, phanSau: chu.length };');
  const N = await import(url("scripts/lib/canh-bao/nhat-ky-luot.mjs"));
  const [, dich, sau] = luotDich("cloud-sync", "cloud-sync-deadlock-1112.txt");
  const c = N.catLuot("cloud-sync", `${dich}${sau}`, false);
  assert.equal(N.xetChu(c.luot, { ma: 1, biDung: false, tron: true }).deadlock, true, "đột biến kéo deadlock lượt trước sang lượt này");
});

// Các ca dưới nhận xetJob làm tham số để chạy được cả bản đột biến: trả số việc mở, có so với kỳ vọng ở test gọi.
const luotSync = (loi = "", ma = 0) =>
  `JOB STEP [cloud-sync] bước ha-bung-het-han mã 0 giây 0 nhanh 0\n${loi}JOB STEP [cloud-sync] bước sync-cloud mã ${ma} giây 300 nhanh 0\n${ma ? `JOB FAIL [cloud-sync] bước sync-cloud mã ${ma}\n` : ""}`;
const LUOT_DEM = (buoc, ma) => `JOB STEP [s03-import-daily] bước ${buoc} mã ${ma} giây 9 nhanh 0\n${ma ? `JOB FAIL [s03-import-daily] bước ${buoc} mã ${ma}\n` : ""}`;

const CA_NHAT_KY = {
  // Lượt kế đã chạy và đã in dòng mở: deadlock là của lượt vừa xong.
  "lượt kế đang chạy, đã in dòng": (X) => {
    const a = phienNhatKy({ X });
    a.luot("cloud-sync", luotSync(), 0);
    appendFileSync(a.tep("cloud-sync"), luotSync("error: deadlock detected\n", 1) + "JOB STEP [cloud-sync] bước ha-bung-het-han mã 0 giây 0 nhanh 0\n");
    a.m.xong("cloud-sync", 1, { runs: 3, state: "running" });
    a.buoc();
    return a.p.mo.filter((v) => v.tinHieu.includes("DEADLOCK")).length;
  },
  // Lượt kế vừa chạy, chưa in dòng nào: dòng mở cuối vẫn là của lượt vừa xong.
  "lượt kế đang chạy, chưa in dòng": (X) => {
    const a = phienNhatKy({ X });
    a.luot("cloud-sync", luotSync(), 0);
    appendFileSync(a.tep("cloud-sync"), luotSync("error: deadlock detected\n", 1));
    a.m.xong("cloud-sync", 1, { runs: 3, state: "running" });
    a.buoc();
    const mo = a.p.mo.filter((v) => v.tinHieu.includes("DEADLOCK")).length;
    // Lượt đang chạy xong xanh: phần nó in ra sau vạch là của chính nó, issue đóng.
    appendFileSync(a.tep("cloud-sync"), luotSync());
    a.m.dat("cloud-sync", { runs: 3, state: "not running", ma: 0 });
    a.buoc(3);
    return mo === 1 && a.p.so("dong", "job-fail:cloud-sync") === 1 ? 1 : 0;
  },
  // Lượt chết trước khi in dòng nào, lượt kế đang chạy dở: phần dở không phải của lượt đã xong; lượt kế xong đỏ thì mở.
  "lượt câm rồi lượt kế đang chạy": (X) => {
    const a = phienNhatKy({ X });
    a.luot("cloud-sync", luotSync(), 0);
    appendFileSync(a.tep("cloud-sync"), "error: deadlock detected\nJOB STEP [cloud-sync] bước ha-bung-het-han mã 1 giây 1 nhanh 0\nJOB FAIL [cloud-sync] bước ha-bung-het-han mã 1\n");
    a.m.xong("cloud-sync", 143, { runs: 3, state: "running" });
    a.buoc();
    const som = a.p.so("mo");
    appendFileSync(a.tep("cloud-sync"), "JOB STEP [cloud-sync] bước sync-cloud mã 0 giây 300 nhanh 0\n");
    a.m.dat("cloud-sync", { runs: 3, state: "not running", ma: 0 });
    a.buoc();
    return som === 0 && a.p.so("mo") === 0 ? 1 : 0;
  },
  // Lượt đang chạy đã in deadlock trước lần đọc: vạch dừng ở đầu phần của nó (tính bằng byte), nên lượt sau đọc lại được.
  "deadlock của lượt đang chạy in trước lần đọc": (X) => {
    const a = phienNhatKy({ X });
    a.luot("cloud-sync", luotSync(), 0);
    appendFileSync(a.tep("cloud-sync"), luotSync() + "deadlock detected\nJOB STEP [cloud-sync] bước ha-bung-het-han mã 1 giây 1 nhanh 0\nJOB FAIL [cloud-sync] bước ha-bung-het-han mã 1\n");
    a.m.xong("cloud-sync", 0, { runs: 3, state: "running" });
    a.buoc();
    const som = a.p.so("mo");
    appendFileSync(a.tep("cloud-sync"), "JOB STEP [cloud-sync] bước sync-cloud mã 0 giây 300 nhanh 0\n");
    a.m.dat("cloud-sync", { runs: 3, state: "not running", ma: 1 });
    a.buoc();
    return som === 0 && a.p.mo.filter((v) => v.tinHieu.includes("DEADLOCK")).length === 1 ? 1 : 0;
  },
  // Lượt bị dừng trước dòng kết: phần còn lại sau dòng kết cuối là lượt ấy.
  "bị dừng trước dòng kết": (X) => {
    const a = phienNhatKy({ X });
    a.luot("s03-nap-15phut", "JOB STEP [s03-import-daily] bước nap mã 0 giây 9 nhanh 1\nlượt nhanh: bỏ đọc gộp + enrich (chạy ở lượt 00:00)\n", 0);
    a.luot("s03-nap-15phut", "JOB STEP [s03-import-daily] bước nap mã 0 giây 9 nhanh 1\nerror: deadlock detected\n", 143);
    return a.p.mo.filter((v) => v.tinHieu.includes("DEADLOCK")).length;
  },
  // Deadlock, xanh, rồi đỏ một lượt không deadlock (ngưỡng 2): không mở lần hai.
  "cờ deadlock cũ sau lượt xanh": (X) => {
    const a = phienNhatKy({ X });
    a.luot("cloud-sync", luotSync("error: deadlock detected\n", 1), 1);
    a.luot("cloud-sync", luotSync(), 0);
    a.buoc(3);
    a.luot("cloud-sync", luotSync("", 1), 1);
    return a.p.so("mo", "job-fail:cloud-sync");
  },
};

test("VH5-AC-5 qua xetJob: lượt kế đang chạy (đã in, chưa in, sau một lượt câm), vạch, lượt bị dừng trước dòng kết, cờ deadlock cũ; mỗi vế một chiều đỏ", async () => {
  const XJ = "scripts/lib/canh-bao/xet-job.mjs";
  const NL = "scripts/lib/canh-bao/nhat-ky-luot.mjs";
  for (const [ten, ca] of Object.entries(CA_NHAT_KY)) assert.equal(ca(xetJob), 1, ten);
  const dot = [
    [XJ, "catLuot(j.ten, k.chu, d.dangChay, soXong)", "catLuot(j.ten, k.chu, false, soXong)", "lượt kế đang chạy, đã in dòng"],
    [XJ, "catLuot(j.ten, k.chu, d.dangChay, soXong)", "catLuot(j.ten, k.chu, d.dangChay)", "lượt kế đang chạy, chưa in dòng"],
    [NL, " && RE_SYNC_CLOUD.test(chu.slice(mo.at(-1), chot))", "", "lượt câm rồi lượt kế đang chạy"],
    [XJ, "d.dangChay ? k.den - Buffer.byteLength(k.chu.slice(c.phanSau)) : k.den", "k.den", "deadlock của lượt đang chạy in trước lần đọc"],
    [XJ, "Buffer.byteLength(k.chu.slice(c.phanSau))", "k.chu.slice(c.phanSau).length", "deadlock của lượt đang chạy in trước lần đọc"],
    [NL, "if (!dangChay && conLai.trim() !== \"\") return", "if (false) return", "bị dừng trước dòng kết"],
    [XJ, "Object.assign(st, { lien: 0, tu: null, deadlock: false,", "Object.assign(st, { lien: 0, tu: null,", "cờ deadlock cũ sau lượt xanh"],
  ];
  for (const [tep, cu, moi, ten] of dot) {
    const { xetJob: X } = await import(banDotBien(tep, cu, moi)(XJ));
    assert.notEqual(CA_NHAT_KY[ten](X), 1, `đột biến phải làm đỏ ca «${ten}»`);
  }
});

test("VH5-AC-5 băm tệp nhật ký của ba job khớp tên tệp mà plist trong kho khai", () => {
  // Tìm plist theo băm nhãn, không viết nhãn hay tên tệp mang nguồn vào đây.
  const thu = path.join(ROOT, "pipeline/cron");
  const plist = readdirSync(thu).filter((f) => f.endsWith(".plist"));
  const khop = (j) => {
    const f = plist.find((x) => bamNhan(x.replace(/\.plist$/, "")) === j.bamNhan);
    if (!f) return `không thấy plist của ${j.ten}`;
    const ra = readFileSync(path.join(thu, f), "utf8").match(/<key>StandardOutPath<\/key>\s*<string>([^<]+)</)?.[1];
    const ten = path.basename(ra ?? "");
    return j.nhatKy.ten ? j.nhatKy.ten === ten : j.nhatKy.bam === createHash("sha256").update(ten).digest("hex");
  };
  const ds = BANG_JOB.filter((j) => j.nhatKy);
  assert.equal(ds.length, 3);
  for (const j of ds) assert.equal(khop(j), true, j.ten);
  const dem = ds.find((j) => j.nhatKy.bam);
  assert.equal(khop({ ...dem, nhatKy: { bam: "0".repeat(64) } }), false, "chiều đỏ: sai băm");
});

// ================================================================= AC-6 lỗi riêng của bước model
const KET_DEM = "JOB STEP [s03-import-daily] bước enrich-run mã 0 giây 5 nhanh 0\n";
const CHI_MODEL = {
  // Lượt thật 15/11 (đọc gộp hỏng vì gateway) và mẫu soát 15/11; enrich-run mã 3 là khuôn lỗi model của bước enrich.
  "doc-gop-hang-ngay": { ten: "s03-nap-dem", chu: () => docFx("s03-nap-dem-chi-model-1511.txt") + KET_DEM, ma: 1 },
  "mau-soat-cuon-chieu": { ten: "cloud-sync", chu: () => docFx("cloud-sync-mau-soat-1511.txt"), ma: 1 },
  "enrich-run": { ten: "s03-nap-dem", chu: () => "JOB STEP [s03-import-daily] bước enrich-run mã 3 giây 5 nhanh 0\nJOB FAIL [s03-import-daily] bước enrich-run mã 3\n", ma: 3 },
};
const BIEN_THE_E6 = [
  // [ô, sửa chữ của lượt, chiModel mong đợi]
  ["có dấu model", (c) => c, true],
  ["thêm bước khác hỏng", (c) => `JOB STEP [s03-import-daily] bước refresh-bait-gap mã 1 giây 7 nhanh 0\nJOB FAIL [s03-import-daily] bước refresh-bait-gap mã 1\n${c}`, false],
  ["có deadlock", (c) => `deadlock detected\n${c}`, false],
  ["có ECONNREFUSED hoặc recovery mode", (c) => `ECONNREFUSED\nrecovery mode\n${c}`, false],
  ["không dấu model", (c) => c.replace(/moi loi goi hong \([^)]*\)\n/g, "").replace(/doc-gop-s03 chay lỗi \(mã \d+\)\n/g, "").replace(/enrich-run mã 3/g, "enrich-run mã 1"), false],
];

test("VH5-AC-6 thuần: ma trận 15 ô + 3 ô, và đêm 16/12 thật là lỗi thật", () => {
  let o = 0;
  for (const [buoc, c] of Object.entries(CHI_MODEL)) {
    for (const [ten, sua, mong] of BIEN_THE_E6) {
      const ma = ten === "không dấu model" && buoc === "enrich-run" ? 1 : c.ma;
      assert.equal(xetChu(sua(c.chu()), { ma, biDung: false, tron: true }).chiModel, mong, `${buoc} × ${ten}`);
      o++;
    }
  }
  assert.equal(o, 15);
  const dg = CHI_MODEL["doc-gop-hang-ngay"].chu();
  assert.equal(xetChu(dg.replace(/mã 1/g, "mã 4"), { ma: 4, biDung: false, tron: true }).chiModel, false, "het-tien mã 4");
  assert.equal(xetChu(dg.replace(/mã 1/g, "mã 5"), { ma: 5, biDung: false, tron: true }).chiModel, false, "thiếu khoá mã 5");
  assert.equal(xetChu(dg.replace(/mã 1/g, "mã 7"), { ma: 7, biDung: false, tron: true }).chiModel, false, "không xét được trần chung mã 7: hỏng thật, không phải model thoáng qua");
  assert.equal(xetChu(dg, { ma: 1, biDung: false, tron: false }).chiModel, false, "nhật ký không đọc trọn");
  // RF-1: hai bước con cùng hỏng mà chỉ một dấu model.
  assert.equal(xetChu(dg.replace(/moi loi goi hong \([^)]*\)\n/, ""), { ma: 1, biDung: false, tron: true }).chiModel, false, "RF-1");
  // RF-2: mã thoát không khớp bước hỏng (124 quá giờ), hay bị hệ thống dừng.
  assert.equal(xetChu(dg, { ma: 124, biDung: false, tron: true }).chiModel, false, "RF-2 mã 124");
  assert.equal(xetChu(dg, { ma: null, biDung: true, tron: true }).chiModel, false, "RF-2 bị dừng");
  // Ca thật: đêm 16/12 DB sập (lượt cuối của fixture), và đọc gộp 27/11 kèm refresh-bait-gap hỏng.
  const dem16 = catLuot("s03-nap-dem", docFx("s03-nap-dem-db-hong-1612.txt"), false).luot;
  assert.equal(xetChu(dem16, { ma: 1, biDung: false, tron: true }).chiModel, false, "đêm 16/12 thật");
  assert.equal(xetChu(docFx("s03-nap-dem-bait-gap-2711.txt"), { ma: 1, biDung: false, tron: true }).chiModel, false, "27/11 thật");
  // Mã 75 của đọc gộp (lượt khác giữ khoá) không phải hỏng.
  assert.deepEqual(xetChu("JOB STEP [s03-import-daily] bước doc-gop-hang-ngay mã 75 giây 1 nhanh 0\n" + KET_DEM, { ma: 0, biDung: false, tron: true }).buocHong, []);
});

const DAU_DB_THU = ["deadlock detected", "connect ECONNREFUSED 127.0.0.1:5433", "the database system is in recovery mode", "Connection terminated unexpectedly", "terminating connection due to administrator command"];

test("VH5-AC-6 từng dấu DB một ô riêng (3 bước × 5 dấu); chiều đỏ: bỏ một dấu thì đúng ô của dấu ấy đỏ", async () => {
  const sai = (x) => DAU_DB_THU.filter((dau) => Object.values(CHI_MODEL).some((c) => x(`${dau}\n${c.chu()}`, { ma: c.ma, biDung: false, tron: true }).chiModel));
  assert.deepEqual(sai(xetChu), [], "có dấu DB thì là lỗi thật");
  const mau = ["/deadlock detected/, ", "/ECONNREFUSED/, ", "/recovery mode/, ", "/Connection terminated/, ", ", /terminating connection/"];
  for (const [i, m] of mau.entries()) {
    const url = banDotBien("scripts/lib/canh-bao/nhat-ky-luot.mjs", m, "");
    assert.deepEqual(sai((await import(url("scripts/lib/canh-bao/nhat-ky-luot.mjs"))).xetChu), [DAU_DB_THU[i]], `bỏ ${m}`);
  }
});

const NL6 = "scripts/lib/canh-bao/nhat-ky-luot.mjs";
/** Lượt cloud-sync hỏng ở mẫu soát, đầu ra lỗi của lệnh con chép nguyên (khuôn dòng của mau-soat-cuon-chieu.mjs). */
const luotMauSoat = (ma, ra = "") =>
  `${luotSync()}mau-soat: doc-gop-s03 chay lỗi (mã ${ma}): ${ra}\nJOB STEP [cloud-sync] bước mau-soat-cuon-chieu mã 1 giây 3 nhanh 0\nJOB FAIL [cloud-sync] bước mau-soat-cuon-chieu mã 1\nJOB STEP [cloud-sync] bước do-lam-giau mã 0 giây 2 nhanh 0\n`;
const lui = (lop) => `JOB WARN [doc-gop-s03] chuyen-duong: anthropic/claude-haiku-5.5 anthropic -> gateway (${lop})`;
const luotEnrich = (dong, ma = 3) => `${LUOT_DEM("doc-gop-hang-ngay", 0)}${dong}\n${LUOT_DEM("enrich-run", ma)}`;
const luotHaiNgay = (qua, kia, dong = "hang-ngay: moi loi goi hong (3/3: het-gio:-:-:APIConnectionTimeoutError)\n") => {
  const b = (n, m) => `JOB STEP [doc-gop-hang-ngay] bước ${n} mã ${m} giây 9 nhanh 0\n${m ? `JOB FAIL [doc-gop-hang-ngay] bước ${n} mã ${m}\n` : ""}`;
  return `${dong}${b("hom-qua", qua)}${b("hom-kia", kia)}${LUOT_DEM("doc-gop-hang-ngay", qua || kia)}${KET_DEM}`;
};
// [ô, chữ của lượt, mã thoát của job, chỉ lỗi model?]
const O_MODEL = [
  ["mẫu soát mã 1 trơn", luotMauSoat(1), 1, true],
  ["mẫu soát mã 1, lùi đường vì máy chủ", luotMauSoat(1, "JOB WARN [doc-gop-s03] khac\nmoi loi goi hong"), 1, true],
  ...["2", "5", "6", "null", "137", "10"].map((m) => [`mẫu soát mã con ${m}`, luotMauSoat(m, "x"), 1, false]),
  ["mẫu soát vỡ chương trình", luotMauSoat(1, "TypeError: x\n    at main (doc-gop-s03.ts:1:1)"), 1, false],
  ["mẫu soát vỡ sau một dòng JOB", luotMauSoat(1, "x\nJOB WARN [doc-gop-s03] khac\n    at main (doc-gop-s03.ts:1:1)"), 1, false],
  ["mẫu soát khoá bị từ chối", luotMauSoat(1, "JOB FAIL [doc-gop-s03] khoa: gateway 401 -"), 1, false],
  ["mẫu soát khoá bị từ chối sau khi lùi đường", luotMauSoat(1, `${lui("khoa:401:authentication_error:AuthenticationError")}\nJOB FAIL [doc-gop-s03] khoa: gateway 401 -`), 1, false],
  ["enrich máy chủ quá tải", luotEnrich("  ✗ LLM: 529 {\"type\":\"error\",\"error\":{\"type\":\"overloaded_error\""), 3, true],
  ["enrich thiếu bộ nhớ", luotEnrich("  ✗ LLM: Failed after 3 attempts. Last error: AI_APICallError: insufficient memory: the "), 3, true],
  ["enrich mã 2 lỗi ghi", luotEnrich("✗ ghi lỗi 1 tin", 2), 2, false],
  ["enrich 401", luotEnrich("  ✗ LLM: 401 {\"type\":\"error\""), 3, false],
  ["enrich 402", luotEnrich("  ✗ LLM: 402 {\"type\":\"error\""), 3, false],
  ["enrich hết credit mã 400, cắt ở 80 ký tự", luotEnrich(`  ✗ LLM: ${'400 {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low'.slice(0, 80)}`), 3, false],
  ["enrich gateway khoá sai", luotEnrich("  ✗ LLM: Invalid API key or token."), 3, false],
  ["enrich đường đầu hết tiền", luotEnrich(`${lui("het-tien:402:billing_error:APIError").replace("doc-gop-s03", "enrich-text")}\n  ✗ LLM: 500 loi`), 3, false],
  ["enrich đường đầu thiếu khoá", luotEnrich(lui("thieu-khoa ANTHROPIC_API_KEY").replace("doc-gop-s03", "enrich-text")), 3, false],
  ["đọc gộp hôm qua hỏng, hôm kia hết giờ dừng sạch", luotHaiNgay(1, 75), 1, true],
  ["đọc gộp hôm qua hỏng, hôm kia chạm trần", luotHaiNgay(1, 3), 1, false],
  ["đọc gộp hai ngày hỏng, một dấu", luotHaiNgay(1, 1), 1, false],
];
const oSai = (x) => O_MODEL.filter(([, chu, ma, mong]) => x(chu, { ma, biDung: false, tron: true }).chiModel !== mong).map(([o]) => o);

test("VH5-AC-6 lỗi model hay cần người: mã con mẫu soát, hết tiền, khoá sai, thiếu khoá, hết giờ dừng sạch; mỗi vế một chiều đỏ", async () => {
  assert.match(docFx("cloud-sync-mau-soat-1511.txt"), /doc-gop-s03 chay lỗi \(mã 1\)/, "khuôn dòng thật");
  assert.deepEqual(oSai(xetChu), []);
  const dot = [
    ["    !coTienKhoa &&\n", "", ["mẫu soát khoá bị từ chối", "mẫu soát khoá bị từ chối sau khi lùi đường", "enrich 401", "enrich 402", "enrich hết credit mã 400, cắt ở 80 ký tự", "enrich gateway khoá sai", "enrich đường đầu hết tiền", "enrich đường đầu thiếu khoá"]],
    ["  /chuyen-duong: .*\\((?:het-tien|khoa|thieu-khoa)\\b/,\n", "", ["enrich đường đầu hết tiền", "enrich đường đầu thiếu khoá"]],
    ["  /JOB FAIL \\[doc-gop-s03\\] (?:het-tien|khoa):/,\n", "", ["mẫu soát khoá bị từ chối"]], // ô có lùi đường còn vế trên giữ
    ["|.*(?:Your cred|insufficient[ _]funds|billing_error|API key|authenticat)", "", ["enrich hết credit mã 400, cắt ở 80 ký tự", "enrich gateway khoá sai"]],
    ['.split("\\nJOB STEP ")', '.split("\\nJOB ")', ["mẫu soát vỡ sau một dòng JOB"]],
    ['d.startsWith("1)")', 'd.startsWith("1")', ["mẫu soát mã con 137", "mẫu soát mã con 10"]],
    ['d.startsWith("1)") && ', "", ["mẫu soát mã con 2", "mẫu soát mã con 5", "mẫu soát mã con 6", "mẫu soát mã con null", "mẫu soát mã con 137", "mẫu soát mã con 10"]],
    ['"enrich-run") return b.ma === 3', '"enrich-run") return b.ma >= 2', ["enrich mã 2 lỗi ghi"]],
    ["mã (?!75\\b)/", "/", ["đọc gộp hôm qua hỏng, hôm kia hết giờ dừng sạch"]],
  ];
  const ra = [];
  for (const [cu, moi, mong] of dot) {
    const { xetChu: x } = await import(banDotBien(NL6, cu, moi)(NL6));
    ra.push([cu, oSai(x), mong]);
  }
  assert.deepEqual(ra.map(([cu, sai]) => [cu, sai]), ra.map(([cu, , mong]) => [cu, mong]));
});

/** Chữ do BÊN GHI THẬT in: gọi hàm xuất của agent (qua tsx), goiDocGopThat với node giả, job_run của job-step.sh. */
async function benGhi() {
  const lop = { khoa: "khoa:401:authentication_error:AuthenticationError", tien: "het-tien:402:billing_error:APIError", thieu: "thieu-khoa ANTHROPIC_API_KEY" };
  const ma = `import { dongChuyenDuong as c, dongDung } from "./src/enrich/doc-gop-s03/chay.ts"; import { dongChuyenDuong as e } from "./src/runtime/loop.ts";
    const L = ${JSON.stringify(lop)}; const g = "anthropic/claude-haiku-5.5";
    console.log(JSON.stringify({ docGop: Object.fromEntries(Object.entries(L).map(([k, v]) => [k, c(g, "anthropic", "gateway", v)])),
      enrich: Object.fromEntries(Object.entries(L).map(([k, v]) => [k, e("enrich-text", g, "anthropic", "gateway", v)])),
      dungKhoa: dongDung({ dung: "khoa", loiDung: "khoa:401:-:GatewayAuthenticationError", duongDung: "gateway" }) }));`;
  const r = spawnSync(process.execPath, ["--import", "tsx", "--input-type=module", "-e", ma], { cwd: path.join(ROOT, "agent"), encoding: "utf8", timeout: 60_000 });
  assert.equal(r.status, 0, `bên ghi của agent không chạy được: ${r.stderr.slice(0, 300)}`);
  const W = JSON.parse(r.stdout.trim().split("\n").at(-1));
  // Hai dòng in ngay trong thân lệnh (không có hàm xuất): lấy đúng mẫu chuỗi trong mã nguồn rồi tính.
  const mau = (tep, re, ...ts) => {
    const m = readFileSync(path.join(ROOT, tep), "utf8").match(re);
    assert.ok(m, `không thấy mẫu dòng trong ${tep}`);
    return new Function(...ts, `return ${m[1]}`);
  };
  W.llm = mau("agent/scripts/enrich-run.ts", /console\.log\((`  ✗ LLM: [^\n]*`)\);/, "e");
  W.moiHong = mau("agent/src/enrich/doc-gop-s03/hang-ngay.ts", /logLoi\((`hang-ngay: moi loi goi hong [^\n]*`)\);/, "kq", "lop");
  const { goiDocGopThat, xuLyLoiMain } = await import(pathToFileURL(path.join(ROOT, "pipeline/mau-soat-cuon-chieu.mjs")).href);
  W.mauSoat = async (maCon, loi) => {
    const cu = process.env.DOC_GOP_NODE;
    const f = path.join(tam("loi-con"), "loi");
    writeFileSync(f, loi);
    process.env.DOC_GOP_NODE = nodeGia(`cat '${f}' >&2; exit ${maCon}`);
    try {
      return await goiDocGopThat(["1"], 0.05, { runId: "thu" }).then(() => assert.fail("phải ném"), xuLyLoiMain);
    } finally {
      if (cu === undefined) delete process.env.DOC_GOP_NODE;
      else process.env.DOC_GOP_NODE = cu;
    }
  };
  // buoc: [nhãn, chữ bước in, mã] → stderr thật của job_run, cùng mã thoát của job.
  W.job = (job, buoc) => {
    const d = tam("job-run");
    const lenh = buoc.map(([nhan, chu, m], i) => {
      writeFileSync(path.join(d, `${i}`), chu ? `${chu}\n` : "");
      return `job_run ${job} ${nhan} bash -c 'cat "${path.join(d, `${i}`)}" >&2; exit ${m}'`;
    });
    const x = spawnSync("bash", ["-c", `source '${path.join(ROOT, "scripts/lib/job-step.sh")}'; ${lenh.join("; ")}; exit "$JOB_RC"`], { encoding: "utf8", timeout: 20_000 });
    return { chu: x.stderr, ma: x.status };
  };
  return W;
}

test("VH5-AC-6 bên ghi thật: lượt dựng từ chính các hàm in nhật ký cho cùng kết luận; chữ gõ trong ma trận bằng chữ bên ghi", async () => {
  const W = await benGhi();
  // 1. Chuỗi gõ trong O_MODEL đúng bằng chữ bên ghi in.
  assert.equal(lui("khoa:401:authentication_error:AuthenticationError"), W.docGop.khoa);
  assert.equal(lui("het-tien:402:billing_error:APIError").replace("doc-gop-s03", "enrich-text"), W.enrich.tien);
  assert.equal(lui("thieu-khoa ANTHROPIC_API_KEY").replace("doc-gop-s03", "enrich-text"), W.enrich.thieu);
  assert.ok(W.dungKhoa.startsWith("JOB FAIL [doc-gop-s03] khoa: gateway 401 "), W.dungKhoa);
  // 2. Lượt trọn do bên ghi in, qua đúng phép cắt của bên ghi (400 ký tự ở mẫu soát, 80 ở enrich).
  const cs = async (maCon, loi) => {
    const l = await W.mauSoat(maCon, loi);
    return W.job("cloud-sync", [["ha-bung-het-han", "", 0], ["sync-cloud", "", 0], ["mau-soat-cuon-chieu", l.dong.join("\n"), l.ma], ["do-lam-giau", "", 0]]);
  };
  const enr = (dong) => W.job("s03-import-daily", [["refresh-bait-gap", "", 0], ["doc-gop-hang-ngay", "", 0], ["enrich-run", dong, 3]]);
  const dg = (kq, lop) => {
    const con = W.job("doc-gop-hang-ngay", [["hom-qua", W.moiHong(kq, lop), 1], ["hom-kia", "", 0]]);
    return W.job("s03-import-daily", [["doc-gop-hang-ngay", con.chu.trimEnd(), con.ma], ["enrich-run", "", 0]]);
  };
  const Loi = (m) => W.llm(new Error(m));
  const O = [
    ["cloud-sync", "mẫu soát mã 1 trơn", await cs(1, ""), true],
    ["cloud-sync", "mẫu soát mã 2", await cs(2, "doc-gop-s03 chay: x"), false],
    ["cloud-sync", "mẫu soát hết tiền (mã 4)", await cs(4, "x"), false],
    ["cloud-sync", "mẫu soát khoá bị từ chối", await cs(1, `${W.dungKhoa}\n`), false],
    ["cloud-sync", "mẫu soát ba lần lùi vì khoá rồi dừng, dài quá 400 ký tự", await cs(1, `${`${W.docGop.khoa}\n`.repeat(3)}${W.dungKhoa}\n`), false],
    ["cloud-sync", "mẫu soát vỡ chương trình", await cs(1, "TypeError: x\n    at main (doc-gop-s03.ts:1:1)\n"), false],
    ["s03-nap-dem", "enrich máy chủ quá tải", enr(Loi('529 {"type":"error","error":{"type":"overloaded_error","message":"Overloaded"}}')), true],
    ["s03-nap-dem", "enrich hết credit", enr(Loi('400 {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access"}}')), false],
    ["s03-nap-dem", "enrich đường đầu hết tiền", enr(`${W.enrich.tien}\n${Loi("500 loi")}`), false],
    ["s03-nap-dem", "enrich đường đầu thiếu khoá", enr(W.enrich.thieu), false],
    ["s03-nap-dem", "đọc gộp mọi lời gọi hỏng", dg({ goi: 3 }, "het-gio:-:-:APIConnectionTimeoutError"), true],
  ];
  const xet = (x) => O.map(([job, o, l, mong]) => [o, x(catLuot(job, l.chu, false).luot, { ma: l.ma, biDung: false, tron: true }).chiModel, mong]);
  assert.deepEqual(xet(xetChu).map(([o, ra]) => [o, ra]), O.map(([, o, , mong]) => [o, mong]));
  // Cả lượt nằm trong phần cắt: khuôn dòng thật (có đuôi giờ) vẫn mở và khép đúng lượt.
  for (const [job, o, l] of O) assert.equal(catLuot(job, l.chu + l.chu, false).luot, l.chu, `${o}: cắt đúng lượt sau`);
  // Chiều đỏ: bên ghi đổi chữ thì phép so ở (1) phải đỏ, và lượt không còn cho cùng kết luận.
  assert.notEqual(lui("khoa:401:authentication_error:AuthenticationError"), W.docGop.khoa.replace("chuyen-duong", "doi-duong"));
  const doi = enr(W.enrich.thieu.replace("chuyen-duong", "doi-duong"));
  assert.equal(xetChu(doi.chu, { ma: 3, biDung: false, tron: true }).chiModel, true, "chữ đổi thì bộ đọc hiểu sai — đúng thứ ca này canh");
});

/** Đêm mà đọc gộp ra mã `doc`, còn refresh-bait-gap ra mã `bait` (bước ngoài model). */
const dem = (doc, bait = 0) =>
  `${LUOT_DEM("refresh-bait-gap", bait)}${doc ? "hang-ngay: moi loi goi hong (3/3: may-chu:500:-:x)\nJOB FAIL [doc-gop-hang-ngay] bước hom-qua mã 1\n" : ""}${LUOT_DEM("doc-gop-hang-ngay", doc)}${KET_DEM}`;
const CA_XET_JOB = {
  // Bước xanh trong lượt đỏ vì bước khác: đếm hỏng về 0, nên hỏng lại đêm ba không phải «hỏng liền» hai đêm.
  "hỏng, xanh trong lượt đỏ, hỏng": (X) => {
    const a = phienNhatKy({ X });
    for (const l of [dem(1), dem(0, 1), dem(1)]) {
      a.luot("s03-nap-dem", l, 1);
      a.datGio(a.gio() + 24 * 60 * PHUT);
    }
    return a.p.so("mo", "job-fail:doc-gop-hang-ngay") === 0;
  },
  "issue bước đang mở, bước xanh trong lượt đỏ": (X) => {
    const a = phienNhatKy({ X });
    for (let i = 0; i < 2; i++) {
      a.luot("s03-nap-dem", dem(1), 1);
      a.datGio(a.gio() + 24 * 60 * PHUT);
    }
    a.luot("s03-nap-dem", dem(0, 1), 1);
    a.buoc(3);
    return a.p.so("mo", "job-fail:doc-gop-hang-ngay") === 1 && a.p.so("dong", "job-fail:doc-gop-hang-ngay") === 1;
  },
  // Nhật ký dài hơn 2 MB (cloud-sync.log thật 13 MB): đọc từ vạch nên lượt vẫn trọn, chỉ là WARN.
  "nhật ký dài 3 MB, đọc từ vạch": (X) => {
    const a = phienNhatKy({ X });
    appendFileSync(a.tep("s03-nap-dem"), `${"x".repeat(99)}\n`.repeat(3e4));
    a.luot("s03-nap-dem", dem(0), 0);
    a.luot("s03-nap-dem", dem(1), 1);
    return a.p.so("mo") === 0 && a.p.warn.some((w) => w.includes("bước model «doc-gop-hang-ngay»"));
  },
  // Chưa có vạch mà nhật ký dài hơn 2 MB: đọc không trọn lượt thì là lỗi thật (ngưỡng 1).
  "chưa có vạch, đọc không trọn": (X) => {
    const nk = tam("nk");
    const m = mayGia();
    writeFileSync(path.join(nk, "s03-nap-dem.log"), `${"x".repeat(99)}\n`.repeat(3e4) + dem(1));
    m.xong("s03-nap-dem", 1);
    const p = phien({ thuMucLog: nk, X });
    p.buoc(m.goiLenh, Z("2026-12-10T00:00:00Z"));
    return p.so("mo", "job-fail:s03-nap-dem") === 1;
  },
};

test("VH5-AC-6 qua xetJob: bước xanh trong lượt đỏ là hồi, nhật ký dài đọc từ vạch, đọc không trọn là lỗi thật; mỗi vế một chiều đỏ", async () => {
  const XJ = "scripts/lib/canh-bao/xet-job.mjs";
  for (const [ten, ca] of Object.entries(CA_XET_JOB)) assert.equal(ca(xetJob), true, ten);
  const dot = [
    ["    if (x) {\n      for (const b of x.buocXanh)", "    if (x && (kc === \"xanh\" || x.chiModel)) {\n      for (const b of x.buocXanh)", ["hỏng, xanh trong lượt đỏ, hỏng", "issue bước đang mở, bước xanh trong lượt đỏ"]],
    ["docKhoang(tep, st.vach ?? undefined)", "docKhoang(tep, undefined)", ["nhật ký dài 3 MB, đọc từ vạch"]],
    ["tron: k.tron", "tron: true", ["chưa có vạch, đọc không trọn"]],
  ];
  for (const [cu, moi, mong] of dot) {
    const { xetJob: X } = await import(banDotBien(XJ, cu, moi)(XJ));
    assert.deepEqual(Object.entries(CA_XET_JOB).filter(([, ca]) => !ca(X)).map(([t]) => t), mong, cu);
  }
});

test("VH5-AC-6 đọc gộp: mã 75 (hết giờ, dừng sạch) là bước xanh, mã 6 (lượt khác giữ khoá) là lỗi thật; chiều đỏ cho từng mã", async () => {
  const xem = (x) => {
    const a = x(LUOT_DEM("doc-gop-hang-ngay", 75).split("\n")[0] + "\n" + KET_DEM, { ma: 0, biDung: false, tron: true });
    const b = x(LUOT_DEM("doc-gop-hang-ngay", 6) + KET_DEM, { ma: 6, biDung: false, tron: true });
    return [a.buocXanh.includes("doc-gop-hang-ngay"), b.chiModel, b.buocHong.some((h) => h.ma === 6)];
  };
  assert.deepEqual(xem(xetChu), [true, false, true]);
  const cu = '(buoc === "doc-gop-hang-ngay" && mb === 75)';
  assert.deepEqual(xem((await import(banDotBien(NL6, cu, "false")(NL6))).xetChu), [false, false, true]);
  assert.deepEqual(xem((await import(banDotBien(NL6, cu, '(buoc === "doc-gop-hang-ngay" && (mb === 75 || mb === 6))')(NL6))).xetChu), [true, false, false]);
});

test("VH5-AC-6 mất tệp trạng thái khi issue bước model đang mở: không đóng tới khi thấy bước ấy xanh", async () => {
  const c = CHI_MODEL["doc-gop-hang-ngay"];
  const k = "job-fail:doc-gop-hang-ngay";
  const a = phienNhatKy();
  a.luot(c.ten, c.chu(), c.ma);
  a.datGio(a.gio() + 24 * 60 * PHUT);
  a.luot(c.ten, c.chu(), c.ma);
  assert.equal(a.p.so("mo", k), 1);
  a.p.tt = null; // mất trạng thái job; issue vẫn mở ở kho cảnh báo
  a.buoc(4);
  assert.equal(a.p.so("dong", k), 0, "chưa thấy lượt nào của bước → giữ");
  a.luot(c.ten, c.chu(), c.ma);
  a.buoc(3);
  assert.equal(a.p.so("dong", k), 0, "hỏng thêm một lần sau khi mất trạng thái → vẫn giữ");
  assert.equal(a.p.so("mo", k), 1, "không mở lần hai");
  a.luot(c.ten, "JOB STEP [s03-import-daily] bước doc-gop-hang-ngay mã 0 giây 9 nhanh 0\n" + KET_DEM, 0);
  a.buoc();
  assert.equal(a.p.so("dong", k), 1, "bước xanh → đóng");
  // Chiều đỏ: bỏ vế giữ khoá → khoá không vào khongXet nên bị coi là đã hồi.
  const url = banDotBien("scripts/lib/canh-bao/xet-job.mjs", "if (mo) khongXet.add(khoa); // mất trạng thái", "// mất trạng thái");
  const { xetJob: X } = await import(url("scripts/lib/canh-bao/xet-job.mjs"));
  const goi = (f) => f({ goiLenh: mayGia().goiLenh, trangThai: null, dangMo: new Set([k]), bayGio: Z("2026-12-11T00:00:00Z"), bang: bangThu(), chuaBat: chuaBatThu() }).khongXet.has(k);
  assert.deepEqual([goi(xetJob), goi(X)], [true, false]);
});

test("VH5-AC-6 WARN đếm lần liền 1, 2, 3 và mốc 20 giờ giữa lần đầu và lần gần nhất", () => {
  const c = CHI_MODEL["doc-gop-hang-ngay"];
  const a = phienNhatKy();
  for (let i = 0; i < 3; i++) a.luot(c.ten, c.chu(), c.ma);
  const w = a.p.warn.filter((x) => x.startsWith("WARN canh-bao: bước model"));
  assert.equal(w.length, 3);
  w.forEach((x, i) => assert.match(x, new RegExp(`^WARN canh-bao: bước model «doc-gop-hang-ngay» hỏng lần liền ${i + 1} từ \\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}\\.\\d{3}Z$`)));
  assert.equal(a.p.so("mo", "job-fail:s03-nap-dem"), 0, "lượt chỉ lỗi model không mở job");
  for (const [cach, mong] of [[20 * 60 - 1, 0], [20 * 60, 1]]) {
    const b = phienNhatKy();
    b.luot(c.ten, c.chu(), c.ma); // lần đầu ở giờ t1 (giờ đọc của bộ đẩy)
    const t1 = b.gio();
    b.datGio(t1 + cach * PHUT - 5 * PHUT);
    b.luot(c.ten, c.chu(), c.ma);
    assert.equal(b.p.so("mo", "job-fail:doc-gop-hang-ngay"), mong, `cách ${Math.floor(cach / 60)}:${String(cach % 60).padStart(2, "0")}`);
  }
  // Hỏng MỘT lần rồi tua 23 giờ 55 phút (bộ đẩy chạy mỗi 5 phút) → 0; hỏng lần hai ở giờ 24 → 1; bước mã 0 → đóng.
  const d = phienNhatKy();
  d.luot(c.ten, c.chu(), c.ma);
  const dau = d.gio();
  d.buoc((23 * 60 + 55) / 5);
  assert.equal(d.gio() - dau, (23 * 60 + 55) * PHUT);
  assert.equal(d.p.so("mo"), 0, "hỏng một lần, 23:55 sau vẫn 0");
  d.luot(c.ten, c.chu(), c.ma);
  assert.equal(d.gio() - dau, 24 * 60 * PHUT);
  assert.equal(d.p.so("mo", "job-fail:doc-gop-hang-ngay"), 1, "hỏng lần hai ở giờ 24");
  d.luot(c.ten, "JOB STEP [s03-import-daily] bước doc-gop-hang-ngay mã 0 giây 9 nhanh 0\n" + KET_DEM, 0);
  d.buoc();
  assert.equal(d.p.so("dong", "job-fail:doc-gop-hang-ngay"), 1, "bước mã 0 → đóng");
});

test("VH5-AC-6 cả ba bước model: hỏng hai lần cách 24 giờ → đúng một issue mang tên bước ấy, không issue cho job; bỏ bước khỏi bảng thì đỏ", async () => {
  const chay = (X, c) => {
    const a = phienNhatKy({ X });
    a.luot(c.ten, c.chu(), c.ma);
    a.datGio(a.gio() + 24 * 60 * PHUT);
    a.luot(c.ten, c.chu(), c.ma);
    return a.p.mo.map((v) => v.khoa);
  };
  for (const [buoc, c] of Object.entries(CHI_MODEL)) assert.deepEqual(chay(xetJob, c), [`job-fail:${buoc}`], buoc);
  const XJ = "scripts/lib/canh-bao/xet-job.mjs";
  const { xetJob: X } = await import(banDotBien(XJ, "for (const b of BUOC_MODEL) {\n    const sb", 'for (const b of ["doc-gop-hang-ngay"]) {\n    const sb')(XJ));
  assert.deepEqual(Object.values(CHI_MODEL).map((c) => chay(X, c).length), [1, 0, 0]);
});

test("VH5-AC-6 lượt cloud-sync không chạy bước model không làm hồi; lỗi thật không đổi đếm", () => {
  const c = CHI_MODEL["mau-soat-cuon-chieu"];
  const a = phienNhatKy();
  a.luot(c.ten, c.chu(), c.ma);
  a.luot(c.ten, "JOB STEP [cloud-sync] bước ha-bung-het-han mã 0 giây 0 nhanh 0\nsync bắt đầu 2026-12-10T00:20:00.000Z\nJOB STEP [cloud-sync] bước sync-cloud mã 0 giây 300 nhanh 0\n", 0);
  assert.equal(a.p.tt.buoc["mau-soat-cuon-chieu"].lien, 1, "lượt không chạy bước ấy không làm hồi");
  a.luot(c.ten, `JOB STEP [cloud-sync] bước ha-bung-het-han mã 0 giây 0 nhanh 0\nsync bắt đầu 2026-12-10T00:30:00.000Z\nJOB STEP [cloud-sync] bước sync-cloud mã 1 giây 300 nhanh 0\nJOB FAIL [cloud-sync] bước sync-cloud mã 1\n${c.chu()}`, 1);
  assert.equal(a.p.tt.buoc["mau-soat-cuon-chieu"].lien, 1, "lượt lỗi thật không đổi đếm bước model");
});

/** Nhật ký cloud-sync khuôn thật cho lệnh thước: một lượt mở bằng ha-bung, «sync bắt đầu», bước sync-cloud, rồi phần thêm. */
const luotCloud = (bd, { sync = 0, them = "" } = {}) =>
  `JOB STEP [cloud-sync] bước ha-bung-het-han mã 0 giây 0 nhanh 0\nsync bắt đầu ${bd.toISOString()}\nJOB STEP [cloud-sync] bước sync-cloud mã ${sync} giây 300 nhanh 0\n${sync ? "JOB FAIL [cloud-sync] bước sync-cloud mã 1\n" : ""}${them}`;

/** Phiên cloud-sync với lệnh thước THẬT: mỗi lượt ghi nhật ký (giờ thật theo đồng hồ giả, mtime theo dòng cuối) rồi bộ đẩy đọc sau 10 phút. */
function phienCloud() {
  const a = phienNhatKy();
  const that = taoGoiLenh({ env: { ...process.env } });
  a.m.o.thuoc = (x) => that.thuoc(x);
  a.p.cloudSyncLog = a.tep("cloud-sync");
  const luot = ({ sync = 0, them = "", ma = 0 } = {}) => {
    const bd = new Date(a.gio() + 5 * PHUT);
    appendFileSync(a.tep("cloud-sync"), luotCloud(bd, { sync, them }));
    const kt = new Date(bd.getTime() + 300e3);
    utimesSync(a.tep("cloud-sync"), kt, kt);
    a.m.xong("cloud-sync", ma);
    a.datGio(bd.getTime() + 5 * PHUT);
    a.buoc();
    a.datGio(a.gio() + 15 * PHUT);
  };
  return { ...a, luot };
}

test("VH5-AC-6 cloud-sync với lệnh thước THẬT: chỉ lỗi model không mở; sync-cloud hỏng hai lượt mở; chuỗi bị cắt", () => {
  const ms = CHI_MODEL["mau-soat-cuon-chieu"].chu().split("\n").filter((l) => !l.startsWith("sync bắt đầu")).join("\n");
  const a = phienCloud();
  for (let i = 0; i < 3; i++) a.luot({ them: ms, ma: 1 });
  assert.equal(a.p.so("mo", "job-fail:cloud-sync"), 0, "3 lượt chỉ lỗi model → 0 mở cloud-sync");
  assert.equal(a.p.warn.filter((w) => w.includes("bước model «mau-soat-cuon-chieu»")).length, 3);
  const b = phienCloud();
  b.luot({ sync: 1, ma: 1 });
  b.luot({ sync: 1, ma: 1 });
  assert.equal(b.p.so("mo", "job-fail:cloud-sync"), 1, "đối chứng: 2 lượt sync-cloud hỏng → mở");
  const c = phienCloud();
  c.luot({ them: "JOB STEP [cloud-sync] bước bac-du-lieu mã 1 giây 3 nhanh 0\nJOB FAIL [cloud-sync] bước bac-du-lieu mã 1\n", ma: 1 });
  c.luot({ them: ms, ma: 1 });
  c.luot({ them: "JOB STEP [cloud-sync] bước bac-du-lieu mã 1 giây 3 nhanh 0\nJOB FAIL [cloud-sync] bước bac-du-lieu mã 1\n", ma: 1 });
  assert.equal(c.p.so("mo", "job-fail:cloud-sync"), 0, "đỏ thật, chỉ model, đỏ thật → chuỗi bị cắt");
  b.luot({ them: ms, ma: 1 });
  b.buoc();
  assert.equal(b.p.so("dong", "job-fail:cloud-sync"), 1, "issue đang mở rồi lượt chỉ model (sync-cloud tốt) → đóng");
});

test("VH5-AC-6 chiều đỏ: bỏ vế dấu DB → ô deadlock và DB đỏ; so 20 giờ với giờ hiện tại → ô hỏng một lần đỏ", async () => {
  const url = banDotBien("scripts/lib/canh-bao/nhat-ky-luot.mjs", "    !coDb &&\n", "");
  const N = await import(url("scripts/lib/canh-bao/nhat-ky-luot.mjs"));
  const doc = CHI_MODEL["doc-gop-hang-ngay"];
  const sai = BIEN_THE_E6.filter(([, sua, mong]) => N.xetChu(sua(doc.chu()), { ma: 1, biDung: false, tron: true }).chiModel !== mong).map(([o]) => o);
  assert.deepEqual(sai, ["có deadlock", "có ECONNREFUSED hoặc recovery mode"]);
  const url2 = banDotBien("scripts/lib/canh-bao/xet-job.mjs", "new Date(sb.cuoi).getTime() - new Date(sb.tu).getTime()", "bayGio.getTime() - new Date(sb.tu).getTime()");
  const { xetJob: xetDB } = await import(url2("scripts/lib/canh-bao/xet-job.mjs"));
  const nk = tam("nk");
  const m = mayGia();
  let tt = null;
  let dk = {};
  let mo = 0;
  let t = Z("2026-12-10T00:00:00Z").getTime();
  appendFileSync(path.join(nk, "s03-nap-dem.log"), doc.chu());
  m.xong("s03-nap-dem", 1);
  for (let i = 0; i < 288; i++) {
    const bayGio = new Date((t += 5 * PHUT));
    const r = xetDB({ goiLenh: m.goiLenh, trangThai: tt, dangMo: new Set(Object.keys(dk)), bayGio, thuMucLog: nk, bang: bangThu(), chuaBat: chuaBatThu() });
    const v = lapViec({ do: r.do, khongXet: r.khongXet, trangThaiCu: dk, bayGio });
    tt = r.trangThaiMoi;
    dk = v.trangThaiMoi;
    mo += v.viec.filter((x) => x.viec === "mo").length;
  }
  assert.ok(mo >= 1, "đột biến mở sau 20 giờ dù chỉ hỏng một lần — ô «hỏng một lần» bắt được");
});

// ================================================================= AC-7 thước Đồng bộ cloud
test("VH5-AC-7 bốn tổ hợp thước × launchd, từng tín hiệu hết trước, hết cả hai thì đóng", () => {
  const ca = (thuocDo, lcDo) => {
    const a = phienCloud();
    a.luot({ sync: thuocDo ? 1 : 0, ma: lcDo ? 1 : 0 });
    a.luot({ sync: thuocDo ? 1 : 0, ma: lcDo ? 1 : 0 });
    return a;
  };
  assert.deepEqual([ca(true, true), ca(true, false), ca(false, true), ca(false, false)].map((a) => a.p.so("mo", "job-fail:cloud-sync")), [1, 1, 1, 0]);
  const tt = ca(true, false).p.mo[0];
  assert.ok(tt.tinHieu.includes("DONG-BO-CLOUD") && tt.job.ma === null, "launchd xanh mà thước đỏ: mã chưa có");
  // Từ cả hai đỏ: launchd hết trước (thước còn đỏ) → vẫn mở; rồi thước hết → đóng.
  const a = ca(true, true);
  a.luot({ sync: 1, ma: 0 });
  assert.equal(a.p.so("dong"), 0, "launchd hết, thước còn đỏ → vẫn mở");
  a.luot({ sync: 0, ma: 0 });
  a.buoc();
  assert.equal(a.p.so("dong", "job-fail:cloud-sync"), 1, "hết cả hai → đóng");
  // Thước hết trước (launchd còn đỏ) → vẫn mở.
  const b = ca(true, true);
  b.luot({ sync: 0, ma: 1 });
  b.buoc();
  assert.equal(b.p.so("dong"), 0, "thước hết, launchd còn đỏ → vẫn mở");
  // Không đo được (không có nhật ký) → 0 mở.
  const c = phienNhatKy();
  c.m.o.thuoc = (x) => taoGoiLenh().thuoc(x);
  c.p.cloudSyncLog = path.join(c.nk, "khong-co.log");
  c.buoc(3);
  assert.equal(c.p.so("mo"), 0);
  assert.ok(c.p.warn.some((w) => w.includes("thước Đồng bộ cloud không đo được")));
});

test("VH5-AC-7 bốn tổ hợp qua chayLuot với gh giả, lệnh thước THẬT và WEBHOOK_URL trỏ máy chủ tại máy: gói mở 1, 1, 1, 0 cùng khoá; 0 POST", async () => {
  const may = await mayChuDem();
  try {
    const ra = [];
    for (const [thuocDo, lcDo] of [[1, 1], [1, 0], [0, 1], [0, 0]]) {
      const h = hop();
      const m = mayGia();
      const that = taoGoiLenh({ env: { ...process.env, WEBHOOK_URL: may.url } });
      m.o.thuoc = (x) => that.thuoc(x);
      let t = Z("2026-12-10T00:00:00Z").getTime();
      for (let i = 0; i < 2; i++) {
        h.noi("cloudSync", luotCloud(new Date(t), { sync: thuocDo }));
        utimesSync(h.nguon.cloudSync, new Date(t + 300e3), new Date(t + 300e3));
        m.xong("cloud-sync", lcDo);
        await h.chay({ bayGio: new Date(t + 10 * PHUT), goiLenh: m.goiLenh });
        t += 28 * PHUT;
      }
      ra.push(h.gui().map(([v, k]) => `${v} ${k}`));
    }
    const mot = ["mo job-fail:cloud-sync"];
    assert.deepEqual(ra, [mot, mot, mot, []]);
    await new Promise((ok) => setTimeout(ok, 200));
    assert.equal(may.so(), 0, "lệnh thước không gửi webhook ở tổ hợp nào");
  } finally {
    may.tat();
  }
});

/** Thước «không đo được» khi issue cloud-sync đang mở và launchd xanh: trả số lần đóng sau 4 lượt. */
function khongDoKhiMo(X, matTrangThai) {
  const m = mayGia();
  m.dat("cloud-sync", { runs: 3, ma: 0 });
  m.o.thuoc = () => ({ ma: 0, ra: "Đồng bộ cloud: không đo được — giả\n", loi: "" });
  const nk = tam("nk");
  let t = Z("2026-12-10T00:00:00Z").getTime();
  // Trạng thái còn: thước đã từng trả «ổn». Trạng thái mất: tệp trống, chỉ biết issue đang mở từ kho nhận.
  let tt = matTrangThai ? null : { job: { "cloud-sync": { xong: 2, lien: 2, tu: new Date(t).toISOString(), ma: 1 } }, buoc: {}, thuoc: { tu: null, biet: true } };
  let dk = { "job-fail:cloud-sync": { mo: true } };
  let dong = 0;
  const xet = (X ?? { xetJob }).xetJob;
  for (let i = 0; i < 4; i++) {
    const bayGio = new Date((t += 5 * PHUT));
    const r = xet({ goiLenh: m.goiLenh, trangThai: tt, dangMo: new Set(["job-fail:cloud-sync"]), bayGio, thuMucLog: nk, bang: bangThu(), chuaBat: chuaBatThu() });
    const v = lapViec({ do: r.do, khongXet: r.khongXet, trangThaiCu: dk, bayGio });
    tt = JSON.parse(JSON.stringify(r.trangThaiMoi));
    dk = v.trangThaiMoi;
    dong += v.viec.filter((x) => x.viec === "dong" && x.khoa === "job-fail:cloud-sync").length;
  }
  return dong;
}

test("VH5-AC-7 mất tệp trạng thái, thước không đo được: giữ issue; trạng thái còn và thước từng «ổn» thì đóng", async () => {
  assert.equal(khongDoKhiMo(null, true), 0, "chưa biết thước hết đỏ chưa → giữ");
  assert.equal(khongDoKhiMo(null, false), 1, "thước đã từng hết đỏ, launchd xanh → đóng");
  const f = "scripts/lib/canh-bao/xet-job.mjs";
  const X = await import(banDotBien(f, '(kq === "la" || (kq === "khong-do" && !tt.thuoc.biet))', 'kq === "la"')(f));
  assert.equal(khongDoKhiMo(X, true), 1, "chiều đỏ: bỏ vế «chưa kết luận» thì issue đóng sớm");
});

/** Lệnh «node» giả cho thước: in và thoát theo kịch bản. */
function nodeGia(kichBan) {
  const d = tam("node-gia");
  const f = path.join(d, "node");
  writeFileSync(f, `#!/bin/sh\n${kichBan}\n`);
  chmodSync(f, 0o755);
  return f;
}

test("VH5-AC-7 đầu ra lạ của thước: thoát 1 thiếu dòng, thoát 7, quá trần → WARN, issue đang mở giữ nguyên", () => {
  for (const [o, ks, tran] of [
    ["thoát 1 thiếu dòng", "echo 'check-freshness: không chạy được — x' >&2; exit 1", 20],
    ["thoát 7", "exit 7", 20],
    ["quá trần giờ", "sleep 5", 1],
  ]) {
    const a = phienCloud();
    a.luot({ sync: 1, ma: 1 });
    a.luot({ sync: 1, ma: 1 });
    assert.equal(a.p.so("mo"), 1);
    const gia = taoGoiLenh({ node: nodeGia(ks), tranThuoc: tran });
    a.m.o.thuoc = (x) => gia.thuoc(x);
    a.luot({ sync: 0, ma: 0 });
    a.buoc(3);
    assert.ok(a.p.warn.some((w) => w.includes("thước Đồng bộ cloud trả đầu ra lạ")), `${o}: WARN`);
    assert.equal(a.p.so("dong"), 0, `${o}: issue thước đã mở giữ nguyên`);
  }
});

/** Máy chủ http ở TIẾN TRÌNH RIÊNG đếm POST (spawnSync của lệnh thước chặn vòng lặp của tiến trình test). */
async function mayChuDem() {
  const d = tam("http");
  const dem = path.join(d, "dem");
  const p = spawn(process.execPath, ["-e", `const fs=require("fs");const s=require("http").createServer((q,r)=>{if(q.method==="POST")fs.appendFileSync(${JSON.stringify(dem)},"1");q.resume();q.on("end",()=>r.end("ok"))});s.listen(0,"127.0.0.1",()=>console.log(s.address().port));`]);
  const cong = await new Promise((ok) => p.stdout.once("data", (b) => ok(Number(String(b).trim()))));
  return { url: `http://127.0.0.1:${cong}/hook`, so: () => (existsSync(dem) ? readFileSync(dem, "utf8").length : 0), tat: () => p.kill() };
}

test("VH5-AC-7 gọi lệnh: thước không gửi webhook, tiến trình con không nhận GH_TOKEN; đối chứng gọi thẳng gửi 1", async () => {
  const h = await mayChuDem();
  try {
    const nk = tam("nk");
    const log = path.join(nk, "cloud-sync.log");
    const bd = Z("2026-12-11T03:00:00Z");
    writeFileSync(log, luotCloud(bd, { sync: 1 }) + luotCloud(new Date(bd.getTime() + 28 * PHUT), { sync: 1 }));
    const now = new Date(bd.getTime() + 40 * PHUT);
    const env = { ...process.env, WEBHOOK_URL: h.url, GH_TOKEN: "ghp_gia", GITHUB_TOKEN: "ghs_gia" };
    const r = taoGoiLenh({ env }).thuoc({ log, bayGio: now });
    assert.equal(r.ma, 1);
    assert.match(r.loi, /^⚠️ Đồng bộ cloud: hỏng/m);
    const truoc = h.so();
    const thang = spawnSync(process.execPath, [path.join(ROOT, "scripts/check-freshness.mjs"), "--chi-cloud-sync", "--now", now.toISOString()], { env: { ...env, CLOUD_SYNC_LOG: log }, encoding: "utf8" });
    assert.equal(thang.status, 1);
    await new Promise((ok) => setTimeout(ok, 200));
    assert.deepEqual([truoc, h.so()], [0, 1], "qua goi-lenh: 0 POST; gọi thẳng: 1 POST");
    // Môi trường của tiến trình con: lệnh giả in môi trường.
    const inEnv = taoGoiLenh({ env, node: nodeGia("env") }).thuoc({ log, bayGio: now });
    assert.doesNotMatch(inEnv.ra, /^(GH_TOKEN|GITHUB_TOKEN)=/m, "tiến trình con không nhận token GitHub");
    assert.match(inEnv.ra, /^WEBHOOK_URL=$/m);
    assert.deepEqual(Object.keys(moiTruongCon({ GH_TOKEN: "x", GITHUB_X: "y", PATH: "/bin" })).sort(), ["PATH", "WEBHOOK_URL"]);
    // Chiều đỏ: bỏ dòng làm rỗng WEBHOOK_URL → thước gửi webhook.
    const url = banDotBien("scripts/canh-bao-day/goi-lenh.mjs", '  ra.WEBHOOK_URL = "";\n', "");
    const G = await import(url("scripts/canh-bao-day/goi-lenh.mjs"));
    G.taoGoiLenh({ env, tepThuoc: path.join(ROOT, "scripts/check-freshness.mjs") }).thuoc({ log, bayGio: now });
    await new Promise((ok) => setTimeout(ok, 200));
    assert.equal(h.so(), 2, "đột biến: thước gửi webhook");
  } finally {
    h.tat();
  }
});

test("VH5-AC-7 gọi lệnh: launchctl giả — danh sách, thoát 113, treo → null trong trần", () => {
  const d = tam("lc");
  const f = path.join(d, "launchctl");
  writeFileSync(
    f,
    `#!/bin/sh\ncase "$1" in\n list) printf 'PID\\tStatus\\tLabel\\n-\\t0\\tcom.oneinvest.smoke\\n12\\t0\\tcom.apple.x\\n' ;;\n print) case "$2" in *treo*) sleep 9 ;; *loi*) exit 113 ;; *) printf '\\tstate = not running\\n\\truns = 2\\n\\tenvironment = {\\n\\t\\tSECRET => x\\n\\t}\\n\\tlast exit code = 0\\n' ;; esac ;;\nesac\n`,
  );
  chmodSync(f, 0o755);
  const g = taoGoiLenh({ launchctl: f, uid: 501, tranLaunchctl: 1, tongLaunchctl: 3 });
  assert.deepEqual(g.lietKe(), ["com.oneinvest.smoke"]);
  assert.equal(g.inJob("com.oneinvest.smoke"), "\tstate = not running\n\truns = 2\n\tlast exit code = 0", "chỉ năm dòng cấp một");
  assert.equal(g.inJob("com.oneinvest.loi"), null, "thoát 113 → null");
  const t0 = Date.now();
  assert.equal(g.inJob("com.oneinvest.treo"), null);
  assert.equal(g.inJob("com.oneinvest.treo"), null);
  assert.equal(g.inJob("com.oneinvest.treo"), null);
  assert.equal(g.inJob("com.oneinvest.smoke"), null, "vượt tổng trần → trả null ngay");
  assert.ok(Date.now() - t0 < 5000, `treo cộng dồn trong trần tổng: ${Date.now() - t0} ms`);
});

test("VH5-AC-7 gọi lệnh: tĩnh — goi-lenh.mjs chỉ gọi launchctl (list, print) và node", async () => {
  const s = readFileSync(path.join(ROOT, "scripts/canh-bao-day/goi-lenh.mjs"), "utf8");
  const goi = [...s.matchAll(/spawnSync\(\s*([A-Za-z_$][\w$]*)\s*,\s*(\[[^\]]*\]|[A-Za-z_$][\w$]*)/g)].map((m) => [m[1], m[2]]);
  assert.deepEqual(goi.map((x) => x[0]).sort(), ["launchctl", "node"], "đúng hai lệnh");
  const goiLc = [...s.matchAll(/goiLc\(\[\s*"([a-z]+)"/g)].map((m) => m[1]).sort();
  assert.deepEqual(goiLc, ["list", "print"], "launchctl chỉ list và print");
  assert.doesNotMatch(s, /\b(?:exec|execSync|execFile|execFileSync|fork|spawn)\(/, "không lời gọi lệnh khác");
  assert.match(s, /launchctl = "launchctl"/);
  // Chiều đỏ: thêm launchctl kickstart → phép tĩnh đỏ.
  const sai = s.replace('const ra = goiLc(["list"]);', 'goiLc(["kickstart", "x"]); const ra = goiLc(["list"]);');
  const goiLc2 = [...sai.matchAll(/goiLc\(\[\s*"([a-z]+)"/g)].map((m) => m[1]).sort();
  assert.notDeepEqual(goiLc2, ["list", "print"], "đột biến kickstart bị bắt");
});

// ================================================================= AC-8 nội dung issue
/** Mọi gói (mỗi tên × mo/nhac/dong) từ bộ soạn thật. */
function moiGoi() {
  const ra = [];
  TEN_JOB.forEach((ten, i) => {
    for (const viec of ["mo", "nhac", "dong"]) {
      const v = {
        khoa: `job-fail:${ten}`,
        trang_thai: viec === "dong" ? "hoi" : "do",
        nguon: null,
        viec,
        tinHieu: viec === "dong" ? [] : BUOC_MODEL.includes(ten) ? ["BUOC-MODEL"] : ["LAUNCHD", ...(i % 2 ? ["DEADLOCK"] : []), ...(ten === "cloud-sync" ? ["DONG-BO-CLOUD"] : [])],
        luc: "2026-12-11T03:40:00.000Z",
        ...(viec === "dong" ? {} : { job: i % 3 === 0 ? { ma: null, biDung: true, tinHieu: 9, lien: 2, tu: "2026-12-11T03:10:00.000Z" } : { ma: 1, biDung: false, tinHieu: null, lien: 3, tu: "2026-12-11T03:10:00.000Z" } }),
      };
      ra.push({ ten, v, goi: dongGoi(v, soan(v)) });
    }
  });
  return ra;
}

test("VH5-AC-8 mọi gói khớp khuôn đóng, tên đúng bảng, đủ ba dòng số, soát tầng A rỗng, workflow nhận hết", () => {
  const ds = moiGoi();
  assert.equal(ds.length, 3 * SO_TEN);
  for (const { ten, v, goi } of ds) {
    const p = goi.client_payload;
    const dong = [p.tieu_de, ...p.than.split("\n")];
    for (const l of dong) assert.ok(KHUON_DONG.some((re) => re.test(l)), `${ten} ${v.viec}: dòng lệch khuôn «${l}»`);
    assert.equal(p.tieu_de, `[canh-bao] Job nền thất bại — ${ten}`);
    // Hai tên PL22 đọc từ nhật ký lượt xanh: không có mã thoát hay lượt đỏ để nêu.
    if (v.viec !== "dong" && ![TEN_NHANH_CHAM, TEN_DOI_SOAT].includes(ten)) {
      assert.match(p.than, /^Mã thoát: (?:\d+|bị hệ thống dừng(?: \(tín hiệu \d+\))?)$/m, `${ten} ${v.viec}: mã thoát`);
      assert.match(p.than, /^Lượt đỏ liền: \d+$/m, `${ten} ${v.viec}: lượt đỏ liền`);
      assert.match(p.than, /^Đỏ từ: .* giờ VN \(.*Z\)$/m, `${ten} ${v.viec}: giờ đỏ đầu`);
    }
    for (const l of p.than.split("\n").filter((x) => !x.startsWith("Runbook: "))) {
      // Gạch chéo của ngày (11/12/2026) nằm giữa hai chữ số; gạch chéo đường dẫn đứng cạnh chữ cái.
      assert.doesNotMatch(l, /@|[A-Za-z_.~-]\/|\/[A-Za-z_.~]|\b[a-z0-9-]+\.(?:com|vn|net|io|org|dev)\b/i, `${ten}: «${l}» mang đường dẫn, email hay tên miền`);
    }
    assert.deepEqual(docGoiTinWf(JSON.stringify(goi)).khoa, v.khoa, `${ten}: workflow từ chối`);
  }
  assert.deepEqual(soat(ds.map((x) => x.goi), ENTRIES).chan, [], "soát tầng A rỗng");
});

test("VH5-AC-8 gói dựng từ xetJob thật: chỉ thước đỏ (chưa có mã thoát), mã thoát, bị dừng — ba dòng «Mã thoát» đúng khuôn; mỗi dòng một chiều đỏ", async () => {
  const thuocDo = phienCloud();
  thuocDo.luot({ sync: 1, ma: 0 });
  thuocDo.luot({ sync: 1, ma: 0 });
  const doMa = phienNhatKy();
  doMa.m.xong("s09-danh-ba", 1);
  doMa.buoc();
  const dung = phienNhatKy();
  dung.m.xong("s09-danh-ba", null, { ly: "OS_REASON_RUNNINGBOARD", sig: 9 });
  dung.buoc();
  for (const [a, dong] of [[thuocDo, "Mã thoát: chưa có"], [doMa, "Mã thoát: 1"], [dung, "Mã thoát: bị hệ thống dừng (tín hiệu 9)"]]) {
    assert.equal(a.p.mo.length, 1, dong);
    const v = a.p.mo[0];
    const goi = dongGoi(v, soan(v));
    const than = goi.client_payload.than.split("\n");
    assert.ok(than.includes(dong), than.join("\n"));
    for (const l of [goi.client_payload.tieu_de, ...than]) assert.ok(KHUON_DONG.some((re) => re.test(l)), `dòng lệch khuôn «${l}»`);
    assert.deepEqual(soat([goi], ENTRIES).chan, []);
    assert.equal(docGoiTinWf(JSON.stringify(goi)).khoa, v.khoa);
  }
  // Chiều đỏ: bộ soạn viết khác khuôn ở đúng một dạng mã thoát → đúng gói dạng ấy có dòng lệch khuôn.
  const lech = async (cu, moi) => {
    const S = await import(banDotBien("scripts/lib/canh-bao/soan.mjs", cu, moi)("scripts/lib/canh-bao/soan.mjs"));
    return [thuocDo, doMa, dung].map((a) => S.soan(a.p.mo[0]).than.split("\n").some((l) => !KHUON_DONG.some((re) => re.test(l))));
  };
  assert.deepEqual(await lech('String(j.ma) : "chưa có"', 'String(j.ma) : "null"'), [true, false, false]);
  assert.deepEqual(await lech("? String(j.ma) :", "? `số ${j.ma}` :"), [false, true, false]);
  assert.deepEqual(await lech("` (tín hiệu ${j.tinHieu})`", "` tín hiệu ${j.tinHieu}`"), [false, false, true]);
});

test("VH5-AC-8 đối chứng dương: nhãn gốc của ba job S03, S06, S02 làm tên → bộ soát chặn cả ba", () => {
  // Nhãn gốc dựng lúc chạy từ danh sách tên nguồn có sẵn của kho (không chép vào tệp). Hai nhãn dựng lại khớp băm trong bảng. Nhãn thật của
  // S06 viết khác tên trong danh sách nên KHÔNG dựng lại được ở đây: ô S06 dùng nhãn thay; nhãn thật do rang/chay-kho.mjs thử trên máy thu.
  const ten = (ma) => ENTRIES.find((e) => e.code === ma).realName;
  const nhan = { "s03-nap-dem": `${ten("S03")}-import`, "s02-ngay": `${ten("S02")}-daily`, "s06-ngay": `${ten("S06")}-daily` };
  for (const j of ["s03-nap-dem", "s02-ngay"]) assert.equal(bamNhan(TIEN_TO + nhan[j]), BANG_JOB.find((x) => x.ten === j).bamNhan, `${j}: nhãn dựng lại khớp băm`);
  for (const [j, n] of Object.entries(nhan)) {
    const v = { khoa: `job-fail:${n}`, trang_thai: "do", nguon: null, viec: "mo", tinHieu: ["LAUNCHD"], luc: "2026-12-11T03:40:00.000Z" };
    const goi = dongGoi(v, { tieu_de: `[canh-bao] Job nền thất bại — ${n}`, than: `canh-bao-khoa: ${v.khoa}\nĐiều kiện: Job nền thất bại — ${n}` });
    const ma = j.slice(0, 3).toUpperCase();
    const vi = (ds) => soat([goi], ds).chan.some((c) => c.code === ma);
    // Phải chặn vì đúng mã nguồn; chiều đỏ: danh sách thiếu tên của chính nguồn ấy thì không còn lý do đó.
    assert.deepEqual([vi(ENTRIES), vi(ENTRIES.filter((e) => e.code !== ma))], [true, false], `${j}: bộ soát phải chặn nhãn gốc vì mã ${ma}`);
  }
});

test("VH5-AC-8 runbook có mục Job hỏng với đủ mọi tên; chiều đỏ: dòng nhật ký thô trong thân lệch khuôn", () => {
  const rb = readFileSync(path.join(ROOT, RUNBOOK_JOB.split(" ")[0]), "utf8");
  const muc = rb.slice(rb.indexOf("## Job hỏng"));
  assert.ok(rb.includes("## Job hỏng"), "runbook thiếu mục «Job hỏng»");
  // So DÒNG BẢNG, không so chữ trong cả mục: đoạn văn cũng nhắc tên job nên mất dòng bảng vẫn thấy tên (HT82).
  const thieuDong = (chu) => TEN_JOB.filter((t) => !chu.split("\n").some((l) => l.startsWith(`| \`${t}\` |`)));
  assert.deepEqual(thieuDong(muc), [], "runbook thiếu dòng bảng");
  for (const t of TEN_JOB) assert.deepEqual(thieuDong(muc.split("\n").filter((l) => !l.startsWith(`| \`${t}\` |`)).join("\n")), [t], `bỏ dòng ${t} thì phải bắt đúng nó`);
  const v = moiGoi()[0].v;
  const n = soan(v);
  const lach = `${n.than}\nJOB FAIL [cloud-sync] bước trang-thai-chao mã 1`;
  assert.ok(lach.split("\n").some((l) => !KHUON_DONG.some((re) => re.test(l))), "dòng nhật ký thô phải lệch khuôn đóng");
});

// ================================================================= AC-9 phát lại 14 ngày
const CHUOI = JSON.parse(readFileSync(path.join(FX, "chuoi-luot.json"), "utf8"));
const MONG_E9 = { "job-fail:cloud-sync": 8, "job-fail:s03-nap-15phut": 2, "job-fail:s03-nap-dem": 1, "job-fail:s09-danh-ba": 1, "job-fail:thu-so-s06": 1 };

/** Dòng nhật ký của một lượt, dựng từ chuỗi (mở lúc bd, đóng lúc kt) — khuôn bám dòng thật của từng job. */
function dongLuot(ten, r, mo) {
  if (ten === "cloud-sync") {
    if (mo) return `JOB STEP [cloud-sync] bước ha-bung-het-han mã 0 giây 0 nhanh 0\nsync bắt đầu ${r.bd}\n`;
    let s = r.dl ? "deadlock detected\n" : "";
    if (r.maSync !== null && r.maSync !== undefined) s += `JOB STEP [cloud-sync] bước sync-cloud mã ${r.maSync} giây ${r.giaySync ?? 0} nhanh 0\n${r.maSync ? `JOB FAIL [cloud-sync] bước sync-cloud mã ${r.maSync}\n` : ""}`;
    if (r.ma && !r.maSync) s += `JOB STEP [cloud-sync] bước trang-thai-chao mã ${r.ma} giây 1 nhanh 0\nJOB FAIL [cloud-sync] bước trang-thai-chao mã ${r.ma}\n`;
    return s;
  }
  if (mo) return "JOB STEP [s03-import-daily] bước truoc-lan-claude mã 0 giây 2 nhanh 1\n";
  const hong = `${r.dl ? "deadlock detected\n" : ""}${r.ma ? `JOB STEP [s03-import-daily] bước transform-s03 mã ${r.ma} giây 1 nhanh 1\nJOB FAIL [s03-import-daily] bước transform-s03 mã ${r.ma}\n` : "JOB STEP [s03-import-daily] bước transform-s03 mã 0 giây 200 nhanh 1\n"}`;
  if (ten === "s03-nap-15phut") return `${hong}${r.ma ? "❌ nạp fail\n" : "lượt nhanh: bỏ đọc gộp + enrich (chạy ở lượt 00:00)\n"}`;
  return `${hong}JOB STEP [s03-import-daily] bước enrich-run mã 0 giây 5 nhanh 0\n`;
}

/**
 * Phát lại chuỗi qua chayLuot thật mỗi 5 phút giả: launchd giả và ba nhật ký có lượt dựng từ chuỗi ở đúng giờ.
 * `thuoc`: "that" (lệnh thước thật trên nhật ký cloud-sync dựng) hay "tat" (thước luôn «ổn»). `bang`, `chuaBat`: chỗ đột biến.
 */
async function phatLai({ thuoc, bang = bangThu(), chuaBat = chuaBatThu(), thuan = false } = {}) {
  const h = hop();
  const m = mayGia(bang, chuaBat);
  if (thuoc === "that") {
    const g = taoGoiLenh();
    m.o.thuoc = (x) => g.thuoc(x);
  }
  const p = thuan ? phien({ bang, chuaBat, thuMucLog: h.nk, cloudSyncLog: h.nguon.cloudSync }) : null;
  const tenCo = Object.keys(CHUOI.luot).filter((t) => [...bang, ...chuaBat].some((j) => j.ten === t));
  const het = Z(CHUOI.cuaSo[1]).getTime();
  const ds = Object.fromEntries(tenCo.map((t) => [t, CHUOI.luot[t].map((r) => ({ ...r, b: Z(r.bd).getTime(), k: Z(r.kt).getTime() })).filter((r) => r.k <= het)]));
  const coLog = new Set(["cloud-sync", "s03-nap-15phut", "s03-nap-dem"]);
  const t0 = Z(CHUOI.cuaSo[0]).getTime();
  const t1 = het + 15 * PHUT;
  let truoc = t0 - 5 * PHUT;
  for (let t = t0; t <= t1; t += 5 * PHUT) {
    for (const ten of tenCo) {
      let xong = 0;
      let dang = false;
      let ma = null;
      for (const r of ds[ten]) {
        if (coLog.has(ten)) {
          const f = path.join(h.nk, `${ten}.log`);
          if (r.b > truoc && r.b <= t) appendFileSync(f, dongLuot(ten, r, true));
          if (r.k > truoc && r.k <= t) {
            appendFileSync(f, dongLuot(ten, r, false));
            utimesSync(f, new Date(r.k), new Date(r.k));
          }
        }
        if (r.k <= t) {
          xong++;
          ma = r.ma;
        } else if (r.b <= t) dang = true;
      }
      m.dat(ten, { runs: xong + (dang ? 1 : 0), state: dang ? "running" : "not running", ma: xong ? ma : null });
    }
    if (p) p.buoc(m.goiLenh, new Date(t));
    else await h.chay({ bayGio: new Date(t), goiLenh: m.goiLenh, bangJob: bang, chuaBat });
    truoc = t;
  }
  const dem = {};
  const moCon = new Set();
  const viec = p ? [...p.mo.map((v) => ["mo", v.khoa]), ...p.dong.map((v) => ["dong", v.khoa])] : h.gui();
  for (const [v, k] of viec) {
    if (!k.startsWith("job-fail:")) continue;
    if (v === "mo") (dem[k] = (dem[k] ?? 0) + 1), moCon.add(k);
    if (v === "dong") moCon.delete(k);
  }
  return { dem, tong: Object.values(dem).reduce((a, b) => a + b, 0), moCon: [...moCon].sort(), tenCo };
}

test("VH5-AC-9 chuỗi trích: số lượt mỗi job khớp số phat-lai in, cửa sổ kết thúc ở lượt cloud-sync cuối đã xong", () => {
  // Cùng luật với --kiem-fixture của phat-lai-14-ngay.py: lượt mang mã không tính của job (bảng bật) không đếm.
  const boQua = (t) => BANG_JOB.find((j) => j.ten === t)?.boQua ?? DA_GO.find(([, ten]) => ten === t)?.[2] ?? [];
  for (const [t, n] of Object.entries(CHUOI.soLuot)) assert.equal(CHUOI.luot[t].filter((r) => !boQua(t).includes(r.ma)).length, n, `${t}: số lượt`);
  // Băm ghi kèm, tính lại độc lập: cùng khuôn JSON với phat-lai-14-ngay.py (khoá xếp, dấu cách sau «:» và «,»).
  const py = (v) =>
    Array.isArray(v) ? `[${v.map(py).join(", ")}]` : v && typeof v === "object" ? `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}: ${py(v[k])}`).join(", ")}}` : JSON.stringify(v);
  const bam = (x) => createHash("sha256").update(py(x)).digest("hex");
  assert.equal(bam(CHUOI.luot), CHUOI.bam, "chuỗi lượt không khớp băm lúc trích");
  assert.notEqual(bam({ ...CHUOI.luot, "s09-danh-ba": [] }), CHUOI.bam);
  const cs = CHUOI.luot["cloud-sync"];
  assert.equal(cs.at(-1).kt, CHUOI.cuaSo[1], "cửa sổ kết thúc ở lượt cloud-sync cuối đã xong");
  // Cửa sổ cắt ở lượt cloud-sync cuối; lượt job khác xong sau mốc ấy không phát lại (phatLai bỏ) — in số để thấy.
  const sau = {};
  for (const [t, ds] of Object.entries(CHUOI.luot)) {
    for (const r of ds) assert.ok(r.bd >= CHUOI.cuaSo[0], `${t}: lượt trước cửa sổ`);
    const n = ds.filter((r) => r.kt > CHUOI.cuaSo[1]).length;
    if (n) sau[t] = n;
  }
  console.log(`lượt xong sau mốc cuối cửa sổ, không phát lại: ${JSON.stringify(sau)}`);
  const coDuLieu = Object.keys(CHUOI.luot).filter((t) => CHUOI.luot[t].length);
  const khong = TEN_JOB.filter((t) => !BUOC_MODEL.includes(t) && !TEN_TU_NHAT_KY.includes(t) && !coDuLieu.includes(t));
  const daGo = DA_GO.map(([, ten]) => ten);
  const batCo = coDuLieu.filter((t) => daGo.includes(t) || BANG_JOB.some((j) => j.ten === t));
  assert.equal(batCo.length, 8, "13 đo trên 8 job đã bật có kết cục trích được");
  assert.deepEqual(coDuLieu.filter((t) => !batCo.includes(t)), ["nap-s05"], "ngoài 8 job ấy chỉ có S05, chưa bật, cho đối chứng");
  assert.equal(khong.length, SO_JOB - (8 - daGo.length));
  console.log(`job có dữ liệu (${coDuLieu.length}, gồm nap-s05 chưa bật): ${coDuLieu.join(", ")}`);
  console.log(`job không có dữ liệu trong chuỗi (${khong.length}): ${khong.join(", ")}`);
});

test("VH5-AC-9 trên máy thu: lệnh phat-lai đọc nhật ký thật ra đúng số lượt của fixture, và không lượt hỏng nào bị bộ trích bỏ sót", (t) => {
  const nk = path.join(os.homedir(), "dev/onehub-invest/pipeline/logs");
  if (!existsSync(path.join(nk, "cloud-sync.log"))) return t.skip("không phải máy thu (không có nhật ký thật)");
  const DO = path.join(ROOT, "_acceptance/don-bao-dong-gia/do");
  const chay = (tep, ...a) => spawnSync("python3", [path.join(DO, tep), ...a], { encoding: "utf8", timeout: 120_000 });
  const a = chay("phat-lai-14-ngay.py", "--kiem-fixture");
  assert.equal(a.status, 0, a.stdout + a.stderr);
  assert.match(a.stdout, /^kiem-fixture: ĐẠT — 9 job, \d+ lượt$/m);
  assert.match(a.stdout, /^tổng issue 14 ngày: 13$/m);
  const b = chay("dem-luot.py");
  assert.equal(b.status, 0, b.stdout + b.stderr);
  assert.match(b.stdout, /^dem-luot: KHỚP/m);
  // Chiều đỏ: bỏ các lượt hỏng của S05 khỏi chuỗi (đúng lỗi của bản trích đầu) → lệnh đếm gọi tên job lệch.
  const d = tam("dem");
  for (const s of ["do", "fixtures"]) mkdirSync(path.join(d, s));
  writeFileSync(path.join(d, "do/dem-luot.py"), readFileSync(path.join(DO, "dem-luot.py"), "utf8"));
  writeFileSync(path.join(d, "fixtures/chuoi-luot.json"), JSON.stringify({ ...CHUOI, luot: { ...CHUOI.luot, "nap-s05": CHUOI.luot["nap-s05"].filter((r) => r.ma === 0) } }));
  const c = spawnSync("python3", [path.join(d, "do/dem-luot.py")], { encoding: "utf8", timeout: 120_000, env: { ...process.env, DEM_LUOT_JOB: path.join(ROOT, "scripts/lib/canh-bao/job.mjs") } });
  assert.equal(c.status, 1, c.stdout + c.stderr);
  assert.match(c.stdout, /^\| nap-s05 .*LỆCH/m);
});

// Hai ca riêng (không gộp vòng lặp) để chạy song song được bằng --test-name-pattern: ca thước thật gọi lệnh ~4000 lần, ~3 phút.
for (const [thuoc, ten] of [["tat", "không thước"], ["that", "thước THẬT"]]) {
  test(`VH5-AC-9 phát lại 14 ngày qua chayLuot, ${ten}: 13 issue, cuối cửa sổ chỉ S09 còn mở`, async () => {
    const t = Date.now();
    const r = await phatLai({ thuoc });
    console.log(`${ten}: ${JSON.stringify(r.dem)} · tổng ${r.tong} · còn mở ${r.moCon.join(", ")} · ${Math.round((Date.now() - t) / 1000)} giây`);
    assert.deepEqual(r.dem, MONG_E9);
    assert.equal(r.tong, 13);
    assert.deepEqual(r.moCon, ["job-fail:s09-danh-ba"], "cuối cửa sổ chỉ S09 còn mở");
  });
}

test("VH5-AC-9 chiều đỏ: ngưỡng cloud-sync 1 và 3 (tắt thước) → 23 và 3; S05 vào bảng bật; bỏ mã không tính của thu-so-s06 → khác 13", async () => {
  const doiNguong = (n) => bangThu(BANG_JOB.map((j) => (j.ten === "cloud-sync" ? { ...j, nguong: n } : j)));
  for (const [n, mong] of [[1, 23], [3, 3]]) {
    const r = await phatLai({ thuoc: "tat", bang: doiNguong(n), thuan: true });
    assert.equal(r.dem["job-fail:cloud-sync"], mong, `ngưỡng ${n}`);
  }
  // Thêm job nạp S05 vào bảng bật: các lượt thoát 1 vì chờ khoá nạp chung quá 5 phút thành issue → tổng khác 13 (đối chứng Mạnh duyệt).
  const doS05 = CHUOI.luot["nap-s05"].filter((r) => r.ma !== 0).length;
  assert.ok(doS05 > 0, "chuỗi trích S05 phải có lượt đỏ — 0 nghĩa là bộ trích sót các lượt dừng ở vòng chờ khoá");
  const s05 = CHUA_BAT.find((j) => j.ten === "nap-s05");
  const r5 = await phatLai({ thuoc: "tat", bang: [...bangThu(), thayNhan({ ...s05, nguong: 1, boQua: [] })], chuaBat: chuaBatThu().filter((j) => j.ten !== "nap-s05"), thuan: true });
  console.log(`đối chứng S05 vào bảng bật: tổng ${r5.tong} (S05 ${r5.dem["job-fail:nap-s05"] ?? 0})`);
  assert.ok(r5.dem["job-fail:nap-s05"] > 0, "S05 vào bảng bật phải mở issue");
  assert.notEqual(r5.tong, 13);
  assert.equal(r5.tong - r5.dem["job-fail:nap-s05"], 13, "phần tăng thêm chỉ là của S05");
  // Đối chứng thêm: bỏ mã 2 khỏi danh sách không tính của thu-so-s06 → tổng khác 13.
  const r2 = await phatLai({ thuoc: "tat", bang: bangThu(BANG_JOB.map((j) => (j.ten === "thu-so-s06" ? { ...j, boQua: [] } : j))), thuan: true });
  assert.notEqual(r2.tong, 13, `bỏ mã không tính → ${r2.tong}`);
  // Phiên thuần và chayLuot cho cùng số khi bảng thật.
  assert.deepEqual((await phatLai({ thuoc: "tat", thuan: true })).dem, MONG_E9);
});

// ================================================================= HT85 AC-11: đồng bộ cloud dừng vì xoá quá nửa → issue riêng từ lượt đầu
const K_CHAN = `job-fail:${TEN_CHAN_XOA}`;
const K_CLOUD = "job-fail:cloud-sync";
const TIN_CHAN = { ten: "sale_offers", xoa: 4, tren: 6 };
const HANG_CHAN = { ten: "offer_price_rank", xoa: 90, tren: 100 };
/** Phần thêm của một lượt bị chặn, dựng bằng chính hàm in của bộ đồng bộ (dongChan). `bo` bỏ dòng chặn, chỉ còn dòng SYNC FAIL. */
const luotChan = (ds, { bo = false } = {}) =>
  `JOB STEP [cloud-sync] bước ha-bung-het-han mã 0 giây 0 nhanh 0\nsync bắt đầu 2026-12-24T02:00:00.000Z\n  kiểu lượt: tron (tăng dần đang tắt)\n${bo ? "" : ds.map((c) => `${dongChan(c)}\n`).join("")}SYNC FAIL [shrink] 2026-12-24T02:03:00.000Z: máy thu mất quá nửa số dòng\nJOB STEP [cloud-sync] bước sync-cloud mã 1 giây 180 nhanh 0\nJOB FAIL [cloud-sync] bước sync-cloud mã 1\n`;
const luotTot = () =>
  "JOB STEP [cloud-sync] bước ha-bung-het-han mã 0 giây 0 nhanh 0\nsync bắt đầu 2026-12-24T02:00:00.000Z\nsync xong 2026-12-24T02:13:00.000Z (run r1): 10 dòng, 32 bảng\nJOB STEP [cloud-sync] bước sync-cloud mã 0 giây 780 nhanh 0\n";
const luotHongKhac = () =>
  "JOB STEP [cloud-sync] bước ha-bung-het-han mã 0 giây 0 nhanh 0\nsync bắt đầu 2026-12-24T02:00:00.000Z\nSYNC FAIL [stage] 2026-12-24T02:03:00.000Z: 502\nJOB STEP [cloud-sync] bước sync-cloud mã 1 giây 180 nhanh 0\nJOB FAIL [cloud-sync] bước sync-cloud mã 1\n";
const thanCua = (v) => dongGoi(v, soan(v)).client_payload.than.split("\n");

test("HT85-AC-11 cảnh báo: danh sách đóng tên bảng bằng đúng danh sách bảng của bộ đồng bộ; lệnh mở trên issue bằng chữ lệnh nhật ký in", async () => {
  const { FILL, RENAME } = await import("../pipeline/sync-cloud.mjs");
  assert.deepEqual([...BANG_CLOUD].sort(), FILL.map(RENAME).sort());
  assert.equal(new Set(BANG_CLOUD).size, BANG_CLOUD.length);
  for (const ten of BANG_CLOUD) {
    const v = { khoa: K_CHAN, trang_thai: "do", nguon: null, viec: "mo", tinHieu: ["CHAN-XOA"], luc: "2026-12-24T02:10:00.000Z", job: { ma: 1, biDung: false, tinHieu: null, lien: 1, tu: "2026-12-24T02:10:00.000Z", chan: [{ bang: ten, xoa: 7 }] } };
    assert.ok(thanCua(v).includes(`Lệnh mở: ${lenhMo({ ten, xoa: 7 })}`), ten);
    for (const l of thanCua(v)) assert.ok(KHUON_DONG.some((re) => re.test(l)), `dòng lệch khuôn «${l}»`);
    assert.deepEqual(soat([dongGoi(v, soan(v))], ENTRIES).chan, [], `${ten}: soát tầng A`);
  }
});

/** Kết quả một chuỗi lượt cloud-sync: [mở chặn xoá, mở cloud-sync, đóng chặn xoá, phiên]. */
function chuoiChan(ds, { X, issue = [] } = {}) {
  const a = phienNhatKy({ X });
  for (const k of issue) a.p.dieuKien[k] = { mo: true, moLuc: "2026-12-10T00:00:00.000Z", baoCuoi: "2026-12-10T00:00:00.000Z", hoiLien: 0, nguon: null };
  for (const [chu, ma] of ds) a.luot("cloud-sync", chu, ma);
  return { so: [a.p.so("mo", K_CHAN), a.p.so("mo", K_CLOUD), a.p.so("dong", K_CHAN)], a };
}

test("HT85-AC-11 cảnh báo: một lượt bị chặn mở issue riêng ngay, nêu mọi bảng, số khoá, lệnh mở; bỏ dòng chặn thì không mở", () => {
  const { so, a } = chuoiChan([[luotChan([TIN_CHAN, HANG_CHAN]), 1]]);
  assert.deepEqual(so, [1, 0, 0], "issue riêng mở ở lượt đầu, issue cloud-sync vẫn chờ hai lượt");
  const v = a.p.mo[0];
  const than = thanCua(v);
  assert.ok(than.includes("canh-bao-khoa: job-fail:cloud-sync-chan-xoa"));
  assert.ok(than.includes("Tín hiệu: CHAN-XOA"));
  for (const c of [TIN_CHAN, HANG_CHAN]) {
    assert.ok(than.includes(`Bảng bị chặn: ${c.ten}, ${c.xoa} khoá`), than.join("\n"));
    assert.ok(than.includes(`Lệnh mở: ${lenhMo(c)}`), than.join("\n"));
  }
  for (const l of than) assert.ok(KHUON_DONG.some((re) => re.test(l)), `dòng lệch khuôn «${l}»`);
  assert.equal(docGoiTinWf(JSON.stringify(dongGoi(v, soan(v)))).khoa, K_CHAN, "workflow nhận");
  assert.deepEqual(chuoiChan([[luotChan([TIN_CHAN], { bo: true }), 1]]).so, [0, 0, 0], "chiều đỏ: không có dòng chặn thì lượt đầu không mở gì");
});

test("HT85-AC-11 cảnh báo: issue cloud-sync đang mở sẵn vẫn mở issue riêng; bị chặn nhiều lượt chỉ mở một; lượt đỏ vì lỗi khác vẫn chờ hai lượt", () => {
  assert.deepEqual(chuoiChan([[luotHongKhac(), 1], [luotHongKhac(), 1], [luotChan([TIN_CHAN]), 1]]).so, [1, 1, 0]);
  assert.deepEqual(chuoiChan([[luotChan([TIN_CHAN]), 1], [luotChan([TIN_CHAN]), 1], [luotChan([TIN_CHAN]), 1]]).so, [1, 1, 0]);
  assert.deepEqual(chuoiChan([[luotHongKhac(), 1]]).so, [0, 0, 0]);
  assert.deepEqual(chuoiChan([[luotHongKhac(), 1], [luotHongKhac(), 1]]).so, [0, 1, 0]);
});

test("HT85-AC-11 cảnh báo: chỉ lượt đồng bộ xong mới gỡ; lượt hỏng vì chuyện khác giữ issue; lượt xong mà bước khác đỏ vẫn gỡ", async () => {
  const chan = [luotChan([TIN_CHAN]), 1];
  const sau = (ds, X) => {
    const r = chuoiChan([chan, ...ds], { X });
    r.a.buoc(3);
    return r.a.p.so("dong", K_CHAN);
  };
  const O = [
    [[], 0],
    [[[luotHongKhac(), 1]], 0],
    [[[luotTot(), 0]], 1],
    [[[`${luotTot()}JOB STEP [cloud-sync] bước trang-thai-chao mã 1 giây 1 nhanh 0\nJOB FAIL [cloud-sync] bước trang-thai-chao mã 1\n`, 1]], 1],
  ];
  const chay = (X) => O.map(([ds]) => sau(ds, X));
  assert.deepEqual(chay(xetJob), O.map(([, m]) => m));
  // Chiều đỏ: coi mọi lượt không có dòng chặn là hết chặn → lượt hỏng vì chuyện khác đóng nhầm.
  const XJ = "scripts/lib/canh-bao/xet-job.mjs";
  assert.deepEqual(chay((await import(banDotBien(XJ, "else if (cx) tt.chanXoa", "else if (x) tt.chanXoa")(XJ))).xetJob), [0, 1, 1, 1]);
});

test("HT85-AC-11 cảnh báo: mất tệp trạng thái khi issue đang mở → giữ tới khi thấy một lượt xong; tên bảng lạ in «bảng khác», không chép chữ lạ, không có lệnh mở", () => {
  const g = chuoiChan([], { issue: [K_CHAN] });
  g.a.buoc(3);
  assert.equal(g.a.p.so("dong", K_CHAN), 0, "chưa biết gì thì không đóng");
  g.a.luot("cloud-sync", luotTot(), 0);
  g.a.buoc(2);
  assert.equal(g.a.p.so("dong", K_CHAN), 1, "thấy lượt xong thì đóng");

  const la = chuoiChan([[luotChan([{ ten: "bang_la_xyz", xoa: 9, tren: 10 }, TIN_CHAN]), 1]]);
  assert.deepEqual(la.so, [1, 0, 0], "bảng lạ vẫn báo");
  const than = thanCua(la.a.p.mo[0]);
  assert.ok(than.includes("Bảng bị chặn: bảng khác, 9 khoá"));
  assert.ok(!than.join("\n").includes("bang_la_xyz") && !JSON.stringify(la.a.p.tt).includes("bang_la_xyz"), "chữ lạ không lên issue, không vào trạng thái");
  assert.equal(than.filter((l) => l.startsWith("Lệnh mở: ")).length, 1, "bảng lạ không có lệnh mở");
  // Bộ soạn tự chặn lần nữa: trạng thái sửa tay mang tên lạ cũng không lên issue.
  const v = structuredClone(la.a.p.mo[0]);
  v.job.chan = [{ bang: "x; rm -rf", xoa: 1 }, { bang: "sellers", xoa: "1; id" }];
  assert.deepEqual(thanCua(v).filter((l) => /^(?:Bảng bị chặn|Lệnh mở)/.test(l)), ["Bảng bị chặn: bảng khác, 1 khoá"]);
});

test("HT85-AC-11 cảnh báo: issue đang mở mà thêm bảng bị chặn → nhắc ngay nêu đủ bảng; cùng bảng chỉ đổi số thì chờ nhịp nhắc", () => {
  const r = (ds) => {
    const p = chuoiChan([[luotChan([TIN_CHAN]), 1], ...ds.map((d) => [luotChan(d), 1])]).a.p;
    return p.nhac.filter((v) => v.khoa === K_CHAN);
  };
  assert.deepEqual(r([[{ ...TIN_CHAN, xoa: 5 }]]).length, 0, "chỉ đổi số");
  const v = r([[TIN_CHAN, HANG_CHAN], [TIN_CHAN, HANG_CHAN]]);
  assert.equal(v.length, 1, "thêm bảng: nhắc đúng một lần");
  for (const c of [TIN_CHAN, HANG_CHAN]) assert.ok(thanCua(v[0]).includes(`Lệnh mở: ${lenhMo(c)}`));
});

test("HT85-AC-11 cảnh báo: hai lượt kết thúc giữa hai lần đọc nhật ký → lượt bị chặn trước lượt hỏng mạng vẫn mở; bị chặn rồi xong thì không", () => {
  const doc = (chu, ma) => {
    const a = phienNhatKy();
    appendFileSync(a.tep("cloud-sync"), chu);
    a.m.xong("cloud-sync", 0);
    a.m.xong("cloud-sync", ma);
    a.buoc();
    return a.p.so("mo", K_CHAN);
  };
  assert.equal(doc(luotChan([TIN_CHAN]) + luotHongKhac(), 1), 1);
  assert.equal(doc(luotChan([TIN_CHAN]) + luotTot(), 0), 0);
});

test("HT85-AC-11 cảnh báo: qua chayLuot với gh giả — lượt đầu bị chặn gửi đúng một gói mở mang khoá riêng, lượt xong thì gói đóng", async () => {
  const h = hop();
  const m = mayGia();
  let t = Z("2026-12-24T01:00:00Z").getTime();
  const chay = () => h.chay({ bayGio: new Date((t += 5 * PHUT)), goiLenh: m.goiLenh });
  await chay();
  h.noi("cloudSync", luotChan([TIN_CHAN]));
  m.xong("cloud-sync", 1);
  await chay();
  await chay();
  assert.deepEqual(h.mo(), [K_CHAN]);
  h.noi("cloudSync", luotTot());
  m.xong("cloud-sync", 0);
  await chay();
  await chay();
  assert.deepEqual([h.dem("mo", K_CHAN), h.dem("dong", K_CHAN), h.dem("mo", K_CLOUD)], [1, 1, 0]);
});

// ================================================================= PL22 (duong-theo-tung-tin) AC-10: lượt nhanh S03
const K_NAP = "job-fail:s03-nap-15phut";
const K_CHAM = `job-fail:${TEN_NHANH_CHAM}`;
const K_DOI = `job-fail:${TEN_DOI_SOAT}`;
const DAU_NAP = "JOB STEP [s03-import-daily] bước transform-zalo mã 0 giây 9 nhanh 1\n";
const CUOI_NHANH = "lượt nhanh: bỏ đọc gộp + enrich (chạy ở lượt 00:00)\n";
/** Chạy `n` lượt nhanh cách nhau 5 phút giả, mỗi lượt `giay(i)` giây; dòng in theo đúng khuôn của scripts/zalo-import-daily.sh. Bước dựng tin luôn in 9
 *  giây: cảnh báo phải đọc giây của cả lượt, không phải của một bước. */
function luotNhanh(a, n, giay) {
  for (let i = 0; i < n; i++) {
    const s = giay(i);
    const dong = s === null ? "" : `LƯỢT NHANH S03 xong ${new Date(a.gio()).toISOString()}: 9s (đọc và tính 1, ghi 1, gắn 1, dải 1, sau nạp 1) · tin ghi 0 · x\nLƯỢT NHANH S03 trọn lượt ${new Date(a.gio()).toISOString().slice(0, 19)}Z: ${s}s\n`;
    a.luot("s03-nap-15phut", `${DAU_NAP}${dong}${CUOI_NHANH}`, 0);
  }
}

test("PL22-AC-10/hong-lien: ba lượt nhanh hỏng liền thì mở, hai lượt thì không", () => {
  const so = (n) => {
    const a = phienNhatKy();
    for (let i = 0; i < n; i++) a.luot("s03-nap-15phut", "JOB FAIL [s03-import-daily] bước transform-zalo mã 1\n❌ nạp fail\n", 1);
    return a.p.so("mo", K_NAP);
  };
  assert.deepEqual([so(2), so(3)], [0, 1]);
});

test("PL22-AC-10/cham: mọi lượt suốt một giờ quá 240 giây thì mở một issue nêu số lượt và lượt lâu nhất; một lượt trong giờ là không mở, và là hồi", () => {
  const mo = (n, giay) => {
    const a = phienNhatKy();
    luotNhanh(a, n, giay);
    return [a.p.so("mo", K_CHAM), a];
  };
  assert.equal(mo(12, () => 300)[0], 0, "mới 55 phút");
  const [m, a] = mo(14, (i) => (i === 5 ? 342 : 300));
  assert.equal(m, 1);
  assert.equal(mo(14, () => 240)[0], 0, "đúng 240 giây chưa phải quá");
  assert.equal(mo(20, (i) => (i === 10 ? 100 : 300))[0], 0, "một lượt trong giờ cắt chuỗi");
  assert.equal(mo(20, (i) => (i > 0 && i < 13 ? null : 300))[0], 0, "hai lượt chậm cách nhau hơn nửa giờ không có số: không phải suốt một giờ");
  assert.equal(mo(20, () => null)[0], 0, "lượt nhanh đang tắt: không có dòng nào để đọc");
  const v = a.p.mo.find((x) => x.khoa === K_CHAM);
  const than = thanCua(v);
  assert.ok(than.includes("Lượt chậm: 13 lượt liền, lâu nhất 342 giây"), than.join("\n"));
  for (const l of than) assert.ok(KHUON_DONG.some((re) => re.test(l)), `dòng lệch khuôn «${l}»`);
  assert.equal(docGoiTinWf(JSON.stringify(dongGoi(v, soan(v)))).khoa, K_CHAM, "workflow nhận");
  assert.deepEqual(soat([dongGoi(v, soan(v))], ENTRIES).chan, []);
  luotNhanh(a, 3, () => 90);
  assert.equal(a.p.so("dong", K_CHAM), 1, "hết chậm thì đóng");
  const [, b] = mo(14, () => 300);
  luotNhanh(b, 30, () => null);
  assert.equal(b.p.so("dong", K_CHAM), 1, "tắt lượt nhanh thì issue không treo mãi");
});

test("PL22-AC-8/doi-soat-canh-bao: đối soát đêm có tin khác thì mở, đêm sau bằng 0 thì đóng; dòng đọc khớp chữ lượt nhanh thật in", () => {
  const dem = (a, n) => a.luot("s03-nap-dem", `${DAU_NAP}ĐỐI SOÁT ĐÊM S03: ${n} tin khác · ${new Date(a.gio()).toISOString()} · 90s\nJOB STEP [s03-import-daily] bước enrich-run mã 0 giây 5 nhanh 0\n`, 0);
  const a = phienNhatKy();
  dem(a, 0);
  assert.equal(a.p.so("mo", K_DOI), 0);
  dem(a, 3);
  assert.equal(a.p.so("mo", K_DOI), 1);
  const than = thanCua(a.p.mo.find((x) => x.khoa === K_DOI));
  assert.ok(than.includes("Tin khác: 3"), than.join("\n"));
  for (const l of than) assert.ok(KHUON_DONG.some((re) => re.test(l)), `dòng lệch khuôn «${l}»`);
  dem(a, 0);
  a.buoc(2);
  assert.equal(a.p.so("dong", K_DOI), 1);
  for (const [tep, chu] of [["scripts/zalo-import-daily.sh", 'echo "LƯỢT NHANH S03 trọn lượt $(date -u +%FT%TZ): ${SECONDS}s"'],
    ["pipeline/lan-nhanh-s03.mjs", "`ĐỐI SOÁT ĐÊM S03: ${ra.khac} tin khác · ${new Date().toISOString()} · "]]) assert.ok(readFileSync(path.join(ROOT, tep), "utf8").includes(chu), chu);
});
