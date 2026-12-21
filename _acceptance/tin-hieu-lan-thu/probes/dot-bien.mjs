#!/usr/bin/env node
// dot-bien.mjs — tin-hieu-lan-thu chiều đỏ của AC-1 tới AC-4: mười sáu bản phá trên bản chép ở thư mục tạm, mỗi bản phải làm đỏ đúng ca; bản thật xanh.
// Không sửa cây làm việc, không DB, không mạng ngoài 127.0.0.1.
import { execFile } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
const repo = fileURLToPath(new URL("../../..", import.meta.url));
const LAN = "collector/src/core/lan-thu.ts", SRV = "collector/src/api/server.ts", HB = "collector/scripts/zalo-heartbeat.sh";
const BAN = [
  { ten: "lo-rong-bi-tu-choi", tep: SRV, tu: "|| !Array.isArray(b.messages)) {", sang: "|| !Array.isArray(b.messages) || b.messages.length === 0) {", ca: "beat lượt-rỗng (messages rỗng)" },
  { ten: "chi-ghi-khi-co-tin", tep: SRV, tu: "if (nguonZc7 && opts.stateDir) {", sang: "if (nguonZc7 && opts.stateDir && accepted > 0) {", ca: "(toàn tin trùng): mốc lần kiểm nhích hẳn lên" },
  { ten: "lo-khong-tin-xoa-so-cu", tep: LAN, tu: "(cu?.tinMoi ?? 0)", sang: "0", ca: "chỉ nhích moc" },
  { ten: "lo-khong-tin-xoa-gio-cu", tep: LAN, tu: "(cu?.mocCoTin ?? null)", sang: "null", ca: "chỉ nhích moc" },
  { ten: "lay-nham-nguon", tep: LAN, tu: '["apify-facebook", "S05"]', sang: '["apify-facebook", "S03"]', ca: "hai nguồn ghi riêng theo agent_id" },
  { ten: "beat-ca-khi-mat-noi", tep: HB, tu: "beat_lan_thu() {", sang: "trap 'beat_lan_thu' EXIT\nbeat_lan_thu() {", ca: "nhịp tim DOWN" },
  { ten: "khong-gui-beat", tep: HB, tu: "\n  beat_lan_thu\n", sang: "\n", ca: "beat UP đúng khuôn" },
  { ten: "beat-hong-lam-hong-nhip", tep: HB, tu: "\n  beat_lan_thu\n", sang: "\n  beat_lan_thu; curl -sS -o /dev/null --max-time 8 \"$ONEINVEST_API_URL\" || exit 7\n", ca: "collector tắt" },
  { ten: "tra-bang-doi-tuong-thuong", tep: SRV, tu: "NGUON_THEO_AGENT.get(b.agent_id);", sang: "(Object.fromEntries(NGUON_THEO_AGENT) as Record<string, string>)[b.agent_id];", ca: "agent_id constructor/__proto__" },
  { ten: "tep-hong-khong-giu", tep: LAN, tu: "await rename(dich, hong).catch(() => {});", sang: "", ca: "GIỮ dấu vết .hong" },
  { ten: "ma-khac-202-im-lang", tep: HB, tu: 'if [ "$ma" != "202" ]; then', sang: "if false; then", ca: "collector trả 401" },
  { ten: "bo-qua-tin-trung", tep: SRV, tu: "tinTrung: duplicates }", sang: "tinTrung: 0 }", ca: "tinMoi 1, tinTrung 1" },
  { ten: "noi-mot-phan-van-beat", tep: HB, tu: "\n  beat_lan_thu\n", sang: "\n  beat_lan_thu\nelif [ \"${UP:-0}\" -gt 0 ]; then\n  beat_lan_thu\n", ca: "nối một phần" },
  { ten: "loi-mang-im-lang", tep: HB, tu: 'if [ "$ma" != "202" ]; then', sang: 'if [ "$ma" != "202" ] && [ "$ma" != "000" ]; then', ca: "máy chủ thu tắt" },
  { ten: "hong-khong-log", tep: LAN, tu: "console.warn(", sang: "String(", ca: "tệp khuôn lạ" },
  { ten: "in-khoa-vao-log", tep: HB, tu: 'echo "$TS beat lan-thu $ma" >> "$LOG"', sang: 'echo "$TS beat lan-thu $ma $khoa" >> "$LOG"', ca: "collector trả 401" },
];
const TEST = ["lan-thu.test.js", "lan-thu-server.test.js", "heartbeat-beat.test.js"];
function banChep(b) {
  const t = mkdtempSync(join(tmpdir(), "zc7-pha-"));
  for (const p of ["collector/src", "collector/scripts", "collector/tsconfig.json", "collector/package.json", "collector/docs/DATA-CONTRACT.md", "scripts/lib"]) cpSync(join(repo, p), join(t, p), { recursive: true });
  symlinkSync(join(repo, "collector/node_modules"), join(t, "collector/node_modules"));
  if (!b) return t;
  const f = join(t, b.tep), s = readFileSync(f, "utf8");
  if (s.split(b.tu).length !== 2) { rmSync(t, { recursive: true, force: true }); return null; }
  writeFileSync(f, s.replace(b.tu, () => b.sang));
  return t;
}
const chay = (lenh, doi, cwd) => new Promise((d) => execFile(lenh, doi, { cwd, encoding: "utf8", maxBuffer: 1 << 26 }, (e, o, r) => d({ ma: e ? (e.code ?? 1) : 0, out: `${o}${r}` })));
async function mot(b) {
  const t = banChep(b), ten = b?.ten ?? "bản thật";
  if (!t) return [false, `KHÔNG TÌM THẤY ĐÚNG MỘT CHỖ PHÁ ${ten}`];
  try {
    const c = join(t, "collector");
    const ts = await chay("npx", ["tsc", "-p", "tsconfig.json"], c);
    if (ts.ma) return [false, `KHÔNG BIÊN DỊCH ${ten}: ${ts.out.split("\n")[0]}`];
    mkdirSync(join(c, "dist/test/fixtures"), { recursive: true });
    const r = await chay("node", ["--test", "--test-reporter=spec", ...TEST.map((x) => `dist/test/${x}`)], c);
    const dc = await chay("node", [join(repo, "_acceptance/tin-hieu-lan-thu/probes/dau-cuoi.mjs"), "--goc", t], t);
    const xanh = Number(r.out.match(/ℹ pass (\d+)/u)?.[1] ?? 0);
    const cacDo = [...new Set(r.out.split("\n").map((l) => l.trim()).filter((l) => l.startsWith("✖ ") && !l.includes("failing tests")))].concat(dc.out.split("\n").filter((l) => l.startsWith("ĐỎ: ")));
    if (!b) return r.ma === 0 && dc.ma === 0 && xanh === 16 ? [true, "bản thật: 16/16 xanh, phép đầu-cuối xanh"] : [false, `BẢN THẬT ĐỎ (${xanh} xanh): ${cacDo[0] ?? r.out.slice(-300)}`];
    if (r.ma === 0 && dc.ma === 0) return [false, `SỐNG ${ten}: bản phá vẫn xanh hết`];
    return cacDo.some((l) => l.includes(b.ca)) ? [true, `BẮT ${ten}: đỏ đúng ca «${b.ca}»`] : [false, `ĐỎ SAI CA ${ten}: ${cacDo[0] ?? "?"}`];
  } finally { rmSync(t, { recursive: true, force: true }); }
}
const viec = [null, ...BAN], kq = [];
for (let k = 0; k < viec.length; k += 3) kq.push(...await Promise.all(viec.slice(k, k + 3).map(mot)));
for (const [, d] of kq) console.log(d);
const hong = kq.filter(([o]) => !o).length;
console.log(hong ? `DOT-BIEN ĐỎ (${hong})` : `DOT-BIEN OK (${BAN.length} bản phá)`);
process.exit(hong ? 1 : 0);
