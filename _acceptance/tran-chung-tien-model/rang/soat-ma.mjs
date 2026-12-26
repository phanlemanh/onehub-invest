// soat-ma.mjs — HT87 E1: soát mã, không DB. Bộ gọi nhà cung cấp chỉ được dựng ở agent/src/runtime/goi-model.ts; tệp nào nhập bộ gọi từ đó phải có
// trong duong-goi.json và ngược lại. Đọc bằng cây cú pháp TypeScript nên chữ trong chú thích không tính, đổi tên lúc nhập vẫn thấy.
// Chạy: node rang/soat-ma.mjs [gốc kho]. Sai thì in từng chỗ và thoát 1.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const DAY = path.dirname(fileURLToPath(import.meta.url));
const KHO = path.resolve(DAY, "../../..");
const ts = createRequire(path.join(KHO, "agent/package.json"))("typescript");

/** Vùng mã sản phẩm được soát; test và máy chủ giả không thuộc diện. */
const VUNG = ["agent/src", "agent/scripts", "pipeline", "scripts", "app/src", "data-api/src", "collector/src"];
const BO_QUA = /(^|\/)(node_modules|tests?|__tests__|fixtures|dist|snapshots)(\/|$)|\.(test|spec|itest)\./;
/** Tên của gói `ai` không gọi model. */
const AI_THUAN = new Set(["asSchema", "stepCountIs", "tool", "jsonSchema"]);
const DIA_CHI = ["api.anthropic.com", "ai-gateway.vercel.sh", "/v1/messages", "/chat/completions"];
const LOC = /from\s*["'](ai|openai|@ai-sdk\/|@anthropic-ai\/)|import\(|require\(|messages|goi-model|anthropic\.com|ai-gateway|\/v1\/|chat\/completions/;

function* cacTep(goc, d) {
  if (!existsSync(path.join(goc, d))) return;
  for (const e of readdirSync(path.join(goc, d), { withFileTypes: true })) {
    const p = `${d}/${e.name}`;
    if (BO_QUA.test(p)) continue;
    if (e.isDirectory()) yield* cacTep(goc, p);
    else if (/\.(ts|tsx|mts|mjs|js|cjs)$/.test(e.name)) yield p;
  }
}
const laGoiNhaCungCap = (m) => m === "openai" || m.startsWith("@ai-sdk/") || m.startsWith("@anthropic-ai/");

/** Trả { loi: string[], nhap: string[] }: chỗ gọi ngoài lớp trần, và các tệp nhập bộ gọi từ cửa. */
export function soatMa(goc = KHO, ghim = JSON.parse(readFileSync(path.join(DAY, "duong-goi.json"), "utf8"))) {
  const loi = [], nhap = [];
  for (const vung of VUNG) for (const tep of cacTep(goc, vung)) {
    if (tep === ghim.cua) continue;
    const chu = readFileSync(path.join(goc, tep), "utf8");
    if (!LOC.test(chu)) continue;
    const cay = ts.createSourceFile(tep, chu, ts.ScriptTarget.Latest, true);
    const bao = (n) => loi.push(`gọi ngoài lớp trần: ${tep}:${cay.getLineAndCharacterOfPosition(n.getStart()).line + 1}`);
    const di = (n) => {
      if ((ts.isImportDeclaration(n) || ts.isExportDeclaration(n)) && n.moduleSpecifier) {
        const m = n.moduleSpecifier.text, menh = n.importClause;
        const chiKieu = n.isTypeOnly || menh?.isTypeOnly || false;
        const ten = menh?.namedBindings && ts.isNamedImports(menh.namedBindings) ? menh.namedBindings.elements.filter((e) => !e.isTypeOnly).map((e) => (e.propertyName ?? e.name).text) : null;
        const coGiaTri = !chiKieu && (!menh || !!menh.name || ten === null || ten.length > 0);
        if (coGiaTri && laGoiNhaCungCap(m)) bao(n);
        if (coGiaTri && m === "ai" && (ten === null || ten.some((t) => !AI_THUAN.has(t)))) bao(n);
        if (coGiaTri && path.posix.normalize(`${path.posix.dirname(tep)}/${m}`).replace(/\.js$/, ".ts") === ghim.cua) nhap.push(tep);
        return;
      }
      if (ts.isCallExpression(n)) {
        const a = n.arguments[0];
        const nap = n.expression.kind === ts.SyntaxKind.ImportKeyword || (ts.isIdentifier(n.expression) && n.expression.text === "require");
        if (nap && a && ts.isStringLiteralLike(a) && (a.text === "ai" || laGoiNhaCungCap(a.text) || a.text.includes("runtime/goi-model"))) bao(n);
        const x = n.expression;
        if (ts.isPropertyAccessExpression(x) && ["create", "stream"].includes(x.name.text) && ts.isPropertyAccessExpression(x.expression) && x.expression.name.text === "messages") bao(n);
      }
      if ((ts.isStringLiteralLike(n) || ts.isTemplateHead(n) || ts.isTemplateMiddleOrTemplateTail(n)) && DIA_CHI.some((d) => n.text.includes(d))) bao(n);
      ts.forEachChild(n, di);
    };
    di(cay);
  }
  const ghimTep = ghim.duong.filter((d) => !d.qua).map((d) => d.tep);
  for (const t of nhap) if (!ghimTep.includes(t)) loi.push(`đường gọi chưa ghim ở duong-goi.json: ${t}`);
  for (const t of ghimTep) if (!nhap.includes(t)) loi.push(`duong-goi.json ghim ${t} nhưng tệp không nhập bộ gọi`);
  return { loi, nhap };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { loi, nhap } = soatMa(process.argv[2] ? path.resolve(process.argv[2]) : KHO);
  for (const l of loi) console.error(l);
  if (!loi.length) console.log(`soat-ma: ${nhap.length} tệp gọi model, tất cả qua lớp trần`);
  process.exit(loi.length ? 1 : 0);
}
