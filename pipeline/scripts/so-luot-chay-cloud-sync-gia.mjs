// so-luot-chay-cloud-sync-gia.mjs — BT33 luot-ngan-hien-xong-ngay: nhật ký do CHÍNH scripts/cloud-sync.sh in, đi qua từng lối kết sớm của nó.
// Tệp bọc và job-step.sh chép nguyên vào cây tạm, `node` thay bằng bản giả thoát 0: không bước nào chạy thật, không DB, không mạng.
import { spawnSync } from "node:child_process";
import { chmodSync, closeSync, copyFileSync, mkdirSync, mkdtempSync, openSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
/** Commit gốc của BT33 (trước khi đổi): mọi chiều đỏ và phép so với bản cũ rút mã từ đây. */
export const SHA_GOC = "8599f711b85e564e544e0c32b01fb5689d16e2ef";
const giay = () => `${Math.floor(Date.now() / 1000)}\n`;

/** Việc dựng trước để tệp bọc đi đúng lối. `du`: đủ 11 bước. */
const LOI = {
  "mot-buoc": (logs) => writeFileSync(path.join(logs, "cloud-sync-phu.last"), giay()),
  "vua-do": (logs) => writeFileSync(path.join(logs, "cloud-sync-do.last"), giay()),
  "khoa-do": (logs) => {
    mkdirSync(path.join(logs, "cloud-sync-do.lock"));
    writeFileSync(path.join(logs, "cloud-sync-do.lock/pid"), `${process.pid}\n`);
  },
  du: () => {},
};

const iso = (ms) => new Date(ms).toISOString().replace(/\.\d{3}Z$/, "Z");
/** Lùi mọi giờ của dòng ghim trong `chu` đi `ms`. */
export const luiGio = (chu, ms) => chu.replace(/ luc (\S+)$/gm, (_, g) => ` luc ${iso(Date.parse(g) - ms)}`);

/** Chữ một lượt Đồng bộ máy chủ theo lối `loi`, mọi giờ lùi đi `lui` mili giây. */
export function sinhLogDongBo(loi, { lui = 0 } = {}) {
  const goc = mkdtempSync(path.join(os.tmpdir(), "cloud-sync-gia-"));
  try {
    const logs = path.join(goc, "pipeline/logs");
    const bin = path.join(goc, "bin");
    for (const d of [logs, bin, path.join(goc, "scripts/lib")]) mkdirSync(d, { recursive: true });
    for (const t of ["scripts/cloud-sync.sh", "scripts/lib/job-step.sh"]) copyFileSync(path.join(GOC, t), path.join(goc, t));
    writeFileSync(path.join(bin, "node"), "#!/bin/bash\nexit 0\n");
    chmodSync(path.join(bin, "node"), 0o755);
    LOI[loi](logs);
    const tep = path.join(goc, "ra.log");
    const fd = openSync(tep, "a"); // hai luồng vào một tệp, như tệp lịch
    const kq = spawnSync("/bin/bash", [path.join(goc, "scripts/cloud-sync.sh")], { cwd: goc, stdio: ["ignore", fd, fd], env: { PATH: `${bin}:/usr/bin:/bin`, HOME: goc } });
    closeSync(fd);
    const chu = readFileSync(tep, "utf8");
    if (kq.status !== 0) throw new Error(`cloud-sync.sh lối ${loi} thoát ${kq.status}:\n${chu.slice(-500)}`);
    return luiGio(chu, lui);
  } finally {
    rmSync(goc, { recursive: true, force: true });
  }
}
