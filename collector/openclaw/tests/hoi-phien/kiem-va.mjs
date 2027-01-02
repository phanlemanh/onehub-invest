// kiem-va.mjs (VHZ3-AC-5) — bản vá chỉ được THÊM hàm hỏi phiên. So hai bản dựng tạm, không tin tên tệp ghi trong bản vá.
// Dùng: node kiem-va.mjs <bản trước vòng> <bản đã vá>
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
const ts = createRequire(new URL("../../../package.json", import.meta.url))("typescript");
const [, , truoc, sau] = process.argv;
const PHIEN = "extensions/zalouser/src/zalo-js.ts";
const SUA = new Set([PHIEN, "extensions/zalouser/src/accounts.ts", "extensions/zalouser/src/shared.ts"]);
const GUI = /send|reaction|upload|typing|reply|group-gating|monitor|channel\.adapters|tool\.ts|openclaw\.plugin\.json/i;
const loi = [];
const doi = (ban) =>
  execFileSync("git", ["-C", ban, "status", "--porcelain", "-uall"], { encoding: "utf8", maxBuffer: 1 << 26 })
    .split("\n")
    .filter(Boolean)
    .map((d) => d.slice(3))
    .filter((f) => !/^src\/gateway\/hoi-phien\/|^\.nha-gia\/|(^|\/)node_modules(\/|$)|^extensions\/zalouser\/dist\//.test(f));
const doc = (ban, f) => (existsSync(path.join(ban, f)) ? readFileSync(path.join(ban, f), "utf8") : null);
const cham = [...new Set([...doi(truoc), ...doi(sau)])].filter((f) => doc(truoc, f) !== doc(sau, f));
if (!cham.length) loi.push("VHZ3 khung: hai bản giống hệt, không có gì để soát");

const cacKhai = (chu) => {
  const s = ts.createSourceFile("x.ts", chu, ts.ScriptTarget.Latest, true);
  return s.statements.map((n) => ({
    nhap: ts.isImportDeclaration(n),
    ten: n.name?.text ?? n.declarationList?.declarations.map((d) => d.name.getText(s)).join(",") ?? "?",
    chu: n.getFullText(s).trim(),
    ma: n.getText(s),
    goi: [...new Set((function di(m, ra) { if (ts.isIdentifier(m)) ra.push(m.text); ts.forEachChild(m, (c) => { di(c, ra); }); return ra; })(n, []))],
  }));
};
for (const f of cham) {
  const cu = doc(truoc, f);
  const moi = doc(sau, f);
  if (cu === null && /^extensions\/zalouser\/src\/[\w.-]+\.test\.ts$/.test(f)) continue;
  if (!SUA.has(f) || cu === null || moi === null) {
    loi.push(`${GUI.test(f) ? "VHZ3-AC-5 bản vá chạm mã gửi tin" : "VHZ3-AC-5 bản vá chạm tệp ngoài danh sách"}: ${f}`);
    continue;
  }
  if (f.endsWith("/shared.ts")) {
    // Chỉ thuộc tính isLinked và dòng nhập của nó được đổi; chú thích không tính.
    const bo = (chu) => {
      const t = ts.createSourceFile("x.ts", chu, ts.ScriptTarget.Latest, true);
      const hoi = [];
      (function di(m) { if (ts.isPropertyAssignment(m) && m.name.getText(t) === "isLinked") hoi.push(m); ts.forEachChild(m, di); })(t);
      if (hoi.length !== 1) loi.push(`VHZ3-AC-5 shared.ts có ${hoi.length} chỗ isLinked, cần 1`);
      const khong = hoi.length ? chu.slice(0, hoi[0].getStart(t)) + "isLinked: 0" + chu.slice(hoi[0].end) : chu;
      return ts.transpileModule(khong.replace(/\b(checkZcaAuthenticated|queryZcaLinkState),/g, ""), {
        compilerOptions: { target: ts.ScriptTarget.ESNext, module: ts.ModuleKind.ESNext, removeComments: true, verbatimModuleSyntax: true },
      }).outputText.replace(/\s+/g, " ");
    };
    if (bo(cu) !== bo(moi)) loi.push("VHZ3-AC-5 shared.ts đổi ngoài chỗ hỏi phiên của gateway");
    continue;
  }
  const [a, b] = [cacKhai(cu), cacKhai(moi)];
  const conLai = b.filter((x) => !x.nhap);
  // Dòng nhập chỉ được thêm, và chỉ từ bộ công cụ plugin của gateway: không mở thêm đường ra ngoài.
  for (const x of a.filter((y) => y.nhap)) if (!b.some((y) => y.nhap && y.ma === x.ma)) loi.push(`VHZ3-AC-5 đổi dòng nhập có sẵn: ${f}, ${x.ma.slice(0, 80)}`);
  for (const x of b.filter((y) => y.nhap && !a.some((z) => z.ma === y.ma))) if (!/from "openclaw\/plugin-sdk\/[\w-]+";$/.test(x.ma)) loi.push(`VHZ3-AC-5 nhập ngoài bộ công cụ plugin: ${f}, ${x.ma.slice(0, 80)}`);
  for (const x of a.filter((y) => !y.nhap)) {
    const i = conLai.findIndex((y) => y.chu === x.chu || y.ma === x.ma);
    if (i < 0) loi.push(`${/^send|Typing|Reaction|Delivered|Seen|Link$/.test(x.ten) ? "VHZ3-AC-5 bản vá chạm mã gửi tin" : "VHZ3-AC-5 đổi thân hàm có sẵn"}: ${f}, ${x.ten}`);
    else conLai.splice(i, 1);
  }
  for (const x of conLai) {
    const xau = x.goi.filter((g) => /^(send|upload|addReaction|react|forward)/i.test(g));
    // Chỉ được thêm khai báo; câu lệnh chạy ngay lúc nạp tệp thì không. Dòng nhật ký chỉ một mức, một đường ghi.
    if (x.ten === "?") loi.push(`VHZ3-AC-5 bản vá thêm câu lệnh chạy lúc nạp tệp: ${f}, ${x.ma.slice(0, 80)}`);
    const ghi = x.goi.filter((g) => /^(console|process|fs|writeFile|appendFile|getZalouserRuntime|info|debug|error|trace|fatal|raw)$/.test(g));
    if (f === PHIEN && ghi.filter((g) => g !== "error").length) loi.push(`VHZ3-AC-5 phần thêm ${x.ten} có đường ghi khác dòng cảnh báo: ${ghi.join(", ")}`);
    if (xau.length) loi.push(`VHZ3-AC-5 bản vá chạm mã gửi tin: ${f}, phần thêm ${x.ten} gọi ${xau.join(", ")}`);
  }
  console.log(`${f}: ${a.filter((x) => !x.nhap).length} khai báo cũ còn nguyên, thêm ${conLai.map((x) => x.ten).join(", ")}`);
}
for (const l of loi) console.log(l);
if (loi.length) process.exit(1);
console.log(`bản vá chỉ thêm hàm hỏi phiên: ${cham.length} tệp chạm`);
