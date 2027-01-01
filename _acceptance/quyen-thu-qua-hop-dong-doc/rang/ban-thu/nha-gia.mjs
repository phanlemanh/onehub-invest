// nha-gia.mjs — nhà cung cấp giả của S05, S06 và hộp thử: một bản chép kho thu gọn, HOME riêng, vài lệnh hệ thống giả, một sổ đếm lời gọi.
import { spawn, spawnSync } from "node:child_process";
import { appendFileSync, chmodSync, constants, cpSync, existsSync, mkdirSync, readFileSync, readdirSync, realpathSync, renameSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import http from "node:http";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { moiTruong } from "./loi-vao.mjs";

const DAY = path.dirname(fileURLToPath(import.meta.url));
export const GOC = path.resolve(DAY, "../../../..");
export const DB_CHET = "postgres://127.0.0.1:1/oneinvest";

/** Bước nạp và chế biến: rỗng trong hộp, vì vòng này chỉ đo cổng quyền và lời gọi. */
const CHE_BIEN = /^(import-.*|transform-.*|refresh-bait-gap|resolve-properties|xep-hang-gia|dq-truthful-coverage)\.mjs$/;
const BO = new Set(["node_modules", "logs", "state", "snapshots", ".next"]);

/** Khuôn chung: chép scripts, pipeline, collector/contract; dựng collector/dist từ mã nguồn rồi thay phần gọi nhà cung cấp. */
export function dungKhuon(khuon) {
  mkdirSync(path.join(khuon, "collector"), { recursive: true });
  for (const d of ["scripts", "pipeline", "collector/contract"]) {
    cpSync(path.join(GOC, d), path.join(khuon, d), { recursive: true, mode: constants.COPYFILE_FICLONE, filter: (t) => !BO.has(path.basename(t)) });
  }
  for (const d of ["pipeline", "collector"]) symlinkSync(realpathSync(path.join(GOC, d, "node_modules")), path.join(khuon, d, "node_modules"));
  cpSync(path.join(GOC, "collector/package.json"), path.join(khuon, "collector/package.json"));
  const dist = path.join(khuon, "collector/dist");
  const tsc = spawnSync(process.execPath, [path.join(GOC, "collector/node_modules/typescript/bin/tsc"), "-p", path.join(GOC, "collector/tsconfig.json"), "--outDir", dist], { encoding: "utf8" });
  if (tsc.status !== 0) throw new Error(`thước hỏng: không dựng được collector/dist\n${tsc.stdout}`);
  renameSync(path.join(dist, "collectors/index.js"), path.join(dist, "collectors/index-that.js"));
  cpSync(path.join(DAY, "bo-thu-gia.js"), path.join(dist, "collectors/index.js"));
  for (const t of readdirSync(path.join(khuon, "pipeline")).filter((x) => CHE_BIEN.test(x))) {
    const tep = path.join(khuon, "pipeline", t);
    const ten = [...readFileSync(tep, "utf8").matchAll(/^export (?:async )?(?:function|const|let|class) +([A-Za-z0-9_$]+)/gm)].map((m) => m[1]);
    writeFileSync(tep, `${ten.map((x) => `export const ${x} = async () => ({});`).join("\n")}\nexport {};\n`);
  }
  writeFileSync(path.join(khuon, "pipeline/finalize-hanoi.sh"), "echo «chế biến chạy»\n");
  // Lệnh hệ thống giả: không chờ jitter, không thấy tiến trình của máy, không mở trình duyệt thật.
  const bin = path.join(khuon, "bin-gia");
  mkdirSync(bin);
  const lenh = {
    sleep: "exec /bin/sleep 0.05", pgrep: "exit 1", curl: "exit 7", launchctl: "exit 1",
    // Lượt thử S01 chọn số trang theo thứ trong tuần (ZC42); ghim thứ Năm để phép đo không đổi theo ngày chạy.
    date: `[ "\${1:-}" = "+%u" ] && { echo 4; exit 0; }\nexec /bin/date "$@"`,
    // Mở trình duyệt là một lời gọi; ghi sổ rồi dừng bộ thu số để nó khỏi đợi cổng CDP ba mươi giây.
    "trinh-duyet": `[ "\${1:-}" = "--version" ] || { printf '%s\\n' '{"nguon":"S06","trinh_duyet":true}' >> "$BT12_SO"; kill -TERM "$PPID"; }`,
  };
  for (const [t, m] of Object.entries(lenh)) { writeFileSync(path.join(bin, t), `#!/bin/bash\n${m}\n`); chmodSync(path.join(bin, t), 0o755); }
  return khuon;
}

const congTrong = () => new Promise((r) => { const s = net.createServer().listen(0, "127.0.0.1", () => { const { port } = s.address(); s.close(() => r(port)); }); });
const VUNG = { 12000: "hanoi", 13000: "hcmc" };

/** Máy chủ giả của S05, S06 và kho nhận tin S05. */
function mayChu(hop) {
  const so = path.join(hop, "so-goi.jsonl");
  const goi = (o) => appendFileSync(so, `${JSON.stringify(o)}\n`);
  let dem = 0;
  const srv = http.createServer(async (req, res) => {
    let than = "";
    for await (const c of req) than += c;
    const u = new URL(req.url, "http://x");
    const tra = (o) => { res.setHeader("content-type", "application/json"); res.end(JSON.stringify(o)); };
    if (u.pathname.startsWith("/kho-tin")) {
      const ts = new Date().toISOString().replace(/[:.]/g, "");
      const d = path.join(hop, `collector/snapshots/hanoi/hanoi__tin-gia__${ts}-${++dem}`);
      mkdirSync(d, { recursive: true });
      writeFileSync(path.join(d, "manifest.json"), "{}");
      return tra({ ok: true });
    }
    if (u.pathname.startsWith("/s05")) {
      if (req.method === "POST") {
        for (const x of JSON.parse(than).startUrls ?? [{}]) goi({ nguon: "S05", don_vi: x.url });
        return tra({ data: { id: "r1", status: "RUNNING", defaultDatasetId: "d1" } });
      }
      goi({ nguon: "S05" });
      return tra(u.pathname.includes("/datasets/") ? [{ text: "tin giả", groupTitle: "nhóm giả", time: new Date().toISOString() }] : { data: { id: "r1", status: "SUCCEEDED", defaultDatasetId: "d1" } });
    }
    const vung = VUNG[u.searchParams.get("region_v2")] ?? `lạ:${u.search}`;
    goi({ nguon: "S06", don_vi: vung });
    const bay = Date.now();
    const id = 900000000 + ++dem;
    return tra({ total: 1, ads: Number(u.searchParams.get("o") ?? 0) > 50 ? [] : [{ list_id: id, ad_id: id, account_id: 1, list_time: bay, orig_list_time: bay, category: 1010, region_v2: Number(u.searchParams.get("region_v2")), subject: "tin giả", price: 1, type: "u" }] });
  });
  return new Promise((r) => srv.listen(0, "127.0.0.1", () => r({ cong: srv.address().port, dong: () => new Promise((x) => { srv.closeAllConnections(); srv.close(x); }) })));
}

/** Một hộp cho một lối vào. `chay()` dọn trạng thái của lần trước nên các lần không ảnh hưởng nhau. */
export async function moHop(khuon, hop) {
  cpSync(khuon, hop, { recursive: true, mode: constants.COPYFILE_FICLONE, verbatimSymlinks: true });
  const may = await mayChu(hop);
  const cdp = await congTrong();
  const nha = path.join(hop, "nha");
  const so = path.join(hop, "so-goi.jsonl");

  const banThu = () => ["collector/snapshots", "state"].flatMap((g) => (existsSync(path.join(hop, g))
    ? readdirSync(path.join(hop, g), { recursive: true }).map(String).filter((t) => t.endsWith("manifest.json") && !t.includes(".partial")).map((t) => path.join(hop, g, t)) : []));

  async function chay(lenh, { db, quyen = null, env = {} }) {
    for (const d of ["nha", "collector/snapshots", "collector/state", "state", "pipeline/logs", "pipeline/state", "so-goi.jsonl", "tam"]) rmSync(path.join(hop, d), { recursive: true, force: true });
    for (const d of ["pipeline/logs", "collector/snapshots/vn", "collector/snapshots/hanoi", "collector/state", "tam", "nha/.oneinvest"]) mkdirSync(path.join(hop, d), { recursive: true });
    writeFileSync(so, "");
    const gia = moiTruong({ hop, nha, cong: may.cong, cdp });
    if (quyen !== null) writeFileSync(path.join(nha, ".oneinvest/quyen-thu.json"), quyen, { mode: 0o600 });
    const p = spawn(lenh[0], lenh.slice(1), {
      cwd: hop, detached: true, stdio: ["ignore", "pipe", "pipe"],
      env: {
        PATH: [path.join(hop, "bin-gia"), path.dirname(process.execPath), "/opt/homebrew/bin", "/usr/local/bin", "/usr/bin", "/bin", "/usr/sbin", "/sbin"].join(":"),
        HOME: nha, TMPDIR: path.join(hop, "tam"), LANG: "en_US.UTF-8", npm_config_update_notifier: "false", BT12_SO: so, DATABASE_URL: db,
        NODE_OPTIONS: `--import=${path.join(DAY, "chan-mang.mjs")}`, ...gia, ...env,
      },
    });
    let ra = "";
    p.stdout.on("data", (d) => (ra += d));
    p.stderr.on("data", (d) => (ra += d));
    let treo = false;
    const gio = setTimeout(() => { treo = true; try { process.kill(-p.pid, "SIGKILL"); } catch { /* đã xong */ } }, 90_000);
    const ma = await new Promise((r) => p.on("close", (code) => r(code)));
    clearTimeout(gio);
    const logDir = path.join(hop, "pipeline/logs");
    const log = readdirSync(logDir, { recursive: true, withFileTypes: true }).filter((t) => t.isFile()).map((t) => readFileSync(path.join(t.parentPath, t.name), "utf8")).join("\n");
    const goi = readFileSync(so, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l));
    return { ma: treo ? "treo" : ma, goi, ban: banThu(), ra: `${ra}\n${log}` };
  }
  return { hop, chay, dong: may.dong };
}
