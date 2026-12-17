// _chung.mjs — trợ giúp dùng chung cho probe E4 (vh1-doc.mjs) và E5 (khong-lo.mjs) của dong-chuan-auth-fail.
// Không DB, không gọi nguồn thật: S08 đi qua máy chủ HTTP giả trên 127.0.0.1, S10/S16 đi qua bộ chạy trình duyệt giả.
//
// Vì sao chạy từ BẢN CHÉP của collector/dist: cli.js đặt gốc ghi bằng vị trí của chính nó
// (`ROOT = new URL("..", import.meta.url)` → `${ROOT}snapshots`, `${ROOT}state`), không có biến môi trường đổi được.
// Lượt lỗi vẫn ghi '.partial' và checkpoint, nên chạy thẳng cây sẽ ghi vào collector/snapshots thật (bất biến).
// Bản chép là đúng mã vừa dựng (byte y hệt dist), chỉ khác chỗ đứng: snapshot và state rơi vào thư mục tạm.
import { spawn } from "node:child_process";
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

export const DAY = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");

/** Gốc checkout chính (cha của git common dir) — nơi có collector/node_modules khi worktree không có. */
function gocChinh() {
  try {
    return path.dirname(path.resolve(DAY, execFileSync("git", ["-C", DAY, "rev-parse", "--git-common-dir"], { encoding: "utf8" }).trim()));
  } catch {
    return DAY;
  }
}

/**
 * Dựng một bản chép chạy được của CLI trong thư mục tạm.
 * @param {{ten?: string}} [o]
 * @returns {{goc: string, cli: string, home: string, tmp: string, dist: string}}
 */
export function dungBanChep({ ten = "vhz4" } = {}) {
  const dist = path.join(DAY, "collector/dist");
  if (!existsSync(path.join(dist, "cli.js"))) throw new Error(`chưa dựng collector/dist (${dist}) — chạy 'cd collector && npm run build' trước`);
  const goc = mkdtempSync(path.join(tmpdir(), `${ten}-`));
  const col = path.join(goc, "collector");
  cpSync(dist, path.join(col, "dist"), { recursive: true });
  cpSync(path.join(DAY, "collector/package.json"), path.join(col, "package.json"));
  for (const nm of [path.join(DAY, "collector/node_modules"), path.join(gocChinh(), "collector/node_modules")]) {
    if (existsSync(nm)) {
      symlinkSync(nm, path.join(col, "node_modules"), "dir");
      break;
    }
  }
  for (const d of ["snapshots", "state"]) mkdirSync(path.join(col, d), { recursive: true });
  const home = path.join(goc, "home");
  const tmp = path.join(goc, "tmp");
  mkdirSync(home, { recursive: true });
  mkdirSync(tmp, { recursive: true });
  return { goc, cli: path.join(col, "dist/cli.js"), home, tmp, dist: path.join(col, "dist") };
}

/**
 * Máy chủ HTTP giả. `traLoi(req)` → {status, body}. Đếm mọi lời gọi.
 * @returns {Promise<{url: string, goi: () => number, duong: string[], dong: () => Promise<void>}>}
 */
export async function mayChuGia(traLoi) {
  const duong = [];
  const sv = createServer((req, res) => {
    duong.push(req.url ?? "");
    const { status, body } = traLoi(req);
    res.writeHead(status, { "content-type": "application/json" });
    res.end(typeof body === "string" ? body : JSON.stringify(body));
  });
  await new Promise((ok) => sv.listen(0, "127.0.0.1", ok));
  const { port } = sv.address();
  return {
    url: `http://127.0.0.1:${port}`,
    goi: () => duong.length,
    duong,
    dong: () => new Promise((ok) => sv.close(() => ok())),
  };
}

/**
 * Bộ chạy trình duyệt giả cho S10/S16 (thay `ego-browser`): nuốt stdin, ghi một dòng `{"dung": …}` vào tệp JSONL mà bộ thu chờ,
 * in `GIA_IN` ra stdout của CHÍNH nó, rồi thoát `GIA_MA`. Bộ thu đọc mã thoát + tệp JSONL, không được chuyển tiếp stdout này.
 */
export function boChayGia(thuMuc) {
  const f = path.join(thuMuc, "ego-gia.sh");
  writeFileSync(
    f,
    [
      "#!/bin/sh",
      "cat >/dev/null",
      'OUT="${S10_OUT_JSONL:-$S16_OUT_JSONL}"',
      'printf \'{"dung":"%s"}\\n\' "$GIA_DUNG" > "$OUT"',
      'if [ -n "$GIA_IN" ]; then echo "$GIA_IN"; fi',
      'exit "${GIA_MA:-1}"',
      "",
    ].join("\n"),
  );
  chmodSync(f, 0o755);
  return f;
}

/**
 * Chạy CLI thật (bản chép) bất đồng bộ — máy chủ giả sống cùng tiến trình nên không dùng spawnSync.
 * Môi trường dựng từ đầu: chỉ PATH + biến của ca; HOME, TMPDIR trỏ thư mục tạm; không thừa kế biến S08_/S10_/S16_ của vỏ.
 * @returns {Promise<{ma: number|null, stdout: string, stderr: string, xong: Date}>}
 */
export function chayCli(ban, source, env, { tranMs = 60_000 } = {}) {
  return new Promise((ok, loi) => {
    const p = spawn(process.execPath, [ban.cli, "collect", "--city", "vn", "--source", source], {
      cwd: ban.goc,
      env: {
        PATH: process.env.PATH ?? "/usr/bin:/bin",
        HOME: ban.home,
        TMPDIR: ban.tmp,
        LANG: "C.UTF-8",
        CONDUCT_WINDOW: "off",
        CONDUCT_JITTER: "0",
        ...env,
      },
      stdio: ["ignore", "pipe", "pipe"],
    });
    let stdout = "";
    let stderr = "";
    p.stdout.on("data", (b) => (stdout += b));
    p.stderr.on("data", (b) => (stderr += b));
    const hen = setTimeout(() => p.kill("SIGKILL"), tranMs);
    p.on("error", loi);
    p.on("close", (ma) => {
      clearTimeout(hen);
      ok({ ma, stdout, stderr, xong: new Date() });
    });
  });
}

/** Ghi nối đầu ra một lượt vào tệp log job giả — như launchd gộp stdout và stderr vào cùng tệp. */
export function ghiLogJob(tep, kq) {
  writeFileSync(tep, kq.stdout + kq.stderr, { flag: "a" });
}

/** Tệp token S08 giả. */
export function tepToken(thuMuc, ten, noiDung) {
  const f = path.join(thuMuc, ten);
  writeFileSync(f, typeof noiDung === "string" ? noiDung : JSON.stringify(noiDung));
  return f;
}

/** Biến chung cho S08 trỏ máy chủ giả; `goc` là tiền tố đầy đủ (máy chủ giả + đường). */
export function envS08(goc, tokenFile, projects = "all") {
  return {
    S08_API_BASE: goc,
    S08_EP_UNITS: "ep-units",
    S08_EP_CATALOG: "ep-catalog",
    S08_EP_DETAIL: "ep-detail",
    S08_PROJECTS: projects,
    S08_TOKEN_FILE: tokenFile,
  };
}

/** Đọc tệp chữ. */
export const doc = (f) => readFileSync(f, "utf8");
