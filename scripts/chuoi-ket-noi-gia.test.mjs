// node --test scripts/chuoi-ket-noi-gia.test.mjs — rào CI cho chuỗi kết nối DB có tài khoản viết thẳng (HT50 + HT57, AC-7).
// Bộ quét khoá của M5 chặn đẩy khi gặp dòng loại này. Ca đỏ khi cây làm việc có một dòng như thế; lời báo chỉ có tệp và số dòng.
// Mười ba dòng gốc được ghép lúc chạy (không viết thẳng ở đây) rồi đặt lại vào thư mục thử để chứng luật vẫn bắt.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { baoCao, batDong, duocMien, khongMien, PROBE_MIEN, quetCay, quetThuMuc, TO_AP_MIEN } from "./lib/chuoi-ket-noi-gia.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const P = "postgres" + "://";
const PQ = "postgresql" + "://";
const tk = (...phan) => phan.join(":");

// Mười ba dòng của lượt quét M5 trên main 798a7c734: tệp, số dòng, nội dung dòng ghép lúc chạy.
const MUOI_BA = [
  ["_acceptance/lich-nguon-kho/probes/bo-nap-nhan.mjs", 46, `  env: { DATABASE_URL: "${P}${tk("x", "x")}@127.0.0.1:1/oneinvest_suite_probe_lnk" } });`],
  ["_acceptance/sync-cloud-che-ten-nguon-moi-cot/probes/kiem-kho.mjs", 39, `  SUPABASE_DB_URL: "${P}${tk("x", "x")}@127.0.0.1:1/x",`],
  ["app/tests/tin-rao-doi-chieu-mot-anh.test.tsx", 163, `    ["${P}${tk("oneinvest", "oneinvest")}@127.0.0.1:5433/oneinvest", CHAN],`],
  ["app/tests/tin-rao-doi-chieu-mot-anh.test.tsx", 165, `    ["${P}${tk("oneinvest", "oneinvest")}@127.0.0.1:61234/oneinvest_suite_trma", false],`],
  ["docs/superpowers/plans/2026-11-29-slo-s02-tam-ngay-canh-bao-dem-dau.md", 178, `- CLI với \`DATABASE_URL=${P}${tk("x", "x")}@127.0.0.1:<cổng>/x\`: \`code 1\``],
  ["docs/superpowers/plans/2026-11-30-canh-bao-day-toi-nguoi.md", 129, `- DATABASE_URL \`${P}x@127.0.0.1:1/x\` + dòng L5b mới → WARN \`ai_calls\``],
  ["pipeline/scripts/nhan-bai-s03.test.mjs", 192, `  assert.throws(() => canDbThu("${P}u@h:1/oneinvest"), (e) => e.maThoat === 2);`],
  ["pipeline/scripts/nhan-bai-s03.test.mjs", 193, `  assert.doesNotThrow(() => canDbThu("${P}u@h:1/oneinvest_suite_gt8"));`],
  ["pipeline/sync-cloud-swap-pg.test.mjs", 508, "  async connect() { throw new Error(`không nối được tại " + PQ + "sync_swap:${this.o.password}@h`); }"],
  ["scripts/canh-bao-day.test.mjs", 352, `  docAiCalls: () => docAiCallsPg("${P}${tk("x", "x")}@127.0.0.1:1/x", ROOT) });`],
  ["scripts/canh-bao-day.test.mjs", 405, `  assert.equal(dbUrlCuaLuot({ DATABASE_URL: "${P}x@h:1/y" }), "${P}x@h:1/y");`],
  ["scripts/canh-bao-day.test.mjs", 408, `  process.env.DATABASE_URL = "${P}${tk("x", "x")}@127.0.0.1:1/x";`],
  ["scripts/thuoc-dang-den-invest.test.mjs", 207, `    env: { DATABASE_URL: "${P}${tk("x", "y")}@127.0.0.1:9/z" },`],
];

/** Phần tài khoản của dòng (để kiểm lời báo không chứa nó). */
const taiKhoanCua = (dong) => dong.match(/postgres(?:ql)?:\/\/([^@\s"'`]*)@/)[1];

/**
 * Đặt từng dòng một mình vào thư mục thử, đúng tệp và số dòng; trả các dòng luật bỏ sót hay báo sai. Soát luật bắt, nên không
 * miễn gì (hai trong mười ba dòng nằm ở probe nay được miễn đích danh).
 */
function soatMuoiBa(bat) {
  const sai = [];
  for (const [tep, so, dong] of MUOI_BA) {
    const d = mkdtempSync(path.join(tmpdir(), "ckng-"));
    try {
      mkdirSync(path.join(d, path.dirname(tep)), { recursive: true });
      writeFileSync(path.join(d, tep), `${"// dòng đệm\n".repeat(so - 1)}${dong}\n// dòng sau\n`);
      const bao = baoCao(quetThuMuc(d, { bat, mien: khongMien }));
      if (bao.length !== 1 || bao[0] !== `${tep}:${so}`) sai.push(`${tep}:${so} → [${bao.join(", ")}]`);
      else if (bao[0].includes(taiKhoanCua(dong))) sai.push(`${tep}:${so} → lời báo lộ phần tài khoản`);
    } finally {
      rmSync(d, { recursive: true, force: true });
    }
  }
  return sai;
}

test("CKNG-1 cây làm việc không có chuỗi kết nối nào có tài khoản viết thẳng ngoài phạm vi miễn", () => {
  const hits = quetCay({ root: ROOT });
  assert.deepEqual(baoCao(hits), [], `dòng có tài khoản viết thẳng trong chuỗi kết nối (bỏ phần tài khoản, hoặc ghép lúc chạy):\n${baoCao(hits).join("\n")}`);
});

test("CKNG-2 mười ba dòng gốc đặt lại vào thư mục thử: mỗi dòng đỏ đúng tệp và số dòng, lời báo không có tài khoản", () => {
  assert.equal(MUOI_BA.length, 13);
  assert.deepEqual(soatMuoiBa(batDong), []);
});

test("CKNG-3 bỏ luật thì ca mười ba dòng đỏ", () => {
  assert.equal(soatMuoiBa(() => false).length, 13);
});

test("CKNG-4 biên của luật", () => {
  const khongBat = [
    `"${P}127.0.0.1:1/x"`,
    `"${P}${tk("oneinvest", "oneinvest")}@localhost:5433/oneinvest"`,
    `\`${P}${tk("u", "p")}@db.example:\${PORT}/x\``,
    `\`${P}\${PGUSER}:\${PGPASSWORD}@db.example:5432/x\``,
    `\`${P}u:\${MAT_KHAU}@db.example:5432/x\``,
    `\`${P}\${u}@\${may}/x\``,
    `const re = /postgres:\\/\\/a:a@h:6543/;`,
  ];
  for (const t of khongBat) assert.equal(batDong(t), false, `không được bắt: ${t}`);
  const bat = [
    `\`${P}u:\${a.b.c}@db.example/x\``,
    `"${P}chi_ten@db.example/x"`,
    `"${PQ}${tk("u", "p")}@10.0.0.1:5432/x"`,
    `${P}${tk("a", "b")}@h`,
  ];
  for (const t of bat) assert.equal(batDong(t), true, `phải bắt: ${t}`);
});

/**
 * Lý do bỏ qua CKNG-5 khi kho tạm sẽ nhận hook git-secrets toàn cục của máy (M5 là máy công ty: hook chặn commit chứa chuỗi kết nối
 * giả; luật kho cấm mọi đường vòng quanh hook đó, kể cả commit bằng lệnh tầng thấp). Trả null khi không có (CI, Mac mini).
 */
function lyDoGitSecretsToanCuc() {
  // Đọc cả tầng system lẫn global: M5 đặt git-secrets ở /etc/gitconfig (tầng system), tầng global trống.
  for (const tang of ["--system", "--global"]) {
    const ly = lyDoTang(tang);
    if (ly) return ly;
  }
  return null;
}

function lyDoTang(tang) {
  const cfg = (...a) => {
    try { return execFileSync("git", ["config", tang, ...a], { encoding: "utf8" }).trim(); } catch { return ""; }
  };
  if (cfg("--get-regexp", "^secrets\\.(patterns|providers)$")) return `git config ${tang} có secrets.patterns hay secrets.providers`;
  for (const khoa of ["core.hooksPath", "init.templateDir"]) {
    const v = cfg("--get", khoa);
    if (!v) continue;
    const goc = v.replace(/^~(?=\/|$)/, process.env.HOME ?? "~");
    const thuMuc = khoa === "core.hooksPath" ? goc : path.join(goc, "hooks");
    for (const h of ["pre-commit", "commit-msg", "prepare-commit-msg"]) {
      const f = path.join(thuMuc, h);
      if (existsSync(f) && /git[ -]secrets/.test(readFileSync(f, "utf8"))) return `${khoa} (${tang}) trỏ tới hook git-secrets (${h})`;
    }
  }
  return null;
}

const LY_DO_GS = lyDoGitSecretsToanCuc();

test("CKNG-5 ngoài phạm vi miễn: docs, probe khác của _acceptance, scripts, node_modules đều bị quét; quét theo rev của kho git", {
  // node:test coi mọi giá trị khác undefined, false (kể cả null) là bỏ qua.
  skip: LY_DO_GS ? `CKNG-5 bỏ qua: máy có git-secrets toàn cục (${LY_DO_GS}) nên kho tạm không commit được chuỗi kết nối giả; ca chạy đủ trên CI và Mac mini` : false,
}, () => {
  const d = mkdtempSync(path.join(tmpdir(), "ckng-git-"));
  try {
    const dong = `"${P}${tk("x", "x")}@127.0.0.1:1/x"\n`;
    for (const tep of ["docs/a.md", "_acceptance/s/probes/p.mjs", "scripts/x.test.mjs", "node_modules/m/i.js"]) {
      mkdirSync(path.join(d, path.dirname(tep)), { recursive: true });
      writeFileSync(path.join(d, tep), dong);
    }
    assert.equal(quetThuMuc(d).length, 4);
    const git = (...a) => execFileSync("git", ["-C", d, "-c", "user.name=t", "-c", "user.email=t@t.invalid", ...a], { encoding: "utf8" });
    git("init", "-q");
    git("add", "-A", "-f");
    git("commit", "-q", "-m", "c1");
    assert.deepEqual(baoCao(quetCay({ root: d, rev: "HEAD" })), ["_acceptance/s/probes/p.mjs:1", "docs/a.md:1", "node_modules/m/i.js:1", "scripts/x.test.mjs:1"]);
    writeFileSync(path.join(d, "docs/a.md"), `"${P}127.0.0.1:1/x"\n`);
    assert.deepEqual(baoCao(quetCay({ root: d })), ["_acceptance/s/probes/p.mjs:1", "node_modules/m/i.js:1", "scripts/x.test.mjs:1"]);
  } finally {
    rmSync(d, { recursive: true, force: true });
  }
});

test("CKNG-6 phạm vi miễn đúng chữ Mạnh: vật máy ghi của mọi hồ sơ, ba probe và một tờ áp đích danh; tệp khác vẫn bắt", () => {
  const mien = [
    "_acceptance/a/run-log.jsonl", "_acceptance/a/evidence-report.md", "_acceptance/a/decisions.jsonl", "_acceptance/a/card.html",
    "_acceptance/a/evidence-page.html", "_acceptance/a/evidence/r3/m5/x.md", "_acceptance/a/evidence/e1.txt", ...PROBE_MIEN, ...TO_AP_MIEN,
  ];
  const bat = [
    "_acceptance/a/probes/khac.mjs", "_acceptance/a/contract.md", "_acceptance/a/evals.yaml", "_acceptance/a/review-findings.md",
    "_acceptance/a/con/run-log.jsonl", "_acceptance/lich-nguon-kho/probes/khac.mjs", "_acceptance/ci-main-do-sau-pb16-pb18/probes/hai-chieu.test.mjs",
    "_acceptance/run-log.jsonl", "docs/evidence/x.md", "scripts/run-log.jsonl", "a/_acceptance/b/run-log.jsonl",
    "_acceptance/a/ap-cloud.md", "_acceptance/khach-api-bon-bang-va-quyen/ap-may-thu.md", "_acceptance/khach-api-bon-bang-va-quyen/contract.md",
  ];
  assert.equal(PROBE_MIEN.length, 3);
  assert.deepEqual([...TO_AP_MIEN], ["_acceptance/khach-api-bon-bang-va-quyen/ap-cloud.md"]);
  for (const t of mien) assert.equal(duocMien(t), true, `phải miễn: ${t}`);
  for (const t of bat) assert.equal(duocMien(t), false, `không được miễn: ${t}`);
  const d = mkdtempSync(path.join(tmpdir(), "ckng-mien-"));
  try {
    for (const tep of [...mien, ...bat]) {
      mkdirSync(path.join(d, path.dirname(tep)), { recursive: true });
      writeFileSync(path.join(d, tep), `"${P}${tk("x", "x")}@127.0.0.1:1/x"\n`);
    }
    assert.deepEqual(baoCao(quetThuMuc(d)), bat.map((t) => `${t}:1`).sort());
    // Chiều đỏ: tắt miễn thì mọi tệp đều bị bắt.
    assert.equal(quetThuMuc(d, { mien: khongMien }).length, mien.length + bat.length);
  } finally {
    rmSync(d, { recursive: true, force: true });
  }
});
