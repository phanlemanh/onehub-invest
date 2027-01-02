// con-gia-tri.mjs — HT106 E9 (AC-6): phần còn ích của ba phép chỉ so danh sách tệp của PR cũ (data-api-tin-hien-thi/E11,
// data-api-nguon-an-dong-khi-so-rong/E6, data-api-schema-mau-du-bang-property/E5): không tên nguồn thật trong data-api, tài liệu ghi 503
// khi sổ quyền hỏng, kiểm kiểu đạt. Không so tệp đổi với điểm rẽ nhánh. Tên thật không bao giờ được in: chỉ mã S0x.
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { quet, tongKet } from "../../../scripts/data-api-ten-nguon.mjs";
import { sourceRegistrySeeds } from "../../../scripts/lib/tier-a-source-names.mjs";
import { doc, GOC } from "./ho-so.mjs";

const loi = [];
const o = (dat, ten) => { if (dat) console.log(`chieu-do: ${ten} → đỏ đúng`); else loi.push(`thước không đỏ ở ${ten}`); };
const README = "data-api/README.md", MA = "HIDDEN_SOURCES_NOT_CONFIGURED";

// ── tên nguồn thật
const viPham = (k) => [...k.viPham, ...k.viPhamTenTep].map((v) => `${v.code} ở ${v.file}`);
const k = tongKet(quet());
console.log(`ten: quét ${k.soTep} tệp data-api, ${viPham(k).length} chỗ mang tên nguồn thật ngoài định danh lược đồ đã biết`);
for (const v of viPham(k)) loi.push(`tên nguồn thật: ${v}`);
if (!k.soTep) loi.push("phép quét rỗng: 0 tệp");
{
  const entries = sourceRegistrySeeds(GOC), mau = entries.find((e) => e.code === "S02");
  const tam = mkdtempSync(path.join(tmpdir(), "ht106-ten-"));
  try {
    mkdirSync(path.join(tam, "data-api"));
    writeFileSync(path.join(tam, README), `${doc(GOC, README)}\n${mau.realName}\n`);
    const r = viPham(tongKet(quet(tam, { entries, files: [README] })));
    o(r.length === 1 && r[0] === `${mau.code} ở ${README}`, "tên nguồn thật trong README");
    const tep = `data-api/${mau.realName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.md`;
    writeFileSync(path.join(tam, tep), "x\n");
    o(tongKet(quet(tam, { entries, files: [tep] })).viPhamTenTep.some((v) => v.code === mau.code), "tên nguồn thật trong tên tệp");
  } finally { rmSync(tam, { recursive: true, force: true }); }
}

// ── tài liệu ghi 503
const DUONG = ["/v1/listings", "/v1/listings/{listingKey}"];
const thieuReadme = (s) => (s.split("\n").some((l) => l.includes(MA) && l.includes("503")) ? [] : [`tài liệu thiếu 503 ${MA}: ${README}`]);
const thieuApi = (api) => DUONG.filter((d) => !JSON.stringify(api.paths?.[d]?.get?.responses?.["503"] ?? null).includes(MA)).map((d) => `tài liệu API thiếu 503 ${MA}: ${d}`);
const r = spawnSync(process.execPath, ["--import", "tsx", "--input-type=module", "-e",
  `const { default: app } = await import("./src/app.ts"); console.log("KQ " + JSON.stringify(await (await app.request("/openapi.json")).json())); process.exit(0);`],
{ cwd: path.join(GOC, "data-api"), encoding: "utf8", maxBuffer: 1 << 26, env: { ...process.env, NODE_ENV: "test", DATABASE_URL: "postgres://127.0.0.1:1/ht106" } });
const dong = r.stdout.split("\n").find((l) => l.startsWith("KQ "));
if (!dong) { console.log(`con-gia-tri: không dựng được /openapi.json: ${r.stderr.split("\n").filter(Boolean).slice(-4).join(" | ")}`); process.exit(2); }
const api = JSON.parse(dong.slice(3)), readme = doc(GOC, README);
loi.push(...thieuApi(api), ...thieuReadme(readme));
console.log(`tai-lieu: ${DUONG.length - thieuApi(api).length}/${DUONG.length} đường của /openapi.json và ${1 - thieuReadme(readme).length}/1 README ghi 503 ${MA}`);
o(thieuReadme(readme.split("\n").filter((l) => !l.includes(MA)).join("\n")).length === 1, "bỏ dòng 503 khỏi README");
for (const d of DUONG) {
  const sao = structuredClone(api);
  delete sao.paths?.[d]?.get?.responses?.["503"];
  o(thieuApi(sao).join() === `tài liệu API thiếu 503 ${MA}: ${d}`, `bỏ 503 khỏi ${d}`);
}

// ── kiểm kiểu
const ts = spawnSync("npm", ["run", "--silent", "typecheck"], { cwd: path.join(GOC, "data-api"), encoding: "utf8" });
console.log(`kiem-kieu: data-api thoát ${ts.status}`);
if (ts.status !== 0) loi.push(`kiểm kiểu data-api đỏ: ${(ts.stdout || ts.stderr).split("\n")[0]}`);

for (const l of loi) console.log(`ĐỎ ${l}`);
console.log(loi.length ? `con-gia-tri: ${loi.length} lỗi` : "con-gia-tri: đạt");
process.exit(loi.length ? 1 : 0);
