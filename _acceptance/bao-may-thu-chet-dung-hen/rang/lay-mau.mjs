#!/usr/bin/env node
// lay-mau.mjs — HT114: dựng ba tệp mẫu thật cho test AC-5, AC-8. Chạy TAY, một lần, trên máy thu. CHỈ ĐỌC hai nhật ký (không
// DB) và danh sách lượt chạy công khai của dead-man.yml. Chỉ ghi giờ và chữ trong danh sách đóng: đuôi dòng heartbeat mang định
// danh tài khoản thu nên không bao giờ được chép; bước kiểm cuối ném trước khi ghi nếu có chuỗi lạ.
//   DM_LOG_HB=<nhật ký heartbeat> node _acceptance/bao-may-thu-chet-dung-hen/rang/lay-mau.mjs            — chỉ in số
//   DM_LOG_HB=<nhật ký heartbeat> node _acceptance/bao-may-thu-chet-dung-hen/rang/lay-mau.mjs --ghi      — ghi scripts/fixtures/dead-man-*-2912.json
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { parseLog } from "../../../pipeline/lib/ops-flow.mjs";

const GOC = path.join(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const chinh = path.dirname(execFileSync("git", ["-C", GOC, "rev-parse", "--path-format=absolute", "--git-common-dir"], { encoding: "utf8" }).trim());
const LOG_SYNC = process.env.DM_LOG_SYNC || path.join(chinh, "pipeline/logs/cloud-sync.log");
const LOG_HB = process.env.DM_LOG_HB; // nhật ký heartbeat S03 của máy thu, đường xem ở probes/phat-lai.mjs của VH4
if (!LOG_HB) throw new Error("thiếu DM_LOG_HB");
export const TU = new Date("2026-12-11T16:00:00Z");
export const TOI = new Date("2026-12-29T07:00:00Z");
const DUOC = new Set(["noi", "dut", "chua-ro", "schedule", "workflow_dispatch", "completed", "success", "failure", "cancelled", "skipped"]);
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z$/;

// Lần đẩy: cùng định nghĩa với phép phát lại của VH4 (giờ «sync bắt đầu» + tổng giây các bước tới hết push-ops-facts mã 0).
const day = [];
let batDau = null;
let giay = 0;
for (const l of readFileSync(LOG_SYNC, "utf8").split("\n")) {
  const m = l.match(/^sync bắt đầu (\S+Z)/);
  if (m) { batDau = new Date(m[1]); giay = 0; continue; }
  const b = l.match(/^JOB STEP \[cloud-sync\] bước (\S+) mã (\d+) giây (\d+)/);
  if (!batDau || !b) continue;
  giay += Number(b[3]);
  if (b[1] === "push-ops-facts" && b[2] === "0") day.push(new Date(batDau.getTime() + giay * 1000));
}
const dau = day.findLastIndex((d) => d <= TU);
const lanDay = day.slice(dau).filter((d) => d <= TOI);

// Trạng thái S03 mà mỗi lần đẩy mang lên: tính bằng hàm thật trên nhật ký cắt tới giờ đẩy; chỉ ghi lúc đổi.
const hb = readFileSync(LOG_HB, "utf8").split("\n").filter((l) => /^\d{4}-\d{2}-\d{2}T\S+Z heartbeat \S+ (up|DOWN)\b/.test(l));
const s03 = [];
for (const d of lanDay) {
  const chan = d.toISOString();
  const h = parseLog(`${hb.filter((l) => l.slice(0, 24) <= chan).slice(-4000).join("\n")}\n`, { now: d.getTime() }).health;
  const o = { lan_day: chan, s03: h.connected === true ? "noi" : h.connected === false ? "dut" : "chua-ro", dut_tu: h.downSince ? new Date(h.downSince).toISOString() : null };
  const c = s03.at(-1);
  if (!c || c.s03 !== o.s03 || c.dut_tu !== o.dut_tu) s03.push(o);
}

const luot = execFileSync("gh", ["api", "--paginate", "repos/phanlemanh/onehub-invest/actions/workflows/dead-man.yml/runs?per_page=100", "--jq", ".workflow_runs[] | {created_at, event, status, conclusion}"], { encoding: "utf8", maxBuffer: 1 << 26 })
  .trim().split("\n").map((l) => JSON.parse(l)).filter((r) => new Date(r.created_at) <= TOI);

const MAU = { "dead-man-lan-day-2912.json": lanDay.map((d) => d.toISOString()), "dead-man-s03-2912.json": s03, "dead-man-luot-chay-2912.json": luot };
const kiem = (v) => {
  if (v === null) return;
  if (typeof v === "string") { if (!ISO.test(v) && !DUOC.has(v)) throw new Error("mẫu có chuỗi ngoài danh sách đóng — không ghi"); return; }
  if (typeof v !== "object") throw new Error("mẫu có giá trị không phải chuỗi — không ghi");
  Object.values(v).forEach(kiem);
};
for (const [ten, v] of Object.entries(MAU)) {
  kiem(v);
  console.log(`${ten}: ${v.length} dòng`);
  if (process.argv.includes("--ghi")) writeFileSync(path.join(GOC, "scripts/fixtures", ten), `[\n${v.map((x) => `  ${JSON.stringify(x)}`).join(",\n")}\n]\n`);
}
