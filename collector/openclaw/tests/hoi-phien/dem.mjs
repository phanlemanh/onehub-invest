// dem.mjs (VHZ3) — đọc kết quả hai bản và phán: bản trước vòng phải đỏ đúng câu ở mọi ca, bản đã vá phải xanh, số lần đăng nhập trong trần.
import { existsSync, readFileSync } from "node:fs";
const [, , cheDo, tam, va] = process.argv;
const CAU = "VHZ3-AC-1 kênh nằm chết sau khi hết lỗi";
const doc = (ban) => {
  const r = JSON.parse(readFileSync(`${tam}/${ban}.json`, "utf8"));
  const ca = r.testResults.flatMap((t) => t.assertionResults).map((a) => ({ nhom: a.ancestorTitles[0], ten: a.title, dat: a.status === "passed", loi: (a.failureMessages ?? []).join("\n") }));
  if (!ca.length) throw new Error(`bản ${ban}: 0 ca\n${readFileSync(`${tam}/${ban}.json.log`, "utf8").slice(-1500)}`);
  const so = new Map(existsSync(`${tam}/${ban}.jsonl`) ? readFileSync(`${tam}/${ban}.jsonl`, "utf8").trim().split("\n").map((d) => JSON.parse(d)).map((d) => [d.ten, d]) : []);
  return { ca, so };
};
const loi = [];
const nhom = (b, n, so) => {
  const c = b.ca.filter((x) => x.nhom === n);
  if (c.length !== so) loi.push(`VHZ3 khung: nhóm ${n} có ${c.length} ca, cần ${so}`);
  return c;
};
const dau = (s) => s.split("\n")[0].slice(0, 170);
if (cheDo !== "tu-noi-lai") throw new Error(`chưa có cách đếm cho ${cheDo}`);

const truoc = doc("truoc");
for (const c of nhom(truoc, "doi-chung", 1)) if (!c.dat) loi.push(`đối chứng dương đỏ ở bản trước vòng: ${dau(c.loi)}`);
const do33 = nhom(truoc, "ca33", 33).filter((c) => !c.dat && c.loi.includes(CAU));
const doThat = nhom(truoc, "ca-that", 7).filter((c) => !c.dat && c.loi.includes(CAU));
console.log(`bản trước vòng: đỏ đúng câu ${do33.length}/33 ca, ${doThat.length}/7 ca thật 29/12; đối chứng dương ${loi.length ? "đỏ" : "xanh"}`);
for (const c of truoc.ca.filter((c) => c.nhom !== "doi-chung" && !(!c.dat && c.loi.includes(CAU)))) loi.push(`bản trước vòng không đỏ đúng câu ở «${c.ten}»: ${c.dat ? "xanh" : dau(c.loi)}`);

if (va === "khong") {
  for (const l of loi) console.log(l);
  console.log(loi.length ? "khung đo chưa bắt đúng lỗi" : `${CAU}: bản trước vòng, 33/33 ca`);
  process.exit(1);
}
const sau = doc("sau");
for (const [n, so] of [["doi-chung", 1], ["ca33", 33], ["ca-that", 7]]) for (const c of nhom(sau, n, so)) if (!c.dat) loi.push(`«${c.ten}»: ${dau(c.loi)}`);
for (const [ten, s] of sau.so) {
  const t = truoc.so.get(ten);
  const gio = Number(/(\d+) phút$/.exec(ten)?.[1] ?? 60) / 60 + 1;
  const tran = (t?.soDangNhap ?? 0) + Math.ceil(5 * gio);
  console.log(`  ${ten}: lên lại ${s.lenLaiMs === null ? "không" : `${(s.lenLaiMs / 1000).toFixed(0)} giây`}, đăng nhập ${s.soDangNhap} (trước vòng ${t?.soDangNhap ?? "?"})`);
  if (!t) loi.push(`không có số của bản trước vòng cho «${ten}»`);
  else if (s.soDangNhap > tran) loi.push(`VHZ3-AC-1 đăng nhập quá nhiều ở «${ten}»: ${s.soDangNhap}, trần ${tran}`);
}
for (const l of loi) console.log(l);
if (loi.length) process.exit(1);
console.log("hai ca thật 29/12 đạt: 7 dạng\nVHZ3-AC-1 đạt: 33 ca");
