#!/usr/bin/env node
// ban-chay.mjs — bản chạy để nhìn trang Nguồn dữ liệu của VH6 (E10): app thật, mọi thứ quanh S03 là giả.
//
//   node _acceptance/kiem-sau-dang-nhap-s03/rang/ban-chay.mjs            mở: cụm PostGIS dùng một lần, HOME giả, openclaw giả,
//                                                                        nhật ký giả, next dev cổng 3471 (VH6_CONG đổi được)
//   node …/ban-chay.mjs --thu-rao <đường>                                thử rào: thay đường nhật ký, không mở gì
//   node …/ban-chay.mjs --co <thư mục> <việc> [tài khoản]                điều khiển bản đang chạy:
//       thoat-0 | thoat-1 <tk>   lệnh đăng nhập giả kết thúc
//       them-bai <tk>            kho nhận một bài · spool <tk>: bài tới mà chưa vào kho
//       khong-ma <tk>            lần sau lệnh dừng trước khi có mã · lai <tk>: xoá mọi cờ của tài khoản
//       gio <phút>               dời đồng hồ của tiến trình app tới trước (11 → ca quá hạn ban ngày, 31 → ban đêm)
// Năm bước chụp của E10: `bash _acceptance/kiem-sau-dang-nhap-s03/rang/chup.sh <thư mục>` khi bản chạy đang mở.
//
// An toàn: mọi đường module dùng phải nằm dưới thư mục tạm, không thì thoát 2 trước khi mở app. Không chạm ~/.openclaw, không
// gọi gateway, không DB chung. Cần khoá Mac mini (dựng container). Tài khoản đăng nhập nằm ở <thư mục>/tai-khoan.json (chỉ có
// trong DB dùng một lần), không in ra màn. Dừng bằng Ctrl-C hay SIGTERM: tắt app, openclaw giả, xoá thư mục tạm và container.
import { execFileSync, spawn } from "node:child_process";
import { randomBytes, scryptSync } from "node:crypto";
import { appendFileSync, chmodSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { deflateSync } from "node:zlib";

const TEP = fileURLToPath(import.meta.url);
const GOC = path.resolve(path.dirname(TEP), "../../..");
const APP = path.join(GOC, "app");
const CONG = process.env.VH6_CONG ?? "3471";
if (CONG === "3456") {
  console.error("ban-chay: cổng 3456 là máy chủ của người dùng — không mở ở đó");
  process.exit(2);
}
const TAI_KHOAN = ["default", "tk-mau", "tk-phu"];
const arg = process.argv.slice(2);
const dung = (ma, chu) => {
  console.error(`ban-chay: ${chu}`);
  process.exit(ma);
};

// ---------- Điều khiển bản đang chạy ----------
if (arg[0] === "--co") {
  const [, goc, viec, v] = arg;
  const co = path.join(goc ?? "", "co");
  if (!goc || !existsSync(co)) dung(2, "thư mục của bản chạy không có");
  const ghi = (ten, chu = "") => writeFileSync(path.join(co, ten), chu);
  const phut = () => Number(existsSync(path.join(co, "gio")) ? readFileSync(path.join(co, "gio"), "utf8") : 0);
  if (viec === "gio") {
    if (!Number.isFinite(Number(v))) dung(2, "gio cần số phút");
    ghi("gio", String(Number(v)));
  } else {
    if (!TAI_KHOAN.includes(v)) dung(2, `tài khoản phải là ${TAI_KHOAN.join(", ")}`);
    const gio = new Date(Date.now() + phut() * 60_000).toISOString();
    const nhatKy = (chu) => appendFileSync(path.join(goc, "home/.openclaw/logs/oneinvest-zalo-pipe.log"), `${gio} ${chu}\n`);
    if (viec === "thoat-0" || viec === "thoat-1") ghi(`${v}.thoat`, viec.at(-1));
    else if (viec === "khong-ma") {
      ghi(`${v}.khong-ma`);
      ghi(`${v}.thoat`, "1");
    } else if (viec === "them-bai") nhatKy(`post 202 {"accepted":1,"duplicates":0} group=nhom-mau account=${v} kev=off by=nguoi-mau`);
    else if (viec === "spool") nhatKy(`spool +1 group=nhom-mau account=${v}`);
    else if (viec === "lai") for (const f of readdirSync(co)) { if (f.startsWith(`${v}.`)) rmSync(path.join(co, f)); }
    else dung(2, `không có việc «${viec}»`);
  }
  process.exit(0);
}

// ---------- Thư mục tạm và rào ----------
const thuc = (p) => {
  try {
    return realpathSync(p);
  } catch {
    return path.dirname(p) === p ? p : path.join(thuc(path.dirname(p)), path.basename(p));
  }
};
/** Tên các đường nằm ngoài thư mục tạm. */
const lacRao = (goc, duong) => Object.entries(duong).filter(([, p]) => !(thuc(p) + "/").startsWith(thuc(goc) + "/")).map(([ten]) => ten);

/** Đường mà chính `zalo-admin.ts` sẽ dùng dưới môi trường của app. */
function duongCuaModule(env) {
  const ma = `const m = await import(${JSON.stringify(pathToFileURL(path.join(APP, "src/lib/zalo-admin.ts")).href)}); process.stdout.write(JSON.stringify(m.zaloAdminPaths()))`;
  return JSON.parse(execFileSync(process.execPath, ["--import", "tsx", "--input-type=module", "-e", ma], { cwd: APP, env, encoding: "utf8" }));
}

const thuRao = arg[0] === "--thu-rao" ? (arg[1] ?? dung(2, "--thu-rao cần một đường")) : null;
if (arg.length && !thuRao) dung(2, `không hiểu «${arg[0]}»`);

if (!thuRao && process.env.VH6_TRONG_DB !== "1") {
  // Vỏ ngoài: chạy lại chính tệp này trong cụm PostGIS dùng một lần.
  const con = spawn("bash", [path.join(GOC, "db/db-thu.sh"), "oneinvest_suite_vh6ui", "--chay-trong", process.execPath, TEP], {
    stdio: "inherit",
    env: { ...process.env, VH6_TRONG_DB: "1" },
  });
  for (const t of ["SIGINT", "SIGTERM"]) process.on(t, () => con.kill("SIGTERM"));
  con.on("exit", (ma) => process.exit(ma ?? 1));
} else await chay();

async function chay() {
  const tam = mkdtempSync(path.join(tmpdir(), "vh6-ui-"));
  const home = path.join(tam, "home");
  const co = path.join(tam, "co");
  const qr = path.join(tam, "qr");
  const spy = path.join(tam, "spy.log");
  for (const d of [co, qr, path.join(home, ".openclaw/bin"), path.join(home, ".openclaw/logs")]) mkdirSync(d, { recursive: true });
  const openclaw = path.join(home, ".openclaw/bin/openclaw");
  writeFileSync(path.join(co, "anh.png"), anhQrGia());
  writeFileSync(spy, "");
  writeFileSync(path.join(home, ".openclaw/logs/oneinvest-zalo-pipe.log"), "");
  writeFileSync(
    path.join(home, ".openclaw/openclaw.json"),
    JSON.stringify({ channels: { zalouser: { enabled: true, accounts: Object.fromEntries(TAI_KHOAN.map((id) => [id, { enabled: true, profile: id, groupPolicy: "allowlist", groups: {} }])) } } }),
  );
  writeFileSync(
    openclaw,
    `#!/bin/sh
printf '%s pid=%s\\n' "$*" "$$" >> "${spy}"
if [ "$2" = "status" ]; then echo "Gateway reachable."; for id in ${TAI_KHOAN.join(" ")}; do echo "- Zalo Personal $id: enabled, configured, linked, running, connected, in:just now"; done; exit 0; fi
if [ "$2" != "login" ]; then exit 0; fi
for id in "$@"; do :; done
[ -f "${co}/$id.khong-ma" ] || { sleep 2; cp "${co}/anh.png" "${qr}/openclaw-zalouser-qr-$id.png"; }
while [ ! -f "${co}/$id.thoat" ]; do sleep 0.2; done
ma="$(cat "${co}/$id.thoat")"; rm -f "${co}/$id.thoat" "${co}/$id.khong-ma"
exit "$ma"
`,
  );
  chmodSync(openclaw, 0o755);
  // Đồng hồ của tiến trình app: cộng số phút trong cờ «gio».
  const dongHo = path.join(tam, "dong-ho.mjs");
  writeFileSync(
    dongHo,
    `import { readFileSync } from "node:fs";
const That = Date; let lech = 0;
const doc = () => { try { lech = Number(readFileSync(${JSON.stringify(path.join(co, "gio"))}, "utf8")) * 60000 || 0 } catch { lech = 0 } };
doc(); setInterval(doc, 200).unref();
globalThis.Date = new Proxy(That, {
  construct: (t, a, n) => Reflect.construct(t, a.length ? a : [That.now() + lech], n),
  apply: () => new That(That.now() + lech).toString(),
  get: (t, k, r) => (k === "now" ? () => That.now() + lech : Reflect.get(t, k, r)),
});
`,
  );

  let app = null;
  const don = () => {
    try {
      if (app?.pid) process.kill(-app.pid, "SIGTERM");
    } catch {
      /* đã tắt */
    }
    // openclaw giả chạy tách nhóm: dừng đúng các pid nó tự ghi, và chỉ khi pid ấy vẫn là nó.
    for (const pid of new Set([...readFileSync(spy, "utf8").matchAll(/channels login .*pid=(\d+)/g)].map((m) => Number(m[1])))) {
      try {
        if (execFileSync("ps", ["-o", "command=", "-p", String(pid)], { encoding: "utf8" }).includes(tam)) process.kill(pid, "SIGKILL");
      } catch {
        /* đã thoát */
      }
    }
    rmSync(tam, { recursive: true, force: true });
  };

  const env = { ...process.env, HOME: home, PATH: `${path.dirname(openclaw)}:${process.env.PATH}`, OPENCLAW_QR_DIR: qr };
  for (const k of ["VERCEL", "VH6_TRONG_DB", "OPS_API_TOKEN"]) delete env[k];
  const duong = { HOME: home, ...duongCuaModule(env), ...(thuRao ? { hookLog: thuRao } : {}) };
  const lac = lacRao(tam, duong);
  if (lac.length) {
    don();
    dung(2, `rào: đường nằm ngoài thư mục tạm — ${lac.join(", ")}`);
  }
  if (thuRao) {
    don();
    console.log("ban-chay: rào đạt");
    return;
  }

  if (!/\/oneinvest_suite_vh6ui$/.test(process.env.DATABASE_URL ?? "")) {
    don();
    dung(2, "DATABASE_URL không phải cụm dùng một lần của lượt");
  }
  if (lstatSync(path.join(APP, "node_modules")).isSymbolicLink()) {
    don();
    dung(2, "app/node_modules là liên kết ra ngoài — Turbopack không theo; chép bằng cp -Rc trước");
  }
  const pg = createRequire(path.join(APP, "package.json"))("pg");
  const c = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await c.connect();
  const matKhau = randomBytes(12).toString("base64url");
  const muoi = randomBytes(16).toString("hex");
  await c.query(`INSERT INTO users (id, email, password_hash, role) VALUES ('usr_vh6ui', 'vh6@local.test', $1, 'admin')`, [
    `${muoi}$${scryptSync(matKhau, muoi, 64).toString("hex")}`,
  ]);
  // Trang này của máy thu hiện tên nguồn thật (tầng A); ảnh chụp đi vào kho công khai nên che ngay trong DB dùng một lần.
  await c.query(`UPDATE source_registry SET real_name = '(đã che)' WHERE real_name IS NOT NULL`);
  await c.end();
  writeFileSync(path.join(tam, "tai-khoan.json"), JSON.stringify({ email: "vh6@local.test", password: matKhau }), { mode: 0o600 });

  app = spawn(process.execPath, [path.join(APP, "node_modules/next/dist/bin/next"), "dev", "-p", CONG, "-H", "127.0.0.1"], {
    cwd: APP,
    detached: true,
    stdio: ["ignore", "inherit", "inherit"],
    env: { ...env, NODE_OPTIONS: `--import=${pathToFileURL(dongHo).href}` },
  });
  for (const t of ["SIGINT", "SIGTERM"])
    process.on(t, () => {
      don();
      process.exit(0);
    });
  app.on("exit", (ma) => {
    don();
    process.exit(ma ?? 1);
  });
  // Chỉ báo sẵn sàng khi app đã trả lời: kịch bản chụp chờ đúng dòng này.
  for (let i = 0; ; i++) {
    const ma = await fetch(`http://127.0.0.1:${CONG}/login`, { signal: AbortSignal.timeout(60_000) }).then((r) => r.status, () => 0);
    if (ma === 200) break;
    if (i >= 180) {
      don();
      dung(3, `app không trả lời sau 3 phút (mã cuối ${ma})`);
    }
    await new Promise((xong) => setTimeout(xong, 1000));
  }
  console.log(`ban-chay: http://127.0.0.1:${CONG}/ops/sources · thư mục ${tam} (đăng nhập bằng tai-khoan.json trong đó)`);
}

/** PNG 232×232 trông như mã QR, không mang dữ liệu gì. */
function anhQrGia() {
  const n = 25, o = 8, le = 2, w = (n + le * 2) * o;
  let s = 11;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const den = Array.from({ length: n }, (_, y) => Array.from({ length: n }, (_, x) => {
    for (const [gx, gy] of [[0, 0], [18, 0], [0, 18]]) {
      const a = x - gx, b = y - gy;
      if (a >= 0 && a < 7 && b >= 0 && b < 7) return a === 0 || a === 6 || b === 0 || b === 6 || (a > 1 && a < 5 && b > 1 && b < 5);
    }
    return r() > 0.5;
  }));
  const dong = Array.from({ length: w }, (_, y) => Buffer.from([0, ...Array.from({ length: w }, (_, x) => (den[Math.floor(y / o) - le]?.[Math.floor(x / o) - le] ? 0 : 255))]));
  const bang = Array.from({ length: 256 }, (_, i) => { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = (b) => (~b.reduce((c, v) => bang[(c ^ v) & 255] ^ (c >>> 8), 0xffffffff)) >>> 0;
  const khoi = (ten, d) => {
    const than = Buffer.concat([Buffer.from(ten), d]);
    const dai = Buffer.alloc(4), ma = Buffer.alloc(4);
    dai.writeUInt32BE(d.length);
    ma.writeUInt32BE(crc(than));
    return Buffer.concat([dai, than, ma]);
  };
  const dau = Buffer.alloc(13);
  dau.writeUInt32BE(w, 0);
  dau.writeUInt32BE(w, 4);
  dau.set([8, 0, 0, 0, 0], 8);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), khoi("IHDR", dau), khoi("IDAT", deflateSync(Buffer.concat(dong))), khoi("IEND", Buffer.alloc(0))]);
}
