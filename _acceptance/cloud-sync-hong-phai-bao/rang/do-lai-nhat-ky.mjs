// HT27 — đo lại trên nhật ký THẬT: thước đồng bộ cloud báo bao nhiêu đợt dưới ba đời luật.
// Chỉ đọc, không DB, không webhook, chỉ in số và giờ (không in dòng nhật ký — có thể chứa tên nguồn thật).
//   node _acceptance/cloud-sync-hong-phai-bao/rang/do-lai-nhat-ky.mjs --cu <bản 1> --cuaso <bản 2>
// Bản 1: git show c95461988:scripts/check-freshness.mjs > scripts/.ht27-cu.mjs · bản 2: git show ed7606884:scripts/check-freshness.mjs >
// scripts/.ht27-cuaso.mjs (xoá cả hai sau khi đo).
// Cách đo: mỗi phút từ dòng JOB STEP đầu tiên tới dòng cuối, đưa cho thước đúng phần nhật ký đã in tới phút ấy. Dòng không có giờ của
// lượt chết sớm lấy giờ «sync bắt đầu» kế tiếp. Mỗi phút đưa 400 dòng cấu trúc cuối (dư cho chuỗi hỏng dài nhất).
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const cuTep = process.argv[process.argv.indexOf("--cu") + 1];
const cuaSoTep = process.argv[process.argv.indexOf("--cuaso") + 1];
const moi = await import(pathToFileURL(path.join(GOC, "scripts/check-freshness.mjs")).href);
const cu = await import(pathToFileURL(path.resolve(cuTep)).href);
const cuaSo = await import(pathToFileURL(path.resolve(cuaSoTep)).href);
const chung = spawnSync("git", ["-C", GOC, "rev-parse", "--path-format=absolute", "--git-common-dir"], { encoding: "utf8" }).stdout.trim();
const text = readFileSync(path.join(path.dirname(chung), "pipeline/logs/cloud-sync.log"), "utf8");

const RE = /^(sync bắt đầu |JOB STEP \[cloud-sync\] bước (?:sync-cloud|ha-bung-het-han) |bước phụ: chạy lúc )/;
let dong = text.split("\n").filter((l) => RE.test(l));
dong = dong.slice(dong.findIndex((l) => l.startsWith("JOB STEP [cloud-sync] bước sync-cloud")) - 1);
const su = dong.map((l) => ({ l, t: null }));
let bd = null;
for (const s of su) {
  if (s.l.startsWith("sync bắt đầu ")) s.t = bd = Date.parse(s.l.slice(13).trim());
  else if (s.l.includes("bước sync-cloud ") && bd !== null) {
    const g = Number(s.l.match(/ giây (\d+)/)[1]);
    s.t = bd + g * 1000;
    bd = null;
  }
}
let ke = su.at(-1).t ?? Date.now();
for (const s of su.toReversed()) {
  if (s.t === null) s.t = ke;
  else ke = s.t;
}
for (let i = 1; i < su.length; i++) su[i].t = Math.max(su[i].t, su[i - 1].t);

const PHUT = 60_000;
const t0 = Math.ceil(su[0].t / PHUT) * PHUT;
const t1 = su.at(-1).t;
const dem = { cu: { dot: [], phut: 0 }, moi: { dot: [], phut: 0 }, cuaso: { dot: [], phut: 0 } };
const TEN = { cu: "đầu (cửa sổ, giờ bắt đầu)", cuaso: "cửa sổ (giờ kết thúc)", moi: "mới (giữ đỏ tới lượt tốt)" };
let i = 0;
const truoc = { cu: false, moi: false, cuaso: false };
let themPhut = 0;
let botPhut = 0;
for (let t = t0; t <= t1; t += PHUT) {
  while (i < su.length && su[i].t <= t) i++;
  const doan = su.slice(Math.max(0, i - 400), i);
  const chu = doan.map((s) => s.l).join("\n");
  const mtime = new Date(doan.at(-1).t);
  const now = new Date(t);
  const kq = {};
  for (const [ten, mod] of [["cu", cu], ["cuaso", cuaSo], ["moi", moi]]) {
    const r = mod.xetCloudSync(mod.dungLuot(chu, mtime), { now });
    kq[ten] = r.status === "hong";
    if (kq[ten]) {
      dem[ten].phut++;
      if (!truoc[ten]) dem[ten].dot.push({ tu: t, den: t, treo: false });
      const d = dem[ten].dot.at(-1);
      d.den = t;
      if (r.treo) d.treo = true;
    }
    truoc[ten] = kq[ten];
  }
  if (kq.moi && !kq.cuaso) themPhut++;
  if (kq.cuaso && !kq.moi) botPhut++;
}

const luot = moi.dungLuot(dong.join("\n"), new Date(t1)).filter((l) => l.ket);
const hong = luot.filter((l) => l.ma !== 0);
console.log(`nhật ký từ ${new Date(t0).toISOString()} tới ${new Date(t1).toISOString()}: ${luot.length} lượt, ${hong.length} hỏng (${luot.filter((l) => l.chetSom).length} chết sớm, ${luot.filter((l) => l.matKet).length} mất dòng kết)`);
const ngay = (d) => new Set(d.map((x) => new Date(x.tu).toISOString().slice(0, 10))).size;
for (const ten of ["cu", "cuaso", "moi"]) console.log(`luật ${TEN[ten]}: ${dem[ten].dot.length} đợt báo, ${ngay(dem[ten].dot)} ngày, ${dem[ten].phut} phút đỏ`);
console.log(`phút chỉ luật mới đỏ: ${themPhut} · phút chỉ luật cửa sổ đỏ: ${botPhut}`);

const chong = (a, ds) => ds.some((b) => a.tu <= b.den + PHUT && b.tu <= a.den + PHUT);
const gio = (d) => `${new Date(d.tu).toISOString().slice(0, 16)}Z → ${new Date(d.den).toISOString().slice(11, 16)}Z${d.treo ? " (treo)" : ""}`;
const them = dem.moi.dot.filter((d) => !chong(d, dem.cuaso.dot));
const mat = dem.cuaso.dot.filter((d) => !chong(d, dem.moi.dot));
console.log(`đợt luật mới không chạm đợt cửa sổ nào (${them.length}): ${them.map(gio).join(" · ") || "không"}`);
console.log(`đợt cửa sổ mà luật mới không đỏ (${mat.length}): ${mat.map(gio).join(" · ") || "không"}`);
console.log(`đợt có lượt treo (${dem.moi.dot.filter((d) => d.treo).length}): ${dem.moi.dot.filter((d) => d.treo).map(gio).join(" · ") || "không"}`);

// Cặp lượt hỏng LIỀN NHAU không bao giờ được báo = không phút đỏ nào trong 60 phút sau khi lượt thứ hai kết thúc.
for (const ten of ["cu", "cuaso", "moi"]) {
  let cap = 0;
  const sot = [];
  for (let k = 1; k < luot.length; k++) {
    if (luot[k].ma === 0 || luot[k - 1].ma === 0) continue;
    cap++;
    const a = luot[k].ket.getTime();
    if (!dem[ten].dot.some((d) => d.tu <= a + 60 * PHUT && d.den >= a)) sot.push(`${luot[k - 1].ket.toISOString().slice(0, 16)}Z, ${luot[k].ket.toISOString().slice(11, 16)}Z`);
  }
  console.log(`luật ${TEN[ten]}: ${cap} cặp lượt hỏng liền nhau, ${sot.length} cặp không được báo${sot.length ? ` — kết thúc ${sot.join(" · ")}` : ""}`);
}
// Báo thừa = phút đỏ (không vì lượt treo) mà hai lượt đã xong gần nhất không cùng hỏng, xét lại độc lập với hàm của thước.
const xepKet = [...luot].sort((a, b) => a.ket - b.ket);
const thua = dem.moi.dot.filter((d) => !d.treo && xepKet.filter((l) => l.ket.getTime() <= d.tu + PHUT).slice(-2).some((l) => l.ma === 0));
console.log(`đợt luật mới mở khi hai lượt xong gần nhất không cùng hỏng: ${thua.length}${thua.length ? ` — ${thua.map(gio).join(" · ")}` : ""}`);
