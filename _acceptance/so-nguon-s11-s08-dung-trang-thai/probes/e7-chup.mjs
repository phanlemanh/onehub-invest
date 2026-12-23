#!/usr/bin/env node
// e7-chup.mjs <step1|step2> <thư mục ảnh> — ảnh E7 qua capture() của scripts/ui-capture-login.mjs (đăng nhập tài khoản thử, che và soát tầng A trước
// khi chụp); bước chụp đổi từ trọn trang sang đúng vùng. step1: khối [data-nguon-kho] 1440 px sáng. step2: thẻ S08 375 px tối.
// Chữ trên thẻ phải khớp .acceptance-runs/<hồ sơ>/e7-doi-chieu.md; lệch thoát 1. Cần DATABASE_URL (e7.sh đặt).
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { capture, evalResult } from "../../../scripts/ui-capture-login.mjs";

const GOC = path.resolve(import.meta.dirname, "../../..");
const RA = path.join(GOC, ".acceptance-runs/so-nguon-s11-s08-dung-trang-thai");
const BUOC = { step1: { size: "1440x900", scheme: "light", vung: "[data-nguon-kho]" }, step2: { size: "375x812", scheme: "dark", vung: '[data-nguon-kho-the="S08"]' } };
const ten = process.argv[2] ?? "";
if (!Object.hasOwn(BUOC, ten) || !process.argv[3] || !/\/oneinvest_ht11$/.test(process.env.DATABASE_URL ?? "")) { console.error("cách dùng: DATABASE_URL=…/oneinvest_ht11 e7-chup.mjs <step1|step2> <thư mục ảnh>"); process.exit(2); }
const { size, scheme, vung } = BUOC[ten];
const phien = `e7-${process.pid}`;
const cli = (args) => execFileSync("playwright-cli", [`-s=${phien}`, ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], timeout: 120_000 });
const node = (tep, ...d) => execFileSync("node", [path.join(GOC, tep), ...d], { cwd: GOC, stdio: "ignore", timeout: 120_000 });
const DOC = `() => { const chu = (e) => e ? e.innerText.replace(/\\s+/g, " ").trim() : null; const d = document.documentElement;
  const the = (m) => { const e = document.querySelector('[data-nguon-kho-the="' + m + '"]'); return { status: e?.dataset.status ?? null, chu: chu(e), canhBao: [...(e?.querySelectorAll("[data-canh-bao]") ?? [])].map((x) => x.dataset.canhBao) }; };
  return { S08: the("S08"), S07: the("S07"), hangS07: [...document.querySelectorAll("tr")].map(chu).filter((t) => /\\bS07\\b/.test(t ?? "")), scrollWidth: d.scrollWidth, clientWidth: d.clientWidth, dark: d.classList.contains("dark") }; }`;
let trang = null;
const anh = path.resolve(process.argv[3], `E7-${ten}.png`);
mkdirSync(path.dirname(anh), { recursive: true });
const ma = await capture({
  url: "http://localhost:3463/ops/collections", out: anh, env: { UI_CAPTURE_SIZE: size, UI_CAPTURE_SCHEME: scheme },
  run: (args) => {
    if (args[0] !== "screenshot") return cli(args);
    trang = evalResult(cli(["eval", DOC]));
    return cli(["run-code", `async (page) => { await page.locator(${JSON.stringify(vung)}).first().screenshot({ path: ${JSON.stringify(anh)} }); }`]);
  },
  ensureAccount: () => node("scripts/dev-ops-account.mjs"),
  readCred: () => JSON.parse(readFileSync(path.join(GOC, ".claude/ops-test-account.json"), "utf8")),
  tierANames: (dir) => { const f = path.join(dir, "names.json"); node("scripts/ui-standards/tier-a-names.mjs", "--out", f); return JSON.parse(readFileSync(f, "utf8")); },
});
if (ma !== 0 || !trang) process.exit(ma || 1);
writeFileSync(path.join(RA, `e7-${ten}.json`), `${JSON.stringify(trang, null, 1)}\n`);

const loi = [];
const kiem = (dat, loi_) => { if (!dat) loi.push(loi_); };
const hang = Object.fromEntries(readFileSync(path.join(RA, "e7-doi-chieu.md"), "utf8").split("\n").filter((l) => /^\| S0[78] /.test(l)).map((l) => { const o = l.split("|").slice(1, -1).map((x) => x.trim()); return [o[0], o]; }));
const gioVn = (iso) => new Date(Date.parse(iso) + 7 * 3.6e6).toISOString().slice(0, 16).replace("T", " ");
for (const m of ten === "step1" ? ["S08", "S07"] : ["S08"]) {
  const [, , nhan, luc, dong, , bienDong, tong] = hang[m] ?? [], chu = trang[m].chu ?? "";
  kiem(chu, `${m}: không có thẻ`);
  for (const [o, v] of [["lần thu", luc && gioVn(luc)], ["dòng", dong], ["biến động", bienDong?.match(/[\d.]+/)?.[0]], ["tổng", tong]]) kiem(v && chu.includes(v), `${m}: ${o} «${v}» không có trên thẻ`);
  kiem(m === "S08" ? trang.S08.status === (nhan === "đạt" ? "pass" : "fail") : trang.S07.status === "skip", `${m}: nhãn trạng thái ${trang[m].status}, mong «${nhan}»`);
}
kiem(!trang.S08.canhBao.includes("chua-khai-bang-nap") && !/chưa khai bảng nạp/.test(trang.S08.chu ?? ""), "S08: còn câu «chưa khai bảng nạp»");
if (ten === "step1") {
  kiem(/Tạm dừng/.test(trang.S07.chu ?? "") && /Không đo/.test(trang.S07.chu ?? ""), "S07: thẻ thiếu «Tạm dừng» hay «Không đo»");
  kiem(trang.hangS07.some((t) => /Tạm dừng/.test(t)), "bảng nguồn: hàng S07 không có nhãn «Tạm dừng»");
} else { kiem(trang.scrollWidth <= trang.clientWidth, `375 px tràn ngang: ${trang.scrollWidth} > ${trang.clientWidth}`); kiem(trang.dark, "trang không ở chế độ tối"); }
console.log(loi.length ? `E7 ${ten}: lệch ${loi.length}\n- ${loi.join("\n- ")}` : `E7 ${ten}: khớp bảng đối chiếu, bề ngang ${trang.scrollWidth}/${trang.clientWidth}`);
process.exit(loi.length ? 1 : 0);
