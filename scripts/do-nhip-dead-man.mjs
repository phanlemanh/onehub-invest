#!/usr/bin/env node
// do-nhip-dead-man.mjs — HT114: đo nhịp thật của job dead-man. CHỈ ĐỌC danh sách lượt chạy của dead-man.yml bằng `gh api`.
// Khoảng cách chỉ tính trên lượt đã chạy xong và xanh: lượt hỏng, bị bỏ, bị huỷ không canh được gì nên đếm riêng.
//   node scripts/do-nhip-dead-man.mjs --tu 2026-12-30 [--den 2026-12-31]      ngày theo giờ VN, --den tính hết ngày ấy
//   node scripts/do-nhip-dead-man.mjs --tu 2026-12-30T02:00:00Z               hay giờ ISO; vắng --den là tới bây giờ
// Thoát 0 có bảng · 2 không đọc được, không có lượt nào trong khoảng, hay sai tham số (không in bảng).
import { spawnSync } from "node:child_process";

const DUONG = "repos/phanlemanh/onehub-invest/actions/workflows/dead-man.yml/runs";
const MOI_TRANG = 100;
const PHUT = 60000;
const NHIP_TOT = 20; // phút: nhịp khai 15′ cộng độ trễ gọi

const thoat = (ly) => {
  console.error(`do-nhip-dead-man: ${ly}`);
  process.exit(2);
};
const thamSo = (ten) => {
  const i = process.argv.indexOf(ten);
  return i < 0 ? undefined : (process.argv[i + 1] ?? "");
};
/** Ngày trơn là ngày giờ VN; `het` = lấy hết ngày ấy. */
function docGio(ten, het) {
  const v = thamSo(ten);
  const ngay = /^\d{4}-\d{2}-\d{2}$/.test(v ?? "");
  const d = new Date(ngay ? `${v}T00:00:00+07:00` : (v ?? ""));
  if (!Number.isFinite(d.getTime())) thoat(`${ten} phải là ngày 2026-12-30 hay giờ ISO`);
  return ngay && het ? new Date(+d + 1440 * PHUT) : d;
}

const tu = docGio("--tu", false);
const den = new Date(Math.min(Date.now(), thamSo("--den") === undefined ? Infinity : +docGio("--den", true)));
if (den <= tu) thoat("--den phải sau --tu, và --tu không ở tương lai");

// GitHub trả mới nhất trước: đọc từng trang, dừng ở trang đã lùi quá --tu, nên lịch sử dài không làm lệnh chậm dần.
let luot = [];
for (let p = 1; ; p++) {
  const r = spawnSync("gh", ["api", `${DUONG}?per_page=${MOI_TRANG}&page=${p}`], { encoding: "utf8", maxBuffer: 1 << 28, timeout: 60000 });
  if (r.error || r.status !== 0) thoat(`gh không đọc được danh sách lượt chạy: ${(r.error?.message ?? r.stderr ?? "").trim().slice(0, 300)}`);
  let trang;
  try {
    trang = JSON.parse(r.stdout).workflow_runs;
    if (!Array.isArray(trang)) throw new Error("thiếu workflow_runs");
    trang = trang.map((l) => ({ ...l, gio: new Date(l.created_at) }));
    if (trang.some((l) => !Number.isFinite(l.gio.getTime()))) throw new Error("created_at không phải giờ");
  } catch (e) {
    thoat(`trả lời của GitHub sai khuôn: ${e.message.slice(0, 200)}`);
  }
  luot.push(...trang);
  if (trang.length < MOI_TRANG || trang.at(-1).gio < tu) break;
}
// Lượt mới chen vào giữa hai lần đọc đẩy lượt cũ sang trang sau: bỏ bản lặp theo id.
luot = luot.filter((l, i) => l.id === undefined || luot.findIndex((x) => x.id === l.id) === i);
luot = luot.filter((l) => l.gio >= tu && l.gio < den).sort((a, b) => a.gio - b.gio);
if (luot.length === 0) thoat("không có lượt nào trong khoảng ngày này");

const xanh = luot.filter((l) => l.status === "completed" && l.conclusion === "success");
const vn = (d) => new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", dateStyle: "short", timeStyle: "short" }).format(d);
const so1 = (x) => x.toFixed(1).replace(".", ",");
const dai = (p) => (p === undefined ? "—" : p < 120 ? `${Math.round(p)} phút` : `${so1(p / 60)} giờ`);

function dong(nhan, ds) {
  const k = ds.slice(1).map((l, i) => (l.gio - ds[i].gio) / PHUT).sort((a, b) => a - b);
  const o = (q) => k[Math.max(0, Math.ceil(k.length * q) - 1)];
  const tot = k.length ? (100 * k.filter((x) => x <= NHIP_TOT).length) / k.length : 0;
  return [nhan, ds.length, dai(o(0.5)), dai(o(0.95)), dai(k.at(-1)), `${so1(tot)}%`].join(" | ");
}

console.log(`job dead-man, ${vn(tu)} → ${vn(den)} giờ VN, chỉ tính lượt chạy xong và xanh`);
console.log(`đường | lượt | khoảng giữa | p95 | dài nhất | không quá ${NHIP_TOT} phút`);
console.log(dong("mọi đường", xanh));
console.log(dong("bộ hẹn giờ hay gọi tay", xanh.filter((l) => l.event === "workflow_dispatch")));
console.log(dong("lịch GitHub", xanh.filter((l) => l.event === "schedule")));
const KHONG = { failure: "hỏng", skipped: "bị bỏ", cancelled: "bị huỷ" };
const dem = { hỏng: 0, "bị bỏ": 0, "bị huỷ": 0, "chưa xong": 0, khác: 0 };
for (const l of luot) if (!xanh.includes(l)) dem[l.status !== "completed" ? "chưa xong" : (KHONG[l.conclusion] ?? "khác")]++;
console.log(`không tính: ${Object.entries(dem).map(([t, n]) => `${t} ${n}`).join(" · ")}`);
console.log(`lượt xanh cuối cách lúc cuối của khoảng đo: ${xanh.length ? dai((den - xanh.at(-1).gio) / PHUT) : "không có lượt xanh nào"}`);
