// ZC42: đọc bản thu danh sách và chi tiết S01 trên đĩa (chỉ đọc), in cho từng lượt nhiều trang: số căn và số căn mới trong 35 ngày.
// Dùng: node _acceptance/s01-quet-them-giua-tuan/do-can-moi.mjs [thư mục bản thu của thành phố]
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import { gunzipSync } from "node:zlib";

const kho = process.argv[2] ?? path.join(homedir(), "dev/onehub-invest/collector/snapshots/hanoi");
const CUA_SO = 35 * 864e5;
const ban = [];
for (const d of readdirSync(kho)) {
  const m = /^[a-z]+__[a-z]+-(discovery|listing)__(\d{4}-\d\d-\d\d)T(\d\d)(\d\d)(\d\d)(\d*)$/.exec(d);
  const moTa = path.join(kho, d, "manifest.json");
  if (!m || !existsSync(moTa)) continue;
  const at = Date.parse(`${m[2]}T${m[3]}:${m[4]}:${m[5]}.${m[6].padEnd(3, "0").slice(0, 3)}Z`);
  const t = JSON.parse(readFileSync(moTa, "utf8"));
  const ids = new Set();
  for (const f of (t.files ?? []).filter((x) => x.name.startsWith("items"))) {
    const b = readFileSync(path.join(kho, d, f.name));
    const v = JSON.parse(f.name.endsWith(".gz") ? gunzipSync(b) : b);
    for (const it of Array.isArray(v) ? v : v.items) ids.add(String(it.sourceId));
  }
  const trang = Number(/^(\d+) trang /.exec((t.coverage?.notes ?? []).find((n) => /^\d+ trang /.test(n)) ?? "")?.[1] ?? 0);
  ban.push({ at, ids, trang, danhSach: m[1] === "discovery" });
}
ban.sort((a, b) => a.at - b.at);
const thay = (toi, ke) => { const s = new Set(); for (const b of ban) if (b.at > toi - CUA_SO && (ke ? b.at <= toi : b.at < toi)) for (const i of b.ids) s.add(i); return s; };
const gioVn = new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", weekday: "long", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
for (const b of ban.filter((x) => x.danhSach && x.trang > 1).slice(-10)) {
  const cu = thay(b.at, false);
  console.log(`${gioVn.format(b.at)} · ${b.trang} trang · ${b.ids.size} căn · ${[...b.ids].filter((i) => !cu.has(i)).length} căn mới trong 35 ngày`);
}
console.log(`Căn thấy trong 35 ngày tính tới lúc này, trên đĩa (gồm bản chưa nạp vào DB): ${thay(Date.now(), true).size}`);
