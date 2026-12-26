#!/usr/bin/env node
// dau-cuoi.mjs — tin-hieu-lan-thu AC-4, AC-5: script nhịp tim THẬT gọi máy chủ thu THẬT (dựng từ collector/dist, cổng ngẫu nhiên
// trên 127.0.0.1) và tệp tín hiệu trên đĩa được đọc lại; khuôn tệp so với ví dụ trong DATA-CONTRACT.
// AN TOÀN: HOME, thư mục trạng thái, kho bản thu đều ở thư mục tạm; CLI của gateway là bản giả; không chạm ~/.openclaw, không
// chạm máy chủ thu đang chạy, không DB. Cần dựng collector trước (lệnh eval tự dựng).
//   node _acceptance/tin-hieu-lan-thu/probes/dau-cuoi.mjs [--goc <cây khác>]
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const i = process.argv.indexOf("--goc");
const ROOT = i > 0 ? resolve(process.argv[i + 1]) : fileURLToPath(new URL("../../..", import.meta.url));
const { createAgentServer } = await import(pathToFileURL(join(ROOT, "collector/dist/api/server.js")).href);
const T = mkdtempSync(join(tmpdir(), "zc7-dau-cuoi-"));
const home = join(T, "home");
if (home === homedir() || !home.startsWith(T)) { console.log("TỪ CHỐI: HOME không phải thư mục tạm"); process.exit(2); }
for (const d of [".openclaw/credentials", ".openclaw/logs"]) mkdirSync(join(home, d), { recursive: true });
writeFileSync(join(home, ".openclaw/credentials/oneinvest-agent.key"), "khoa-thu-zc7\n");
const tapTin = (ten, chu) => { const f = join(T, ten); writeFileSync(f, chu); chmodSync(f, 0o755); return f; };
const drift = tapTin("drift", "#!/bin/bash\nexit 0\n");
const cli = (...chu) => tapTin("cli", `#!/bin/bash\n[ "$1" = "channels" ] || exit 0\n${chu.map((c, k) => `echo "Zalo Personal - ${k} ${c}"`).join("\n")}\n`);

const kho = join(T, "snapshots"), state = join(T, "state");
mkdirSync(state);
const agent = await createAgentServer({ snapshotRoot: kho, stateDir: state, city: "hanoi", keys: ["khoa-thu-zc7"], flushAfterItems: 10_000, log: () => {} });
const srv = createServer((q, r) => { agent.handle(q, r).catch(() => { r.writeHead(500); r.end(); }); });
await new Promise((d) => srv.listen(0, "127.0.0.1", d));
const url = `http://127.0.0.1:${srv.address().port}`;

const nhip = (tep, dich = url) => new Promise((xong) => {
  const c = spawn("bash", [join(ROOT, "collector/scripts/zalo-heartbeat.sh")], {
    env: { HOME: home, PATH: "/usr/bin:/bin:/usr/sbin:/sbin", ZALO_OPENCLAW_CLI: tep, ZALO_DRIFT_SH: drift, S03_SONG_OSASCRIPT: "/usr/bin/true",
      ZALO_HEARTBEAT_STATE: join(T, "hb"), ZALO_HEARTBEAT_ALERTS: join(T, "alerts.log"), ZALO_HEARTBEAT_LINH_MUC: join(T, "nhom"),
      ZALO_HEARTBEAT_ROOT: T, ONEINVEST_API_URL: dich }, stdio: "ignore" });
  c.on("exit", (m) => xong(m));
});
const tep = join(state, "lan-thu-gan-nhat__S03.json");
const doc = async () => { await agent.lanThuXong(); return existsSync(tep) ? JSON.parse(readFileSync(tep, "utf8")) : null; };
const cho = (ms) => new Promise((d) => setTimeout(d, ms));
let loi = 0;
const kiem = (dat, chu) => { console.log(`${dat ? "đạt" : "ĐỎ"}: ${chu}`); if (!dat) loi++; };

const tin = { agent_id: "openclaw-hook", group: "nhom-thu", messages: [{ text: "chữ giả một", ts: "2026-12-21T01:00:00Z" }, { text: "chữ giả hai", ts: "2026-12-21T01:01:00Z" }] };
const guiLo = () => fetch(`${url}/agent-report`, { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer khoa-thu-zc7" }, body: JSON.stringify(tin) });
const gui = await guiLo();
const a0 = await doc();
kiem(gui.status === 202 && a0?.tinMoi === 2 && a0.mocCoTin === a0.moc, "lô có 2 tin mới: tệp S03 có tinMoi 2, mocCoTin bằng moc");
await cho(20);
const trung = await (await guiLo()).json();
const a = await doc();
kiem(trung.accepted === 0 && trung.duplicates === 2 && Date.parse(a?.moc) > Date.parse(a0?.moc) && a.tinMoi === 2 && a.mocCoTin === a0.mocCoTin, "gửi lại đúng lô ấy (toàn tin trùng): mốc lần kiểm nhích hẳn lên, số tin và giờ có tin giữ nguyên");
const dem = agent.stats().buffered;
await cho(20);
const m1 = await nhip(cli("connected"));
const b = await doc();
kiem(m1 === 0 && Date.parse(b?.moc) > Date.parse(a?.moc), "một nhịp tim lúc mọi tài khoản nối, không bài mới: mốc lần kiểm nhích lên");
kiem(b?.tinMoi === 2 && b.tinTrung === 0 && b.mocCoTin === a?.mocCoTin, "nhịp ấy giữ nguyên số tin và giờ của lần có tin gần nhất");
kiem(agent.stats().buffered === dem && !existsSync(kho), "nhịp ấy không thêm tin vào bộ đệm, không ghi bản thu nào");
await cho(20);
const m2 = await nhip(cli("disconnected"));
const c = await doc();
kiem(m2 === 0 && c?.moc === b?.moc, "một nhịp tim lúc mất nối: mốc đứng yên, script vẫn thoát 0");
const m3 = await nhip(cli("connected", "disconnected"));
kiem(m3 === 0 && (await doc())?.moc === b?.moc, "nối một phần (1 trên 2 tài khoản): mốc đứng yên, script vẫn thoát 0");
const nk = join(home, ".openclaw/logs/oneinvest-zalo-pipe.log"), dongBeat = () => (existsSync(nk) ? readFileSync(nk, "utf8") : "").split("\n").filter((l) => l.includes("beat lan-thu"));
const truocTat = dongBeat().length;
const m4 = await nhip(cli("connected"), "http://127.0.0.1:1");
kiem(m4 === 0 && truocTat === 0 && dongBeat().length === 1 && dongBeat()[0].endsWith(" beat lan-thu 000") && (await doc())?.moc === b?.moc, "máy chủ thu tắt: log nhịp có đúng một dòng «beat lan-thu 000», mốc đứng yên, script vẫn thoát 0");
const guiThem = (agent_id, messages) => fetch(`${url}/agent-report`, { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer khoa-thu-zc7" }, body: JSON.stringify({ agent_id, group: "nhom-thu", messages }) });
const la = await guiThem("bo-gui-la", [{ text: "chữ giả của bộ gửi lạ", ts: "2026-12-21T01:02:00Z" }]);
await agent.lanThuXong();
kiem(la.status === 202 && readdirSync(state).filter((f) => f.startsWith("lan-thu")).join() === "lan-thu-gan-nhat__S03.json" && (await doc())?.moc === b?.moc, "lô có tin của bộ gửi lạ: được nhận, không ghi tệp tín hiệu nào");
await guiThem("openclaw-hook", [tin.messages[0], { text: "chữ giả ba", ts: "2026-12-21T01:03:00Z" }]);
const e = await doc();
kiem(e?.tinMoi === 1 && e.tinTrung === 1 && e.mocCoTin === e.moc, "lô vừa có tin mới vừa có tin trùng: tinMoi 1, tinTrung 1");
writeFileSync(tep, JSON.stringify({ ...e, schemaVersion: 99 }));
const cb = [], warn = console.warn; console.warn = (...x) => cb.push(x.join(" "));
await guiThem("openclaw-hook", []);
const g = await doc(); console.warn = warn;
kiem(g?.schemaVersion === 2 && g.tinMoi === 0 && JSON.parse(readFileSync(`${tep}.hong`, "utf8")).schemaVersion === 99 && cb.length === 1 && cb[0].includes("lan-thu: tệp mốc hỏng"), "tệp khuôn lạ: ghi mới, bản cũ giữ ở .hong, đúng một dòng log");
rmSync(`${tep}.hong`);

const chu = readFileSync(join(ROOT, "collector/docs/DATA-CONTRACT.md"), "utf8");
const muc = chu.split("## Tín hiệu vận hành `lan-thu-gan-nhat`")[1]?.split("\n## ")[0] ?? "";
const viDu = muc.split("```jsonc")[1]?.split("```")[0] ?? "";
const khoa = [...viDu.matchAll(/^\s*"(\w+)":/gmu)].map((m) => m[1]);
kiem(khoa.length === 6 && b && JSON.stringify(khoa) === JSON.stringify(Object.keys(b)), `sáu trường của ví dụ trong DATA-CONTRACT trùng tệp thật (${khoa.join(", ")})`);
kiem(new RegExp(`"schemaVersion": ${b?.schemaVersion},`).test(viDu) && b?.schemaVersion === 2 && muc.includes("lan-thu-gan-nhat__S03.json"), "DATA-CONTRACT ghi đúng schemaVersion 2 và tên tệp");
kiem(readdirSync(state).filter((f) => f.startsWith("lan-thu")).join() === "lan-thu-gan-nhat__S03.json", "chỉ một tệp tín hiệu, không sót tệp tạm");
srv.closeAllConnections?.(); srv.close();
rmSync(T, { recursive: true, force: true });
console.log(loi ? `DAU-CUOI ĐỎ (${loi})` : "DAU-CUOI OK");
process.exit(loi ? 1 : 0);
