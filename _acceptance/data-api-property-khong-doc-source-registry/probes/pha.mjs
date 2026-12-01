#!/usr/bin/env node
// pha.mjs — chiều đỏ của PB17 (AC-4, eval E4). Chép data-api/ sang thư mục tạm của hệ thống (KHÔNG ghi cây nguồn), chạy
// test/properties.test.ts trên bản chép ở năm ô, mỗi ô một DB thử riêng (db/db-thu.sh --chay):
//   goc        — không đổi: mọi ca PB17 và PB6 xanh.
//   doc-lai    — cacNguonMa() đọc lại source_registry: PB17-AC-1 đỏ ở vang (7 lời gọi), rong (lời gọi 2–7), co (liet-ma-s19);
//                PB17-AC-3 đỏ «PB17 route đọc source_registry».
//   nguon-rong — cacNguonMa() trả mảng rỗng: PB17-AC-1 đỏ «PB17 ô co: <lời gọi>» ở lời gọi 2–7, PB17-AC-2 đỏ.
//   viet-tay   — cacNguonMa() trả ["S06","S08","S09","S16"]: PB17-AC-1 đỏ «PB17 ô <trạng thái>: liet-ma-s19» ở cả ba trạng
//                thái, PB17-AC-3 đỏ «PB17 bộ ghi không thấy câu lấy danh sách».
//   giu-rong   — đệm giữ cả kết quả rỗng, không hạn: PB17-AC-2 đỏ «PB17 đệm giữ danh sách rỗng: liet-ma-toa».
// In mỗi ô một dòng JSON, cuối «pha: đủ 5 ô; cây nguồn data-api/ không đổi» (thoát 0) hoặc «pha: ô <tên> sai» (thoát 1);
// không cấy được → thoát 2. Cuối lượt soát `git status --porcelain data-api` không đổi so đầu lượt.
import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const trangThai = () => execFileSync("git", ["-C", ROOT, "status", "--porcelain", "--untracked-files=all", "--", "data-api"], { encoding: "utf8" });
const truoc = trangThai();
const ROUTE = "src/routes/properties.ts";
const GOI = ["liet-id", "tra-c1", "tra-c3-s08", "tra-ma-can", "tra-ma-toa", "liet-ma-toa", "liet-ma-s19"];
const CAU_DS = "`SELECT DISTINCT source FROM registry_aliases WHERE kind = 'ma_nguon' AND source ~ '^S[0-9]{2}$' ORDER BY source`";
const HAN = "  if (nguonMa && Date.now() - nguonMaLuc < LAM_TUOI_MS) return nguonMa;\n";

const O = [
  { o: "goc" },
  { o: "doc-lai", ca: ["PB17-AC-1", "PB17-AC-3"], sua: [[CAU_DS, "`SELECT code AS source FROM source_registry WHERE code ~ '^S[0-9]{2}$' ORDER BY code`"]],
    mong: [...GOI.map((g) => `PB17 ô vang: ${g} 500`), ...GOI.slice(1).map((g) => `PB17 ô rong: ${g} `), "PB17 ô co: liet-ma-s19 ",
      "PB17 route đọc source_registry"] },
  { o: "nguon-rong", ca: ["PB17-AC-1", "PB17-AC-2"], sua: [["  const ds = rows.map((r) => String(r.source));\n", "  const ds: string[] = [];\n"]],
    mong: GOI.slice(1).map((g) => `PB17 ô co: ${g} `) },
  { o: "viet-tay", ca: ["PB17-AC-1", "PB17-AC-3"], sua: [[HAN, "  return [\"S06\", \"S08\", \"S09\", \"S16\"];\n"]],
    mong: ["co", "vang", "rong"].map((t) => `PB17 ô ${t}: liet-ma-s19 `).concat(["PB17 bộ ghi không thấy câu lấy danh sách"]) },
  { o: "giu-rong", ca: ["PB17-AC-2"], sua: [[HAN, "  if (nguonMa) return nguonMa;\n"], ["  nguonMa = ds.length > 0 ? ds : null;\n", "  nguonMa = ds;\n"]],
    mong: ["PB17 đệm giữ danh sách rỗng: liet-ma-toa"] },
];
const CA_GOC = ["PB17-AC-1", "PB17-AC-2", "PB17-AC-3", "PB6-AC-1", "PB6-AC-2", "PB6-AC-3", "PB6-AC-4", "PB6-AC-5"];

const env = { ...process.env };
delete env.DATABASE_URL;
let sai = "";
let ma = 0;
for (const o of O) {
  const tam = mkdtempSync(path.join(os.tmpdir(), "pb17-pha-"));
  try {
    for (const p of ["src", "test", "api", "package.json", "tsconfig.json"]) cpSync(path.join(ROOT, "data-api", p), path.join(tam, p), { recursive: true });
    symlinkSync(path.join(ROOT, "data-api", "node_modules"), path.join(tam, "node_modules"));
    for (const [a, b] of o.sua ?? []) {
      const f = path.join(tam, ROUTE);
      const s = readFileSync(f, "utf8");
      if (s.split(a).length !== 2) { console.log(`pha: không cấy được ô ${o.o} (chuỗi gốc gặp ${s.split(a).length - 1} lần)`); sai = o.o; ma = 2; break; }
      writeFileSync(f, s.split(a).join(b)); // split/join: chuỗi thay có «$'» thì String.replace hiểu là mẫu thay
    }
    if (ma === 2) break;
    const r = spawnSync("bash", [path.join(ROOT, "db", "db-thu.sh"), `oneinvest_suite_dapi_pkr${o.o.replace(/-/g, "")}`, "--chay", "sh", "-c",
      `cd '${tam}' && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/properties.test.ts`],
      { cwd: ROOT, env, encoding: "utf8", maxBuffer: 64 << 20 });
    const ra = `${r.stdout ?? ""}\n${r.stderr ?? ""}`;
    const fail = Number(/^ℹ fail (\d+)/m.exec(ra)?.[1] ?? -1);
    const dong = { o: o.o, rc: r.status, fail };
    let dat;
    if (!o.sua) dat = r.status === 0 && fail === 0 && CA_GOC.every((c) => new RegExp(`^\\s*✔ ${c} `, "m").test(ra));
    else {
      dong.ca_do = o.ca.every((c) => new RegExp(`^\\s*✖ ${c} `, "m").test(ra));
      dong.thieu = o.mong.filter((m) => !ra.includes(m));
      dong.so_mong = o.mong.length;
      dat = r.status !== 0 && dong.ca_do && dong.thieu.length === 0;
    }
    dong.dat = dat;
    console.log(JSON.stringify(dong));
    if (!dat) {
      console.log(ra.split("\n").filter((l) => /^\s*[✔✖] |PB17 |ℹ (tests|pass|fail)|db-thu|Error/.test(l)).slice(0, 40).join("\n"));
      sai = o.o; ma = 1;
    }
  } finally {
    rmSync(tam, { recursive: true, force: true });
  }
  if (sai) break;
}
if (trangThai() !== truoc) { console.log("pha: probe để tạo phẩm trong cây nguồn data-api/"); ma = ma || 1; sai = sai || "cay-nguon"; }
if (sai) { console.log(`pha: ô ${sai} sai`); process.exitCode = ma; }
else console.log(`pha: đủ ${O.length} ô; cây nguồn data-api/ không đổi`);
