#!/usr/bin/env node
// do-hinh-luot.mjs — BT33: đếm hình dạng lượt và khoảng nghỉ giữa các bước từ log thật của máy thu. Chỉ đọc log, không chạm DB.
// Chỉ in tên ngắn của lịch, số thứ tự bước và số đếm: tên bước, tên tác vụ có thể mang tên nguồn.
import { readFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { docLog } from "../../../pipeline/so-luot-chay/doc.mjs";
import { ganLuot } from "../../../pipeline/so-luot-chay/gom.mjs";
import { MUC } from "../../../pipeline/so-luot-chay/job-theo-lich.mjs";
import { docLich, giaiTen, logCua, tenThat } from "../../../pipeline/so-luot-chay/lich.mjs";

const GOC = process.argv[2] ?? path.join(os.homedir(), "dev/onehub-invest");
const lich = docLich(path.join(os.homedir(), "Library/LaunchAgents"));
const q = (ds, p) => (ds.length ? ds.toSorted((a, b) => a - b)[Math.min(ds.length - 1, Math.floor(ds.length * p))] : null);
const tom = (ds) => (ds.length ? `n ${ds.length} · min ${q(ds, 0)} · p50 ${q(ds, 0.5)} · p99 ${q(ds, 0.99)} · max ${q(ds, 1)}` : "không có");
console.log(`đo lúc ${new Date().toISOString()}`);
for (const khai of MUC) {
  const ten = khai.ten ?? khai.schedule;
  const log = logCua(khai, lich, GOC);
  const buf = readFileSync(log);
  const job = tenThat(buf, khai.job) ?? khai.job;
  const { rows, rejects } = docLog(buf, job);
  const thay = [...new Set(rows.map((r) => r.step))];
  const steps = giaiTen(khai.steps, thay);
  const oldSteps = khai.oldSteps && giaiTen(khai.oldSteps, thay);
  const shortForms = khai.shortForms?.map((d) => giaiTen(d, thay));
  const gom = ganLuot(rows, { cuoi: null, steps, daCo: new Set(), oldSteps, shortForms });
  const luot = [];
  for (const r of gom) {
    if (luot.at(-1)?.key !== r.runKey) luot.push({ key: r.runKey, ds: [] });
    luot.at(-1).ds.push(r);
  }
  const co = luot.filter((l) => l.ds[0].startedAt);
  console.log(`\n== ${ten}: ${rows.length} dòng (${rows.filter((r) => r.startedAt).length} có giờ), ${rejects.length} hỏng khuôn, ${luot.length} lượt, ${co.length} có giờ, bước ngoài khai ${gom.filter((r) => r.stepNo === null).length}`);
  const dem = (ds) => {
    const m = new Map();
    for (const l of ds) { const k = l.ds.map((r) => r.stepNo ?? "?").join(","); m.set(k, (m.get(k) ?? 0) + 1); }
    return [...m].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, n]) => `${n}×[${k}]`).join("  ");
  };
  console.log(`   dạng, mọi lượt: ${dem(luot)}`);
  console.log(`   dạng, lượt có giờ: ${dem(co)}`);
  const trong = new Map();
  const giua = [];
  for (let i = 0; i < co.length; i += 1) {
    const d = co[i].ds;
    for (let j = 1; j < d.length; j += 1) {
      const k = `${d[j - 1].stepNo ?? "?"}→${d[j].stepNo ?? "?"}`;
      if (!trong.has(k)) trong.set(k, []);
      trong.get(k).push((d[j].startedAt - d[j - 1].endedAt) / 1000);
    }
    if (i > 0) giua.push((d[0].startedAt - co[i - 1].ds.at(-1).endedAt) / 1000);
  }
  console.log(`   nghỉ trong lượt (giây): ${[...trong].map(([k, v]) => `${k}: max ${q(v, 1)} p50 ${q(v, 0.5)} n ${v.length}`).join(" | ") || "không có"}`);
  console.log(`   nghỉ giữa hai lượt (giây): ${tom(giua)} · dưới 60 giây ${giua.filter((x) => x < 60).length} · dưới 300 giây ${giua.filter((x) => x < 300).length}`);
  const buoc5 = co.filter((l) => l.ds.length > 4).map((l) => l.ds[4].seconds);
  if (khai.shortForms) {
    console.log(`   bước thứ năm chạy (giây): ${tom(buoc5)}`);
    const chu = buf.toString("utf8");
    const nd = (re) => (chu.match(re) ?? []).length;
    console.log(`   dòng «bước đo … bỏ trong lượt này»: ${nd(/^bước đo: .*bỏ trong lượt này$/gm)} · «bước phụ … bỏ trong lượt này»: ${nd(/^bước phụ: .*bỏ trong lượt này$/gm)}`);
    // Giả lượt nạp 15 phút một lần, lệch mọi pha phút: bao nhiêu phần lượt nạp thấy lượt mới nhất là dạng ngắn đã kết.
    const cuoi = co.at(-1).ds.at(-1).endedAt.getTime();
    const dau = co[0].ds[0].startedAt.getTime();
    const gomCo = co.flatMap((l) => l.ds);
    let [n, ngan1, ngan4, du, do_] = [0, 0, 0, 0, 0];
    for (let t = dau + 3600_000; t < cuoi; t += 60_000) {
      let c = null;
      for (let i = gomCo.length - 1; i >= 0; i -= 1) if (gomCo[i].endedAt <= t) { c = gomCo[i]; break; }
      n += 1;
      if (!c) continue;
      const day = gomCo.filter((r) => r.runKey === c.runKey && r.endedAt <= t).length;
      if (!c.endsRun) do_ += 1; else if (day === 1) ngan1 += 1; else if (day === 4) ngan4 += 1; else du += 1;
    }
    console.log(`   mỗi phút nhìn sổ (${n} phút): một bước đã kết ${ngan1} · bốn bước ${ngan4} · đủ chuỗi ${du} · dở ${do_}`);
  }
}
