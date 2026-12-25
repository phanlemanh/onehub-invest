// px1-cu-doc.mjs — HT98: đọc đầu ra TAP của bộ test px1_cu, in mỗi ca một dòng kèm lời lỗi. Riêng ca reassign so hai chuỗi JSON: khi hai
// danh sách `moves` chỉ khác thứ tự dòng thì in «ok», khác nội dung thì giữ «not ok» và in số dòng khác. `--tu-kiem` chạy ca cấy.
import { readFileSync } from "node:fs";

export function doc(tap) {
  const ra = [];
  for (const khoi of tap.split(/^(?=(?:not )?ok \d+ - )/m).filter((x) => /^(?:not )?ok \d+ - /.test(x))) {
    const dau = khoi.split("\n", 1)[0];
    if (dau.startsWith("ok ")) { ra.push(dau); continue; }
    if (/reassign mới cho cùng kết quả/.test(dau)) {
      const lay = (k) => { const m = khoi.match(new RegExp(`^\\s+${k}: '(\\{.*\\})'$`, "m")); return m ? JSON.parse(m[1].replaceAll("''", "'")) : null; };
      const a = lay("actual"), b = lay("expected");
      if (a && b) {
        const xep = (v) => ({ ...v, moves: v.moves.map((m) => JSON.stringify(m)).sort() });
        const x = xep(a), y = xep(b);
        if (JSON.stringify(x) === JSON.stringify(y)) { ra.push(dau.replace(/^not ok/, "ok")); continue; }
        const co = new Set(y.moves);
        ra.push(dau, `  lỗi: nội dung khác, ${x.moves.filter((m) => !co.has(m)).length} dòng chỉ có ở một bên`);
        continue;
      }
    }
    const m = khoi.match(/^  error: (?:'(.*)'|\|-\n\s+(.*)|(.*))$/m);
    ra.push(dau, `  lỗi: ${(m?.[1] ?? m?.[2] ?? m?.[3] ?? "không đọc được").replaceAll("''", "'")}`);
  }
  return ra;
}

if (process.argv[2] === "--tu-kiem") {
  const ca = (a, b) => `TAP version 13\nnot ok 6 - PX1-AC-10 reassign mới cho cùng kết quả với X\n  ---\n  error: |-\n    Expected\n  expected: '${JSON.stringify(b)}'\n  actual: '${JSON.stringify(a)}'\n  ...\n`;
  const m = (n) => ({ old_id: `k${n}`, new_id: `k${n}`, n: 1 });
  const doi = doc(ca({ moves: [m(1), m(2)], stale: [] }, { moves: [m(2), m(1)], stale: [] }));
  const khac = doc(ca({ moves: [m(1), m(3)], stale: [] }, { moves: [m(2), m(1)], stale: [] }));
  const cu = doc(ca({ moves: [m(1)], stale: ["a"] }, { moves: [m(1)], stale: [] }));
  const loi = doc("not ok 2 - ca khác\n  ---\n  error: 'vượt trần 233'\n  ...\n");
  const dat = doi[0].startsWith("ok 6") && khac[0].startsWith("not ok 6") && cu[0].startsWith("not ok 6") && loi[1] === "  lỗi: vượt trần 233";
  console.log(dat ? "tự kiểm đạt" : `ĐỎ tự kiểm ${JSON.stringify({ doi, khac, cu, loi })}`);
  process.exit(dat ? 0 : 1);
}
const ra = doc(readFileSync(process.argv[2], "utf8"));
if (!ra.length) process.exit(1);
console.log(ra.join("\n"));
