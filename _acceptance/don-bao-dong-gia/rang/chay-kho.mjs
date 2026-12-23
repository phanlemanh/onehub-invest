#!/usr/bin/env node
/**
 * VH5 AC-10 — lượt khô của bộ đẩy trên máy thu (E10).
 *
 * Chạy `scripts/canh-bao-day.mjs --thu` với launchctl thật, tệp trạng thái là bản chép trong thư mục tạm, DATABASE_URL trỏ một
 * cổng đóng (lượt khô không đọc DB), và `gh` giả đứng đầu PATH ghi mọi lời gọi. Đạt khi: đủ 18 job có kết cục hay «chưa chạy từ
 * lúc khởi động», không dòng nào «không đo được», dưới 30 giây, 0 lời gọi gh, băm tệp trạng thái thật không đổi do lượt này, và
 * `scripts/canh-bao-day.test.mjs` không khác origin/main.
 *
 * Chỉ gọi `launchctl list` và `launchctl print` (đọc). Máy không có nhãn launchd com.oneinvest → thoát 2 kèm một dòng.
 * Nhật ký và tệp trạng thái thật nằm ở checkout chính (launchd chạy từ đó; worktree không có `pipeline/logs`): lượt khô chạy mã
 * của cây này với `--goc <checkout chính>` — mặc định `~/dev/onehub-invest`, đổi bằng biến CHAY_KHO_GOC.
 *
 *   node _acceptance/don-bao-dong-gia/rang/chay-kho.mjs            # lượt đo
 * Lượt đo tự chạy ba đối chứng trước khi kết luận: `gh` giả ghi được lời gọi qua đúng PATH của lượt khô; chính lệnh này với
 * `--pha launchctl` phải thoát 1 với «không đo được»; và với `--pha vang` (launchctl list không có nhãn nào của kho) phải thoát 2.
 *   node _acceptance/don-bao-dong-gia/rang/chay-kho.mjs --pha launchctl   # chiều đỏ: launchctl giả thoát 1 đứng đầu PATH → thoát 1
 *   node _acceptance/don-bao-dong-gia/rang/chay-kho.mjs --pha soat        # chiều đỏ: bộ soát tầng A thiếu tên của chính nguồn ấy → thoát 1
 */
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { chmodSync, copyFileSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { BANG_JOB, TIEN_TO, bamNhan } from "../../../scripts/lib/canh-bao/job.mjs";
import { docEntries, soat } from "../../../scripts/lib/canh-bao/soat.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const TRAN_GIAY = 30;
const LC = "/bin/launchctl";
const pha = process.argv.includes("--pha") ? process.argv[process.argv.indexOf("--pha") + 1] : null;
if (pha !== null && !["launchctl", "soat", "vang"].includes(pha)) {
  console.log(`chay-kho: --pha chỉ nhận «launchctl», «soat» hay «vang»`);
  process.exit(2);
}

const lc = (...a) => spawnSync(LC, a, { encoding: "utf8", timeout: 5000 });
const ds = pha === "vang" ? { status: 0, stdout: "PID\tStatus\tLabel\n" } : lc("list");
if (ds.status !== 0 || !/\scom\.oneinvest\./.test(ds.stdout ?? "")) {
  console.log("chay-kho: máy này không có nhãn launchd com.oneinvest — không phải máy thu, không chạy lượt khô");
  process.exit(2);
}

const GOC = process.env.CHAY_KHO_GOC ?? path.join(os.homedir(), "dev/onehub-invest");
if (!existsSync(path.join(GOC, "pipeline/logs"))) {
  console.log(`chay-kho: không thấy pipeline/logs ở ${GOC} — đặt CHAY_KHO_GOC về checkout chính của máy thu`);
  process.exit(2);
}
const tepThat = path.join(GOC, "state/canh-bao-day.json");
const bam = () => (existsSync(tepThat) ? createHash("sha256").update(readFileSync(tepThat)).digest("hex") : "vắng");
/** Số lượt launchd của chính bộ đẩy — đổi giữa hai mốc nghĩa là lượt thật chen giữa (nó được phép ghi trạng thái). */
const soLuotBoDay = () => {
  const r = lc("print", `gui/${process.getuid()}/${TIEN_TO}canh-bao-day`);
  const m = (r.stdout ?? "").match(/^\truns = (\d+)$/m);
  return m ? Number(m[1]) : null;
};

function motLuot() {
  const d = mkdtempSync(path.join(os.tmpdir(), "vh5-chay-kho-"));
  try {
    const bin = path.join(d, "bin");
    spawnSync("mkdir", ["-p", bin]);
    const ghLog = path.join(d, "gh.log");
    writeFileSync(path.join(bin, "gh"), `#!/bin/sh\necho "$*" >> '${ghLog}'\nexit 1\n`);
    chmodSync(path.join(bin, "gh"), 0o755);
    if (pha === "launchctl") {
      writeFileSync(path.join(bin, "launchctl"), "#!/bin/sh\nexit 1\n");
      chmodSync(path.join(bin, "launchctl"), 0o755);
    }
    const tepThu = path.join(d, "canh-bao-day.json");
    if (existsSync(tepThat)) copyFileSync(tepThat, tepThu);

    const truoc = { bam: bam(), runs: soLuotBoDay() };
    // Đối chứng: gọi `gh` qua đúng PATH ấy bằng cách lượt khô gọi (spawn theo tên) phải để lại một dòng; rồi xoá sổ.
    const env = { ...process.env, PATH: `${bin}:${process.env.PATH}`, DATABASE_URL: "postgres://127.0.0.1:1/khong" };
    spawnSync(process.execPath, ["-e", 'require("node:child_process").spawnSync("gh", ["doi-chung"])'], { env });
    const ghGhi = existsSync(ghLog) && readFileSync(ghLog, "utf8") === "doi-chung\n";
    rmSync(ghLog, { force: true });
    const t0 = Date.now();
    const r = spawnSync(process.execPath, [path.join(ROOT, "scripts/canh-bao-day.mjs"), "--thu", "--goc", GOC, "--trang-thai", tepThu], {
      encoding: "utf8",
      timeout: 60_000,
      env,
    });
    const giay = (Date.now() - t0) / 1000;
    const sau = { bam: bam(), runs: soLuotBoDay() };
    const ra = `${r.stdout ?? ""}${r.stderr ?? ""}`;
    return { r, ra, giay, truoc, sau, ghGhi, goiGh: existsSync(ghLog) ? readFileSync(ghLog, "utf8").trim().split("\n").filter(Boolean).length : 0 };
  } finally {
    rmSync(d, { recursive: true, force: true });
  }
}

let k = motLuot();
for (let lan = 0; lan < 2 && k.truoc.bam !== k.sau.bam && k.truoc.runs !== k.sau.runs; lan++) {
  console.log("chay-kho: lượt launchd thật của bộ đẩy chen giữa hai mốc — chạy lại lượt khô");
  k = motLuot();
}

const job = [...k.ra.matchAll(/^thu: job (\S+) — (.+)$/gm)].map((m) => ({ ten: m[1], chu: m[2] }));
const khongDo = k.ra.split("\n").filter((l) => l.includes("không đo được"));
const loi = [];
if (k.r.status !== 0) loi.push(`lượt khô thoát ${k.r.status ?? k.r.signal}`);
const thieu = BANG_JOB.map((j) => j.ten).filter((t) => !job.some((x) => x.ten === t));
if (thieu.length) loi.push(`thiếu kết cục: ${thieu.join(", ")}`);
const la = job.filter((x) => !/^(mã \d+|bị hệ thống dừng|chưa chạy từ lúc khởi động)$/.test(x.chu));
if (la.length) loi.push(`kết cục lạ: ${la.map((x) => `${x.ten} ${x.chu}`).join("; ")}`);
if (khongDo.length) loi.push(`${khongDo.length} dòng «không đo được»: ${khongDo[0]}`);
if (k.giay >= TRAN_GIAY) loi.push(`chạy ${k.giay.toFixed(1)} giây, quá ${TRAN_GIAY}`);
if (!k.ghGhi) loi.push("gh giả không ghi được lời gọi đối chứng — «0 lời gọi gh» không nói lên gì");
if (k.goiGh) loi.push(`${k.goiGh} lời gọi gh`);
if (pha === null) {
  const p = spawnSync(process.execPath, [fileURLToPath(import.meta.url), "--pha", "launchctl"], { encoding: "utf8", timeout: 120_000 });
  if (p.status !== 1 || !/KHÔNG ĐẠT .*không đo được/.test(p.stdout ?? "")) loi.push(`chiều đỏ launchctl giả thoát 1: mong thoát 1 với «không đo được», ra ${p.status}`);
  else console.log("chay-kho: chiều đỏ launchctl giả thoát 1 → thoát 1 với «không đo được»");
  const v = spawnSync(process.execPath, [fileURLToPath(import.meta.url), "--pha", "vang"], { encoding: "utf8", timeout: 60_000 });
  if (v.status !== 2 || (v.stdout ?? "").trim().split("\n").length !== 1) loi.push(`máy không có nhãn của kho: mong thoát 2 kèm một dòng, ra ${v.status}`);
  else console.log("chay-kho: máy không có nhãn của kho → thoát 2 kèm một dòng");
}
if (k.truoc.bam !== k.sau.bam && k.truoc.runs === k.sau.runs) loi.push("tệp trạng thái thật đổi mà không có lượt launchd chen giữa");
if (k.truoc.bam !== k.sau.bam && k.truoc.runs !== k.sau.runs) loi.push("ba lần đo đều có lượt launchd chen giữa — chưa chứng được trạng thái thật không đổi, chạy lại");
// AC-8: nhãn THẬT của ba job S03, S06, S02 mang tên nguồn — đọc từ launchd của máy, không in ra; bộ soát tầng A phải chặn từng nhãn.
const nhanThat = ds.stdout.split("\n").map((l) => l.split("\t")[2]).filter((n) => n?.startsWith(TIEN_TO));
let chanNhan = 0;
// Phải chặn VÌ đúng mã nguồn ấy: danh sách tên rỗng hay chặn vì lý do khác không chứng minh nhãn bị nhận ra.
for (const [ten, ma] of [["s03-nap-dem", "S03"], ["s06-ngay", "S06"], ["s02-ngay", "S02"]]) {
  const n = nhanThat.find((x) => bamNhan(x) === BANG_JOB.find((j) => j.ten === ten).bamNhan);
  if (n && soat([{ than: `Job nền thất bại — ${n.slice(TIEN_TO.length)}` }], docEntries(ROOT).filter((e) => pha !== "soat" || e.code !== ma)).chan.some((c) => c.code === ma)) chanNhan++;
  else loi.push(`bộ soát tầng A không chặn nhãn launchd thật của ${ten}`);
}
const diff = spawnSync("git", ["-C", ROOT, "diff", "--quiet", "origin/main", "--", "scripts/canh-bao-day.test.mjs"]);
if (diff.status !== 0) loi.push("scripts/canh-bao-day.test.mjs khác origin/main");

for (const x of job) console.log(`  ${x.ten}: ${x.chu}`);
const mo = [...k.ra.matchAll(/^thu: mo (job-fail:\S+)$/gm)].map((m) => m[1]);
const nhac = [...k.ra.matchAll(/^thu: nhac (job-fail:\S+)$/gm)].map((m) => m[1]);
console.log(`chay-kho: khoá job đỏ của lượt khô — mở ${mo.length}${mo.length ? ` (${mo.join(", ")})` : ""}, nhắc ${nhac.length}${nhac.length ? ` (${nhac.join(", ")})` : ""}`);
console.log(`chay-kho: bộ soát tầng A chặn ${chanNhan}/3 nhãn launchd thật (S03, S06, S02)`);
if (loi.length) {
  console.log(`chay-kho: KHÔNG ĐẠT — ${loi.join(" · ")}`);
  process.exit(1);
}
console.log(`chay-kho: ĐẠT — ${job.length}/${BANG_JOB.length} job, ${k.giay.toFixed(1)} giây, 0 lời gọi gh, trạng thái thật không đổi`);
