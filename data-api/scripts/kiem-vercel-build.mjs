#!/usr/bin/env node
// Build data-api with `vercel build` on this machine, exactly as the Vercel project builds the public repo (repo root =
// this folder), then serve the built function and run scripts/kiem-ban-chay.sh against it.
//
// Three cells, all in a temporary copy (the working tree is never touched):
//   goc          vercel.json as committed, project preset «Other» → build exit 0, one Hono entry (src/app.js) behind a
//                catch-all route; served: /health 200 + version, /v1/markets without key 401 (kiem-ban-chay exit 0);
//                then kiem-ban-chay must FAIL on the same server when auth is misconfigured (/health 503) and when auth is
//                open (/v1/markets not 401) — the checker's own red pair.
//   do-runtime   the old `functions` block with runtime "@vercel/node@5" put back → build must fail with
//                «Function Runtimes must have a valid version».
//   do-phien-ban kiem-ban-chay given an expected version ≠ API_VERSION must fail (version = API_VERSION is a relation).
//   do-loi-vao   a root server.ts importing hono is planted → the entry check must fail (it would win the Hono entry
//                search before src/app).
//   do-framework the `framework` pin removed, preset «Other» → no Hono entry (build fails or builds without one):
//                /health would not be served.
//
// Exit 0 = every cell as expected; 1 = a cell differs (message names it); 3 = no Vercel CLI and npx unavailable.
// Needs: node ≥ 20, curl, the Vercel CLI (VERCEL_BIN, else `vercel` on PATH, else `npx --yes vercel@59.11.7`).
// No network calls to Vercel: the project settings are written locally (.vercel/project.json), nothing is deployed.
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, writeFileSync, mkdirSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { dirname, join, relative } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const GOC = join(dirname(fileURLToPath(import.meta.url)), "..");
const ROI_RUNTIME = "Function Runtimes must have a valid version";
const loi = [];
const ghi = (s) => console.log(s);
const hong = (o, s) => {
  loi.push(`${o}: ${s}`);
  console.error(`KHÔNG ĐẠT ${o}: ${s}`);
};

function vercelCmd() {
  if (process.env.VERCEL_BIN) return [process.env.VERCEL_BIN];
  if (spawnSync("vercel", ["--version"], { stdio: "ignore" }).status === 0) return ["vercel"];
  if (spawnSync("npx", ["--version"], { stdio: "ignore" }).status === 0) return ["npx", "--yes", "vercel@59.11.7"];
  return null;
}
const VC = vercelCmd();
if (!VC) {
  console.error("kiem-vercel-build: không có Vercel CLI (đặt VERCEL_BIN, cài `vercel`, hoặc cần npx)");
  process.exit(3);
}

const tam = mkdtempSync(join(tmpdir(), "kiem-vercel-build-"));
const ban = join(tam, "data-api");
process.on("exit", () => rmSync(tam, { recursive: true, force: true }));

// Bản sao cây nguồn, không kèm tạo phẩm cũ.
cpSync(GOC, ban, {
  recursive: true,
  filter: (p) => !/[\\/](node_modules|\.vercel|dist)([\\/]|$)/.test(p.slice(GOC.length)),
});
const nm = join(GOC, "node_modules");
if (existsSync(nm)) cpSync(realpathSync(nm), join(ban, "node_modules"), { recursive: true, dereference: true });
else {
  const r = spawnSync("npm", ["ci", "--no-audit", "--no-fund"], { cwd: ban, encoding: "utf8" });
  if (r.status !== 0) {
    console.error(`kiem-vercel-build: npm ci lỗi\n${r.stderr}`);
    process.exit(1);
  }
}
const vercelJsonGoc = readFileSync(join(GOC, "vercel.json"), "utf8");
// Phiên bản kỳ vọng đọc từ nguồn, không ghi cứng: /health phải trả đúng nó. Tìm khai báo `export const API_VERSION = "…"`
// DUY NHẤT trong cả src/ chứ không trỏ một tệp, vì hằng đã dời tệp một lần (PB27: app.ts → contract/openapi.ts) và lần đó
// làm lệnh này gãy lặng; không có hay có hai khai báo thì đỏ, gọi tên tệp (PB30, việc GS giao 12/12).
function docApiVersion() {
  const thay = [];
  const di = (thuMuc) => {
    for (const e of readdirSync(thuMuc, { withFileTypes: true })) {
      const p = join(thuMuc, e.name);
      if (e.isDirectory()) di(p);
      else if (/\.ts$/.test(e.name)) {
        for (const m of readFileSync(p, "utf8").matchAll(/^export const API_VERSION = "([^"]+)"/gm)) thay.push({ tep: relative(GOC, p), v: m[1] });
      }
    }
  };
  di(join(GOC, "src"));
  if (thay.length !== 1) {
    console.error(`kiem-vercel-build: cần đúng một khai báo export const API_VERSION trong src/, thấy ${thay.length}${thay.length ? ": " + thay.map((t) => t.tep).join(", ") : ""}`);
    process.exit(1);
  }
  ghi(`API_VERSION ${thay[0].v} (đọc từ ${thay[0].tep})`);
  return thay[0].v;
}
const API_VERSION = docApiVersion();

function dung(vercelJson, framework) {
  writeFileSync(join(ban, "vercel.json"), vercelJson);
  rmSync(join(ban, ".vercel"), { recursive: true, force: true });
  mkdirSync(join(ban, ".vercel"));
  writeFileSync(
    join(ban, ".vercel", "project.json"),
    JSON.stringify({
      projectId: "prj_local",
      orgId: "team_local",
      settings: { framework, nodeVersion: "24.x", rootDirectory: null, buildCommand: null, outputDirectory: null, installCommand: null, devCommand: null },
    }),
  );
  const [cmd, ...args] = VC;
  return spawnSync(cmd, [...args, "build", "--yes"], {
    cwd: ban,
    encoding: "utf8",
    env: { ...process.env, VERCEL_TELEMETRY_DISABLED: "1" },
  });
}
const cauHinh = () => JSON.parse(readFileSync(join(ban, ".vercel/output/config.json"), "utf8"));
// Lối vào phải đúng src/app.js sau route bắt mọi đường; trả câu lỗi ghim, hoặc null khi đúng.
const loiVaoSai = () => {
  const vc = loiVaoHono();
  if (!vc || vc.handler !== "src/app.js") return `lối vào Hono phải là src/app.js, thấy ${vc ? vc.handler : "không có index.func"}`;
  if (!cauHinh().routes?.some((x) => x.src === "/(.*)" && x.dest === "/")) return "thiếu route bắt mọi đường về lối vào Hono";
  return null;
};
const loiVaoHono = () => {
  const p = join(ban, ".vercel/output/functions/index.func/.vc-config.json");
  return existsSync(p) ? JSON.parse(readFileSync(p, "utf8")) : null;
};

// ── goc ──────────────────────────────────────────────────────────────────────────────────────────────────────────
{
  const r = dung(vercelJsonGoc, null);
  if (r.status !== 0) hong("goc", `vercel build thoát ${r.status}: ${(r.stderr || r.stdout).trim().split("\n").slice(-3).join(" | ")}`);
  else {
    const sai = loiVaoSai();
    if (sai) hong("goc", sai);
    else {
      ghi("ĐẠT goc: vercel build thoát 0, một lối vào Hono src/app.js, route bắt mọi đường");
      // Phục vụ hàm đã dựng trong tiến trình này, môi trường như Vercel production (VERCEL=1, không DATA_API_AUTH,
      // DATA_API_ENVIRONMENT=live như PB31 đòi).
      process.env.VERCEL = "1";
      process.env.DATABASE_URL = "postgres://127.0.0.1:9/khong_co"; // pool nạp lười; không đường nào ở đây chạm DB thật
      delete process.env.DATA_API_AUTH;
      delete process.env.DATA_API_KEYS;
      delete process.env.NODE_ENV;
      process.env.DATA_API_ENVIRONMENT = "live"; // PB31: bản thật trên Vercel phải tự khai; vắng là cấu hình sai (503)
      const app = (await import(pathToFileURL(join(ban, ".vercel/output/functions/index.func/src/app.js")).href)).default;
      const sv = createServer(async (req, res) => {
        const r2 = await app.fetch(new Request(`http://127.0.0.1${req.url}`, { method: req.method, headers: req.headers }));
        res.writeHead(r2.status, Object.fromEntries(r2.headers));
        res.end(Buffer.from(await r2.arrayBuffer()));
      });
      await new Promise((ok) => sv.listen(0, "127.0.0.1", ok));
      const url = `http://127.0.0.1:${sv.address().port}`;
      const chay = () => new Promise((ok) => {
        // spawnSync chặn vòng sự kiện nên máy chủ không trả lời được — chạy kiểm bằng tiến trình con không đồng bộ.
        import("node:child_process").then(({ execFile }) =>
          execFile("bash", [join(GOC, "scripts/kiem-ban-chay.sh"), url, canVer], (e, so, se) => ok({ status: e ? e.code : 0, out: so + se })));
      });
      let canVer = API_VERSION;
      let k = await chay();
      if (k.status === 0) ghi(`ĐẠT goc-phuc-vu: ${k.out.trim().replace(/\n/g, " · ")}`);
      else hong("goc-phuc-vu", k.out.trim());
      canVer = `${API_VERSION}-khac`; // phiên bản kỳ vọng lệch → lệnh kiểm phải đỏ ở quan hệ version = API_VERSION
      k = await chay();
      if (k.status === 1 && k.out.includes(`KHÔNG ĐẠT /health: version ${API_VERSION}, cần ${canVer}`)) ghi(`ĐẠT do-phien-ban: kiem-ban-chay đỏ «KHÔNG ĐẠT /health: version ${API_VERSION}, cần ${canVer}»`);
      else hong("do-phien-ban", `kiem-ban-chay phải đỏ khi version lệch, thấy thoát ${k.status}: ${k.out.trim()}`);
      canVer = API_VERSION;
      process.env.DATA_API_AUTH = "off"; // trên Vercel: cấu hình sai → /health 503
      k = await chay();
      if (k.status === 1 && /KHÔNG ĐẠT \/health: mã 503/.test(k.out)) ghi("ĐẠT do-cau-hinh: kiem-ban-chay đỏ «KHÔNG ĐẠT /health: mã 503»");
      else hong("do-cau-hinh", `kiem-ban-chay phải đỏ ở /health 503, thấy thoát ${k.status}: ${k.out.trim()}`);
      delete process.env.DATA_API_AUTH;
      delete process.env.VERCEL;
      process.env.NODE_ENV = "development"; // chế độ mở: đường dữ liệu không bị chặn 401
      k = await chay();
      if (k.status === 1 && /ĐẠT \/health/.test(k.out) && /KHÔNG ĐẠT \/v1\/markets không khoá trả (?!401)/.test(k.out))
        ghi("ĐẠT do-mo: kiem-ban-chay đỏ «KHÔNG ĐẠT /v1/markets không khoá trả …, cần 401»");
      else hong("do-mo", `kiem-ban-chay phải đỏ ở /v1/markets, thấy thoát ${k.status}: ${k.out.trim()}`);
      sv.close();
    }
  }
}

// ── do-runtime: khối functions cũ ────────────────────────────────────────────────────────────────────────────────
{
  const cu = JSON.parse(vercelJsonGoc);
  cu.functions = { "api/[...route].ts": { runtime: "@vercel/node@5" } };
  const r = dung(JSON.stringify(cu, null, 2), "hono");
  const out = `${r.stdout}\n${r.stderr}`;
  if (r.status !== 0 && out.includes(ROI_RUNTIME)) ghi(`ĐẠT do-runtime: vercel build đỏ «${ROI_RUNTIME}»`);
  else hong("do-runtime", `khối runtime cũ phải làm vercel build đỏ «${ROI_RUNTIME}», thấy thoát ${r.status}`);
}

// ── do-framework: bỏ ghim framework, preset «Other» ─────────────────────────────────────────────────────────────
{
  const bo = JSON.parse(vercelJsonGoc);
  delete bo.framework;
  const r = dung(JSON.stringify(bo, null, 2), null);
  // Preset «Other» không ghim: hoặc dựng hỏng, hoặc dựng xong mà không có lối vào Hono — cả hai đều là /health không chạy.
  const vc = r.status === 0 ? loiVaoHono() : null;
  const dong = `${r.stdout}\n${r.stderr}`.split("\n").find((x) => /^Error:/.test(x.trim())) ?? "";
  if (!vc) ghi(`ĐẠT do-framework: bỏ ghim framework thì không có lối vào Hono (vercel build thoát ${r.status}${dong ? ` «${dong.trim()}»` : ""})`);
  else hong("do-framework", `bỏ ghim framework phải mất lối vào Hono, thấy lối vào ${vc.handler}`);
}

// ── do-loi-vao: một tệp gốc nhập hono đứng trước src/app trong luật dò của bộ dựng Hono ─────────────────────────
{
  writeFileSync(join(ban, "server.ts"), 'import { Hono } from "hono";\nexport default new Hono();\n');
  const r = dung(vercelJsonGoc, null);
  const sai = r.status === 0 ? loiVaoSai() : `vercel build thoát ${r.status}`;
  rmSync(join(ban, "server.ts"), { force: true });
  if (sai && sai.startsWith("lối vào Hono phải là src/app.js, thấy server.js")) ghi(`ĐẠT do-loi-vao: cấy server.ts nhập hono thì thước đỏ «${sai}»`);
  else hong("do-loi-vao", `cấy server.ts nhập hono phải làm thước lối vào đỏ, thấy ${sai ?? "xanh"}`);
}

if (loi.length) {
  console.error(`kiem-vercel-build: ${loi.length} ô không đạt`);
  process.exit(1);
}
ghi("kiem-vercel-build: đủ 8 ô (goc, goc-phuc-vu, do-phien-ban, do-cau-hinh, do-mo, do-runtime, do-framework, do-loi-vao)");
process.exit(0);
