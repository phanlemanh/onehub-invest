#!/usr/bin/env node
// pham-vi.mjs — PB21 AC-4 (eval E4): (a) mọi tệp đổi so nền nằm trong ranh giới, khoá config chỉ pb21*; (b) các ca
// PB5-AC-1..3 của tệp test xanh không cần DB; (c) mọi tệp đổi không chứa tên nguồn thật — tên đọc LÚC CHẠY bằng
// sourceRegistrySeeds, probe này không viết tên nào; (d) job `scripts` của ci-test.yml có service PostGIS :5433 và chạy
// scripts/*.test.mjs, tệp test rơi về URL ấy khi CI đặt, scripts/ci-bo-qua.json không bỏ ca PB5-AC-4 nào.
// Chiều đỏ cùng lượt: cấy data-api/db/schema.sql vào danh sách tệp; cấy tên thật của S03 vào bản chép chữ một probe và vào
// bản chép chữ một tệp dùng chung; tạo phẩm chấm (s4-args-r*.json…) loại khỏi tập quét nhưng tệp của hàng (contract) có tên
// nguồn vẫn đỏ; thêm ca
// PB5-AC-4 vào bản chép ci-bo-qua.json — mỗi ô ra đúng thông điệp ghim. Thoát 0 sạch; 1 có vi phạm.
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const { findSourceNames, sourceRegistrySeeds } = await import(path.join(ROOT, "scripts", "lib", "tier-a-source-names.mjs"));
const git = (...a) => execFileSync("git", ["-C", ROOT, ...a], { encoding: "utf8", maxBuffer: 64 << 20 });
const SLUG = "soat-ten-nguon-data-api-moc-doc-lap";
const TEST = "scripts/data-api-ten-nguon.test.mjs";
const CHO = [
  new RegExp(`^${TEST.replace(/\./g, "\\.")}$`),
  new RegExp(`^_acceptance/${SLUG}/`),
  /^_acceptance\/config\.yaml$/, // soát từng dòng ở soatConfig
  new RegExp(`^docs/superpowers/specs/2026-11-29-${SLUG}-design\\.md$`),
  /^PRODUCT-MAP\.md$/,
  /^LO-TRINH\.html$/,
];

export const soatTep = (ds) => ds.filter((f) => !CHO.some((r) => r.test(f))).map((f) => `PB21 NGOÀI PHẠM VI: ${f}`);
export function soatConfig(diff) {
  const loi = [];
  for (const d of diff.split("\n")) {
    if (!/^[+-]/.test(d) || /^(\+\+\+|---)/.test(d)) continue;
    if (d.startsWith("-")) { loi.push("PB21 NGOÀI PHẠM VI: _acceptance/config.yaml khoá «dòng bị xoá»"); continue; }
    if (/^\+\s*(#.*)?$/.test(d)) continue;
    const m = /^\+\s+([A-Za-z0-9_]+):/.exec(d);
    if (!m || !/^pb21[a-z0-9_]*$/.test(m[1])) loi.push(`PB21 khoá config ngoài phạm vi: ${m ? m[1] : "«không đọc được»"}`);
  }
  return loi;
}
const ENTRIES = sourceRegistrySeeds(ROOT);
export const tenNguon = (tep, chu) => [...new Set(findSourceNames(chu, ENTRIES).map((h) => h.code))].map((c) => `PB21 tên nguồn thật trong ${tep}: ${c}`);
export function soatCi(wf, testChu, boQua) {
  const loi = [];
  const job = /\n  scripts:\n([\s\S]*?)(?=\n  [a-z][a-z0-9_-]*:\n|$)/.exec(wf)?.[1] ?? "";
  if (!/kartoza\/postgis/.test(job) || !/"5433:5432"/.test(job)) loi.push("PB21 CI job scripts thiếu service PostGIS :5433");
  if (!/node --test scripts\/\*\.test\.mjs/.test(job)) loi.push("PB21 CI job scripts không chạy scripts/*.test.mjs");
  if (!/process\.env\.CI \? "postgres:\/\/oneinvest:oneinvest@localhost:5433\/oneinvest"/.test(testChu)) loi.push("PB21 tệp test không rơi về DB :5433 khi CI đặt");
  const ds = Object.values(JSON.parse(boQua)).flat();
  if (ds.some((x) => x.tep === TEST || /PB5-AC-4|PB21/.test(x.ca ?? ""))) loi.push("PB21 CI bỏ ca PB5-AC-4");
  return loi;
}

/**
 * Tạo phẩm chấm: tệp bộ chấm của kit (feature-loop S4) ghi vào thư mục hồ sơ, không phải thay đổi của hàng. s4-args-r*.json
 * liệt nguyên văn đường dẫn tệp sẵn có của kho — mang nợ tên nguồn cũ — nên quét tên nguồn trên nó đo kit, không đo hàng
 * (PB21 vòng 1, 2 REJECT vì chính tệp này). Các tệp còn lại của hồ sơ (contract, evals, sổ, design, probe, thẻ…) vẫn quét trọn.
 */
const TAO_PHAM_CHAM = [/^s4-args.*\.json$/, /^run-log\.jsonl$/, /^evidence-report\.md$/, /^review-findings\.md$/,
  /^usage-report\.md$/, /^evidence-page\.html$/, /^evidence\//, /^(luat|khuon|thuoc)-cham\.json$/];
export const laTaoPhamCham = (f) => f.startsWith(`_acceptance/${SLUG}/`)
  && TAO_PHAM_CHAM.some((r) => r.test(f.slice(`_acceptance/${SLUG}/`.length)));

const nen = git("merge-base", "HEAD", "origin/main").trim();
const tep = [...new Set([...git("diff", "--name-only", nen).split("\n"), ...git("ls-files", "--others", "--exclude-standard").split("\n")].filter(Boolean))];
const loi = [...soatTep(tep), ...soatConfig(git("diff", "-U0", nen, "--", "_acceptance/config.yaml"))];

// (b) PB5-AC-1..3 không cần DB: bỏ DATABASE_URL và CI để nhóm PB5-AC-4 tự bỏ qua có tên.
const env = { ...process.env };
delete env.DATABASE_URL;
delete env.CI;
const t = spawnSync("node", ["--test", TEST], { cwd: ROOT, env, encoding: "utf8", maxBuffer: 64 << 20 });
const daQua = Number(/^ℹ pass (\d+)/m.exec(t.stdout)?.[1] ?? 0);
if (t.status !== 0 || daQua === 0) loi.push(`PB21 PB5-AC-1..3 không xanh không DB (thoát ${t.status}, pass ${daQua})`);

// (c) tên nguồn thật trên mọi tệp đổi còn trên đĩa. Ba tệp dùng chung (bản đồ, lộ trình, config) mang sẵn nợ tên nguồn cũ
// của kho — với chúng đo «không thêm lần xuất hiện nào» (đếm theo mã so với bản ở nền); mọi tệp khác (tệp test, probe, design,
// hồ sơ) quét trọn, phải 0 (sổ fix S3).
const DUNG_CHUNG = new Set(["PRODUCT-MAP.md", "LO-TRINH.html", "_acceptance/config.yaml"]);
const demMa = (chu) => findSourceNames(chu, ENTRIES).reduce((m, h) => m.set(h.code, (m.get(h.code) ?? 0) + 1), new Map());
export function tenThem(tep, cu, moi) {
  const a = demMa(cu), b = demMa(moi);
  return [...b].filter(([c, n]) => n > (a.get(c) ?? 0)).map(([c]) => `PB21 tên nguồn thật trong ${tep}: ${c}`);
}
if (ENTRIES.length === 0) loi.push("PB21 không đọc được tên nguồn nào — không soát được");
let soTepQuet = 0;
for (const f of tep) {
  const p = path.join(ROOT, f);
  if (!existsSync(p) || laTaoPhamCham(f)) continue;
  soTepQuet++;
  const moi = readFileSync(p, "utf8");
  if (DUNG_CHUNG.has(f)) loi.push(...tenThem(f, git("show", `${nen}:${f}`), moi));
  else loi.push(...tenNguon(f, moi));
}

// (d) CI chạy thật nhóm ca.
const wf = readFileSync(path.join(ROOT, ".github", "workflows", "ci-test.yml"), "utf8");
const testChu = readFileSync(path.join(ROOT, TEST), "utf8");
const boQua = readFileSync(path.join(ROOT, "scripts", "ci-bo-qua.json"), "utf8");
loi.push(...soatCi(wf, testChu, boQua));

// Chiều đỏ cùng lượt.
const pha = readFileSync(path.join(ROOT, "_acceptance", SLUG, "probes", "pha.mjs"), "utf8");
const ten03 = ENTRIES.find((e) => e.code === "S03")?.realName ?? "";
const boQuaPha = JSON.parse(boQua);
(boQuaPha.scripts ??= []).push({ tep: TEST, ca: "PB5-AC-4 lược đồ mẫu data-api/db + seed.sql dựng ra như trước khi dọn", ly_do: "pha" });
const o = {
  "pha-tep": soatTep([...tep, "data-api/db/schema.sql"]).includes("PB21 NGOÀI PHẠM VI: data-api/db/schema.sql"),
  "pha-ten": ten03 !== "" && tenNguon("probes/pha.mjs", pha).length === 0
    && tenNguon("probes/pha.mjs", `${pha}\n// ${ten03}\n`).includes("PB21 tên nguồn thật trong probes/pha.mjs: S03"),
  "pha-tao-pham": laTaoPhamCham(`_acceptance/${SLUG}/s4-args-r3.json`) && laTaoPhamCham(`_acceptance/${SLUG}/evidence/x.txt`)
    && !laTaoPhamCham(`_acceptance/${SLUG}/contract.md`) && !laTaoPhamCham(`_acceptance/${SLUG}/probes/pha.mjs`)
    && !laTaoPhamCham("_acceptance/khac/s4-args-r1.json")
    && tenNguon(`_acceptance/${SLUG}/contract.md`, `x\n${ten03}\n`).includes(`PB21 tên nguồn thật trong _acceptance/${SLUG}/contract.md: S03`),
  "pha-them": tenThem("LO-TRINH.html", "x", "x").length === 0
    && tenThem("LO-TRINH.html", "x", `x\n${ten03}\n`).includes("PB21 tên nguồn thật trong LO-TRINH.html: S03"),
  "pha-ci": soatCi(wf, testChu, JSON.stringify(boQuaPha)).includes("PB21 CI bỏ ca PB5-AC-4"),
};
const hong = Object.entries(o).filter(([, d]) => !d).map(([k]) => k);
if (hong.length) { console.log(`pham-vi: thước không đỏ ở ${hong.join(", ")}`); process.exit(1); }
console.log(`chieu-do: ${Object.keys(o).join(", ")} — năm ô cấy đều ra đúng`);
if (loi.length) { for (const l of loi) console.log(l); console.log(`pham-vi: ${loi.length} vi phạm`); process.exit(1); }
console.log(`pham-vi: nền ${nen.slice(0, 9)}; ${tep.length} tệp đổi, đều trong ranh giới; khoá config chỉ pb21*; PB5-AC-1..3 xanh không DB (pass ${daQua}); ${soTepQuet} tệp đổi 0 chuỗi tên nguồn thật; CI job scripts có PostGIS :5433, chạy scripts/*.test.mjs, không bỏ ca PB5-AC-4`);
