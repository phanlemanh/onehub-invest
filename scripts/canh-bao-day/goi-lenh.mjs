// goi-lenh.mjs — VH5 (don-bao-dong-gia): hai lệnh CHỈ ĐỌC mà bộ đẩy cần để xét job nền.
//   launchctl list / launchctl print gui/<uid>/<nhãn>  — kết cục lượt do launchd khởi
//   node scripts/check-freshness.mjs --chi-cloud-sync    — thước «Đồng bộ cloud» (HT27)
// Nằm ngoài scripts/lib/canh-bao/ vì test đã ký VH1-AC-9 cấm mọi lệnh khác gh ở đó; test tĩnh riêng giữ tệp này ở đúng hai lệnh,
// và launchctl chỉ với list, print.
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
export const TIEN_TO = "com.oneinvest.";
/** Năm dòng cấp một giữ lại từ launchctl print; mọi dòng khác (biến môi trường, đường dẫn) bỏ. */
export const DONG_GIU = /^\t(?:state|runs|last exit code|last exit reason|last terminating signal) = /;

/** Môi trường cho tiến trình con: bỏ token GitHub, tắt webhook của thước (bộ đẩy là kênh báo, thước không gửi riêng). */
export function moiTruongCon(env) {
  const ra = {};
  for (const [k, v] of Object.entries(env)) if (!/^(?:GH_|GITHUB_)/.test(k)) ra[k] = v;
  ra.WEBHOOK_URL = "";
  return ra;
}

export function taoGoiLenh({
  launchctl = "launchctl",
  node = process.execPath,
  tepThuoc = path.join(ROOT, "scripts/check-freshness.mjs"),
  uid = process.getuid(),
  env = process.env,
  tranLaunchctl = 3,
  tongLaunchctl = 10,
  tranThuoc = 20,
} = {}) {
  const envCon = moiTruongCon(env);
  let daDung = 0; // ms đã dùng cho launchctl trong lượt — vượt tổng thì lời gọi sau trả null ngay
  const goiLc = (args) => {
    if (daDung >= tongLaunchctl * 1000) return null;
    const t0 = Date.now();
    const r = spawnSync(launchctl, args, {
      encoding: "utf8",
      env: envCon,
      timeout: Math.max(1, Math.min(tranLaunchctl * 1000, tongLaunchctl * 1000 - daDung)),
      killSignal: "SIGKILL",
      maxBuffer: 8 * 1024 * 1024,
    });
    daDung += Date.now() - t0;
    if (r.error || r.status !== 0) return null;
    return r.stdout;
  };
  return {
    /** Nhãn com.oneinvest.* đang nạp; null khi launchctl lỗi hay quá giờ. */
    lietKe() {
      const ra = goiLc(["list"]);
      if (ra === null) return null;
      const ds = [];
      for (const l of ra.split("\n")) {
        const nhan = l.split("\t")[2]?.trim();
        if (nhan?.startsWith(TIEN_TO)) ds.push(nhan);
      }
      return ds;
    },
    /** Năm dòng cấp một của launchctl print cho một nhãn; null khi lỗi. */
    inJob(nhan) {
      const ra = goiLc(["print", `gui/${uid}/${nhan}`]);
      if (ra === null) return null;
      return ra
        .split("\n")
        .filter((l) => DONG_GIU.test(l))
        .join("\n");
    },
    /** Lệnh thước trên nhật ký cloud-sync, giờ «bây giờ» truyền vào. */
    thuoc({ log, bayGio }) {
      const r = spawnSync(node, [tepThuoc, "--chi-cloud-sync", "--now", bayGio.toISOString()], {
        encoding: "utf8",
        env: { ...envCon, CLOUD_SYNC_LOG: log },
        timeout: tranThuoc * 1000,
        killSignal: "SIGKILL",
      });
      return { ma: r.error ? null : r.status, ra: r.stdout ?? "", loi: r.stderr ?? "" };
    },
  };
}
