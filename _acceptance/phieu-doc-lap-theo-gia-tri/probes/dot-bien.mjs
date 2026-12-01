#!/usr/bin/env node
// dot-bien.mjs — phieu-doc-lap-theo-gia-tri (NB13): chạy ca của một AC trên mã thật (phải xanh), rồi trên từng bản đột biến (phải
// đỏ với thông điệp ghim). Bản đột biến là cây chép ở thư mục tạm NGOÀI kho (agent/src, agent/tests, cấu hình, db/migrations;
// node_modules, pipeline/, scripts/ nối mềm) — không ghi tệp nào trong cây kho. AC-7 thêm quét import của tệp test.
// Dùng: node dot-bien.mjs AC-n (AC-6 cần DATABASE_URL trỏ DB của riêng lượt).
import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const GOC = join(import.meta.dirname, "../../..");
const TEP_TEST = "tests/phieu-doc-lap.test.ts";
const DOC_LAP = "agent/src/enrich/ghi-tam/doc-lap.ts";
const AC = process.argv[2];
if (!/^AC-[1-7]$/.test(AC ?? "")) { console.error("dùng: dot-bien.mjs AC-1…AC-7"); process.exit(2); }

const BO_GIA_TRI = [DOC_LAP, 'if (typeof v === "string" && v.trim() && coGiaTri(ngoai, v.trim())) return', "if (false) return"];
/** [AC, tên, [[tệp tương đối gốc kho, chuỗi tìm (đúng một lần), chuỗi thay], …], [[mẫu tên ca, thông điệp ghim], …]] */
const DB = [
  ["AC-1", "bỏ vế giá trị", [BO_GIA_TRI], [["NB13-AC-1", /NB13-AC-1 nhãn «[^»]+»: mã toà ở bối cảnh lọt qua/]]],
  ["AC-2", "bỏ vế giá trị", [BO_GIA_TRI], [["NB13-AC-2", /NB13-AC-2 dòng «[^»]+»: loại hình ở bối cảnh lọt qua/]]],
  ["AC-3", "soi cả lời nhắc (không bỏ chữ tin)", [[DOC_LAP,
    'const ngoai = (p.slice(0, i) + "\\n" + p.slice(i + tin.length)).toLowerCase();', "const ngoai = thap;"]],
    [["NB13-AC-3", /NB13-AC-3 ô [^:]+: chữ tin bị tính là rò/]]],
  ["AC-4", "bỏ biên chữ", [[DOC_LAP, "`(?<![\\\\p{L}\\\\p{N}])${thoat(", "`${thoat("], [DOC_LAP, ")}(?![\\\\p{L}\\\\p{N}])`", ")}`"]],
    [["NB13-AC-4", /NB13-AC-4 (S7 trong S70|cc trong ccc) bị tính là rò/]]],
  ["AC-4", "bỏ hạ chữ của giá trị", [[DOC_LAP, '${thoat(v.normalize("NFC").toLowerCase())}', '${thoat(v.normalize("NFC"))}']],
    [["NB13-AC-4", /NB13-AC-4 (s7 viết thường|S2\.02 có chấm|«Chung Cư» dạng NFD) lọt qua/]]],
  ["AC-4", "bỏ NFC lời nhắc", [[DOC_LAP, 'const p = prompt.normalize("NFC");', "const p = prompt;"]],
    [["NB13-AC-4", /NB13-AC-4 «Chung Cư» dạng NFD lọt qua/]]],
  ["AC-5", "coi không tách được là độc lập", [[DOC_LAP,
    'if (i < 0) return { docLap: false, lyDo: "khong-tach-duoc" };', 'if (i < 0) return { docLap: true, lyDo: "doc-lap" };']],
    [["NB13-AC-5", /NB13-AC-5 không tách được chữ tin mà tính là độc lập/]]],
  ["AC-6", "run.ts truyền đáp án rỗng", [["agent/src/enrich/run.ts",
    "        block_raw: [ctx.buildingHint],\n        property_type: [ctx.propertyType, cumTuCanCu(ctx.typeBasis)],",
    "        block_raw: [],\n        property_type: [],"]], [["NB13-AC-6", /NB13-AC-6 cấy (cụm luật|mã toà): đề xuất/]]],
  ["AC-6", "run.ts bỏ cụm luật khỏi đáp án", [["agent/src/enrich/run.ts",
    "property_type: [ctx.propertyType, cumTuCanCu(ctx.typeBasis)]", "property_type: [ctx.propertyType]"]],
    [["NB13-AC-6", /NB13-AC-6 cấy cụm luật: đề xuất/]]],
  ["AC-7", "bỏ vế giá trị (phải đỏ cả AC-1 lẫn AC-2)", [BO_GIA_TRI],
    [["NB13-AC-1", /NB13-AC-1 nhãn «[^»]+»: mã toà ở bối cảnh lọt qua/], ["NB13-AC-2", /NB13-AC-2 dòng «[^»]+»: loại hình ở bối cảnh lọt qua/]]],
  ["AC-7", "xoá một nhãn khỏi danh sách nhãn của mã", [[DOC_LAP, '  "mã tòa phát hiện",\n', ""]],
    [["NB13-AC-5", /NB13-AC-5 nhãn cũ «Mã tòa phát hiện» lọt qua/]]],
];
const MAU_CA = { "AC-7": "NB13-AC-[125]" };

function banChep() {
  const goc = mkdtempSync(join(tmpdir(), "nb13-dot-bien-"));
  for (const d of ["agent/src", "agent/tests", "agent/config", "db/migrations"]) cpSync(join(GOC, d), join(goc, d), { recursive: true });
  for (const t of ["agent/package.json", "agent/tsconfig.json"]) cpSync(join(GOC, t), join(goc, t));
  symlinkSync(join(GOC, "agent/node_modules"), join(goc, "agent/node_modules"));
  for (const d of ["pipeline", "scripts"]) symlinkSync(join(GOC, d), join(goc, d));
  return goc;
}
function chayTest(goc, mau) {
  const r = spawnSync(process.execPath, ["--import", "tsx", "--test", "--test-concurrency=1", `--test-name-pattern=^${mau} `, TEP_TEST],
    { cwd: join(goc, "agent"), env: process.env, encoding: "utf8", maxBuffer: 64 << 20 });
  return { code: r.status, out: (r.stdout ?? "") + (r.stderr ?? "") };
}
const so = (out, k) => Number(new RegExp(`ℹ ${k} (\\d+)`).exec(out)?.[1] ?? 0);

let hong = 0;
if (AC === "AC-7") {
  // Thước độc lập với bên viết: tệp test chỉ được lấy hàm xét từ doc-lap.ts, không lấy danh sách nhãn hay hàm chuẩn hoá.
  const chu = readFileSync(join(GOC, "agent", TEP_TEST), "utf8");
  const nhap = [...chu.matchAll(/import\s*\{([^}]*)\}\s*from\s*"[^"]*ghi-tam\/doc-lap\.js"/g)].flatMap((m) => m[1].split(",").map((s) => s.trim()).filter(Boolean));
  const la = nhap.filter((n) => n !== "xetDocLap");
  if (la.length || /DAU_DAP_AN_LUAT/.test(chu)) { console.log(`HỎNG AC-7: tệp test đọc từ mã nguồn: ${la.join(", ") || "DAU_DAP_AN_LUAT"}`); hong++; }
  else console.log(`ok AC-7 tệp test chỉ nhập từ doc-lap.ts: ${nhap.join(", ")}`);
}
const mauThat = MAU_CA[AC] ?? `NB13-${AC}`;
const that = chayTest(GOC, mauThat);
if (that.code !== 0 || so(that.out, "pass") === 0 || so(that.out, "skipped") > 0) {
  console.log(`ĐỎ ${AC} trên mã thật (thoát ${that.code}, pass ${so(that.out, "pass")}, skipped ${so(that.out, "skipped")}):\n${that.out.slice(-3000)}`);
  process.exit(1);
}
console.log(`xanh ${AC} trên mã thật: tests ${so(that.out, "tests")}, skipped ${so(that.out, "skipped")}`);
for (const [ac, ten, sua, ca] of DB.filter((d) => d[0] === AC)) {
  const goc = banChep();
  try {
    for (const [t, a, b] of sua) {
      const p = join(goc, t), s = readFileSync(p, "utf8");
      if (s.split(a).length !== 2) throw new Error(`đột biến «${ten}»: không thấy đúng một chỗ «${a.slice(0, 60)}» trong ${t}`);
      writeFileSync(p, s.replace(a, b));
    }
    for (const [mau, ghim] of ca) {
      const r = chayTest(goc, mau);
      if (r.code === 0) { console.log(`HỎNG đột biến «${ten}» (${mau}): thước vẫn xanh`); hong++; }
      else if (!ghim.test(r.out)) { console.log(`HỎNG đột biến «${ten}» (${mau}): đỏ nhưng không có thông điệp ghim ${ghim}\n${r.out.slice(-2000)}`); hong++; }
      else console.log(`đỏ đúng ${ac} «${ten}» (${mau}): ${ghim.exec(r.out)[0]}`);
    }
  } finally {
    rmSync(goc, { recursive: true, force: true });
  }
}
process.exit(hong ? 1 : 0);
