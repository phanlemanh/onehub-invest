#!/usr/bin/env node
// chep-db-sang-m5.mjs — chép NGUYÊN DB máy thu sang M5 qua cầu Thunderbolt bằng khoá đẩy sẵn có (HT32 `chep-nguyen-db-sang-m5`,
// ADR-0019, vận hành: docs/ops/hai-may.md). Chạy trên MÁY THU, chỉ khi người gọi (không plist, không cron).
//
//   node scripts/chep-db-sang-m5.mjs                 dump một ảnh chụp → ghim sha256 → gửi qua cầu → bước nhận nạp vào oneinvest_may_thu
//   node scripts/chep-db-sang-m5.mjs --trang-thai    hỏi bước nhận: giờ chép, sha256 của đích và bản cũ
//   node scripts/chep-db-sang-m5.mjs --lui           bước nhận đổi bản cũ thành đích (gọi lại là đổi về)
//
// Luật nền PR #618: DB máy thu, kể cả tầng A, được chép nguyên sang M5, CHỈ qua đường nội bộ Mac mini → M5. Lệnh này chỉ dùng
// khoá đẩy (dòng `restrict,command=` sẵn có trên M5), không bao giờ dùng khoá quản trị. Tệp đi qua stdin dưới dạng tar của
// đúng hai tệp (oneinvest.dump, ke.json). Máy thu chỉ đọc: một giao dịch REPEATABLE READ READ ONLY, đếm và pg_dump cùng ảnh chụp.
// Cấu hình riêng máy (KHÔNG vào kho công khai): ~/.config/onehub/hai-may.env — VAI, M5_DIA_CHI, M5_NGUOI_DUNG, KHOA_DAY,
// CAU_GIAO_DIEN (CAU_MAY_NAY tuỳ chọn: địa chỉ nguồn trên cầu). Tệp tạm: state/chep-db-sang-m5/<mã lượt>/ (gitignored), xoá
// sau lượt dù xanh hay đỏ. Sổ: state/chep-db-sang-m5/so.jsonl.
// Mã thoát: 0 xanh · 1 đỏ (không gửi, hoặc bước nhận đỏ — đích bên M5 giữ nguyên) · 2 đối số/cấu hình sai · 3 cầu không thông.
import { spawn, execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { appendFileSync, createReadStream, createWriteStream, existsSync, mkdirSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const NHAN_SH = path.join(REPO, "scripts", "chep-db-sang-m5-nhan.sh");
export const GOC_TAM = path.join(REPO, "state", "chep-db-sang-m5");
export const SO = path.join(GOC_TAM, "so.jsonl");
// Thư mục nhà theo passwd (không theo $HOME): cấu hình riêng máy không bị đổi bằng biến môi trường.
// Tính lúc dùng, không lúc nạp (HT58): container của ci-test-local chạy bằng uid không có dòng passwd, os.userInfo() ném
// ENOENT — tính lúc nạp thì mọi tệp nạp mô-đun này sập. Đường chạy thật thiếu passwd thì ném lỗi có tên, không rơi về $HOME.
export function nhaTheoPasswd({ userInfo = os.userInfo } = {}) {
  try {
    return userInfo().homedir;
  } catch (e) {
    throw new Error(`chep-db-sang-m5: không đọc được thư mục nhà theo passwd (${e?.code ?? e?.message ?? e}) — không rơi về $HOME`);
  }
}
export const cauHinhMacDinh = (nha = nhaTheoPasswd()) => path.join(nha, ".config", "onehub", "hai-may.env");
export const NGUON_MAC_DINH = "postgres://oneinvest:oneinvest@localhost:5433/oneinvest";
export const DX = ["docker", "exec", "-i", "-e", "PGPASSWORD=oneinvest", "one-invest-db"];
export const TEN_TEP = ["oneinvest.dump", "ke.json"];

const IPV4_RE = /^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}$/;
export const KHOA_CAN = ["VAI", "M5_DIA_CHI", "M5_NGUOI_DUNG", "KHOA_DAY", "CAU_GIAO_DIEN"];

/** Đọc hai-may.env (KEY=VALUE, bỏ chú thích, `$HOME`/`~` → thư mục nhà). Không thực thi tệp. Trả cfg ({} khi không có tệp). */
export function docCauHinh(tep = cauHinhMacDinh(), { nha } = {}) {
  const cfg = {};
  if (!existsSync(tep)) return cfg;
  // Nhà chỉ tính khi một giá trị cần mở `~`/`$HOME`; gọi viên chỉ định `nha` thì không đụng passwd.
  const moNha = () => (nha ??= nhaTheoPasswd());
  for (const dong of readFileSync(tep, "utf8").split("\n")) {
    const m = /^\s*([A-Z0-9_]+)=(.*)$/.exec(dong);
    if (!m) continue;
    let v = m[2].trim().replace(/^["']|["']$/g, "");
    v = v.replace(/^\$\{?HOME\}?(?=\/|$)/, moNha).replace(/^~(?=\/|$)/, moNha);
    cfg[m[1]] = v;
  }
  return cfg;
}

/** null khi cấu hình dùng được cho lượt đẩy; {ma: 2, khoa, loi} nêu đúng tên khoá sai. */
export function loiCauHinh(cfg) {
  for (const k of KHOA_CAN) if (!cfg?.[k]) return { ma: 2, khoa: k, loi: `cấu hình riêng máy thiếu ${k} (~/.config/onehub/hai-may.env)` };
  if (cfg.VAI !== "may-thu") return { ma: 2, khoa: "VAI", loi: "VAI phải là may-thu: lệnh đẩy chỉ chạy trên máy thu" };
  if (!IPV4_RE.test(cfg.M5_DIA_CHI)) return { ma: 2, khoa: "M5_DIA_CHI", loi: "M5_DIA_CHI phải là địa chỉ IPv4 cố định của cầu" };
  if (cfg.CAU_MAY_NAY && !IPV4_RE.test(cfg.CAU_MAY_NAY)) return { ma: 2, khoa: "CAU_MAY_NAY", loi: "CAU_MAY_NAY phải là địa chỉ IPv4" };
  if (!/^[a-z0-9]+$/.test(cfg.CAU_GIAO_DIEN)) return { ma: 2, khoa: "CAU_GIAO_DIEN", loi: "CAU_GIAO_DIEN lạ" };
  if (!/^[a-z_][a-z0-9_-]*$/.test(cfg.M5_NGUOI_DUNG)) return { ma: 2, khoa: "M5_NGUOI_DUNG", loi: "M5_NGUOI_DUNG lạ" };
  if (cfg.KHOA_DUNG && path.resolve(cfg.KHOA_DAY) === path.resolve(cfg.KHOA_DUNG)) {
    return { ma: 2, khoa: "KHOA_DAY", loi: "KHOA_DAY không được là khoá quản trị" };
  }
  return null;
}

/** Giao diện mạng mà máy này dùng để tới địa chỉ (macOS `route -n get`, Linux `ip route get`). null khi không biết. */
export function giaoDienCua(diaChi, { chay = execFileSync } = {}) {
  const thu = [["route", ["-n", "get", diaChi], /interface:\s*(\S+)/], ["ip", ["route", "get", diaChi], /\bdev\s+(\S+)/]];
  for (const [cmd, args, re] of thu) {
    try {
      const m = re.exec(chay(cmd, args, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], timeout: 5000 }));
      if (m) return m[1];
    } catch { /* lệnh không có hay địa chỉ không tới được */ }
  }
  return null;
}

/** null khi địa chỉ M5 nằm trên giao diện cầu; {ma: 3, loi} nêu «cầu Thunderbolt» khi không. Không có đường dự phòng. */
export function kiemCau(cfg, { giaoDien = giaoDienCua } = {}) {
  const gd = giaoDien(cfg.M5_DIA_CHI);
  if (gd === cfg.CAU_GIAO_DIEN) return null;
  return { ma: 3, loi: `cầu Thunderbolt không thông: địa chỉ M5 không nằm trên giao diện ${cfg.CAU_GIAO_DIEN} (route trả ${gd ?? "không có đường"}) — cắm lại cáp rồi chạy lại; không gửi qua mạng khác` };
}

/** Lời gọi ssh DUY NHẤT của lệnh đẩy: chỉ khoá đẩy, bỏ ~/.ssh/config, không agent, không chuyển tiếp. */
export function lenhSsh(cfg, lenhCon) {
  return ["ssh", [
    "-F", "/dev/null",
    "-i", cfg.KHOA_DAY,
    "-o", "IdentitiesOnly=yes", "-o", "IdentityAgent=none", "-o", "BatchMode=yes",
    "-o", "PasswordAuthentication=no", "-o", "KbdInteractiveAuthentication=no",
    "-o", "ClearAllForwardings=yes", "-o", "ForwardAgent=no", "-o", "ForwardX11=no",
    "-o", "ConnectTimeout=10", "-o", "ServerAliveInterval=15", "-o", "ServerAliveCountMax=4",
    ...(cfg.CAU_MAY_NAY ? ["-o", `BindAddress=${cfg.CAU_MAY_NAY}`] : []),
    "-T", `${cfg.M5_NGUOI_DUNG}@${cfg.M5_DIA_CHI}`, lenhCon,
  ]];
}

export function sha256Tep(tep) {
  return new Promise((resolve, reject) => {
    const h = createHash("sha256");
    createReadStream(tep).on("data", (b) => h.update(b)).on("error", reject).on("end", () => resolve(h.digest("hex")));
  });
}

export function maLuot(d = new Date()) {
  return `cdm-${d.toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z")}-${process.pid}`;
}

const giay = (t) => Math.round((Date.now() - t) / 100) / 10;
const pgClient = () => createRequire(path.join(REPO, "app", "package.json"))("pg").Client;
const tenDbCua = (url) => decodeURIComponent(new URL(url).pathname.replace(/^\//, "")) || "oneinvest";

/** Chạy pg_dump trong container, ghi stdout ra tệp. Trả {ma, loi}. */
function chayPgDump(dx, args, tep) {
  return new Promise((resolve) => {
    const p = spawn(dx[0], [...dx.slice(1), "pg_dump", ...args], { stdio: ["ignore", "pipe", "pipe"] });
    const w = createWriteStream(tep);
    let loi = "";
    p.stdout.pipe(w);
    p.stderr.on("data", (b) => { loi += b; });
    p.on("error", (e) => resolve({ ma: 127, loi: e.message }));
    p.on("close", (ma) => w.end(() => resolve({ ma: ma ?? 1, loi: loi.trim().slice(0, 500) })));
  });
}

/**
 * Dump DB nguồn từ MỘT ảnh chụp: giao dịch REPEATABLE READ READ ONLY → pg_export_snapshot → đếm từng bảng thường của public →
 * pg_dump --snapshot (cùng ảnh chụp) → COMMIT. Ghi thuMuc/oneinvest.dump + thuMuc/ke.json, trả ke.
 * Móc test: `sauDem(client)` chạy sau khi đếm, trước pg_dump; `dungSnapshot: false` cho đối chứng.
 */
export async function dumpAnhChup({ url = NGUON_MAC_DINH, thuMuc, dx = DX, sauDem, dungSnapshot = true, khoaCho = process.env.CDM_KHOA_CHO || "120s" }) {
  mkdirSync(thuMuc, { recursive: true });
  const db = tenDbCua(url);
  const Client = pgClient();
  const c = new Client({ connectionString: url, application_name: "chep-db-sang-m5" });
  await c.connect();
  const giayChang = {};
  try {
    let t = Date.now();
    await c.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
    const { rows: [{ snap, luc }] } = await c.query("SELECT pg_export_snapshot() AS snap, now() AS luc");
    const { rows: bang } = await c.query(
      "SELECT c.relname FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'public' AND c.relkind = 'r' ORDER BY 1");
    const dem = {};
    for (const { relname } of bang) {
      const { rows: [{ n }] } = await c.query(`SELECT count(*)::bigint AS n FROM public."${relname.replace(/"/g, '""')}"`);
      dem[relname] = Number(n);
    }
    giayChang.dem = giay(t);
    if (sauDem) await sauDem(c);
    t = Date.now();
    const tep = path.join(thuMuc, "oneinvest.dump");
    // pg_cron chỉ dựng được ở DB cron.database_name của cụm (DB chính): bản chép bỏ extension và lịch của nó, như db/db-thu.sh.
    const args = ["-U", "oneinvest", "-h", "localhost", "-Fc", "--exclude-extension=pg_cron", "--exclude-schema=cron", `--lock-wait-timeout=${khoaCho}`, ...(dungSnapshot ? [`--snapshot=${snap}`] : []), "-d", db];
    const r = await chayPgDump(dx, args, tep);
    if (r.ma !== 0) throw new Error(`pg_dump mã ${r.ma}: ${r.loi}`);
    giayChang.dump = giay(t);
    await c.query("COMMIT");
    const ke = {
      sha256: await sha256Tep(tep),
      chep_luc: new Date(luc).toISOString(),
      nguon: db,
      dem,
      kich_thuoc: statSync(tep).size,
      giay: giayChang,
    };
    writeFileSync(path.join(thuMuc, "ke.json"), `${JSON.stringify(ke)}\n`);
    return ke;
  } catch (e) {
    await c.query("ROLLBACK").catch(() => {});
    throw e;
  } finally {
    await c.end().catch(() => {});
  }
}

/** Ghim lại sha256 ngay trước khi gửi: tệp đổi dù một byte thì ném lỗi nêu «sha256». */
export async function ghimSha(thuMuc, ke) {
  const sha = await sha256Tep(path.join(thuMuc, "oneinvest.dump"));
  if (sha !== ke.sha256) throw new Error("sha256 của tệp dump khác sha256 ghi lúc dump (ke.json) — tệp bị sửa sau khi ghim, không gửi");
  return sha;
}

/** Chạy một lệnh (ssh hay bước nhận cục bộ), stdin = tar của hai tệp khi có thuMuc. Trả {ma}. */
export function chayGui([cmd, args, env], { thuMuc, out = console.log, err = console.error } = {}) {
  return new Promise((resolve) => {
    const p = spawn(cmd, args, { stdio: ["pipe", "pipe", "pipe"], ...(env ? { env } : {}) });
    const tach = (s, f) => { let du = ""; s.on("data", (b) => { const d = (du + b).split("\n"); du = d.pop(); for (const l of d) f(l); }); s.on("end", () => { if (du) f(du); }); };
    tach(p.stdout, (l) => out(`  nhận: ${l}`));
    tach(p.stderr, (l) => err(`  nhận: ${l}`));
    p.stdin.on("error", () => {});
    p.on("error", (e) => { err(`không chạy được ${cmd}: ${e.message}`); resolve({ ma: 127 }); });
    let tar;
    // Bước nhận từ chối sớm thì tar không còn ai đọc: dừng nó, không để tiến trình mồ côi giữ lượt.
    p.on("close", (ma) => { tar?.kill(); resolve({ ma: ma ?? 1 }); });
    if (!thuMuc) { p.stdin.end(); return; }
    // COPYFILE_DISABLE: tar của macOS không chèn tệp AppleDouble «._*» — bước nhận chỉ nhận đúng hai tệp.
    tar = spawn("tar", ["-C", thuMuc, "-cf", "-", ...TEN_TEP], { stdio: ["ignore", "pipe", "inherit"], env: { ...process.env, COPYFILE_DISABLE: "1" } });
    tar.on("error", () => p.stdin.end());
    tar.stdout.on("error", () => {});
    tar.stdout.pipe(p.stdin);
  });
}

/** Gửi qua ssh bằng khoá đẩy (đường thật). */
export const taoGuiSsh = (cfg) => ({ lenhCon, ...r }) => chayGui(lenhSsh(cfg, lenhCon), r);

/** CHỈ cho test: chạy bước nhận ngay trên máy này, như sshd gọi qua command= (SSH_ORIGINAL_COMMAND). */
export const taoGuiCucBo = (env = {}, { sh = NHAN_SH } = {}) => ({ lenhCon, ...r }) =>
  chayGui(["bash", [sh], { ...process.env, ...env, SSH_ORIGINAL_COMMAND: lenhCon }], r);

/** Xoá thư mục tạm của lượt — chỉ đường con trực tiếp của goc mang mã lượt `cdm-…`. */
export function donLuot(goc, ma) {
  if (process.env.CDM_BO_DON === "1") return;
  if (!/^cdm-[0-9TZ]+-\d+$/.test(ma)) return;
  rmSync(path.join(goc, ma), { recursive: true, force: true });
}

/**
 * Một lượt đẩy, sáu chặng: cấu hình · cầu · dump · ghim · gửi · dọn. Trả mã thoát.
 * Tiêm cho test: `dump(opts)` (mặc định dumpAnhChup), `gui({lenhCon, thuMuc, out, err})` (mặc định ssh khoá đẩy),
 * `giaoDien`, `sauDump(thuMuc, ke)` (sửa tệp sau dump), `goc` (thư mục cha của thư mục tạm).
 */
export async function dayBanChep({ cfg, url = NGUON_MAC_DINH, goc = GOC_TAM, dump = dumpAnhChup, gui, giaoDien = giaoDienCua, sauDump,
  out = console.log, err = console.error, so = SO, ma = maLuot(), dangChay } = {}) {
  const t0 = Date.now();
  const chang = {};
  const ghiSo = (ketCuc, them = {}) => {
    if (!so) return;
    try { mkdirSync(path.dirname(so), { recursive: true }); appendFileSync(so, `${JSON.stringify({ luc: new Date().toISOString(), ma_luot: ma, ket_cuc: ketCuc, giay: chang, ...them })}\n`); } catch { /* sổ là phụ */ }
  };
  const lc = loiCauHinh(cfg);
  if (lc) { err(`chep-db-sang-m5: ${lc.loi}`); return lc.ma; }
  const cau = kiemCau(cfg, { giaoDien });
  if (cau) { err(`ĐỎ ${cau.loi}`); ghiSo(3, { do: "cau" }); return cau.ma; }

  const thuMuc = path.join(goc, ma);
  if (dangChay) dangChay.thuMuc = thuMuc;
  let sha;
  try {
    let t = Date.now();
    let ke;
    try { ke = await dump({ url, thuMuc }); } catch (e) {
      err(`ĐỎ chặng dump: ${String(e?.message ?? e).slice(0, 400)} — không gửi`); ghiSo(1, { do: "dump" }); return 1;
    }
    chang.dump = giay(t);
    out(`chặng dump: ${chang.dump}s (${ke.kich_thuoc} byte, ${Object.keys(ke.dem).length} bảng, chep_luc ${ke.chep_luc})`);
    if (sauDump) await sauDump(thuMuc, ke);

    t = Date.now();
    try { sha = await ghimSha(thuMuc, ke); } catch (e) { err(`ĐỎ chặng ghim: ${e.message}`); ghiSo(1, { do: "ghim" }); return 1; }
    chang.ghim = giay(t);
    out(`chặng ghim sha256: ${sha}`);

    const cau2 = kiemCau(cfg, { giaoDien });
    if (cau2) { err(`ĐỎ ${cau2.loi}`); ghiSo(3, { do: "cau" }); return cau2.ma; }

    t = Date.now();
    const g = await (gui ?? taoGuiSsh(cfg))({ lenhCon: `nhan ${sha}`, thuMuc, out, err });
    chang.gui_nhan = giay(t);
    if (g.ma !== 0) {
      err(`ĐỎ chặng gửi/nhận: mã ${g.ma}${g.ma === 255 ? " (ssh không tới được M5 qua cầu Thunderbolt)" : ""} — đích bên M5 giữ nguyên`);
      ghiSo(1, { do: "gui_nhan", ma_nhan: g.ma, sha256: sha });
      return 1;
    }
    out(`xanh: đã chép ${ke.nguon} sang M5 (sha256 ${sha}) — tổng ${giay(t0)}s`);
    ghiSo(0, { sha256: sha, kich_thuoc: ke.kich_thuoc });
    return 0;
  } finally {
    donLuot(goc, ma);
  }
}

export function docDoiSo(argv) {
  if (argv.length === 0) return { viec: "day" };
  if (argv.length === 1 && argv[0] === "--trang-thai") return { viec: "trang-thai" };
  if (argv.length === 1 && argv[0] === "--lui") return { viec: "lui" };
  return { loi: `đối số lạ «${String(argv.join(" ")).replace(/[^A-Za-z0-9 _-]/g, "?").slice(0, 60)}»` };
}

async function main() {
  const a = docDoiSo(process.argv.slice(2));
  if (a.loi) { console.error(`chep-db-sang-m5: ${a.loi}`); return 2; }
  const cfg = docCauHinh();
  const lc = loiCauHinh(cfg);
  if (lc) { console.error(`chep-db-sang-m5: ${lc.loi}`); return lc.ma; }
  if (a.viec !== "day") {
    const cau = kiemCau(cfg);
    if (cau) { console.error(`ĐỎ ${cau.loi}`); return cau.ma; }
    return (await taoGuiSsh(cfg)({ lenhCon: a.viec })).ma;
  }
  const dangChay = {};
  const ngat = () => { if (dangChay.thuMuc) rmSync(dangChay.thuMuc, { recursive: true, force: true }); process.exit(130); };
  process.once("SIGINT", ngat);
  process.once("SIGTERM", ngat);
  return dayBanChep({ cfg, url: process.env.DATABASE_URL ?? NGUON_MAC_DINH, dangChay });
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().then((m) => { process.exitCode = m; }).catch((e) => {
    console.error(`chep-db-sang-m5: lỗi — ${String(e?.message ?? e).slice(0, 300)}`);
    process.exit(1);
  });
}
