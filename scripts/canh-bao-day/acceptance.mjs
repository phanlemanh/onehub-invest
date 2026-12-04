#!/usr/bin/env node
/**
 * Harness nghiệm thu VH1 `canh-bao-day-toi-nguoi` — phát lại BẢN CHÉP log thật của máy thu với đồng hồ giả, `gh` giả.
 *
 *   node scripts/canh-bao-day/acceptance.mjs su-co-1311 [--pha-thu]   # AC-7: sự cố S03 đứt 13–14/11
 *   node scripts/canh-bao-day/acceptance.mjs tuan-khoe  [--pha-thu]   # AC-8: 7 ngày gần nhất của log
 *
 * AN TOÀN: chỉ ĐỌC log thật (băm trước/sau phải bằng nhau); bản chép (đã lọc đúng các dòng bộ đẩy đọc) nằm trong thư mục
 * tạm; `gh` giả đứng ở đường tuyệt đối, ghi sổ lời gọi + giữ sổ issue — không gọi GitHub thật, không Zalo/OpenClaw.
 * Giới hạn có tên: tệp cờ của quá khứ không còn → luật hồi chỉ dùng vế log; dòng JOB FAIL không có giờ → không phát lại;
 * không có bảng ai_calls của quá khứ → model-hong không phát lại.
 *
 * Thoát: 0 đạt · 1 hỏng (gọi tên điều kiện) · 2 không có log cần thiết trên máy này.
 */
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { chayLuot } from "../canh-bao-day.mjs";
import { KHUON_AUTH_FAIL } from "../lib/canh-bao/dieu-kien.mjs";
import { NGUON_MAC_DINH } from "../lib/canh-bao/doc-nguon.mjs";
import { docGoiTin } from "../lib/canh-bao/gui.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const [che, ...co] = process.argv.slice(2);
const phaThu = co.includes("--pha-thu");
if (!["su-co-1311", "tuan-khoe", "ngay-2311"].includes(che)) {
  console.error("dùng: acceptance.mjs su-co-1311|tuan-khoe [--pha-thu]");
  process.exit(2);
}

const goc = process.env.CANH_BAO_GOC_LOG ?? path.resolve(ROOT, "../../.."); // worktree → checkout chính (nơi launchd ghi log)
const gocLog = existsSync(path.join(goc, "pipeline/logs")) ? goc : ROOT;
const that = NGUON_MAC_DINH(gocLog, os.homedir());
// Dịch vụ nền vẫn ghi THÊM vào log trong lúc phát lại — so băm phần byte đã có lúc bắt đầu (chứng harness không sửa gì).
const bam = (t, n) => createHash("sha256").update(readFileSync(t).subarray(0, n)).digest("hex");
const tepThat = [that.heartbeat, that.alerts, that.watchdog, that.cloudSync, ...that.jobLogs].filter((t) => existsSync(t));
const bamTruoc = new Map(tepThat.map((t) => { const n = readFileSync(t).length; return [t, { n, h: bam(t, n) }]; }));
if (!existsSync(that.heartbeat)) {
  console.error(`không có log heartbeat trên máy này (${path.basename(that.heartbeat)})`);
  process.exit(2);
}

const docDong = (t) => (existsSync(t) ? readFileSync(t, "utf8").split("\n") : []);
const RE_TS = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2}))/;
const luc = (l) => {
  const m = l.match(RE_TS);
  return m ? new Date(m[1]) : null;
};

// --------------------------------------------------------------- khoảng phát lại
const hbDong = docDong(that.heartbeat).filter((l) => / heartbeat zalouser (up|DOWN)\b/.test(l));
let tu, den;
if (che === "su-co-1311") {
  tu = new Date("2026-11-13T00:00:00Z");
  den = new Date("2026-11-14T12:00:00Z");
  if (!hbDong.some((l) => l.startsWith("2026-11-13"))) {
    console.error("không có log 13/11 trên máy này");
    process.exit(2);
  }
} else if (che === "ngay-2311") {
  // Ngày chuyển máy thu — sự cố thật, đếm riêng làm bằng chứng báo đúng (AC-8, Mạnh 30/11 «Câu 2: A»).
  tu = new Date("2026-11-23T00:00:00Z");
  den = new Date("2026-11-24T00:00:00Z");
} else {
  // Tuần không có sự cố thật đã ghi sổ: 24/11 00:00Z → 30/11 (Mạnh 30/11 «Câu 2: A»; lời cũ «7 ngày gần nhất»).
  const cuoi = luc(hbDong.at(-1));
  tu = new Date("2026-11-24T00:00:00Z");
  den = new Date(Math.min(Math.floor(cuoi.getTime() / 300000) * 300000, Date.parse("2026-12-01T00:00:00Z")));
}
const trong = (d) => d && d >= new Date(tu.getTime() - 24 * 3600 * 1000) && d <= den;

// --------------------------------------------------------------- bản chép đã lọc
const D = mkdtempSync(path.join(os.tmpdir(), "vh1-phat-lai-"));
const gocTam = path.join(D, "goc");
mkdirSync(path.join(gocTam, "pipeline/logs"), { recursive: true });
const nguon = {
  heartbeat: path.join(D, "pipe.log"),
  alerts: path.join(gocTam, "pipeline/logs/zalo-watchdog-alerts.log"),
  songState: null,
  watchdog: path.join(gocTam, "pipeline/logs/zalo-watchdog.log"),
  cloudSync: path.join(gocTam, "pipeline/logs/cloud-sync.log"),
  jobLogs: [path.join(gocTam, "pipeline/logs/auth-fail.log")],
};
writeFileSync(nguon.heartbeat, `${hbDong.filter((l) => trong(luc(l))).join("\n")}\n`);
writeFileSync(nguon.alerts, `${docDong(that.alerts).filter((l) => /WARN (S03-SỐNG \[[abcd]\]|: Postgres :5433)/.test(l) && trong(luc(l))).join("\n")}\n`);
writeFileSync(nguon.watchdog, `${docDong(that.watchdog).filter((l) => / ok — /.test(l) && trong(luc(l))).join("\n")}\n`);
{
  const ra = [];
  let giu = false;
  for (const l of docDong(that.cloudSync)) {
    const m = l.match(/^sync bắt đầu (\S+)/);
    if (m) {
      giu = trong(new Date(m[1]));
      if (giu) ra.push(l);
    } else if (giu && /^JOB STEP \[cloud-sync\] bước /.test(l)) ra.push(l);
  }
  writeFileSync(nguon.cloudSync, `${ra.join("\n")}\n`);
}
{
  const ra = [];
  for (const t of that.jobLogs) for (const l of docDong(t)) {
    const m = l.match(KHUON_AUTH_FAIL);
    if (m && trong(new Date(m[2]))) ra.push(m[0]);
  }
  writeFileSync(nguon.jobLogs[0], `${ra.join("\n")}\n`);
}

// --------------------------------------------------------------- gh giả (sh nhanh cho lời đọc, node cho dispatch)
writeFileSync(path.join(D, "gh.cjs"), `const fs=require("fs"),p=require("path");const D=${JSON.stringify(D)};
const argv=process.argv.slice(2);let stdin="";try{stdin=fs.readFileSync(0,"utf8")}catch{}
fs.appendFileSync(p.join(D,"goi.log"),JSON.stringify({argv,stdin})+"\\n");
const I=p.join(D,"issues.json");const is=fs.existsSync(I)?JSON.parse(fs.readFileSync(I,"utf8")):[];
const g=JSON.parse(stdin).client_payload;if(g.viec==="mo")is.push({khoa:g.khoa,body:g.than,open:true});
if(g.viec==="dong")for(const i of is)if(i.khoa===g.khoa)i.open=false;
fs.writeFileSync(I,JSON.stringify(is));fs.writeFileSync(p.join(D,"open.json"),JSON.stringify(is.filter(i=>i.open).map(i=>({body:i.body}))));`);
const gh = path.join(D, "gh");
writeFileSync(gh, `#!/bin/sh\ncase "$1 $2" in\n"repo view") echo true ;;\n"issue list") cat "${D}/open.json" 2>/dev/null || echo '[]' ;;\napi*) exec node "${D}/gh.cjs" "$@" ;;\n*) echo "gh gia: lenh la $*" >&2; exit 9 ;;\nesac\n`);
chmodSync(gh, 0o755);

// --------------------------------------------------------------- phát lại
const su = [];
const tt = path.join(D, "trang-thai.json");
const phaKieu = phaThu ? (che === "su-co-1311" ? "chi-heartbeat" : "bo-khu-trung") : null;
for (let t = tu.getTime(); t <= den.getTime(); t += 300000) {
  const bayGio = new Date(t);
  const r = await chayLuot({ goc: gocTam, home: D, bayGio, nguon, ghBin: gh, trangThai: tt, docAiCalls: null, phaThu: phaKieu });
  if (r.ma !== 0) {
    console.log(`lượt ${bayGio.toISOString()} thoát ${r.ma}: ${r.dong.filter((l) => !l.startsWith("WARN")).join(" | ")}`);
    process.exit(1);
  }
  for (const l of r.dong) {
    const m = l.match(/^gửi: (mo|nhac|dong) (\S+)$/);
    if (m) su.push({ viec: m[1], khoa: m[2], luc: bayGio });
  }
}
const goiLog = docDong(path.join(D, "goi.log")).filter(Boolean).map((l) => JSON.parse(l));
for (const g of goiLog) docGoiTin(g.stdin); // mọi gói tin phải đọc lại được bằng bộ đọc mẫu

const hm = (d) => d.toISOString().replace(".000", "");
const upTrong = hbDong.filter((l) => / up /.test(l) && luc(l) >= tu && luc(l) <= den);
const lyDoDong = (khoa, d) => {
  if (khoa !== "s03") return "luật hồi của điều kiện";
  const up = hbDong.filter((l) => / up /.test(l) && luc(l) <= d).at(-1);
  return up ? `dòng heartbeat «${up.slice(0, 60)}»` : "không thấy dòng up";
};
for (const s of su) console.log(`${s.viec === "mo" ? "mở" : s.viec === "nhac" ? "nhắc" : "đóng"} ${s.khoa} lúc ${hm(s.luc)}${s.viec === "dong" ? ` — luật hồi thoả bởi: ${lyDoDong(s.khoa, s.luc)}` : ""}`);
const soIssue = su.filter((s) => s.viec === "mo").length;
console.log(`tổng issue: ${soIssue}`);

const hong = [];
if ([...bamTruoc].some(([t, { n, h }]) => !existsSync(t) || readFileSync(t).length < n || bam(t, n) !== h)) hong.push("tệp log gốc đổi băm");
else console.log("băm log gốc không đổi");

if (che === "su-co-1311") {
  console.log(`dòng up trong khoảng: ${upTrong.length} (đầu: ${upTrong[0]?.slice(0, 24) ?? "—"})`);
  const mo = su.filter((s) => s.khoa === "s03" && s.viec === "mo");
  console.log(`issue khoá s03: ${mo.length}`);
  const roi = new Date("2026-11-13T00:54:00Z");
  if (!mo.length) hong.push("không mở s03");
  else if (mo[0].luc.getTime() - roi.getTime() > 35 * 60000) hong.push(`≤ 35′: mở s03 lúc ${hm(mo[0].luc)}, ${Math.round((mo[0].luc - roi) / 60000)}′ sau lúc rơi`);
  if (mo.length !== 1) hong.push(`đúng 1 issue khoá s03: thấy ${mo.length}`);
  const dong = su.find((s) => s.khoa === "s03" && s.viec === "dong");
  if (!dong) hong.push("không đóng s03 sau khi kênh hồi");
  if (mo.length && dong) {
    // Quan hệ, không chỉ có mặt: nhắc thứ k đúng ở lượt đầu ≥ mở + k·6 giờ; đóng đúng ở lượt THỨ HAI liên tiếp mà luật hồi
    // thoả — tính độc lập từ log: dòng up đầu tiên sau mọi dòng DOWN/L6 của sự cố, lượt đầu ≥ dòng ấy là lượt hồi một.
    const nhac = su.filter((s) => s.khoa === "s03" && s.viec === "nhac");
    const nhacCan = [];
    for (let k = 1; mo[0].luc.getTime() + k * 6 * 3600e3 < dong.luc.getTime(); k++) nhacCan.push(mo[0].luc.getTime() + k * 6 * 3600e3);
    const thay = nhac.map((x) => x.luc.getTime());
    if (thay.length !== nhacCan.length || thay.some((t, i) => t !== nhacCan[i])) {
      hong.push(`nhắc mỗi 6 giờ: thấy [${thay.map((t) => hm(new Date(t))).join(", ")}], cần [${nhacCan.map((t) => hm(new Date(t))).join(", ")}]`);
    }
    const dau = (re) => docDong(nguon.alerts).concat(docDong(nguon.heartbeat)).filter((l) => re.test(l)).map(luc).filter((d) => d && d >= tu && d <= den);
    const doCuoi = Math.max(...dau(/ heartbeat zalouser DOWN\b| WARN S03-SỐNG \[[abd]\]/).map((d) => d.getTime()));
    const upDau = dau(/ heartbeat zalouser up\b/).map((d) => d.getTime()).filter((t) => t > doCuoi).sort((a, b) => a - b)[0];
    if (!upDau) hong.push("không tìm được dòng up sau sự cố để tính giờ đóng");
    else {
      const luotHoi1 = Math.ceil(upDau / 300000) * 300000;
      const dongCan = luotHoi1 + 300000;
      console.log(`giờ đóng tính từ log: dòng up ${hm(new Date(upDau))} → lượt hồi một ${hm(new Date(luotHoi1))} → đóng ${hm(new Date(dongCan))}`);
      if (dong.luc.getTime() !== dongCan) hong.push(`đóng ở lượt thứ hai luật hồi thoả: đóng ${hm(dong.luc)}, cần ${hm(new Date(dongCan))}`);
    }
  }
  for (const s of su.filter((x) => x.viec === "mo" && x.khoa !== "s03")) console.log(`issue khác: ${s.khoa} mở lúc ${hm(s.luc)}`);
} else if (che === "tuan-khoe") {
  const ngay = spawnSync(process.execPath, [fileURLToPath(import.meta.url), "ngay-2311"], { encoding: "utf8" });
  const n2311 = (ngay.stdout.match(/^tổng issue: (\d+)$/m) ?? [])[1];
  console.log(`ngày 23/11 (bằng chứng báo đúng): ${n2311 ?? "không đếm được"} issue`);
  if (soIssue > 5) hong.push(`≤ 5: tổng issue ${soIssue}`);
  const af = readFileSync(nguon.jobLogs[0], "utf8").split("\n").map((l) => l.match(KHUON_AUTH_FAIL)).filter((m) => m && m[1] === "S02" && new Date(m[2]) >= tu);
  if (af.length) {
    const dau = new Date(af[0][2]);
    const moAf = su.find((s) => s.khoa === "auth-fail-S02" && s.viec === "mo");
    if (!moAf) hong.push("không mở auth-fail-S02 dù có dòng AUTH FAIL [S02] trong khoảng");
    else if (moAf.luc - dau > 10 * 60000 && moAf.luc > tu.getTime() + 300000) hong.push(`auth-fail-S02 mở trễ: ${hm(moAf.luc)}`);
    else console.log(`mở auth-fail-S02 lúc ${hm(moAf.luc)} (dòng đầu ${hm(dau)})`);
  } else hong.push("không có dòng AUTH FAIL [S02] nào trong khoảng — phép đo auth-fail không đo gì (đối chứng dương hỏng)");
}

console.log(hong.length ? `KẾT: hỏng — ${hong.join(" · ")}` : "KẾT: đạt");
process.exit(hong.length ? 1 : 0);
