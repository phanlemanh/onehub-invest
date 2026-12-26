// E4 (AC-4) của HT7: `check-db-autostart.sh live` có khớp trạng thái thật của máy không. CHỈ ĐỌC, chạy trên Mac mini.
// Nguồn đối chiếu đi đường khác với script: tác vụ đọc bằng `launchctl print` (script dùng `launchctl list`), tuổi tiến trình tính từ giờ bắt
// đầu `ps -o lstart=` (script dùng `etime=`). Lệnh ngoài gọi tới: launchctl print, ps, docker inspect, và chính `live`.
// Thoát 0: khớp. Thoát 1: lệch, hoặc `live` làm đổi container. Thoát 2: không kết luận (máy không có container hay LaunchAgent colima; tác vụ
// đổi trạng thái giữa hai lần đọc; tiến trình vừa đi qua mốc 60 giây; không đọc được launchctl print).
// Chạy: node _acceptance/script-kiem-dung-tren-mac-mini/rang/doi-chieu-may-that.mjs
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const DB = "one-invest-db";
const NHAN = ["sh.brew.colima", "homebrew.mxcl.colima"];
const MOC_GIAY = 60;

const chay = (lenh, ...ts) => spawnSync(lenh, ts, { encoding: "utf8", env: { ...process.env, LC_ALL: "C" } });
const khongKetLuan = (vi) => {
  console.log(`KHÔNG KẾT LUẬN: ${vi}`);
  process.exit(2);
};

/** StartedAt của container DB, null khi không có container hay Docker không trả lời. */
function startedAt() {
  const r = chay("docker", "inspect", "-f", "{{.State.StartedAt}}", DB);
  return r.status === 0 ? r.stdout.trim() : null;
}

/** Số giây tiến trình đã sống, tính từ giờ bắt đầu; null khi tiến trình không còn. */
function tuoi(pid) {
  const batDau = Date.parse(chay("ps", "-o", "lstart=", "-p", String(pid)).stdout.trim());
  return Number.isNaN(batDau) ? null : Math.floor((Date.now() - batDau) / 1000);
}

/** Trạng thái một tác vụ theo `launchctl print`. */
function docTacVu(nhan) {
  const r = chay("launchctl", "print", `gui/${process.getuid()}/${nhan}`);
  if (r.status !== 0) return { nhan, nap: false };
  // Chỉ lấy dòng thụt đúng một tab: các khối con (coalition, spawn…) cũng có khoá `state`.
  const truong = (k) => r.stdout.match(new RegExp(`^\\t${k} = (.*)$`, "m"))?.[1] ?? null;
  const pid = truong("pid");
  return {
    nhan,
    nap: true,
    state: truong("state"),
    runs: truong("runs"),
    pid,
    lastExitCode: truong("last exit code"),
    lastSignal: truong("last terminating signal"),
    lastExitReason: truong("last exit reason"),
    tuoi: pid ? tuoi(pid) : null,
  };
}

/** Tác vụ colima đang dùng: trong các nhãn có tệp plist, nhãn có PID, rồi nhãn đang nạp, rồi nhãn đầu. */
function docColima() {
  const co = NHAN.filter((n) => existsSync(path.join(homedir(), "Library/LaunchAgents", `${n}.plist`))).map(docTacVu);
  return co.find((t) => t.pid) ?? co.find((t) => t.nap) ?? co[0] ?? null;
}

/** Lần cuối tác vụ thoát thế nào, viết bằng đúng chữ mà `live` phải in; null khi không đọc ra. */
function lanCuoi(t) {
  // Bị hệ thống dọn vì thiếu bộ nhớ (jetsam) là SIGKILL, launchctl print không ghi số.
  if (/JETSAM/.test(t.lastExitReason ?? "")) return "tín hiệu 9";
  const th = (t.lastSignal ?? "").match(/(\d+)\s*$/);
  if (th) return `tín hiệu ${th[1]}`;
  if (t.lastExitCode === "(never exited)") return "thoát 0 hoặc chưa chạy";
  const ma = (t.lastExitCode ?? "").match(/^(\d+)/);
  if (!ma) return null;
  return ma[1] === "0" ? "thoát 0 hoặc chưa chạy" : `thoát ${ma[1]}`;
}

const chayLau = (t) => t.state === "running" && t.tuoi !== null && t.tuoi >= MOC_GIAY;
/** Dòng FAIL của live về tác vụ (không kể RunAtLoad, container). */
const failTacVu = (live) => live.dong.filter((d) => d.startsWith("FAIL ") && (d.startsWith("FAIL tác vụ ") || d.includes("không nạp trong launchctl")));

/** So hai bên; trả danh sách chỗ lệch, rỗng là khớp. */
function so(t, live) {
  const lech = [];
  const f = failTacVu(live);
  const coFail = live.dong.some((d) => d.startsWith("FAIL "));
  if ((live.ma === 0) === coFail) lech.push(`live thoát ${live.ma} nhưng ${coFail ? "có" : "không có"} dòng FAIL`);
  if (chayLau(t)) {
    if (f.length) lech.push(`tác vụ đang chạy ${t.tuoi} giây mà live đỏ: ${f.join(" | ")}`);
    else if (!live.dong.some((d) => d.startsWith("PASS launchd đang giữ colima") && d.includes(`${t.nhan} có PID ${t.pid},`)))
      lech.push(`live không có dòng PASS nêu ${t.nhan} và PID ${t.pid}`);
    return lech;
  }
  if (f.length !== 1) return [...lech, `tác vụ không được giữ mà live có ${f.length} dòng FAIL về tác vụ`];
  if (!f[0].includes(t.nhan)) lech.push(`live nêu nhãn khác ${t.nhan}: ${f[0]}`);
  if (!t.nap) {
    if (!f[0].includes("không nạp")) lech.push(`tác vụ không nạp mà live nói: ${f[0]}`);
  } else if (t.pid) {
    if (!f[0].includes("chờ một phút")) lech.push(`tác vụ mới chạy ${t.tuoi} giây mà live nói: ${f[0]}`);
  } else {
    const cuoi = lanCuoi(t);
    // Neo cuối số để «thoát 1» không khớp nhầm «thoát 12».
    if (cuoi && !new RegExp(`${cuoi}(?!\\d)`).test(f[0])) lech.push(`launchctl print: ${cuoi}; live: ${f[0]}`);
  }
  return lech;
}

const inTacVu = (luc, t) =>
  console.log(
    `${luc}: ${t.nhan} · ` +
      (t.nap
        ? `state ${t.state} · runs ${t.runs} · pid ${t.pid ?? "không có"}${t.tuoi === null ? "" : ` (sống ${t.tuoi} giây)`} · last exit code ${t.lastExitCode ?? "—"} · ` +
          `last terminating signal ${t.lastSignal ?? "—"} · last exit reason ${t.lastExitReason ?? "—"}`
        : "không nạp"),
  );

const dbTruoc = startedAt();
if (!dbTruoc) khongKetLuan(`máy này không có container ${DB}, hoặc Docker không trả lời`);
const truoc = docColima();
if (!truoc) khongKetLuan(`máy này không có LaunchAgent colima (${NHAN.join(", ")})`);
if (truoc.nap && !(truoc.state && truoc.runs)) khongKetLuan("launchctl print không in state hay runs như đã biết");

const r = chay("bash", path.join(ROOT, "scripts/check-db-autostart.sh"), "live");
const live = { ma: r.status, dong: r.stdout.split("\n") };

const sau = docColima();
const dbSau = startedAt();

inTacVu("launchctl print trước", truoc);
inTacVu("launchctl print sau  ", sau);
console.log(`live thoát ${live.ma}`);
for (const d of live.dong.filter((x) => /colima|^FAIL/.test(x))) console.log(`  ${d}`);
console.log(`StartedAt ${DB}: ${dbTruoc} → ${dbSau}`);
console.log(`runs ${truoc.nhan}: ${truoc.runs ?? "(không nạp)"} → ${sau.runs ?? "(không nạp)"}`);

if (dbSau !== dbTruoc) {
  console.log(`LỆCH: StartedAt của ${DB} đổi trong lượt chạy`);
  process.exit(1);
}
const { tuoi: tuoiTruoc, ...conTruoc } = truoc;
const { tuoi: tuoiSau, ...conSau } = sau;
if (JSON.stringify(conTruoc) !== JSON.stringify(conSau)) khongKetLuan("tác vụ đổi trạng thái giữa hai lần đọc launchctl print, chạy lại");
if (chayLau(truoc) !== chayLau(sau)) khongKetLuan(`tiến trình vừa qua mốc ${MOC_GIAY} giây (${tuoiTruoc} → ${tuoiSau}), chạy lại`);

// Tự kiểm bộ so: mỗi cặp lệch dựng sẵn phải bị báo, và cặp khớp tương ứng thì không.
const mau = { nhan: NHAN[0], nap: true, state: "running", runs: "1", pid: "501", lastExitCode: "1", lastSignal: null, lastExitReason: null, tuoi: 9999 };
const dung = { ...mau, state: "not running", pid: null, tuoi: null };
const do1 = { ma: 1, dong: [`FAIL tác vụ ${NHAN[0]} không có PID: launchd không giữ colima, lần cuối thoát 1`] };
const xanh = { ma: 0, dong: [`PASS launchd đang giữ colima: tác vụ ${NHAN[0]} có PID 501, đã sống 9999 giây`] };
let hong = false;
for (const [ten, t, l, phaiLech] of [
  ["state running + live xanh", mau, xanh, false],
  ["state running + live đỏ", mau, do1, true],
  ["state not running + live đỏ cùng mã", dung, do1, false],
  ["state not running + live xanh", dung, xanh, true],
  ["mã thoát khác nhau (12 với 1)", { ...dung, lastExitCode: "12" }, do1, true],
  ["tín hiệu 15 với mã thoát 1", { ...dung, lastExitCode: null, lastSignal: "Terminated: 15" }, do1, true],
]) {
  const lech = so(t, l).length > 0;
  const dat = lech === phaiLech;
  hong ||= !dat;
  console.log(`tự kiểm bộ so: ${ten} → ${lech ? "LỆCH" : "KHỚP"}${dat ? "" : " — SAI, bộ so hỏng"}`);
}
if (hong) process.exit(1);

const lech = so(truoc, live);
if (lech.length) {
  for (const l of lech) console.log(`LỆCH: ${l}`);
  process.exit(1);
}
if (truoc.nap && !truoc.pid && !lanCuoi(truoc)) khongKetLuan("launchctl print không cho biết lần cuối tác vụ thoát thế nào");
console.log(`KHỚP — lượt này chứng ${chayLau(truoc) ? "chiều xanh" : "chiều đỏ"}`);
if (chayLau(truoc) && live.ma !== 0) console.log("Lưu ý: chỉ phần tác vụ xanh; live vẫn thoát 1 vì mắt xích khác ở trên");
