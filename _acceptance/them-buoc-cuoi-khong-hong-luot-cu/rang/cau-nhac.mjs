#!/usr/bin/env node
// cau-nhac.mjs — BT35 E7 (AC-6), không DB: trên bản sao kho, thêm một bước cuối vào tệp bọc thật mà giữ nguyên khai báo, rồi chạy hai tệp thử thật.
import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const KHO = path.resolve(import.meta.dirname, "../../..");
const THU = "pipeline/scripts/so-luot-chay";
/** [tệp thử, mẫu tên ca, tệp bọc, hàm ghi bước, tên lịch phải được gọi]. */
const CA = [
  [`${THU}-thuan.test.mjs`, "^SLC-AC-7 khai job", "scripts/chotot-daily.sh", "job_run", "s06-ngay"],
  [`${THU}-moi-job-thuan.test.mjs`, "^SLM-AC-7 chuỗi bước khai", "scripts/cloud-sync.sh", "job_run", "cloud-sync"],
];
const tam = mkdtempSync(path.join(tmpdir(), "bt35-nhac-"));
const chay = (tep, mau) => {
  const kq = spawnSync(process.execPath, ["--test", "--test-reporter=spec", `--test-name-pattern=${mau}`, tep], { cwd: tam, encoding: "utf8", env: { PATH: process.env.PATH, HOME: process.env.HOME } });
  return { ma: kq.status, ra: kq.stdout + kq.stderr };
};
try {
  const ds = execFileSync("git", ["-C", KHO, "ls-files", "-co", "--exclude-standard", "--", "pipeline", "scripts", "collector/src", "*.plist"], { encoding: "utf8" }).split("\n").filter(Boolean);
  for (const t of ds) {
    mkdirSync(path.dirname(path.join(tam, t)), { recursive: true });
    cpSync(path.join(KHO, t), path.join(tam, t));
  }
  symlinkSync(path.join(KHO, "pipeline/node_modules"), path.join(tam, "pipeline/node_modules"));
  for (const [tep, mau, boc, goi, lich] of CA) {
    const xanh = chay(tep, mau);
    if (xanh.ma !== 0 || !/^✔ SL[CM]-AC-7/m.test(xanh.ra)) throw new Error(`bản sao chưa sửa phải xanh: ${tep}\n${xanh.ra.slice(-1500)}`);
    const f = path.join(tam, boc);
    const chu = readFileSync(f, "utf8");
    // Cấy ngay sau lời gọi ghi bước cuối cùng của tệp, cùng tên tác vụ.
    const cuoi = [...chu.matchAll(new RegExp(`^[ \\t]*${goi} (\\S+) \\S+ .*$`, "gm"))].at(-1);
    if (!cuoi) throw new Error(`không thấy lời gọi ${goi} trong ${boc}`);
    const vi = cuoi.index + cuoi[0].length;
    writeFileSync(f, `${chu.slice(0, vi)}\n${goi} ${cuoi[1]} buoc-moi-cay true${chu.slice(vi)}`);
    const xau = chay(tep, mau);
    writeFileSync(f, chu);
    const cau = xau.ra.split("\n").find((d) => d.includes("chuỗi bước lệch tệp bọc")) ?? "";
    if (xau.ma === 0 || !cau.includes(`: ${lich}.`) || !cau.includes("oldSteps")) throw new Error(`BT35 câu nhắc thiếu: ${tep}, mã ${xau.ma}, «${cau.trim()}»`);
    console.log(`${path.basename(tep)}: thêm bước vào tệp bọc của ${lich} thì đỏ, «${cau.trim().replace(/^.*?(SL[CM]-AC-7)/, "$1")}»`);
  }
  console.log("BT35-AC-6 đạt: hai tệp thử khai báo đều đỏ, gọi tên lịch và nhắc oldSteps; bản sao không sửa thì xanh");
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
} finally {
  rmSync(tam, { recursive: true, force: true });
}
