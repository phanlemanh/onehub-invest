// HT27 E9 phần (b) — nhật ký THẬT của job cloud-sync ở máy thu, chỉ đọc, không DB, không webhook.
// Chạy từ worktree của hàng: node _acceptance/cloud-sync-hong-phai-bao/rang/log-that.mjs
// Đường mong đợi lấy bằng git rev-parse --git-common-dir (không viết cứng). Tệp vắng → thoát 2 «không kiểm được ở đây».
// In chỉ số đếm — không in dòng nhật ký nào (nhật ký có thể chứa tên nguồn thật).
// Thoát 0 = đạt, 1 = đỏ, 2 = không kiểm được ở đây.
import { spawnSync } from "node:child_process";
import { existsSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const LENH = path.join(GOC, "scripts/check-freshness.mjs");
const { dungLuot } = await import(pathToFileURL(LENH).href);
const { docDuoi } = await import(pathToFileURL(path.join(GOC, "scripts/lib/canh-bao/doc-nguon.mjs")).href);

const g = spawnSync("git", ["-C", GOC, "rev-parse", "--path-format=absolute", "--git-common-dir"], { encoding: "utf8" });
const chung = g.status === 0 ? g.stdout.trim() : "";
const gocLog = path.basename(chung) === ".git" ? path.dirname(chung) : GOC;
const tep = path.join(gocLog, "pipeline/logs/cloud-sync.log");
if (!existsSync(tep)) {
  console.log(`không kiểm được ở đây — không có nhật ký cloud-sync ở checkout chính (${path.basename(gocLog)}/pipeline/logs); phần này không tính đạt`);
  process.exit(2);
}

let loi = 0;
const ghi = (ok, dong) => {
  console.log(`${ok ? "ĐẠT" : "ĐỎ "} ${dong}`);
  if (!ok) loi++;
};

// 1. Lệnh thật từ worktree, KHÔNG đặt CLOUD_SYNC_LOG, KHÔNG WEBHOOK_URL.
const env = { ...process.env };
for (const k of ["CLOUD_SYNC_LOG", "WEBHOOK_URL", "CLOUD_SYNC_HONG_N", "CLOUD_SYNC_HONG_PHUT"]) delete env[k];
const t0 = Date.now();
const r = spawnSync(process.execPath, [LENH, "--chi-cloud-sync"], { env, encoding: "utf8", timeout: 30_000 });
const giay = (Date.now() - t0) / 1000;
const dongs = `${r.stdout}\n${r.stderr}`.split("\n").filter((l) => l.includes("Đồng bộ cloud"));
ghi(
  dongs.length === 1 && !dongs[0].includes("không có tệp nhật ký") && [0, 1].includes(r.status) && giay < 5,
  `lệnh --chi-cloud-sync từ worktree: thoát ${r.status}, ${dongs.length} dòng «Đồng bộ cloud», ${giay.toFixed(2)} s — «${dongs[0] ?? ""}»`,
);

// 2. Bộ dựng lượt trên đuôi thật, đối chiếu đếm độc lập trên cùng chuỗi.
const text = docDuoi(tep);
const luot = dungLuot(text, statSync(tep).mtime);
const coGio = luot.filter((l) => l.ket instanceof Date && !Number.isNaN(l.ket.getTime()));
const coKet = luot.filter((l) => l.ma !== null); // lượt có dòng JOB STEP; lượt bị giết hay đang chạy không có mã
const maNguyen = coKet.every((l) => Number.isInteger(l.ma));
const hong = coKet.filter((l) => l.ma !== 0).length;
const jobFail = text.split("\n").filter((l) => /^JOB FAIL \[cloud-sync\] bước sync-cloud mã \d+/.test(l)).length;
const chetSom = luot.filter((l) => l.chetSom).length;
ghi(coGio.length >= 100, `đuôi nhật ký: ${luot.length} lượt, ${coGio.length} lượt có giờ (cần ≥ 100), ${chetSom} lượt chết trước dòng giờ, ${luot.length - coKet.length} lượt không có dòng kết`);
ghi(maNguyen, `mọi mã thoát là số nguyên: ${maNguyen}`);
ghi(hong === jobFail, `lượt hỏng có dòng kết ${hong} = số dòng «JOB FAIL [cloud-sync] bước sync-cloud» đếm độc lập ${jobFail}`);

// 2b. Lượt thiếu dòng: đếm độc lập bằng một lượt duyệt riêng, không dùng bộ dựng.
const RE_DAU = /^(JOB STEP \[cloud-sync\] bước ha-bung-het-han |bước phụ: chạy lúc )/;
function demRieng(chu) {
  const d = { batDau: 0, ket: 0, matKet: 0, dau: 0 };
  let mo = false;
  let dau = false;
  for (const l of chu.split("\n")) {
    const laDau = RE_DAU.test(l);
    const laGio = l.startsWith("sync bắt đầu 20");
    if (laDau) d.dau++;
    if (laGio) d.batDau++;
    if (mo && (laDau || laGio)) d.matKet++;
    else if (dau && laDau) d.matKet++; // job trước không để lại dòng nào của bước sync-cloud
    if (laDau) [mo, dau] = [false, true];
    if (laGio) [mo, dau] = [true, false];
    if (l.startsWith("JOB STEP [cloud-sync] bước sync-cloud mã ")) {
      d.ket++;
      mo = dau = false;
    }
  }
  return d;
}
const demLuot = (ds) => [ds.filter((l) => l.batDau).length, ds.filter((l) => l.ma !== null).length, ds.filter((l) => l.matKet).length];
const rieng = demRieng(text);
ghi(
  JSON.stringify(demLuot(luot)) === JSON.stringify([rieng.batDau, rieng.ket, rieng.matKet]) && rieng.dau >= 1,
  `lượt có giờ, có dòng kết, mất dòng kết: ${demLuot(luot).join("/")} = đếm riêng ${rieng.batDau}/${rieng.ket}/${rieng.matKet}; ${rieng.dau} dòng dấu mở job`,
);
const viTri = text.indexOf("\n", text.indexOf("\nsync bắt đầu ") + 1) + 1;
const chen = `${text.slice(0, viTri)}JOB STEP [cloud-sync] bước ha-bung-het-han mã 0 giây 0 nhanh 0\n${text.slice(viTri)}`;
const them = demLuot(dungLuot(chen, null))[2] - demLuot(luot)[2];
ghi(them === 1, `chiều đỏ: chèn dấu mở job vào giữa một lượt → thêm ${them} lượt mất dòng kết (mong 1)`);

// 3. Chiều đỏ: đổi tên bước trên bản chép → không lượt nào có dòng kết (khuôn dòng thật thật sự được khớp).
const doi = dungLuot(text.replaceAll("sync-cloud", "sync_cloud"), null);
const doiKet = doi.filter((l) => l.ma !== null).length;
ghi(doi.length > 0 && doiKet === 0, `chiều đỏ: «sync-cloud» đổi thành «sync_cloud» → ${doiKet} lượt có dòng kết (mong 0)`);

console.log(loi === 0 ? "HT27-AC-9b: đạt" : `HT27-AC-9b: ${loi} ô đỏ`);
process.exit(loi === 0 ? 0 : 1);
