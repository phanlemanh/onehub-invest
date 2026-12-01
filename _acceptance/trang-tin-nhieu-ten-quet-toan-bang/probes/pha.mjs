#!/usr/bin/env node
// pha.mjs — PB22 AC-3 (eval E3): bản chép app/ ở thư mục tạm, chạy tests/trang-tin-nhieu-ten.test.tsx ở ba ô, mỗi ô một DB thử
// riêng (db/db-thu.sh --chay): goc (xanh); sai-trang-tin (trang tin chỉ đếm tên trên chính tin) → «PB22 nhiều tên đổi kết quả:
// trang-tin·nhieu-ten», không dòng so-sanh·nhieu-ten; sai-so-sanh (tin so sánh chỉ đếm tên trên các tin của khoa) → «… so-sanh·nhieu-ten»,
// không dòng trang-tin·nhieu-ten. Cây nguồn app/ không đổi sau probe.
import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { dungCay, ROOT, trangThaiCay } from "./_cay.mjs";

const truocCay = trangThaiCay();
const TT = `AND seller_ref IN (SELECT seller_ref FROM sale_offers WHERE offer_id = $1)`;
const SS = `AND seller_ref = ANY (ARRAY(SELECT seller_ref FROM khoa))`;
const O = [
  { o: "goc" },
  { o: "sai-trang-tin", a: TT, b: "AND offer_id = $1", co: "trang-tin·nhieu-ten", khong: "so-sanh·nhieu-ten" },
  { o: "sai-so-sanh", a: SS, b: "AND offer_id IN (SELECT offer_id FROM khoa)", co: "so-sanh·nhieu-ten", khong: "trang-tin·nhieu-ten" },
];
const env = { ...process.env };
delete env.DATABASE_URL;
let sai = "", ma = 0;
for (const o of O) {
  let cay;
  try {
    cay = dungCay(null, o.a ? (app) => {
      const f = path.join(app, "src", "lib", "offers-public.ts");
      const s = readFileSync(f, "utf8");
      if (s.split(o.a).length !== 2) throw new Error(`pha: không cấy được ${o.o}`);
      writeFileSync(f, s.replace(o.a, o.b));
    } : undefined);
  } catch (e) { console.log(e.message); sai = o.o; ma = 2; break; }
  try {
    const r = spawnSync("bash", [path.join(ROOT, "db", "db-thu.sh"), `oneinvest_suite_pb22${o.o.replace(/-/g, "")}`, "--chay", "sh", "-c",
      `cd '${cay.app}' && ONEHUB_SUITE_CHUNG=1 node --import tsx --test --test-reporter=spec --test-concurrency=1 tests/trang-tin-nhieu-ten.test.tsx`],
      { cwd: ROOT, env, encoding: "utf8", maxBuffer: 64 << 20 });
    const ra = `${r.stdout ?? ""}\n${r.stderr ?? ""}`;
    const dong = { o: o.o, rc: r.status };
    let dat;
    if (!o.a) dat = r.status === 0 && /✔ PB22-AC-2/.test(ra);
    else {
      dong.co = ra.includes(`PB22 nhiều tên đổi kết quả: ${o.co}`);
      dong.khong_lan = !ra.includes(`PB22 nhiều tên đổi kết quả: ${o.khong}`);
      dat = r.status !== 0 && dong.co && dong.khong_lan;
    }
    dong.dat = dat;
    console.log(JSON.stringify(dong));
    if (!dat) { console.log(ra.split("\n").filter((l) => /PB22|✖|✔|ℹ (pass|fail)/.test(l)).slice(0, 20).join("\n")); sai = o.o; ma = 1; }
  } finally { cay.don(); }
  if (sai) break;
}
if (trangThaiCay() !== truocCay) { console.log("pha: probe để tạo phẩm trong cây app/"); ma = ma || 1; sai = sai || "cay-nguon"; }
if (sai) { console.log(`pha: ô ${sai} sai`); process.exitCode = ma; } else console.log(`pha: đủ ${O.length} ô; cây nguồn app/ không đổi`);
