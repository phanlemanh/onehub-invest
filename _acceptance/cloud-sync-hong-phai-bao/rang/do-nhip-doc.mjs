// HT27 — đo trên nhật ký THẬT: với nhịp mà nơi đọc gọi thước, bao nhiêu đợt đỏ và cặp lượt hỏng liền nhau không lần gọi nào thấy.
// Chỉ đọc, không DB, không webhook, chỉ in số và giờ.   node _acceptance/cloud-sync-hong-phai-bao/rang/do-nhip-doc.mjs --cuaso <bản>
// <bản> = luật cửa sổ 60 phút đã bỏ: git show ed7606884:scripts/check-freshness.mjs > scripts/.ht27-cuaso.mjs (xoá sau khi đo).
// Khoảng đỏ tính tới từng giây bằng chính xetCloudSync, xét lại ở mọi mốc trạng thái có thể đổi (giờ kết, giờ kết + 60 phút, giờ bắt đầu
// + 60 phút). «Nhịp n giây»: thử MỌI pha của lưới (mỗi giây một pha) và lấy pha tệ nhất, không chọn pha đẹp. «Giờ chạy thật»: các mốc job
// canh-bao-day đã chạy (nơi VH18 sẽ đọc thước).
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const { dungLuot, xetCloudSync } = await import(pathToFileURL(path.join(GOC, "scripts/check-freshness.mjs")).href);
const cuaSo = await import(pathToFileURL(path.resolve(process.argv[process.argv.indexOf("--cuaso") + 1])).href);
const chung = spawnSync("git", ["-C", GOC, "rev-parse", "--path-format=absolute", "--git-common-dir"], { encoding: "utf8" }).stdout.trim();
const LOG = path.join(path.dirname(chung), "pipeline/logs");
const text = readFileSync(path.join(LOG, "cloud-sync.log"), "utf8");
const dong = text.split("\n");
const dau = dong.findIndex((l) => l.startsWith("JOB STEP [cloud-sync] bước sync-cloud"));
const truoc = dong.slice(0, dau).findLastIndex((l) => l.startsWith("sync bắt đầu "));
// Lượt bị giết (1 lượt, 23/11) chỉ biết giờ job kế có dòng giờ, không biết lúc nó thôi «đang chạy»: bỏ giờ bắt đầu để không tính cả
// khoảng máy tắt (gần 9 giờ) là đỏ vì treo. Lượt ấy vẫn được đếm là hỏng.
const luot = dungLuot(dong.slice(truoc).join("\n"), null).filter((l) => l.ket).map((l) => (l.matKet ? { ...l, batDau: null } : l));
const GIO = 3600_000;
const cuoi = Math.max(...luot.map((l) => l.ket.getTime()));

const moc = [...new Set(luot.flatMap((l) => [l.ket.getTime(), l.ket.getTime() + GIO, ...(l.batDau ? [l.batDau.getTime() + GIO] : [])]))].sort((a, b) => a - b);
function khoangDo(laDo) {
  const ds = [];
  for (let i = 0; i < moc.length - 1; i++) {
    if (!laDo(moc[i])) continue;
    if (ds.length && ds.at(-1).den === moc[i]) ds.at(-1).den = moc[i + 1];
    else ds.push({ tu: moc[i], den: moc[i + 1] });
  }
  return ds;
}
const ketThuc = [...luot].sort((a, b) => a.ket - b.ket);
const LUAT = {
  "cửa sổ 60 phút": khoangDo((t) => cuaSo.xetCloudSync(luot, { now: new Date(t) }).status === "hong"),
  "giữ đỏ tới lượt tốt": khoangDo((t) => xetCloudSync(luot, { now: new Date(t) }).status === "hong"),
};
const cap = [];
for (let k = 1; k < ketThuc.length; k++) if (ketThuc[k].ma !== 0 && ketThuc[k - 1].ma !== 0) cap.push(ketThuc[k].ket.getTime());

// Lần gọi đầu tiên ≥ t ở lưới nhịp n giây, pha p.
const keTiep = (t, n, p) => Math.ceil((t - p) / n) * n + p;
const g = (t) => `${new Date(t).toISOString().slice(5, 19)}Z`;
const phut = (ms) => Math.round((ms / 60_000) * 10) / 10;
// Cặp được thấy = có lần gọi trong phần đỏ kể từ lúc lượt thứ hai kết thúc tới hết khoảng đỏ chứa nó.
const phanDo = (ds) => cap.map((t) => ds.find((d) => d.tu <= t && t < d.den)).map((d, i) => (d ? { tu: cap[i], den: d.den } : { tu: cap[i], den: cap[i] }));

console.log(`nhật ký ${g(ketThuc[0].ket)} → ${g(cuoi)}: ${luot.length} lượt đã kết thúc, ${cap.length} cặp lượt hỏng liền nhau`);
for (const [ten, ds] of Object.entries(LUAT)) {
  const dai = ds.map((d) => d.den - d.tu).sort((a, b) => a - b);
  console.log(`\nluật «${ten}»: ${ds.length} đợt đỏ, ${Math.round(dai.reduce((a, b) => a + b, 0) / 60_000)} phút đỏ, đợt ngắn nhất ${dai.slice(0, 6).map(phut).join(" · ")} phút, dài nhất ${phut(dai.at(-1))} phút`);
  const pc = phanDo(ds);
  console.log(`  phần đỏ ngắn nhất của một cặp: ${pc.map((d) => d.den - d.tu).sort((a, b) => a - b).slice(0, 6).map(phut).join(" · ")} phút`);
  for (const giay of [60, 300, 302, 322, 600, 900, 1800, 3600, 86400]) {
    const n = giay * 1000;
    let teDot = 0, teCap = 0, tongDot = 0, tongCap = 0;
    const buoc = giay > 3600 ? 60_000 : 1000;
    let pha = 0;
    for (let p = 0; p < n; p += buoc, pha++) {
      const lot = ds.filter((d) => keTiep(d.tu, n, p) >= d.den).length;
      const lc = pc.filter((d) => keTiep(d.tu, n, p) >= d.den).length;
      teDot = Math.max(teDot, lot); teCap = Math.max(teCap, lc); tongDot += lot; tongCap += lc;
    }
    console.log(`  nhịp ${giay} giây: đợt lọt tệ nhất ${teDot}/${ds.length} (trung bình ${(tongDot / pha).toFixed(1)}), cặp lọt tệ nhất ${teCap}/${cap.length} (trung bình ${(tongCap / pha).toFixed(1)})`);
  }
  const that = readFileSync(path.join(LOG, "canh-bao-day.log"), "utf8").split("\n").flatMap((l) => l.match(/^(\S+Z) canh-bao-boc: lượt xong/)?.[1] ?? []).map(Date.parse);
  const trong = (d) => d.tu >= that[0] && d.den <= that.at(-1);
  const coGoi = (d) => that.some((t) => t >= d.tu && t < d.den);
  const dT = ds.filter(trong), cT = pc.filter(trong);
  console.log(`  giờ chạy thật của canh-bao-day (${that.length} lượt, ${g(that[0])} → ${g(that.at(-1))}): đợt lọt ${dT.filter((d) => !coGoi(d)).length}/${dT.length}, cặp lọt ${cT.filter((d) => !coGoi(d)).length}/${cT.length}`);
}
const hd = LUAT["cửa sổ 60 phút"], gd = LUAT["giữ đỏ tới lượt tốt"];
const chong = (a, ds) => ds.some((b) => a.tu < b.den && b.tu < a.den);
console.log(`\nđợt chỉ «cửa sổ» có: ${hd.filter((d) => !chong(d, gd)).map((d) => `${g(d.tu)} ${phut(d.den - d.tu)}′`).join(", ") || 0} · đợt chỉ «giữ đỏ» có: ${gd.filter((d) => !chong(d, hd)).length}`);
console.log(`đợt «cửa sổ» dưới 10 phút: ${hd.filter((d) => d.den - d.tu < 600_000).map((d) => `${g(d.tu)} ${phut(d.den - d.tu)}′`).join(" · ") || "không"}`);
// Lúc «cửa sổ» thôi đỏ mà hai lượt xong gần nhất đều hỏng, tức sự cố chưa hết: đếm lần, phút, và số lần bộ VH1 sẽ đóng rồi mở lại issue
// (VH1 đóng sau hai lượt đọc liền không đỏ; thử mọi pha ở nhịp 302 giây).
const im = [];
for (const d of gd) {
  const trong = hd.filter((h) => h.tu < d.den && d.tu < h.den);
  let t = d.tu;
  for (const h of trong) {
    if (h.tu > t) im.push({ tu: t, den: h.tu });
    t = Math.max(t, h.den);
  }
  if (t < d.den) im.push({ tu: t, den: d.den, cuoi: true });
}
const giua = im.filter((x) => !x.cuoi);
const tongIm = im.reduce((a, x) => a + x.den - x.tu, 0);
const daiIm = im.map((x) => x.den - x.tu).sort((a, b) => a - b);
console.log(`«cửa sổ» nói ổn khi hai lượt xong gần nhất đều hỏng: ${im.length} lần (${giua.length} lần đỏ lại sau đó), ${Math.round(tongIm / 60_000)} phút, dài nhất ${phut(daiIm.at(-1))} phút`);
const N = 302_000;
let min = Infinity, max = 0;
for (let p = 0; p < N; p += 1000) {
  const dong2 = giua.filter((x) => keTiep(x.tu, N, p) + N < x.den).length;
  min = Math.min(min, dong2); max = Math.max(max, dong2);
}
console.log(`issue đóng rồi mở lại giữa cùng một sự cố, nhịp 302 giây: ${min}–${max} lần với «cửa sổ», 0 lần với «giữ đỏ» (${gd.length} sự cố)`);
// Đối chiếu độc lập: khoảng đỏ của thước = khoảng hai lượt xong gần nhất cùng hỏng, tính riêng không qua xetCloudSync.
const rieng = khoangDo((t) => {
  const xong = ketThuc.filter((l) => l.ket.getTime() <= t).slice(-2);
  return xong.length === 2 && xong.every((l) => l.ma !== 0);
});
console.log(`đối chiếu độc lập «giữ đỏ»: ${JSON.stringify(rieng) === JSON.stringify(gd) ? "khớp" : "LỆCH"} (${rieng.length} đợt)`);
console.log(`từng sự cố: ${gd.map((d) => `${g(d.tu)} ${phut(d.den - d.tu)}′`).join(" · ")}`);
// Cái giá của luật «giữ đỏ»: đếm thẳng bộ ba hỏng–tốt–hỏng, và các phút «cửa sổ» còn đỏ khi lượt xong gần nhất đã tốt.
const ba = ketThuc.filter((l, i) => i >= 2 && l.ma !== 0 && ketThuc[i - 1].ma === 0 && ketThuc[i - 2].ma !== 0).length;
const ba60 = ketThuc.filter((l, i) => i >= 2 && l.ma !== 0 && ketThuc[i - 1].ma === 0 && ketThuc[i - 2].ma !== 0 && l.ket - ketThuc[i - 2].ket < GIO);
console.log(`bộ ba hỏng–tốt–hỏng: ${ba}, trong đó hai lượt hỏng kết thúc cách nhau dưới 60 phút: ${ba60.length} (${ba60.map((l) => g(l.ket)).join(" · ")})`);
let sauTot = 0, xen = 0;
for (let i = 0; i < moc.length - 1; i++) {
  const t = moc[i];
  if (!hd.some((d) => d.tu <= t && t < d.den) || gd.some((d) => d.tu <= t && t < d.den)) continue;
  if (ketThuc.filter((l) => l.ket.getTime() <= t).at(-1).ma === 0) sauTot += moc[i + 1] - t;
  else xen += moc[i + 1] - t;
}
console.log(`phút chỉ «cửa sổ» đỏ: ${Math.round((sauTot + xen) / 60_000)}, gồm ${Math.round(sauTot / 60_000)} phút sau khi đã có lượt tốt và ${Math.round(xen / 60_000)} phút của hỏng–tốt–hỏng`);
console.log(`lượt hỏng dài từ 60 phút hay bị giết: ${luot.filter((l) => l.ma !== 0 && (l.matKet || (l.batDau && l.ket - l.batDau >= GIO))).length}`);
