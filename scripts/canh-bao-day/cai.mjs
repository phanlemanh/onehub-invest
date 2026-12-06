#!/usr/bin/env node
// cai.mjs — VH1b: cài, gỡ, kiểm lịch 5′ (launchd) cho bộ đẩy cảnh báo VH1 trên máy thu.
//   node scripts/canh-bao-day/cai.mjs ve | cai | go [--xoa-token] | kiem | xuat-workflow --dich <bản sao kho riêng tư>
// Cài thật trên máy thu là việc của ZV qua tin GIAO của LL, sau lời riêng của Mạnh (GS phán 01/12) — xem docs/ops/canh-bao-day.md.
// Plist chỉ mang ĐƯỜNG tệp token, không bao giờ giá trị; token do Mạnh tạo và cất (agent không cầm).
// Mọi lời gọi launchctl/plutil/git đi qua `boChay` để test dùng bộ giả. Không chạm Zalo/OpenClaw (luật 8).
import { spawnSync } from "node:child_process";
import { chmodSync, copyFileSync, existsSync, mkdirSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const TEN = "com.oneinvest.canh-bao-day";
export const NHIP_GIAY = 300;
const ROOT_MAC_DINH = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

export const duongToken = (home) => path.join(home, ".config/onehub/canh-bao-day.token");
export const duongPlist = (home) => path.join(home, "Library/LaunchAgents", `${TEN}.plist`);
export const duongTrangThai = (root) => path.join(root, "state/canh-bao-day.json");
export const duongLog = (root) => path.join(root, "pipeline/logs/canh-bao-day.log");
const duongBoc = (root) => path.join(root, "scripts/canh-bao-day/cai-boc.mjs");

const x = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const chuoi = (s) => `<string>${x(s)}</string>`;

/** Plist của job. `node` là đường tuyệt đối tới node (launchd không có PATH của shell). */
export function vePlist({ root, node, home }) {
  const pathEnv = [path.dirname(node), "/opt/homebrew/bin", "/usr/local/bin", "/usr/bin", "/bin"].join(":");
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
	<key>Label</key>
	${chuoi(TEN)}
	<key>ProgramArguments</key>
	<array>
		${chuoi(node)}
		${chuoi(duongBoc(root))}
	</array>
	<key>WorkingDirectory</key>
	${chuoi(root)}
	<key>StartInterval</key>
	<integer>${NHIP_GIAY}</integer>
	<key>RunAtLoad</key>
	<true/>
	<key>EnvironmentVariables</key>
	<dict>
		<key>PATH</key>
		${chuoi(pathEnv)}
		<key>CANH_BAO_TOKEN_TEP</key>
		${chuoi(duongToken(home))}
	</dict>
	<key>StandardOutPath</key>
	${chuoi(duongLog(root))}
	<key>StandardErrorPath</key>
	${chuoi(duongLog(root))}
</dict>
</plist>
`;
}

function boChayThat(cmd, args) {
  const r = spawnSync(cmd, args, { encoding: "utf8" });
  return { status: r.error ? 127 : r.status, stdout: r.stdout ?? "", stderr: r.stderr ?? "" };
}

/** Lý do từ chối cài, hoặc null. Không đọc giá trị token — chỉ có/không và quyền. */
function lyDoTuChoi({ root, home, boChay }) {
  if (root.split(path.sep).join("/").includes("/.claude/worktrees/")) return "từ chối: gốc kho là worktree — cài từ checkout chính ~/dev/onehub-invest";
  const nhanh = (boChay("git", ["-C", root, "rev-parse", "--abbrev-ref", "HEAD"]).stdout || "").trim();
  if (nhanh !== "main") return `từ chối: nhánh «${nhanh || "?"}» — checkout chính phải đứng ở main`;
  const tep = duongToken(home);
  if (!existsSync(tep)) return `từ chối: token vắng — Mạnh tạo và cất ở ${tep} (docs/ops/canh-bao-day.md)`;
  const quyen = statSync(tep).mode & 0o777;
  if (quyen !== 0o600) return `từ chối: quyền token ${quyen.toString(8)} — phải 600 (chmod 600 ${tep})`;
  return null;
}

/** Chạy một lệnh con; trả mã thoát. `ghi` nhận từng dòng in ra. */
export function chay(lenh, argv = [], o = {}) {
  const root = o.root ?? ROOT_MAC_DINH;
  const home = o.home ?? os.homedir();
  const uid = o.uid ?? process.getuid();
  const node = o.node ?? process.execPath;
  const boChay = o.boChay ?? boChayThat;
  const ghi = o.ghi ?? ((l) => console.log(l));
  const plist = duongPlist(home);
  const muc = `gui/${uid}`;

  if (lenh === "ve") {
    ghi(vePlist({ root, node, home }).trimEnd());
    return 0;
  }
  if (lenh === "cai") {
    const ly = lyDoTuChoi({ root, home, boChay });
    if (ly) {
      ghi(ly);
      return 2;
    }
    mkdirSync(path.dirname(plist), { recursive: true });
    mkdirSync(path.dirname(duongLog(root)), { recursive: true });
    writeFileSync(plist, vePlist({ root, node, home }));
    chmodSync(plist, 0o600);
    if (boChay("plutil", ["-lint", plist]).status !== 0) {
      ghi(`lỗi: plutil -lint đỏ trên ${plist}`);
      return 1;
    }
    boChay("launchctl", ["bootout", muc, plist]); // chưa nạp thì bootout lỗi — bỏ qua
    const r = boChay("launchctl", ["bootstrap", muc, plist]);
    if (r.status !== 0) {
      ghi(`lỗi: launchctl bootstrap thoát ${r.status}`);
      return 1;
    }
    ghi(`đã cài ${TEN}: mỗi ${NHIP_GIAY / 60}′ (RunAtLoad), log ${duongLog(root)}`);
    return 0;
  }
  if (lenh === "go") {
    boChay("launchctl", ["bootout", muc, plist]); // chưa nạp thì bootout lỗi — xét bằng print ngay sau
    if (boChay("launchctl", ["print", `${muc}/${TEN}`]).status === 0) {
      ghi(`lỗi: ${TEN} vẫn nạp sau launchctl bootout — chưa xoá plist, chưa gỡ`);
      return 1;
    }
    rmSync(plist, { force: true });
    rmSync(duongTrangThai(root), { force: true });
    if (argv.includes("--xoa-token")) {
      rmSync(duongToken(home), { force: true });
      ghi(`đã gỡ ${TEN}, đã xoá tệp token; log giữ ở ${duongLog(root)}`);
    } else {
      ghi(`đã gỡ ${TEN}; tệp token giữ ở ${duongToken(home)}, log giữ ở ${duongLog(root)}`);
    }
    ghi("nhắc: không cài lại thì thu hồi token trên GitHub (Settings → Developer settings → Fine-grained tokens)");
    return 0;
  }
  if (lenh === "kiem") {
    const r = boChay("launchctl", ["print", `${muc}/${TEN}`]);
    ghi(r.status === 0 ? `${TEN}: đã nạp` : `${TEN}: CHƯA nạp`);
    const log = duongLog(root);
    if (existsSync(log)) {
      const cuoi = readFileSync(log, "utf8").trimEnd().split("\n").pop() ?? "";
      const phut = Math.round((Date.now() - statSync(log).mtimeMs) / 60000);
      ghi(`log cuối (${phut}′ trước): ${cuoi}`);
    } else ghi("log: chưa có");
    return r.status === 0 ? 0 : 1;
  }
  if (lenh === "xuat-workflow") {
    // Chỉ chép hai tệp vào bản sao kho riêng tư người vận hành chỉ ra; commit và đẩy là việc của người (không gọi git ở đây).
    const i = argv.indexOf("--dich");
    const dich = i >= 0 ? argv[i + 1] : undefined;
    if (!dich) {
      ghi("dùng: cai.mjs xuat-workflow --dich <bản sao kho riêng tư>");
      return 2;
    }
    const here = path.dirname(fileURLToPath(import.meta.url));
    const cap = [
      [path.join(here, "cai-workflow.yml"), path.join(dich, ".github/workflows/canh-bao.yml")],
      [path.join(here, "cai-xu-ly.mjs"), path.join(dich, ".github/canh-bao/xu-ly.mjs")],
    ];
    for (const [nguon, den] of cap) {
      mkdirSync(path.dirname(den), { recursive: true });
      copyFileSync(nguon, den);
      ghi(`đã chép ${path.relative(dich, den)}`);
    }
    return 0;
  }
  ghi("dùng: cai.mjs ve | cai | go [--xoa-token] | kiem | xuat-workflow --dich <thư mục>");
  return 2;
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [lenh, ...argv] = process.argv.slice(2);
  process.exit(chay(lenh, argv));
}
