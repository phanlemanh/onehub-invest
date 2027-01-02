// VHZ6: sân giả cho bộ canh S03. Mỗi sân là một thư mục tạm có HOME, kho mã, PATH riêng; openclaw, launchctl, pkill, pgrep,
// osascript, curl, sleep đều là bản giả chỉ ghi lại lời gọi. alert() của bộ canh tắt gateway, nên rào kiểm bản giả thắng
// PATH TRƯỚC khi chạy ca nào, và không đường nào được trỏ ra ngoài thư mục tạm.
import { spawn, spawnSync } from "node:child_process";
import { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { dirname, join, resolve, sep } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";

export const GOC = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
export const TEP_CANH = "scripts/zalo-watchdog.sh";
export const TEP_KHOA = "scripts/lib/khoa-tin-rieng.sh";
const GIA = ["launchctl", "pkill", "pgrep", "osascript", "curl", "sleep", "openclaw"];
const HE_THONG = "/usr/bin:/bin:/usr/sbin:/sbin";

/** Đúng câu dựng bảng của gateway 2026.10.5; ca so khuôn đối chiếu với mã đang chạy trên máy thu. */
export const DDL = `CREATE TABLE IF NOT EXISTS channel_pairing_requests (
  channel_key TEXT NOT NULL,
  account_id TEXT NOT NULL,
  request_id TEXT NOT NULL,
  code TEXT NOT NULL,
  created_at TEXT NOT NULL,
  last_seen_at TEXT NOT NULL,
  meta_json TEXT,
  PRIMARY KEY (channel_key, account_id, request_id)
) STRICT;`;

// Chuỗi cấy: không được hiện ở tệp nào bộ canh ghi hay lời gọi nào nó phát ra.
export const CAY = { ma: "MAGHEP7Q", nguoi: "NGUOI-NHAN-9183", ten: "TEN-CAY-SAN", tk: "may-thu-hai" };

export const docTep = (p) => (existsSync(p) ? readFileSync(p, "utf8") : "");
const lay = (tep) => (existsSync(join(GOC, tep)) ? readFileSync(join(GOC, tep), "utf8") : null);

const TAM = realpathSync(mkdtempSync(join(tmpdir(), "vhz6-canh-")));
process.on("exit", () => rmSync(TAM, { recursive: true, force: true }));
const trong = (p) => {
  if (!(resolve(p) + sep).startsWith(TAM + sep)) throw new Error(`rào: ${p} nằm ngoài thư mục tạm`);
  return p;
};

export const nhom = () => ({ enabled: true, requireMention: true });
export const tk = (them = {}) => ({ enabled: true, groupPolicy: "allowlist", groups: { g1: nhom() }, ...them });
export const cfg = (z) => ({ bindings: [], channels: { zalouser: { enabled: true, ...z } } });
/** Hai tài khoản đủ khoá. */
export const cfgDung = () => cfg({ accounts: { default: tk({ dmPolicy: "disabled" }), [CAY.tk]: tk({ name: CAY.ten, groups: {}, dmPolicy: "disabled" }) } });

let so = 0;
/** canh, khoa: chữ của hai tệp; khoa = null là tệp phép kiểm vắng. */
export function dungSan({ cauHinh = cfgDung(), canh = lay(TEP_CANH), khoa = lay(TEP_KHOA), kho = [], dongKho = "wal" } = {}) {
  const S = join(TAM, `s${++so}`);
  const san = {
    S, repo: join(S, "repo"), home: join(S, "home"), bin: join(S, "bin"), soGoi: join(S, "goi.log"),
    kho: join(S, "home/.openclaw/state/openclaw.sqlite"), logs: join(S, "repo/pipeline/logs"),
    cfg: join(S, "home/.openclaw/openclaw.json"),
  };
  for (const p of Object.values(san)) trong(p);
  const ext = join(san.home, ".openclaw/extensions/zalouser/dist/.setup");
  for (const d of [join(san.repo, "scripts/lib"), join(san.repo, "collector/openclaw"), san.logs, ext, join(san.home, ".openclaw/bin"),
    join(san.home, ".openclaw/agents"), dirname(san.kho), join(san.home, "Library/Logs/openclaw"), san.bin]) mkdirSync(d, { recursive: true });
  writeFileSync(san.soGoi, "");
  for (const n of GIA) {
    writeFileSync(join(san.bin, n), `#!/bin/sh\necho "${n} $*" >> "${san.soGoi}"\nexit 0\n`);
    chmodSync(join(san.bin, n), 0o755);
  }
  copyFileSync(join(san.bin, "openclaw"), join(san.home, ".openclaw/bin/openclaw"));
  const doi = canh
    .replace('OC_LOG_GLOB="/tmp/openclaw/openclaw-$(date +%Y-%m-%d).log"', `OC_LOG_GLOB="${join(S, "oc.log")}"`)
    .replace("/dev/tcp/127.0.0.1/5433", "/dev/tcp/127.0.0.1/1");
  const a = canh.split("\n"), b = doi.split("\n");
  if (a.length !== b.length || a.filter((l, i) => l !== b[i]).length !== 2) throw new Error("bản chép bộ canh phải đổi đúng hai dòng");
  writeFileSync(join(san.repo, TEP_CANH), doi);
  for (const l of ["bo-canh-su-kien.sh", "s03-song.sh"]) copyFileSync(join(GOC, "scripts/lib", l), join(san.repo, "scripts/lib", l));
  if (khoa !== null) writeFileSync(join(san.repo, TEP_KHOA), khoa);
  writeFileSync(join(san.repo, "collector/openclaw/handler.js"), "// chỉ đọc\n");
  writeFileSync(join(ext, "monitor-x.mjs"), "pluginHooks SuppressMessageReceivedHooks\n");
  writeFileSync(join(san.home, "Library/Logs/openclaw/gateway.log"), "2026-12-30T01:00:00 [zalouser] message received g=x\n");
  writeFileSync(san.cfg, JSON.stringify(cauHinh, null, 2));
  if (kho !== null) dungKho(san.kho, kho, dongKho);
  // Rào: mỗi tên giả phải giải ra tệp giả bằng đúng PATH bộ canh sẽ dùng.
  for (const n of GIA) {
    const r = spawnSync("/bin/bash", ["-c", `command -v ${n}`], { env: { PATH: `${san.bin}:${HE_THONG}` }, encoding: "utf8" });
    if (r.stdout.trim() !== join(san.bin, n)) throw new Error(`rào: bản giả ${n} không thắng PATH`);
  }
  if (realpathSync(san.home) === realpathSync(homedir())) throw new Error("rào: HOME giả trùng HOME thật");
  return san;
}

/** dong: { luc (ISO), nguoi?, kenh?, thay? (giờ thấy lần cuối) } */
export function themGhep(db, dong) {
  const st = db.prepare("INSERT INTO channel_pairing_requests VALUES (?,?,?,?,?,?,?)");
  for (const d of dong) st.run(d.kenh ?? "zalouser", CAY.tk, d.nguoi ?? CAY.nguoi, CAY.ma, d.luc, d.thay ?? d.luc, JSON.stringify({ name: CAY.nguoi }));
}
export function moKho(p) {
  return new DatabaseSync(trong(p));
}
export function dungKho(p, dong, journal = "wal") {
  const db = moKho(p);
  db.exec(`PRAGMA journal_mode=${journal}`);
  db.exec(DDL);
  themGhep(db, dong);
  db.close();
}

/** Một nhịp bộ canh, /bin/bash 3.2 như launchd. Trả mã thoát, dòng cảnh báo MỚI, dòng ok MỚI, lời gọi MỚI. */
export function nhip(san) {
  const canhBao = join(san.logs, "zalo-watchdog-alerts.log"), ok = join(san.logs, "zalo-watchdog.log");
  const truoc = [canhBao, ok, san.soGoi].map((p) => docTep(p).length);
  return new Promise((xong, hong) => {
    const c = spawn("/bin/bash", [join(san.repo, TEP_CANH)], { env: { PATH: `${san.bin}:${HE_THONG}`, HOME: san.home, TMPDIR: san.S, LANG: "en_US.UTF-8" } });
    let ra = "";
    c.stdout.on("data", (d) => (ra += d));
    c.stderr.on("data", (d) => (ra += d));
    const t = setTimeout(() => c.kill("SIGKILL"), 120_000);
    c.on("error", hong);
    c.on("close", (ma) => {
      clearTimeout(t);
      const moi = (p, i) => docTep(p).slice(truoc[i]).split("\n").filter(Boolean);
      const r = { ma, ra, canhBao: moi(canhBao, 0), ok: moi(ok, 1), goi: moi(san.soGoi, 2) };
      r.tat = r.goi.some((l) => l.startsWith("launchctl bootout"));
      xong(r);
    });
  });
}

/** Mọi tệp bộ canh có thể ghi trong sân, trừ kho và cấu hình do phép đo dựng. */
export function tepGhi(san) {
  const ra = [san.soGoi];
  const quet = (d) => {
    for (const e of readdirSync(d, { withFileTypes: true })) (e.isDirectory() ? quet(join(d, e.name)) : ra.push(join(d, e.name)));
  };
  quet(san.logs);
  return ra;
}
export function loCay(san, r) {
  const chu = tepGhi(san).map(docTep).join("\n") + (r?.ra ?? "");
  return Object.values(CAY).filter((c) => chu.includes(c));
}
