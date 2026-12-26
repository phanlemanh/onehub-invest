// so-doc.mjs — HT76 E6: so hai lần đọc (trước, sau lệnh áp) của doc-duong-doc.mts. Thoát 1 khi một điểm đọc sai.
//   node so-doc.mjs <đọc trước.json> <đọc sau.json> <ap.md> <căn 2 đêm> <căn 1 đêm>
import { readFileSync } from "node:fs";
import { soChayThu } from "./so-ap.mjs";

const [tepTruoc, tepSau, ap, id2, id1] = process.argv.slice(2);
const doc = (t) => JSON.parse(readFileSync(t, "utf8").trim().split("\n").at(-1));
const truoc = doc(tepTruoc), sau = doc(tepSau);
const mong = soChayThu(ap);
const loi = [];
let dat = 0;
const diem = (dung, cau) => { if (dung) dat++; else loi.push(cau); };

for (const tt of ["vn-hanoi", "vn-hcmc"]) {
  const a0 = Math.round(truoc.thi_truong[tt]), a1 = Math.round(sau.thi_truong[tt]);
  if (a0 === a1) loi.push(`DUONG DOC KHONG DOI: ADR ${tt} trước và sau áp cùng ${a1}`);
  diem(a1 === mong.adr[tt], `ADR ${tt} sau áp = ${a1}, ap.md mục 2 ghi ${mong.adr[tt]}`);
}
for (const mat of ["app", "api"]) {
  const g0 = truoc.can[id2][mat], g1 = sau.can[id2][mat];
  if (g0 === g1) loi.push(`DUONG DOC KHONG DOI: ${mat} căn 2 đêm trước và sau áp cùng ${g1}`);
  diem(g1 === Math.round(g0 / 2) && sau.can[id2].tan_suat === "Daily",
    `${mat} căn 2 đêm: trước ${g0}, sau ${g1}, mong ${Math.round(g0 / 2)}, tần suất ${sau.can[id2].tan_suat}`);
  const h0 = truoc.can[id1][mat], h1 = sau.can[id1][mat];
  diem(h0 !== null && h1 === h0 && sau.can[id1].tan_suat === "Daily", `${mat} căn 1 đêm: trước ${h0}, sau ${h1}, tần suất ${sau.can[id1].tan_suat}`);
}
console.log(`E6 điểm đọc: ${dat}/6 — trước ${JSON.stringify(truoc)} · sau ${JSON.stringify(sau)}`);
for (const x of loi) console.error(x);
process.exit(loi.length || dat !== 6 ? 1 : 0);
